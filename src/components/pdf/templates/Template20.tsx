import React from 'react';
import { Document, Page, Text, View, StyleSheet, Link } from '@react-pdf/renderer';
import { ResumeData } from '@/lib/schemas/resume';

function toHttpUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (trimmed.toLowerCase() === 'linkedin profile' || trimmed.toLowerCase() === 'linkedin') return 'https://www.linkedin.com/';
  if (trimmed.toLowerCase() === 'github profile' || trimmed.toLowerCase() === 'github') return 'https://github.com/';
  return trimmed.startsWith('http://') || trimmed.startsWith('https://')
    ? trimmed
    : `https://${trimmed}`;
}

function formatDisplayLink(rawUrl: string, type: 'linkedin' | 'github' | 'portfolio' = 'portfolio'): string {
  if (type === 'linkedin' || /linkedin/i.test(rawUrl)) {
    return 'LinkedIn';
  }
  if (type === 'github' || /github/i.test(rawUrl)) {
    return 'GitHub';
  }
  const clean = rawUrl.replace(/^https?:\/\//i, '').replace(/\/$/, '');
  return clean.length > 24 ? 'Portfolio' : clean;
}

function isValidProfessionalTitle(title?: string | null): boolean {
  if (!title) return false;
  const t = title.trim();
  if (!t) return false;
  if (/student|undergrad|fresher|pursuing|candidate|b\.?tech|bachelor|master|degree|phd/i.test(t)) {
    return false;
  }
  return true;
}

// Template 20: Classic Two-Column (Page 1: 2 partitions [Sidebar 31%, Main 69%]; Page 2+: Single Section Full-Width)
const styles20 = StyleSheet.create({
  page: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    fontSize: 8.5,
    fontFamily: 'Helvetica',
    color: '#1e293b',
  },
  sidebar: {
    width: '31%',
    minHeight: '100%',
    backgroundColor: '#f8fafc',
    paddingHorizontal: 14,
    paddingTop: 24,
    paddingBottom: 20,
    borderRightWidth: 1,
    borderRightColor: '#e2e8f0',
  },
  main: {
    width: '69%',
    paddingHorizontal: 18,
    paddingTop: 24,
    paddingBottom: 20,
  },
  name: { fontSize: 17, fontFamily: 'Helvetica-Bold', color: '#0f172a', marginBottom: 3, lineHeight: 1.15 },
  title: { fontSize: 9, color: '#0f766e', marginBottom: 12, fontFamily: 'Helvetica-Bold', lineHeight: 1.2 },
  sidebarSection: { marginBottom: 10 },
  sidebarTitle: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: '#0f766e',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    borderBottomWidth: 1,
    borderBottomColor: '#cbd5e1',
    paddingBottom: 2,
    marginBottom: 5,
  },
  mainSection: { marginBottom: 9 },
  mainSectionTitle: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: '#0f766e',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    borderBottomWidth: 1,
    borderBottomColor: '#cbd5e1',
    paddingBottom: 2,
    marginBottom: 5,
  },
  contactItem: { fontSize: 7.5, color: '#475569', marginBottom: 2.5, lineHeight: 1.2 },
  contactLink: { color: '#0f766e', textDecoration: 'none' },
  jobRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 1.5 },
  jobTitle: { fontFamily: 'Helvetica-Bold', fontSize: 8.5, color: '#0f172a' },
  company: { fontSize: 8, color: '#0f766e', marginBottom: 2, fontFamily: 'Helvetica-Bold' },
  date: { fontSize: 7.5, color: '#64748b' },
  bullet: { flexDirection: 'row', marginTop: 1.5, paddingLeft: 4, marginBottom: 1 },
  bulletDot: { width: 6, fontSize: 7.5, color: '#0f766e' },
  bulletText: { flex: 1, fontSize: 7.8, color: '#334155', lineHeight: 1.28 },
  bulletPrefix: { fontFamily: 'Helvetica-Bold', color: '#0f172a' },
  text: { fontSize: 7.8, color: '#334155', lineHeight: 1.28 },
  projectLink: { fontSize: 7.5, color: '#0f766e', textDecoration: 'none', marginLeft: 4 },
  pageFullWidth: {
    backgroundColor: '#FFFFFF',
    fontSize: 8.5,
    fontFamily: 'Helvetica',
    color: '#1e293b',
    paddingHorizontal: 34,
    paddingTop: 24,
    paddingBottom: 20,
  },
  page2Header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    borderBottomWidth: 0.8,
    borderBottomColor: '#cbd5e1',
    paddingBottom: 5,
    marginBottom: 10,
  },
  page2HeaderName: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: '#0f172a',
    letterSpacing: 0.3,
  },
  page2HeaderPage: {
    fontSize: 7.5,
    color: '#64748b',
    fontFamily: 'Helvetica',
  },
});

