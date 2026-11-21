import React from 'react';
import { Document, Page, Text, View, StyleSheet, Link } from '@react-pdf/renderer';
import { ResumeData } from '@/lib/schemas/resume';

function toHttpUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/^linkedin(\s*profile)?$/i.test(trimmed)) {
    return 'https://www.linkedin.com/';
  }
  if (/^github(\s*profile)?$/i.test(trimmed)) {
    return 'https://github.com/';
  }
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

// Template 15: Academic CV (Premium Serif, balanced margins, slate charcoal)
const styles15 = StyleSheet.create({
  page: { paddingHorizontal: 34, paddingTop: 22, paddingBottom: 20, fontSize: 8.5, fontFamily: 'Times-Roman', color: '#1e293b', lineHeight: 1.25 },
  header: { textAlign: 'center', marginBottom: 4, borderBottomWidth: 1, borderBottomColor: '#cbd5e1', paddingBottom: 4 },
  name: { fontSize: 18, fontFamily: 'Times-Bold', color: '#0f172a', marginBottom: 2.5, lineHeight: 1.15 },
  title: { fontSize: 9, fontFamily: 'Times-Bold', color: '#334155', marginBottom: 2.5, lineHeight: 1.15 },
  contactRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap', fontSize: 8, color: '#475569', lineHeight: 1.2 },
  contactItem: { marginHorizontal: 3 },
  contactLink: { color: '#0f172a', textDecoration: 'none' },
  section: { marginTop: 4, marginBottom: 1 },
  sectionTitle: { fontSize: 9, fontFamily: 'Times-Bold', color: '#0f172a', borderBottomWidth: 0.8, borderBottomColor: '#cbd5e1', paddingBottom: 1.5, marginBottom: 2.5, textTransform: 'uppercase' },
  itemBlock: { marginBottom: 3 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 0.5 },
  bold: { fontFamily: 'Times-Bold', color: '#0f172a' },
  italic: { fontFamily: 'Times-Italic', color: '#334155' },
  date: { fontSize: 7.5, color: '#64748b', fontFamily: 'Times-Roman' },
  text: { fontSize: 8, color: '#334155', lineHeight: 1.25 },
  bullet: { flexDirection: 'row', marginTop: 1, paddingLeft: 5, marginBottom: 1 },
  bulletDot: { width: 6, fontSize: 7.5, color: '#475569' },
  bulletText: { flex: 1, fontSize: 8, color: '#334155', lineHeight: 1.25 },
  bulletPrefix: { fontFamily: 'Times-Bold', color: '#0f172a' },
  skillRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 1.5, fontSize: 8, lineHeight: 1.2 },
  skillCategory: { fontFamily: 'Times-Bold', color: '#0f172a', marginRight: 4 },
  projectLink: { fontSize: 7.5, color: '#1e3a8a', textDecoration: 'none', fontFamily: 'Times-Roman', marginLeft: 3 },
});

