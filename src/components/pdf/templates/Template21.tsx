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

// Template 21: Analyst Professional (Consulting standard, McKinsey/Bain clean structure, crisp dividers)
const styles21 = StyleSheet.create({
  page: { paddingHorizontal: 34, paddingTop: 24, paddingBottom: 22, fontSize: 8.5, fontFamily: 'Helvetica', color: '#111827', lineHeight: 1.25 },
  header: { marginBottom: 6, borderBottomWidth: 1.2, borderBottomColor: '#1e293b', paddingBottom: 6 },
  name: { fontSize: 18, fontFamily: 'Helvetica-Bold', color: '#0f172a', marginBottom: 3, lineHeight: 1.15 },
  title: { fontSize: 9, color: '#334155', marginBottom: 3, fontFamily: 'Helvetica-Bold', lineHeight: 1.15 },
  contactRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', fontSize: 8, color: '#64748b', lineHeight: 1.2 },
  contactItem: { marginHorizontal: 2.5 },
  contactLink: { color: '#0f172a', textDecoration: 'none' },
  section: { marginTop: 4, marginBottom: 1 },
  sectionTitle: { fontSize: 8.5, fontFamily: 'Helvetica-Bold', color: '#0f172a', textTransform: 'uppercase', borderBottomWidth: 0.8, borderBottomColor: '#cbd5e1', paddingBottom: 1.5, marginBottom: 2.5 },
  itemBlock: { marginBottom: 3 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 0.5 },
  jobTitle: { fontFamily: 'Helvetica-Bold', fontSize: 8.5, color: '#0f172a' },
  company: { fontSize: 8, color: '#334155', fontFamily: 'Helvetica-Bold' },
  location: { fontFamily: 'Helvetica-Oblique', fontSize: 7.5, color: '#64748b' },
  date: { fontSize: 7.5, color: '#64748b', fontFamily: 'Helvetica' },
  bullet: { flexDirection: 'row', marginTop: 1, paddingLeft: 5, marginBottom: 1 },
  bulletDot: { width: 6, fontSize: 7.5, color: '#334155' },
  bulletText: { flex: 1, fontSize: 8, color: '#334155', lineHeight: 1.25 },
  bulletPrefix: { fontFamily: 'Helvetica-Bold', color: '#0f172a' },
  text: { fontSize: 8, color: '#334155', lineHeight: 1.25 },
  skillRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 1.5, fontSize: 8, lineHeight: 1.2 },
  skillCategory: { fontFamily: 'Helvetica-Bold', color: '#0f172a', marginRight: 4 },
  projectLink: { fontSize: 7.5, color: '#1e3a8a', textDecoration: 'none', fontFamily: 'Helvetica', marginLeft: 3 },
});

