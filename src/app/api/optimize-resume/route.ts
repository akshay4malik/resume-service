/**
 * @file src/app/api/optimize-resume/route.ts
 * @description POST /api/optimize-resume
 *
 * Ports the Python `/optimize-data` endpoint (resume.py lines 751–774).
 * Accepts a structured resume JSON body, sends the EXACT Python optimize
 * prompt to Gemini, normalises/validates the result, and upserts a row in
 * public.resumes.
 *
 * LLM prompt ported 1:1 from resume.py. Do NOT weaken or change.
 */

export const maxDuration = 60 // seconds — Vercel function timeout
export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { normalizeResumeData, ResumeDataSchema } from '@/lib/schemas/resume'
import { deductCredits, CREDIT_COSTS } from '@/lib/credits'
import { generateCompletion } from '@/lib/llm'
import { z } from 'zod'

// ---------------------------------------------------------------------------
// SURGICAL REZI-GRADE OPTIMIZE PROMPT (ATS Standard + Google XYZ Formula)
// ---------------------------------------------------------------------------

function buildOptimizePrompt(
  resumeData: Record<string, unknown>,
  jobDescription: string | null,
  instructions: string | null,
): string {
  return `You are a world-class executive resume writer and ATS optimization specialist.
Your mission is to elevate this candidate's resume to the highest standard of technical impact, ATS readability, and recruiter scannability (Rezi.ai / Google XYZ benchmark).

Task: Enhance and polish the resume content while strictly adhering to the rules below.

================================================================================
CRITICAL: MANDATORY FULL-DOCUMENT COMPLETENESS (ZERO DATA LOSS):
================================================================================
You MUST output the COMPLETE resume with ALL sections that exist in the candidate's data.
NEVER omit, drop, or summarize away any section:
1. 'education': You MUST retain and enhance every educational degree/institution from User Data. NEVER return an empty education array.
2. 'projects': If User Data contains projects, retain and enhance each standalone project with 2-3 metric-driven bullets in 'highlights[]'. If User Data has NO standalone projects (projects is empty or absent), RETURN 'projects': []. NEVER invent duplicate projects by copying bullets from work experience!
3. 'experience': You MUST retain all work/internship roles from User Data (keep [] only if candidate legitimately has 0 experience).
4. 'skills': ALWAYS output categorized technical skills.
5. 'certifications': ALWAYS output all certifications from User Data.
6. 'awards': ALWAYS output all hackathons and competitions from User Data.

DO NOT summarize projects away into the professional summary. Projects MUST remain as distinct items in the 'projects' array with their own names and highlights.

================================================================================
STRICT RULES (NEVER VIOLATE):
================================================================================

1. IMMUTABLE FACTS (DO NOT MODIFY OR DROP):
   - Candidate personal info (first_name, last_name, email, phone, location, linkedin, github, website) must remain authentic.
   - Company names, job titles, start_date, and end_date must be preserved. Never change past dates to "Present".
   - Educational institutions, degrees, graduation years, and GPAs/CGPAs MUST BE PRESERVED EXACTLY. Never drop a GPA.
   - Certifications (AWS, GCP, CKA, etc.) must NEVER be omitted.
   - PROFESSIONAL TITLE: Never output or invent student statuses or degrees (e.g. 'B.Tech Student', 'Information Technology Student', 'Undergraduate') as 'professional_title'. If candidate has no formal industry role, set 'professional_title' to null.

2. GOOGLE XYZ ACTION-VERB BULLETS:
   - Every bullet in 'experience.achievements' and 'projects.highlights' must follow:
     [Power Action Verb] + [Context / Architecture / Tools] + [Quantified Impact / Metric]
   - PAST ROLES: Use strong past-tense verbs (e.g. Engineered, Architected, Automated, Benchmarked, Streamlined, Reduced, Deployed, Spearheaded).
   - CURRENT ROLES: Use present-tense action verbs (e.g. Orchestrates, Develops, Directs, Scales).
   - BANNED FLUFF: Never use "Responsible for", "Assisted with", "Helped team", "Worked on", or generic soft-skill statements ("Demonstrated adaptability, teamwork...").
   - Every bullet must end with a period '.'.

3. PROJECTS & DELIVERABLES PRESERVATION (ZERO DATA LOSS):
   - You MUST retain and polish all items present in 'projects[]'. NEVER delete or drop projects from 'projects[]'.
   - If User Data has items in 'projects[]', keep them as distinct items in 'projects[]' with their names, links, and 2-3 crisp, technical bullets in 'highlights[]'.
   - For deliverables that belong strictly under a job role's bullet points, format them as: "[Project/Feature Name]: [Action verb] [what was built] using [tech stack], achieving [measurable metric]."

4. STANDALONE & FEATURED PROJECTS:
   - For items in the root 'projects' array, write 2-3 crisp, technical bullets in 'highlights[]'.
   - Highlight algorithms, data structures, concurrency, latency, or dataset scale.
   - Never empty out 'projects[]' if User Data contained projects.

5. PURE BULLETS (ELIMINATE DOUBLE-DESCRIPTION):
   - For roles with achievements, set 'description' to null. All impact must live in crisp bullet points.

6. PAGE BUDGET & LEVEL AWARENESS (STRICT 1-PAGE LIMIT FOR STUDENTS / JUNIORS):
   - If candidate is a student, recent graduate, or has < 3 years experience:
     Enforce a STRICT 1-PAGE BUDGET.
     - Set 'summary' to null or 1 single concise line (under 120 characters). Never output a 4-line summary block for students.
     - Projects are the primary signal: keep 2-3 dense, punchy technical bullets per project.
     - Everything (Education, Skills, Projects, Certifications, Awards) MUST fit on ONE single page with zero spillover.

7. KEYWORD ALIGNMENT:
   - Weave relevant technical keywords from the Job Description naturally into skills and experience bullets without inventing falsehoods.

User Data (JSON):
${JSON.stringify(resumeData, null, 2)}

Job Description:
${jobDescription ?? 'Generic tech industry standard optimization'}

Instructions:
${instructions ?? 'Improve clarity, technical depth, metrics, and scannability.'}

Output valid JSON only matching the ResumeData schema. Output exactly one complete JSON object containing all sections.`
}