export const Template15: React.FC<{ data: ResumeData }> = ({ data }) => {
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
        <Text style={styles15.bulletText}>
          <Text style={styles15.bulletPrefix}>{prefix}: </Text>
          {rest}
        </Text>
      );
    }
    return <Text style={styles15.bulletText}>{bulletText}</Text>;
  };

  return (
    <Document title={`${fullName} - Curriculum Vitae`} author={fullName}>
      <Page size="A4" style={styles15.page}>
        <View style={styles15.header}>
          <Text style={styles15.name}>{fullName}</Text>
          {isValidProfessionalTitle(p?.professional_title) && <Text style={styles15.title}>{p.professional_title}</Text>}
          <View style={styles15.contactRow}>
            {p?.email && <Text style={styles15.contactItem}>{p.email}</Text>}
            {p?.phone && <Text style={styles15.contactItem}>•   {p.phone}</Text>}
            {locationStr && <Text style={styles15.contactItem}>•   {locationStr}</Text>}
            {linkedinUrl && (
              <Text style={styles15.contactItem}>
                •   <Link src={linkedinUrl} style={styles15.contactLink}>{formatDisplayLink(p.linkedin!)}</Link>
              </Text>
            )}
            {githubUrl && (
              <Text style={styles15.contactItem}>
                •   <Link src={githubUrl} style={styles15.contactLink}>{formatDisplayLink(p.github!)}</Link>
              </Text>
            )}
            {websiteUrl && (
              <Text style={styles15.contactItem}>
                •   <Link src={websiteUrl} style={styles15.contactLink}>{formatDisplayLink(p.website!)}</Link>
              </Text>
            )}
          </View>
        </View>

        {(p?.summary || (data as any).summary) && (data.experience?.length || (data.projects?.length ?? 0) < 3) && (
          <View style={styles15.section}>
            <Text style={styles15.sectionTitle}>Curriculum Summary</Text>
            <Text style={styles15.text}>{p?.summary || (data as any).summary}</Text>
          </View>
        )}

        {/* Education First for Academic CV */}
        {data.education && data.education.length > 0 && (
          <View style={styles15.section}>
            <Text style={styles15.sectionTitle}>Education</Text>
            {data.education.map((edu, i) => (
              <View key={i} style={styles15.itemBlock} wrap={false}>
                <View style={styles15.row}>
                  <Text style={styles15.bold}>{edu.degree}</Text>
                  <Text style={styles15.date}>{edu.start_date} – {edu.end_date}</Text>
                </View>
                <View style={styles15.row}>
                  <Text style={styles15.italic}>{edu.institution}</Text>
                  {edu.location ? <Text style={styles15.italic}>{edu.location}</Text> : null}
                </View>
                {(edu.gpa || (edu.relevant_coursework && edu.relevant_coursework.length > 0)) && (
                  <Text style={styles15.text}>
                    {[
                      edu.gpa ? `GPA / Academic Standing: ${edu.gpa}` : null,
                      edu.relevant_coursework?.length ? `Focus: ${edu.relevant_coursework.join(', ')}` : null,
                    ].filter(Boolean).join(' • ')}
                  </Text>
                )}
              </View>
            ))}
          </View>
        )}

        {data.experience && data.experience.length > 0 && (
          <View style={styles15.section}>
            <Text style={styles15.sectionTitle}>Academic & Professional Experience</Text>
            {data.experience.map((exp, i) => (
              <View key={i} style={styles15.itemBlock} wrap={false}>
                <View style={styles15.row}>
                  <Text style={styles15.bold}>{exp.job_title}</Text>
                  <Text style={styles15.date}>{exp.start_date} – {exp.end_date || (exp.current ? 'Present' : '')}</Text>
                </View>
                <View style={styles15.row}>
                  <Text style={styles15.italic}>{exp.company}</Text>
                  {exp.location ? <Text style={styles15.italic}>{exp.location}</Text> : null}
                </View>
                {exp.achievements && exp.achievements.length > 0 ? (
                  exp.achievements.map((ach, j) => (
                    <View key={j} style={styles15.bullet}>
                      <Text style={styles15.bulletDot}>•</Text>
                      {renderBullet(ach)}
                    </View>
                  ))
                ) : exp.description ? (
                  <Text style={styles15.text}>{exp.description}</Text>
                ) : null}
              </View>
            ))}
          </View>
        )}

        {data.skills && data.skills.length > 0 && (
          <View style={styles15.section}>
            <Text style={styles15.sectionTitle}>Technical & Research Competencies</Text>
            {data.skills.map((s, i) => (
              <View key={i} style={styles15.skillRow}>
                <Text style={styles15.skillCategory}>{s.category}: </Text>
                <Text style={[styles15.text, { flex: 1 }]}>{Array.isArray(s.items) ? s.items.join(', ') : s.items}</Text>
              </View>
            ))}
          </View>
        )}

        {data.projects && data.projects.length > 0 && (
          <View style={styles15.section}>
            <Text style={styles15.sectionTitle}>Selected Research & Systems</Text>
            {data.projects.map((proj, i) => (
              <View key={i} style={styles15.itemBlock} wrap={false}>
                <View style={styles15.row}>
                  <Text style={styles15.bold}>
                    {proj.name}
                    {toHttpUrl(proj.github_link) && (
                      <Link src={toHttpUrl(proj.github_link)!} style={styles15.projectLink}>[Code]</Link>
                    )}
                    {toHttpUrl(proj.demo_link) && (
                      <Link src={toHttpUrl(proj.demo_link)!} style={styles15.projectLink}>[Publication / Demo]</Link>
                    )}
                  </Text>
                  {(proj.start_date || proj.end_date) && (
                    <Text style={styles15.date}>{proj.start_date || ''} {proj.end_date ? `– ${proj.end_date}` : ''}</Text>
                  )}
                </View>
                {proj.highlights && proj.highlights.length > 0 ? (
                  proj.highlights.map((h, j) => (
                    <View key={j} style={styles15.bullet}>
                      <Text style={styles15.bulletDot}>•</Text>
                      {renderBullet(h)}
                    </View>
                  ))
                ) : proj.description ? (
                  <Text style={styles15.text}>{proj.description}</Text>
                ) : null}
              </View>
            ))}
          </View>
        )}

        {/* Certifications */}
        {certifications.length > 0 && (
          <View style={styles15.section}>
            <Text style={styles15.sectionTitle}>Certifications & Verified Credentials</Text>
            {certifications.map((cert: any, i: number) => (
              <View key={i} style={styles15.skillRow} wrap={false}>
                <Text style={styles15.skillCategory}>{cert.name}</Text>
                <Text style={[styles15.text, { flex: 1 }]}>
                  — {cert.issuer || ''} {cert.issue_date ? `(${cert.issue_date})` : ''}
                  {cert.verification_url && (
                    <Link src={toHttpUrl(cert.verification_url)!} style={styles15.projectLink}>[Verify]</Link>
                  )}
                </Text>
              </View>
            ))}
          </View>
        )}

        {awards.length > 0 && (
          <View style={styles15.section} wrap={false}>
            <Text style={styles15.sectionTitle}>Honors & Awards</Text>
            {awards.map((aw: any, i: number) => (
              <View key={i} style={[styles15.row, { marginBottom: 1 }]} wrap={false}>
                <Text style={styles15.text}><Text style={styles15.bold}>{aw.title}</Text>, {aw.organization}</Text>
                <Text style={styles15.date}>{aw.year}</Text>
              </View>
            ))}
          </View>
        )}
      </Page>
    </Document>
  );
};
export default Template15;