export const Template21: React.FC<{ data: ResumeData }> = ({ data }) => {
  const p = data.personal_info;
  const fullName = `${p?.first_name || ''} ${p?.last_name || ''}`.trim() || 'Your Name';
  const locationStr = [p?.city, p?.state || p?.country].filter(Boolean).join(', ');

  const linkedinUrl = toHttpUrl(p?.linkedin);
  const githubUrl = toHttpUrl(p?.github);
  const websiteUrl = toHttpUrl(p?.website);

  const certifications = (data as any).certifications || [];
  const awards = (data as any).awards || [];

  const renderBullet = (bulletText: string) => {
    const colonIdx = bulletText.indexOf(': ');
    if (colonIdx > 0 && colonIdx < 35) {
      const prefix = bulletText.slice(0, colonIdx);
      const rest = bulletText.slice(colonIdx + 2);
      return (
        <Text style={styles21.bulletText}>
          <Text style={styles21.bulletPrefix}>{prefix}: </Text>
          {rest}
        </Text>
      );
    }
    return <Text style={styles21.bulletText}>{bulletText}</Text>;
  };

  return (
    <Document title={`${fullName} - Resume`} author={fullName}>
      <Page size="A4" style={styles21.page}>
        <View style={styles21.header}>
          <Text style={styles21.name}>{fullName}</Text>
          {isValidProfessionalTitle(p?.professional_title) && <Text style={styles21.title}>{p.professional_title}</Text>}
          <View style={styles21.contactRow}>
            {p?.email && <Text style={styles21.contactItem}>{p.email}</Text>}
            {p?.phone && <Text style={styles21.contactItem}>|   {p.phone}</Text>}
            {locationStr && <Text style={styles21.contactItem}>|   {locationStr}</Text>}
            {linkedinUrl && (
              <Text style={styles21.contactItem}>
                |   <Link src={linkedinUrl} style={styles21.contactLink}>{formatDisplayLink(p.linkedin!, 'linkedin')}</Link>
              </Text>
            )}
            {githubUrl && (
              <Text style={styles21.contactItem}>
                |   <Link src={githubUrl} style={styles21.contactLink}>{formatDisplayLink(p.github!, 'github')}</Link>
              </Text>
            )}
            {websiteUrl && (
              <Text style={styles21.contactItem}>
                |   <Link src={websiteUrl} style={styles21.contactLink}>{formatDisplayLink(p.website!, 'portfolio')}</Link>
              </Text>
            )}
          </View>
        </View>

        {(p?.summary || (data as any).summary) && ((data.experience && data.experience.length > 0) || !data.projects || data.projects.length < 3) && (
          <View style={styles21.section}>
            <Text style={styles21.sectionTitle}>Executive Profile</Text>
            <Text style={styles21.text}>{p?.summary || (data as any).summary}</Text>
          </View>
        )}

        {data.experience && data.experience.length > 0 && (
          <View style={styles21.section}>
            <Text style={styles21.sectionTitle}>Experience & Impact</Text>
            {data.experience.map((exp, i) => (
              <View key={i} style={styles21.itemBlock} wrap={false}>
                <View style={styles21.row}>
                  <Text style={styles21.jobTitle}>{exp.job_title}</Text>
                  <Text style={styles21.date}>{exp.start_date} – {exp.end_date || (exp.current ? 'Present' : '')}</Text>
                </View>
                <View style={styles21.row}>
                  <Text style={styles21.company}>{exp.company}</Text>
                  {exp.location ? <Text style={styles21.location}>{exp.location}</Text> : null}
                </View>
                {exp.achievements && exp.achievements.length > 0 ? (
                  exp.achievements.map((ach, j) => (
                    <View key={j} style={styles21.bullet}>
                      <Text style={styles21.bulletDot}>•</Text>
                      {renderBullet(ach)}
                    </View>
                  ))
                ) : exp.description ? (
                  <Text style={styles21.text}>{exp.description}</Text>
                ) : null}
              </View>
            ))}
          </View>
        )}

        {data.education && data.education.length > 0 && (
          <View style={styles21.section}>
            <Text style={styles21.sectionTitle}>Education</Text>
            {data.education.map((edu, i) => (
              <View key={i} style={styles21.itemBlock} wrap={false}>
                <View style={styles21.row}>
                  <Text style={styles21.jobTitle}>{edu.degree}</Text>
                  <Text style={styles21.date}>{edu.start_date} – {edu.end_date}</Text>
                </View>
                <View style={styles21.row}>
                  <Text style={styles21.company}>{edu.institution}</Text>
                  {edu.location ? <Text style={styles21.location}>{edu.location}</Text> : null}
                </View>
                {(edu.gpa || (edu.relevant_coursework && edu.relevant_coursework.length > 0)) && (
                  <Text style={styles21.text}>
                    {[
                      edu.gpa ? `Grade / Honors: ${edu.gpa}` : null,
                      edu.relevant_coursework?.length ? `Focus: ${edu.relevant_coursework.join(', ')}` : null,
                    ].filter(Boolean).join(' • ')}
                  </Text>
                )}
              </View>
            ))}
          </View>
        )}

        {data.skills && data.skills.length > 0 && (
          <View style={styles21.section}>
            <Text style={styles21.sectionTitle}>Core Competencies</Text>
            {data.skills.map((s, i) => (
              <View key={i} style={styles21.skillRow}>
                <Text style={styles21.skillCategory}>{s.category}: </Text>
                <Text style={{ flex: 1, color: '#334155' }}>{Array.isArray(s.items) ? s.items.join(', ') : s.items}</Text>
              </View>
            ))}
          </View>
        )}

        {data.projects && data.projects.length > 0 && (
          <View style={styles21.section}>
            <Text style={styles21.sectionTitle}>Key Projects</Text>
            {data.projects.map((proj, i) => (
              <View key={i} style={styles21.itemBlock} wrap={false}>
                <View style={styles21.row}>
                  <Text style={styles21.jobTitle}>
                    {proj.name}
                    {toHttpUrl(proj.github_link) && (
                      <Link src={toHttpUrl(proj.github_link)!} style={styles21.projectLink}>[Code]</Link>
                    )}
                    {toHttpUrl(proj.demo_link) && (
                      <Link src={toHttpUrl(proj.demo_link)!} style={styles21.projectLink}>[Live Demo]</Link>
                    )}
                  </Text>
                  {(proj.start_date || proj.end_date) && (
                    <Text style={styles21.date}>{proj.start_date || ''} {proj.end_date ? `– ${proj.end_date}` : ''}</Text>
                  )}
                </View>
                {proj.highlights && proj.highlights.length > 0 ? (
                  proj.highlights.map((h, j) => (
                    <View key={j} style={styles21.bullet}>
                      <Text style={styles21.bulletDot}>•</Text>
                      {renderBullet(h)}
                    </View>
                  ))
                ) : proj.description ? (
                  <Text style={styles21.text}>{proj.description}</Text>
                ) : null}
              </View>
            ))}
          </View>
        )}

        {/* Certifications */}
        {certifications.length > 0 && (
          <View style={styles21.section}>
            <Text style={styles21.sectionTitle}>Certifications & Credentials</Text>
            {certifications.map((cert: any, i: number) => (
              <View key={i} style={styles21.skillRow} wrap={false}>
                <Text style={styles21.skillCategory}>{cert.name}</Text>
                <Text style={{ flex: 1, color: '#334155' }}>
                  — {cert.issuer || ''} {cert.issue_date ? `(${cert.issue_date})` : ''}
                  {cert.verification_url && (
                    <Link src={toHttpUrl(cert.verification_url)!} style={styles21.projectLink}>[Verify]</Link>
                  )}
                </Text>
              </View>
            ))}
          </View>
        )}

        {awards.length > 0 && (
          <View style={styles21.section} wrap={false}>
            <Text style={styles21.sectionTitle}>Honors & Awards</Text>
            {awards.map((aw: any, i: number) => (
              <View key={i} style={styles21.skillRow} wrap={false}>
                <Text style={styles21.skillCategory}>{aw.title}: </Text>
                <Text style={{ flex: 1, color: '#334155' }}>
                  {aw.organization} {aw.year ? `(${aw.year})` : ''}
                </Text>
              </View>
            ))}
          </View>
        )}
      </Page>
    </Document>
  );
};
export default Template21;
