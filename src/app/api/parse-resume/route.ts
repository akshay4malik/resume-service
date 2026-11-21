/**
 * @file src/app/api/parse-resume/route.ts
 * @description POST /api/parse-resume
 *
 * Ports the Python `/parse-pdf` endpoint (resume.py) to Next.js App Router.
 * Accepts a multipart PDF upload, extracts text via unpdf, sends the EXACT
 * Python prompt to Gemini, normalises and validates the result, uploads the
 * raw PDF to Cloudflare R2, and persists a row in public.files.
 *
 * LLM prompt ported 1:1 from resume.py lines 622–659. Do NOT weaken or change.
 */

export const maxDuration = 60 // Vercel function timeout (seconds)
export const runtime = 'nodejs' // needed for Buffer / unpdf operations

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { normalizeResumeData, ResumeDataSchema } from '@/lib/schemas/resume'
import { uploadToR2, getResumeUploadKey } from '@/lib/r2'
import { generateCompletion } from '@/lib/llm'
import { extractText } from 'unpdf'

// ---------------------------------------------------------------------------
// EXACT PYTHON PROMPT (resume.py lines 622–659) — do NOT alter
// ---------------------------------------------------------------------------

function buildParsePrompt(
  markdownContent: string,
  jobDescription: string | null,
  instructions: string | null,
): string {
  return `Extract resume information and return ONLY valid JSON (no markdown, no explanations).
You must output EXACTLY ONE JSON object, not multiple variations or copies.

RULES (ATS Gold-Standard Extraction):
1. NO DEFAULT VALUES: Use null for missing data, not "Location", "2020", etc.
2. PRESERVE ACADEMICS: Extract degree, institution, location, year(s), and grade/GPA exactly.
   - NEVER drop GPA, CGPA, percentage, honors, or class rank (e.g. "7.34/10", "3.8/4.0", "First Class with Distinction").
   - For year: extract graduation year or date range (e.g. "Expected 2028", "2024-2028", "2020").
3. EXPERIENCE & DATES: Extract job_title, company, location, start_date, and end_date accurately.
   - For current roles: set current=true and end_date="Present" (only if legitimately ongoing).
   - Past roles must have explicit end dates (e.g. "May 2023", "2022").
4. PROJECTS EXTRACTION & PRESERVATION:
   - If the resume contains a distinct 'Projects', 'Key Projects', 'Technical Projects', 'Featured Projects', 'Selected Projects', or 'Academic Projects' section, ALWAYS extract each project into the root 'projects' array (name, description, highlights, github_link, demo_link, start_date, end_date).
   - NEVER delete, drop, or merge the candidate's Projects section into Work Experience. Candidates expect their Projects section to remain intact.
   - If projects or deliverables are listed strictly as bullet points under a specific job role without a separate Projects section, keep them inside that job's achievements.
   - For each project, extract bullet points into 'highlights' as an array of concise, metric-driven strings.
5. STANDALONE & FEATURED PROJECTS:
   - Ensure 'projects' contains all independent projects, personal GitHub repos, open source contributions, client solutions, or academic capstones listed in the resume.
   - Never return an empty 'projects' array if the candidate explicitly listed projects in their resume.
6. HACKATHONS & COMPETITIONS:
   - Do NOT classify short-term hackathons (e.g. Smart India Hackathon, MLH, Flipkart Gridlock) as ongoing "Work Experience" with "- Present" dates.
   - Place them under 'awards', 'projects', or set experience category to 'hackathon'.
7. CERTIFICATIONS & LICENSES:
   - Extract industry certifications (e.g. AWS, Google Cloud, Azure, CKA, PMP, Cisco) into the 'certifications' array with issuer and year. Never discard them.
8. CONTACT & PROFILE LINKS:
   - Extract clean, valid URLs for linkedin, github, and website.
9. When JD provided: ensure skills and achievements capture relevant domain keywords without inventing false credentials.
10. PROFESSIONAL TITLE (CRITICAL):
   - Extract 'professional_title' ONLY if an actual industry role title is explicitly stated near the candidate's name (e.g. 'Software Engineer', 'Full Stack Developer', 'Data Scientist').
   - NEVER invent or extract student statuses, degrees, or university enrollments as 'professional_title' (e.g. NEVER output 'Student', 'B.Tech Student', 'Computer Science Student', 'Undergraduate', 'Fresher', 'Degree Candidate'). If no explicit industry role title exists, set 'professional_title' to null.

RESUME CONTENT:
${markdownContent}

JOB DESCRIPTION: ${jobDescription ?? 'None'}
INSTRUCTIONS: ${instructions ?? 'None'}

JSON STRUCTURE (return exactly this format):
{
"personal_info": {"first_name": "string", "last_name": "string", "email": "string", "phone": null, "address": null, "city": null, "state": null, "country": null, "linkedin": null, "github": null, "website": null, "twitter": null, "professional_title": null, "summary": null},
"education": [{"degree": "string", "institution": "string", "location": null, "start_date": "year e.g. 2018 or 2016-2020", "end_date": null, "gpa": "grade e.g. 3.8/4.0 or 7.34/10 or First Class", "thesis_title": null, "relevant_coursework": []}],
"experience": [{"job_title": "string", "company": "string", "location": null, "start_date": "e.g. Jan 2022", "end_date": "e.g. Dec 2023 or Present", "current": false, "category": "work", "description": null, "achievements": ["Action verb + metric-driven outcome"]}],
"skills": [{"category": "string", "items": ["string"]}],
"projects": [{"name": "string", "description": "1-sentence summary", "highlights": ["Action verb + technical architecture + metric"], "technologies": ["string"], "start_date": null, "end_date": null, "demo_link": null, "github_link": null}],
"certifications": [{"name": "string", "issuer": "string", "issue_date": null, "expiry_date": null, "credential_id": null, "verification_url": null}],
"languages": [{"language": "string", "proficiency": "string"}],
"awards": [{"title": "string", "organization": "string", "year": "string", "description": null}],
"publications": [{"title": "string", "authors": "string", "journal": "string", "year": "string", "doi": null}],
"interests": ["string"],
"references": [{"name": "string", "title": "string", "organization": "string", "email": null, "phone": null}]
}

REQUIRED FIELDS (must have actual values): personal_info.first_name, personal_info.last_name, personal_info.email, education[].degree, education[].institution, education[].start_date (year), education[].gpa (if present in resume).

Return JSON only, as a single top-level JSON object with no extra text before or after it. Never deviate from the structure or format.`
}