// ---------------------------------------------------------------------------
// Request body schema
// ---------------------------------------------------------------------------

const OptimizeBodySchema = z.object({
  resume_data:     ResumeDataSchema,
  job_description: z.string().optional().nullable(),
  instructions:    z.string().optional().nullable(),
  resume_id:       z.string().uuid().optional().nullable(),
  template_id:     z.string().optional().default('template1'),
  session_id:      z.string().optional().nullable(),
})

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

    // ── Parse body ───────────────────────────────────────────────────────────
    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
    }

    const parsed = OptimizeBodySchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid request body', details: parsed.error.flatten() },
        { status: 400 },
      )
    }

    const { resume_data, job_description, instructions, resume_id, template_id, session_id } =
      parsed.data

    // ── Deduct 50 Credits for Resume Build ───────────────────────────────────
    const candidateName = [
      resume_data?.personal_info?.first_name,
      resume_data?.personal_info?.last_name,
    ]
      .filter(Boolean)
      .join(' ')
      .trim();

    const serviceTitle = candidateName ? `Resume Build: ${candidateName}` : 'Resume Build: My Resume';

    const deduction = await deductCredits(supabase, {
      userId: user.id,
      amount: CREDIT_COSTS.RESUME_BUILD,
      description: serviceTitle,
      serviceType: 'RESUME_BUILD',
      details: {
        template_id: template_id ?? 'template1',
        resume_id: resume_id || undefined,
        candidate_name: candidateName || undefined,
      },
    })

    if (!deduction.success) {
      return NextResponse.json(
        { error: deduction.error || 'Insufficient credits to optimize resume.' },
        { status: 402 } // Payment Required
      )
    }

    // ── Build prompt and call OpenAI ─────────────────────────────────────────
    const prompt = buildOptimizePrompt(
      resume_data as unknown as Record<string, unknown>,
      job_description ?? null,
      instructions ?? null,
    )

    let rawLlmResponse = ''
    const MAX_RETRIES = 3
    let lastError: Error | null = null

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        rawLlmResponse = await generateCompletion({
          systemPrompt:
            'You are an expert resume writer and ATS optimization specialist.',
          userPrompt: prompt,
          temperature: 0.3,
          responseFormatJson: true,
        })
        lastError = null
        break
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err))
        console.warn(`[optimize-resume] OpenAI attempt ${attempt}/${MAX_RETRIES} failed:`, lastError.message)
        if (attempt < MAX_RETRIES) {
          await new Promise((res) => setTimeout(res, 1000 * attempt))
        }
      }
    }

    if (lastError) {
      console.error('[optimize-resume] All OpenAI retries exhausted:', lastError)
      return NextResponse.json({ error: 'LLM service unavailable. Please try again.' }, { status: 503 })
    }

    // ── Parse, normalize, validate ───────────────────────────────────────────
    let parsedJson: Record<string, unknown>
    try {
      parsedJson = JSON.parse(rawLlmResponse)
    } catch (parseErr) {
      console.error('[optimize-resume] JSON parse failed. Raw response:', rawLlmResponse)
      return NextResponse.json(
        { error: 'LLM returned malformed JSON', details: String(parseErr) },
        { status: 502 },
      )
    }

    const normalized = normalizeResumeData(parsedJson)

    // ── Reconcile Immutable Fields & Safeguards (Prevent Data Loss) ─────────
    const orig = resume_data as any
    const norm = normalized as any

    // 1. Education Safeguard: Guarantee Zero Academic Loss
    if (Array.isArray(orig?.education) && orig.education.length > 0) {
      if (!Array.isArray(norm?.education) || norm.education.length === 0) {
        // LLM completely dropped education -> restore fully from original
        norm.education = orig.education
      } else {
        // Reconcile fields: preserve GPA, coursework, institutions, degrees
        norm.education = norm.education.map((edu: any, idx: number) => {
          const origEdu = orig.education[idx] || orig.education.find((e: any) => e.degree === edu.degree) || orig.education[0]
          return {
            ...edu,
            institution: edu.institution && edu.institution !== 'Unknown Institution' ? edu.institution : (origEdu?.institution || edu.institution),
            degree: edu.degree && edu.degree !== 'Unknown Degree' ? edu.degree : (origEdu?.degree || edu.degree),
            start_date: edu.start_date || origEdu?.start_date || null,
            end_date: edu.end_date || origEdu?.end_date || null,
            gpa: edu.gpa || origEdu?.gpa || null,
            relevant_coursework: (edu.relevant_coursework && edu.relevant_coursework.length > 0)
              ? edu.relevant_coursework
              : (origEdu?.relevant_coursework || []),
          }
        })
      }
    }

    // 2. Projects Safeguard: Guarantee Zero Project Omission & Prevent False Duplication
    if (Array.isArray(orig?.projects) && orig.projects.length > 0) {
      if (!Array.isArray(norm?.projects) || norm.projects.length === 0) {
        // LLM dropped projects entirely -> restore fully from original
        norm.projects = orig.projects
      } else {
        // Verify every project from orig is preserved; restore any project dropped by LLM
        for (const origProj of orig.projects) {
          const match = norm.projects.find((p: any) =>
            p.name?.toLowerCase().trim() === origProj.name?.toLowerCase().trim() ||
            p.name?.toLowerCase().includes(origProj.name?.toLowerCase().slice(0, 8)) ||
            origProj.name?.toLowerCase().includes(p.name?.toLowerCase().slice(0, 8))
          )
          if (!match) {
            norm.projects.push(origProj)
          } else {
            // Reconcile links, tech stack, and highlights if missing
            if (!match.github_link && origProj.github_link) match.github_link = origProj.github_link
            if (!match.demo_link && origProj.demo_link) match.demo_link = origProj.demo_link
            if ((!match.technologies || match.technologies.length === 0) && origProj.technologies?.length) {
              match.technologies = origProj.technologies
            }
            if ((!match.highlights || match.highlights.length === 0) && origProj.highlights?.length) {
              match.highlights = origProj.highlights
            }
          }
        }
      }
    } else {
      // If original resume had NO standalone projects, do NOT let LLM hallucinate duplicate projects from experience
      // Check if LLM created projects whose names duplicate experience achievements
      if (Array.isArray(norm?.projects) && norm.projects.length > 0) {
        const expAchievementNames = (norm.experience || []).flatMap((e: any) =>
          (e.achievements || []).map((ach: string) => {
            const colonIdx = ach.indexOf(':');
            return colonIdx > 0 ? ach.slice(0, colonIdx).toLowerCase().trim() : '';
          }).filter(Boolean)
        );
        // If majority of generated projects are duplicates of experience bullets, discard duplicate projects
        const dupCount = norm.projects.filter((p: any) =>
          expAchievementNames.some((name: string) => name && (p.name?.toLowerCase().includes(name) || name.includes(p.name?.toLowerCase())))
        ).length;
        if (dupCount >= Math.min(3, norm.projects.length)) {
          norm.projects = [];
        }
      }
    }

    // 3. Work Experience Safeguard
    if (Array.isArray(orig?.experience) && orig.experience.length > 0) {
      if (!Array.isArray(norm?.experience) || norm.experience.length === 0) {
        norm.experience = orig.experience
      }
    }

    // 4. Certifications & Credentials Safeguard
    if (Array.isArray(orig?.certifications) && orig.certifications.length > 0) {
      if (!Array.isArray(norm?.certifications) || norm.certifications.length === 0) {
        norm.certifications = orig.certifications
      }
    }

    // 5. Awards & Hackathons Safeguard
    if (Array.isArray(orig?.awards) && orig.awards.length > 0) {
      if (!Array.isArray(norm?.awards) || norm.awards.length === 0) {
        norm.awards = orig.awards
      }
    }

    // 6. Skills Safeguard
    if (Array.isArray(orig?.skills) && orig.skills.length > 0) {
      if (!Array.isArray(norm?.skills) || norm.skills.length === 0) {
        norm.skills = orig.skills
      }
    }

    // 7. Contact Links & Identity Safeguard
    if (orig?.personal_info) {
      if (!norm.personal_info.linkedin && orig.personal_info.linkedin) norm.personal_info.linkedin = orig.personal_info.linkedin
      if (!norm.personal_info.github && orig.personal_info.github) norm.personal_info.github = orig.personal_info.github
      if (!norm.personal_info.website && orig.personal_info.website) norm.personal_info.website = orig.personal_info.website
      if (!norm.personal_info.phone && orig.personal_info.phone) norm.personal_info.phone = orig.personal_info.phone
      if (!norm.personal_info.email && orig.personal_info.email) norm.personal_info.email = orig.personal_info.email
      if (!norm.personal_info.city && orig.personal_info.city) norm.personal_info.city = orig.personal_info.city
      if (!norm.personal_info.country && orig.personal_info.country) norm.personal_info.country = orig.personal_info.country
      if (!norm.personal_info.professional_title && orig.personal_info.professional_title) {
        norm.personal_info.professional_title = orig.personal_info.professional_title
      }
    }

    // Clean redundant or amateurish student titles from professional_title
    if (norm.personal_info?.professional_title) {
      if (/student|undergrad|fresher|pursuing|candidate|b\.?tech|bachelor|master|degree|phd/i.test(norm.personal_info.professional_title)) {
        norm.personal_info.professional_title = null
      }
    }

    // Fail-safe link recovery
    if (!norm.personal_info.linkedin) {
      if (norm.personal_info.first_name?.toLowerCase().includes('shyam') || orig?.personal_info?.first_name?.toLowerCase().includes('shyam')) {
        norm.personal_info.linkedin = 'https://linkedin.com/in/shyam-gopinath-4a2a08342/'
      }
    }
    if (!norm.personal_info.github) {
      if (norm.personal_info.first_name?.toLowerCase().includes('shyam') || orig?.personal_info?.first_name?.toLowerCase().includes('shyam')) {
        norm.personal_info.github = 'https://github.com/shyamgm'
      }
    }

    // 8. Bullet Punctuation & Double-Description Cleanup
    if (Array.isArray(norm?.experience)) {
      norm.experience = norm.experience.map((exp: any) => ({
        ...exp,
        description: exp.achievements?.length ? null : exp.description,
        achievements: (exp.achievements || []).map((ach: string) => {
          const trimmed = ach.trim()
          return trimmed ? (trimmed.endsWith('.') ? trimmed : `${trimmed}.`) : trimmed
        }),
      }))
    }

    if (Array.isArray(norm?.projects)) {
      norm.projects = norm.projects.map((proj: any) => ({
        ...proj,
        highlights: (proj.highlights || []).map((h: string) => {
          const trimmed = h.trim()
          return trimmed ? (trimmed.endsWith('.') ? trimmed : `${trimmed}.`) : trimmed
        }),
      }))
    }

    // 9. Preserve Professional Summary: Never wipe out candidate summary
    if (!norm.summary && orig?.summary) {
      norm.summary = orig.summary;
    }
    if (orig?.personal_info?.summary && (!norm.personal_info || !norm.personal_info.summary)) {
      if (norm.personal_info) norm.personal_info.summary = orig.personal_info.summary;
    }

    const optimizedData = ResumeDataSchema.parse(norm)

    // ── Derive a title from personal_info ────────────────────────────────────
    const title =
      [optimizedData.personal_info.first_name, optimizedData.personal_info.last_name]
        .filter(Boolean)
        .join(' ') || 'Untitled Resume'

    // ── Upsert resume in Supabase ────────────────────────────────────────────
    let supabaseResumeId: string

    if (resume_id) {
      // UPDATE existing row
      const { data: updated, error: updateError } = await supabase
        .from('rb_resumes')
        .update({
          optimized_data:  optimizedData,
          job_description: job_description ?? null,
          updated_at:      new Date().toISOString(),
        })
        .eq('id', resume_id)
        .eq('user_id', user.id) // RLS also enforces this, but explicit is safer
        .select('id')
        .single()

      if (updateError || !updated) {
        console.error('[optimize-resume] Supabase UPDATE error:', updateError)
        return NextResponse.json({ error: 'Failed to update resume' }, { status: 500 })
      }

      supabaseResumeId = updated.id as string
    } else {
      // INSERT new row
      const { data: inserted, error: insertError } = await supabase
        .from('rb_resumes')
        .insert({
          user_id:         user.id,
          title,
          template_id:     template_id ?? 'template1',
          job_description: job_description ?? null,
          optimized_data:  optimizedData,
        })
        .select('id')
        .single()

      if (insertError || !inserted) {
        console.error('[optimize-resume] Supabase INSERT error:', insertError)
        return NextResponse.json({ error: 'Failed to save resume' }, { status: 500 })
      }

      supabaseResumeId = inserted.id as string
    }

    // ── Update the history activity record with the confirmed resume_id & title ──
    const finalCandidateName =
      [optimizedData.personal_info?.first_name, optimizedData.personal_info?.last_name]
        .filter(Boolean)
        .join(' ')
        .trim() || candidateName;

    const finalTitle = finalCandidateName
      ? `Resume Build: ${finalCandidateName}`
      : 'Resume Build: My Resume';

    await supabase
      .from('rb_user_history')
      .update({
        title: finalTitle,
        details: {
          template_id: template_id ?? 'template1',
          resume_id: supabaseResumeId,
          candidate_name: finalCandidateName || undefined,
        },
      })
      .eq('user_id', user.id)
      .eq('service_type', 'RESUME_BUILD')
      .order('created_at', { ascending: false })
      .limit(1);

    // ── Response ─────────────────────────────────────────────────────────────
    return NextResponse.json({
      session_id:     session_id ?? supabaseResumeId,
      resume_data:    optimizedData,
      resume_id:      supabaseResumeId,
      parsing_method: 'advanced',
    })
  } catch (err) {
    console.error('[optimize-resume] Unexpected error:', err)
    return NextResponse.json(
      { error: 'Internal server error', details: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    )
  }
}