function calcExperienceCost(exp: any): number {
  let cost = 26; // Job row + company row + margins
  if (exp.achievements && exp.achievements.length > 0) {
    for (const ach of exp.achievements) {
      const lines = Math.max(1, Math.ceil((ach || '').length / 62));
      cost += lines * 10 + 2.2;
    }
  } else if (exp.description) {
    const lines = Math.max(1, Math.ceil(exp.description.length / 62));
    cost += lines * 10 + 2;
  }
  return cost;
}

function calcProjectCost(proj: any): number {
  let cost = 22; // Name row + margin
  if (proj.highlights && proj.highlights.length > 0) {
    for (const h of proj.highlights) {
      const lines = Math.max(1, Math.ceil((h || '').length / 62));
      cost += lines * 10 + 2.2;
    }
  } else if (proj.description) {
    const lines = Math.max(1, Math.ceil(proj.description.length / 62));
    cost += lines * 10 + 2;
  }
  return cost;
}

export const Template20: React.FC<{ data: ResumeData }> = ({ data }) => {
  const p = data.personal_info;
  const fullName = `${p?.first_name || ''} ${p?.last_name || ''}`.trim() || 'Your Name';
  const locationStr = [p?.city, p?.country || p?.state].filter(Boolean).join(', ');

  const linkedinUrl = toHttpUrl(p?.linkedin);
  const githubUrl = toHttpUrl(p?.github);
  const websiteUrl = toHttpUrl(p?.website);

  const certifications = (data as any).certifications || [];
  const awards = (data as any).awards || [];

  // Summary / About Me
  const summaryText = p?.summary || (data as any).summary;
  const summaryCost = summaryText ? (18 + Math.max(1, Math.ceil(summaryText.length / 62)) * 10 + 7) : 0;

  // Maximum points budget for Page 1 right column to guarantee NO overflow onto Page 2
  const MAX_PAGE1_HEIGHT = 670;
  let currentMainHeight = summaryCost;

  const page1Experience: any[] = [];
  const page2Experience: any[] = [];
  let expOverflow = false;

  const exps = data.experience || [];
  if (exps.length > 0) {
    currentMainHeight += 18; // Experience Section title cost
    for (const exp of exps) {
      const cost = calcExperienceCost(exp);
      if (!expOverflow && (page1Experience.length === 0 || currentMainHeight + cost <= MAX_PAGE1_HEIGHT)) {
        page1Experience.push(exp);
        currentMainHeight += cost;
      } else {
        expOverflow = true;
        page2Experience.push(exp);
      }
    }
  }

  const page1Projects: any[] = [];
  const page2Projects: any[] = [];
  const projs = data.projects || [];

  if (projs.length > 0) {
    let projOverflow = expOverflow;
    for (const proj of projs) {
      const projCost = calcProjectCost(proj);
      const neededCost = projCost + (page1Projects.length === 0 ? 18 : 0);
      if (!projOverflow && currentMainHeight + neededCost <= MAX_PAGE1_HEIGHT) {
        page1Projects.push(proj);
        currentMainHeight += neededCost;
      } else {
        projOverflow = true;
        page2Projects.push(proj);
      }
    }
  }

  // Sidebar height budget check
  let sidebarEstHeight = 90;
  if (data.skills && data.skills.length > 0) {
    for (const s of data.skills) {
      const itemsStr = Array.isArray(s.items) ? s.items.join(', ') : (s.items || '');
      const lines = Math.max(1, Math.ceil(itemsStr.length / 32));
      sidebarEstHeight += 14 + lines * 9.5 + 3;
    }
  }
  if (data.education && data.education.length > 0) {
    sidebarEstHeight += data.education.length * 35 + 16;
  }

  const certsCost = certifications.length * 24 + (certifications.length > 0 ? 16 : 0);
  const awardsCost = awards.length * 24 + (awards.length > 0 ? 16 : 0);

  const sidebarFitsCerts = (sidebarEstHeight + certsCost <= 690);
  const sidebarFitsAwards = (sidebarEstHeight + certsCost + awardsCost <= 710);

  const sidebarCerts = sidebarFitsCerts ? certifications : [];
  const page2Certs = !sidebarFitsCerts ? certifications : [];

  const sidebarAwards = sidebarFitsAwards ? awards : [];
  const page2Awards = !sidebarFitsAwards ? awards : [];

  const hasPage2 = page2Experience.length > 0 || page2Projects.length > 0 || page2Certs.length > 0 || page2Awards.length > 0;

  const renderBullet = (bulletText: string) => {
    const colonIdx = bulletText.indexOf(': ');
    if (colonIdx > 0 && colonIdx < 35) {
      const prefix = bulletText.slice(0, colonIdx);
      const rest = bulletText.slice(colonIdx + 2);
      return (
        <Text style={styles20.bulletText}>
          <Text style={styles20.bulletPrefix}>{prefix}: </Text>
          {rest}
        </Text>
      );
    }
    return <Text style={styles20.bulletText}>{bulletText}</Text>;
  };

  return (
    <Document title={`${fullName} - Resume`} author={fullName}>
      {/* PAGE 1: Strict Two-Column Partition (Sidebar 31%, Main 69%) */}
      <Page size="A4" style={styles20.page}>
        {/* Partition 1: Left Sidebar (wrap={false} guarantees it remains on Page 1) */}
        <View style={styles20.sidebar} wrap={false}>
          <Text style={styles20.name}>{fullName}</Text>
          {isValidProfessionalTitle(p?.professional_title) && <Text style={styles20.title}>{p.professional_title}</Text>}

          <View style={styles20.sidebarSection}>
            <Text style={styles20.sidebarTitle}>Contact</Text>
            {Boolean(p?.email) && <Text style={styles20.contactItem}>{p.email}</Text>}
            {Boolean(p?.phone) && <Text style={styles20.contactItem}>{p.phone}</Text>}
            {Boolean(locationStr) && <Text style={styles20.contactItem}>{locationStr}</Text>}
            {Boolean(linkedinUrl) && (
              <Text style={styles20.contactItem}>
                <Link src={linkedinUrl!} style={styles20.contactLink}>{formatDisplayLink(p.linkedin!, 'linkedin')}</Link>
              </Text>
            )}
            {Boolean(githubUrl) && (
              <Text style={styles20.contactItem}>
                <Link src={githubUrl!} style={styles20.contactLink}>{formatDisplayLink(p.github!, 'github')}</Link>
              </Text>
            )}
            {Boolean(websiteUrl) && (
              <Text style={styles20.contactItem}>
                <Link src={websiteUrl!} style={styles20.contactLink}>{formatDisplayLink(p.website!, 'portfolio')}</Link>
              </Text>
            )}
          </View>

          {data.skills && data.skills.length > 0 && (
            <View style={styles20.sidebarSection}>
              <Text style={styles20.sidebarTitle}>Skills</Text>
              {data.skills.map((s, i) => (
                <View key={i} style={{ marginBottom: 3 }}>
                  <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 7.8, color: '#0f172a' }}>{s.category}</Text>
                  <Text style={styles20.text}>{Array.isArray(s.items) ? s.items.join(', ') : s.items}</Text>
                </View>
              ))}
            </View>
          )}

          {data.education && data.education.length > 0 && (
            <View style={styles20.sidebarSection}>
              <Text style={styles20.sidebarTitle}>Education</Text>
              {data.education.map((edu, i) => (
                <View key={i} style={{ marginBottom: 3 }}>
                  <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 7.8, color: '#0f172a' }}>{edu.degree}</Text>
                  <Text style={styles20.text}>{edu.institution}</Text>
                  {Boolean(edu.gpa) && <Text style={styles20.text}>GPA: {edu.gpa}</Text>}
                  <Text style={styles20.date}>{edu.start_date} – {edu.end_date}</Text>
                </View>
              ))}
            </View>
          )}

          {sidebarCerts.length > 0 && (
            <View style={styles20.sidebarSection}>
              <Text style={styles20.sidebarTitle}>Certifications</Text>
              {sidebarCerts.map((cert: any, i: number) => (
                <View key={i} style={{ marginBottom: 3 }}>
                  <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 7.8, color: '#0f172a' }}>{cert.name}</Text>
                  <Text style={styles20.text}>{cert.issuer} {cert.issue_date ? `(${cert.issue_date})` : ''}</Text>
                </View>
              ))}
            </View>
          )}

          {sidebarAwards.length > 0 && (
            <View style={styles20.sidebarSection}>
              <Text style={styles20.sidebarTitle}>Honors & Awards</Text>
              {sidebarAwards.map((aw: any, i: number) => (
                <View key={i} style={{ marginBottom: 3 }}>
                  <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 7.8, color: '#0f172a' }}>{aw.title}</Text>
                  <Text style={styles20.text}>{aw.organization} {aw.year ? `(${aw.year})` : ''}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Partition 2: Right Main Column (wrap={false} guarantees it remains on Page 1) */}
        <View style={styles20.main} wrap={false}>
          {Boolean(summaryText) && (
            <View style={styles20.mainSection}>
              <Text style={styles20.mainSectionTitle}>About Me</Text>
              <Text style={styles20.text}>{summaryText}</Text>
            </View>
          )}

          {page1Experience.length > 0 && (
            <View style={styles20.mainSection}>
              <Text style={styles20.mainSectionTitle}>Experience</Text>
              {page1Experience.map((exp: any, i: number) => (
                <View key={i} style={{ marginBottom: 5 }} wrap={false}>
                  <View style={styles20.jobRow}>
                    <Text style={styles20.jobTitle}>{exp.job_title}</Text>
                    <Text style={styles20.date}>{exp.start_date} – {exp.end_date || (exp.current ? 'Present' : '')}</Text>
                  </View>
                  <Text style={styles20.company}>{exp.company} {exp.location ? `| ${exp.location}` : ''}</Text>
                  {exp.achievements && exp.achievements.length > 0 ? (
                    exp.achievements.map((ach: string, j: number) => (
                      <View key={j} style={styles20.bullet}>
                        <Text style={styles20.bulletDot}>•</Text>
                        {renderBullet(ach)}
                      </View>
                    ))
                  ) : exp.description ? (
                    <Text style={styles20.text}>{exp.description}</Text>
                  ) : null}
                </View>
              ))}
            </View>
          )}

          {page1Projects.length > 0 && (
            <View style={styles20.mainSection}>
              <Text style={styles20.mainSectionTitle}>Key Projects</Text>
              {page1Projects.map((proj: any, i: number) => (
                <View key={i} style={{ marginBottom: 4 }} wrap={false}>
                  <View style={styles20.jobRow}>
                    <Text style={styles20.jobTitle}>
                      {proj.name}
                      {Boolean(toHttpUrl(proj.github_link)) && (
                        <Link src={toHttpUrl(proj.github_link)!} style={styles20.projectLink}> [Code]</Link>
                      )}
                      {Boolean(toHttpUrl(proj.demo_link)) && (
                        <Link src={toHttpUrl(proj.demo_link)!} style={styles20.projectLink}> [Demo]</Link>
                      )}
                    </Text>
                    {Boolean(proj.start_date || proj.end_date) && (
                      <Text style={styles20.date}>{proj.start_date || ''} {proj.end_date ? `– ${proj.end_date}` : ''}</Text>
                    )}
                  </View>
                  {proj.highlights && proj.highlights.length > 0 ? (
                    proj.highlights.map((h: string, j: number) => (
                      <View key={j} style={styles20.bullet}>
                        <Text style={styles20.bulletDot}>•</Text>
                        {renderBullet(h)}
                      </View>
                    ))
                  ) : proj.description ? (
                    <Text style={styles20.text}>{proj.description}</Text>
                  ) : null}
                </View>
              ))}
            </View>
          )}
        </View>
      </Page>

      {/* PAGE 2 ONWARDS: Single Section Full-Width (Single Column, No Sidebar Gap) */}
      {hasPage2 && (
        <Page size="A4" style={styles20.pageFullWidth}>
          <View style={styles20.page2Header} fixed>
            <Text style={styles20.page2HeaderName}>{fullName} — Continued</Text>
            <Text
              style={styles20.page2HeaderPage}
              render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
            />
          </View>

          {page2Experience.length > 0 && (
            <View style={styles20.mainSection}>
              <Text style={styles20.mainSectionTitle}>
                {page1Experience.length > 0 ? 'Experience (Continued)' : 'Experience'}
              </Text>
              {page2Experience.map((exp: any, i: number) => (
                <View key={i} style={{ marginBottom: 5 }} wrap={false}>
                  <View style={styles20.jobRow}>
                    <Text style={styles20.jobTitle}>{exp.job_title}</Text>
                    <Text style={styles20.date}>{exp.start_date} – {exp.end_date || (exp.current ? 'Present' : '')}</Text>
                  </View>
                  <Text style={styles20.company}>{exp.company} {exp.location ? `| ${exp.location}` : ''}</Text>
                  {exp.achievements && exp.achievements.length > 0 ? (
                    exp.achievements.map((ach: string, j: number) => (
                      <View key={j} style={styles20.bullet}>
                        <Text style={styles20.bulletDot}>•</Text>
                        {renderBullet(ach)}
                      </View>
                    ))
                  ) : exp.description ? (
                    <Text style={styles20.text}>{exp.description}</Text>
                  ) : null}
                </View>
              ))}
            </View>
          )}

          {page2Projects.length > 0 && (
            <View style={styles20.mainSection}>
              <Text style={styles20.mainSectionTitle}>
                {page1Projects.length > 0 ? 'Projects (Continued)' : 'Key Projects'}
              </Text>
              {page2Projects.map((proj: any, i: number) => (
                <View key={i} style={{ marginBottom: 4 }} wrap={false}>
                  <View style={styles20.jobRow}>
                    <Text style={styles20.jobTitle}>
                      {proj.name}
                      {Boolean(toHttpUrl(proj.github_link)) && (
                        <Link src={toHttpUrl(proj.github_link)!} style={styles20.projectLink}> [Code]</Link>
                      )}
                      {Boolean(toHttpUrl(proj.demo_link)) && (
                        <Link src={toHttpUrl(proj.demo_link)!} style={styles20.projectLink}> [Demo]</Link>
                      )}
                    </Text>
                    {Boolean(proj.start_date || proj.end_date) && (
                      <Text style={styles20.date}>{proj.start_date || ''} {proj.end_date ? `– ${proj.end_date}` : ''}</Text>
                    )}
                  </View>
                  {proj.highlights && proj.highlights.length > 0 ? (
                    proj.highlights.map((h: string, j: number) => (
                      <View key={j} style={styles20.bullet}>
                        <Text style={styles20.bulletDot}>•</Text>
                        {renderBullet(h)}
                      </View>
                    ))
                  ) : proj.description ? (
                    <Text style={styles20.text}>{proj.description}</Text>
                  ) : null}
                </View>
              ))}
            </View>
          )}

          {page2Certs.length > 0 && (
            <View style={styles20.mainSection}>
              <Text style={styles20.mainSectionTitle}>Certifications</Text>
              {page2Certs.map((cert: any, i: number) => (
                <View key={i} style={{ marginBottom: 3 }} wrap={false}>
                  <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 8.5, color: '#0f172a' }}>{cert.name}</Text>
                  <Text style={styles20.text}>{cert.issuer} {cert.issue_date ? `(${cert.issue_date})` : ''}</Text>
                </View>
              ))}
            </View>
          )}

          {page2Awards.length > 0 && (
            <View style={styles20.mainSection}>
              <Text style={styles20.mainSectionTitle}>Honors & Awards</Text>
              {page2Awards.map((aw: any, i: number) => (
                <View key={i} style={{ marginBottom: 3 }} wrap={false}>
                  <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 8.5, color: '#0f172a' }}>{aw.title}</Text>
                  <Text style={styles20.text}>{aw.organization} {aw.year ? `(${aw.year})` : ''}</Text>
                </View>
              ))}
            </View>
          )}
        </Page>
      )}
    </Document>
  );
};
export default Template20;