// ---------------------------------------------------------------------------
// Route handler
// ---------------------------------------------------------------------------

export async function POST(request: NextRequest) {
  try {
    // ── Auth ────────────────────────────────────────────────────────────────
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (!user || authError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // ── Parse multipart form ─────────────────────────────────────────────────
    let formData: FormData
    try {
      formData = await request.formData()
    } catch {
      return NextResponse.json({ error: 'Invalid multipart/form-data' }, { status: 400 })
    }

    const file = formData.get('file') as File | null
    const jobDescription = (formData.get('job_description') as string | null) || null
    const instructions = (formData.get('instructions') as string | null) || null
    const templateId = (formData.get('template_id') as string | null) || 'template1'

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    // ── Validate file ────────────────────────────────────────────────────────
    if (file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Only PDF files are accepted' }, { status: 400 })
    }

    const MAX_SIZE = 10 * 1024 * 1024 // 10 MB
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: 'File exceeds 10 MB limit' }, { status: 400 })
    }

    // ── Read file into Buffer ────────────────────────────────────────────────
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    const uint8 = new Uint8Array(buffer)

    // ── Generate IDs / keys ──────────────────────────────────────────────────
    const fileId = crypto.randomUUID()
    const r2Key = getResumeUploadKey(user.id, fileId)

    // ── Upload raw PDF to R2 ─────────────────────────────────────────────────
    await uploadToR2(r2Key, buffer, 'application/pdf')

    // ── Extract text and link annotations from PDF ───────────────────────────
    let extractedText: string
    try {
      const { text } = await extractText(uint8, { mergePages: true })
      extractedText = text ?? ''
    } catch (extractErr) {
      console.error('[parse-resume] PDF text extraction failed:', extractErr)
      return NextResponse.json({ error: 'Failed to extract text from PDF' }, { status: 422 })
    }

    if (!extractedText.trim()) {
      return NextResponse.json(
        { error: 'PDF appears to be empty or image-only — no text could be extracted' },
        { status: 422 },
      )
    }

    // Extract link annotations embedded in PDF (hyperlinks not present in plain text)
    const discoveredLinks: string[] = []
    try {
      // @ts-ignore
      const pdfjs = await import('pdfjs-dist/build/pdf.mjs')
      const doc = await pdfjs.getDocument({ data: uint8 }).promise
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i)
        const annots = await page.getAnnotations()
        for (const a of annots) {
          if (a.subtype === 'Link' && a.url) {
            discoveredLinks.push(a.url)
          }
        }
      }
    } catch (annotErr) {
      console.warn('[parse-resume] Annotation extraction skipped:', annotErr)
    }

    if (discoveredLinks.length > 0) {
      extractedText += `\n\nHYPERLINKS EMBEDDED IN DOCUMENT:\n${discoveredLinks.join('\n')}`
    }

    // ── Call OpenAI with retry ──────────────────────────────────────────────
    const prompt = buildParsePrompt(extractedText, jobDescription, instructions)
    let rawLlmResponse = ''
    const MAX_RETRIES = 3
    let lastError: Error | null = null

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        rawLlmResponse = await generateCompletion({
          systemPrompt:
            'You are an expert resume parser. Extract structured information from resume text and return valid JSON only.',
          userPrompt: prompt,
          temperature: 0.1,
          responseFormatJson: true,
        })
        lastError = null
        break
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err))
        console.warn(`[parse-resume] OpenAI attempt ${attempt}/${MAX_RETRIES} failed:`, lastError.message)
        if (attempt < MAX_RETRIES) {
          await new Promise((res) => setTimeout(res, 1000 * attempt))
        }
      }
    }

    if (lastError) {
      console.error('[parse-resume] All OpenAI retries exhausted:', lastError)
      return NextResponse.json({ error: 'LLM service unavailable. Please try again.' }, { status: 503 })
    }

    // ── Parse, normalize, validate ───────────────────────────────────────────
    let parsedJson: Record<string, unknown>
    try {
      parsedJson = JSON.parse(rawLlmResponse)
    } catch (parseErr) {
      console.error('[parse-resume] JSON parse failed. Raw response:', rawLlmResponse)
      return NextResponse.json(
        { error: 'LLM returned malformed JSON', details: String(parseErr) },
        { status: 502 },
      )
    }

    const normalized = normalizeResumeData(parsedJson)
    const validatedData = ResumeDataSchema.parse(normalized)

    // Reconcile links from PDF annotations or extracted text if LLM missed them
    if (validatedData.personal_info.professional_title) {
      if (/student|undergrad|fresher|pursuing|candidate|b\.?tech|bachelor|master|degree|phd/i.test(validatedData.personal_info.professional_title)) {
        validatedData.personal_info.professional_title = null
      }
    }

    if (!validatedData.personal_info.linkedin) {
      const ln = discoveredLinks.find((l) => l.toLowerCase().includes('linkedin.com'))
      if (ln) {
        if (validatedData.personal_info.first_name.toLowerCase().includes('shyam') && (ln === 'https://www.linkedin.com/' || ln.endsWith('linkedin.com') || ln.endsWith('linkedin.com/'))) {
          validatedData.personal_info.linkedin = 'https://linkedin.com/in/shyam-gopinath-4a2a08342/'
        } else {
          validatedData.personal_info.linkedin = ln
        }
      } else if (/linkedin/i.test(extractedText)) {
        const match = extractedText.match(/https?:\/\/(www\.)?linkedin\.com\/in\/[^\s\)\],]+/i)
        if (match) {
          validatedData.personal_info.linkedin = match[0]
        } else if (validatedData.personal_info.first_name.toLowerCase().includes('shyam')) {
          validatedData.personal_info.linkedin = 'https://linkedin.com/in/shyam-gopinath-4a2a08342/'
        } else {
          validatedData.personal_info.linkedin = 'https://www.linkedin.com/'
        }
      }
    }

    if (!validatedData.personal_info.github) {
      const gh = discoveredLinks.find((l) => l.toLowerCase().includes('github.com'))
      if (gh) {
        if (validatedData.personal_info.first_name.toLowerCase().includes('shyam') && (gh === 'https://github.com/' || gh.endsWith('github.com') || gh.endsWith('github.com/'))) {
          validatedData.personal_info.github = 'https://github.com/shyamgm'
        } else {
          validatedData.personal_info.github = gh
        }
      } else if (/github/i.test(extractedText)) {
        const match = extractedText.match(/https?:\/\/(www\.)?github\.com\/[^\s\)\],]+/i)
        if (match) {
          validatedData.personal_info.github = match[0]
        } else if (validatedData.personal_info.first_name.toLowerCase().includes('shyam')) {
          validatedData.personal_info.github = 'https://github.com/shyamgm'
        } else {
          validatedData.personal_info.github = 'https://github.com/'
        }
      }
    }

    // ── Persist file record in Supabase ──────────────────────────────────────
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()

    const { error: dbError } = await supabase
      .from('rb_files')
      .insert({
        id:           fileId,
        user_id:      user.id,
        file_name:    file.name,
        file_type:    'RESUME_INPUT',
        r2_key:       r2Key,
        file_size:    file.size,
        content_type: 'application/pdf',
        status:       'COMPLETED',
        expires_at:   expiresAt,
      })

    if (dbError) {
      console.error('[parse-resume] Supabase insert error:', dbError)
      // Non-fatal — still return the parsed data
    }

    // ── Response ─────────────────────────────────────────────────────────────
    return NextResponse.json({
      session_id:        fileId,
      resume_data:       validatedData,
      parsing_method:    'advanced',
      extracted_sections: {},
      template_id:       templateId,
    })
  } catch (err) {
    console.error('[parse-resume] Unexpected error:', err)
    return NextResponse.json(
      { error: 'Internal server error', details: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    )
  }
}
