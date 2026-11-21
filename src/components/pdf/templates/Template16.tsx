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

// Template 16: Rezi-Standard ATS Optimized (Pure single-column, clear visual hierarchy)
const styles16 = StyleSheet.create({
  page: { paddingHorizontal: 34, paddingTop: 22, paddingBottom: 20, fontSize: 8.5, fontFamily: 'Helvetica', color: '#111827', lineHeight: 1.25 },
  header: { textAlign: 'center', marginBottom: 4, borderBottomWidth: 1, borderBottomColor: '#111827', paddingBottom: 4 },
  name: { fontSize: 18, fontFamily: 'Helvetica-Bold', textTransform: 'uppercase', color: '#111827', marginBottom: 2.5, lineHeight: 1.15 },
  title: { fontSize: 9, fontFamily: 'Helvetica-Bold', color: '#374151', marginBottom: 2.5, lineHeight: 1.15 },
  contactRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap', fontSize: 8, color: '#374151', lineHeight: 1.2 },
  contactItem: { marginHorizontal: 3 },
  contactLink: { color: '#111827', textDecoration: 'none' },
  section: { marginTop: 4, marginBottom: 1 },
  sectionTitle: { fontSize: 8.5, fontFamily: 'Helvetica-Bold', textTransform: 'uppercase', color: '#111827', borderBottomWidth: 0.8, borderBottomColor: '#d1d5db', paddingBottom: 1.5, marginBottom: 2.5 },
  itemBlock: { marginBottom: 3 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 0.5 },
  jobTitle: { fontFamily: 'Helvetica-Bold', fontSize: 8.5, color: '#111827' },
  company: { fontFamily: 'Helvetica-Bold', fontSize: 8, color: '#374151' },
  location: { fontFamily: 'Helvetica-Oblique', fontSize: 7.5, color: '#4b5563' },
  date: { fontSize: 7.5, color: '#4b5563', fontFamily: 'Helvetica' },
  bullet: { flexDirection: 'row', marginTop: 1, paddingLeft: 5, marginBottom: 1 },
  bulletDot: { width: 6, fontSize: 7.5, color: '#111827' },
  bulletText: { flex: 1, fontSize: 8, color: '#1f2937', lineHeight: 1.25 },
  bulletPrefix: { fontFamily: 'Helvetica-Bold', color: '#111827' },
  text: { fontSize: 8, color: '#1f2937', lineHeight: 1.25 },
  skillRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 1.5, fontSize: 8, lineHeight: 1.2 },
  skillCategory: { fontFamily: 'Helvetica-Bold', color: '#111827', marginRight: 4 },
  projectLink: { fontSize: 7.5, color: '#2563eb', textDecoration: 'none', fontFamily: 'Helvetica', marginLeft: 3 },
});

export const Template16: React.FC<{ data: ResumeData }> = ({ data }) => {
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
        <Text style={styles16.bulletText}>
          <Text style={styles16.bulletPrefix}>{prefix}: </Text>
          {rest}
        </Text>
      );
    }
    return <Text style={styles16.bulletText}>{bulletText}</Text>;
  };

  return (
    <Document title={`${fullName} - Resume`} author={fullName}>
      <Page size="A4" style={styles16.page}>
        {/* Header */}
        <View style={styles16.header}>
          <Text style={styles16.name}>{fullName}</Text>
          {isValidProfessionalTitle(p?.professional_title) && <Text style={styles16.title}>{p.professional_title}</Text>}
          <View style={styles16.contactRow}>
            {p?.email && <Text style={styles16.contactItem}>{p.email}</Text>}
            {p?.phone && <Text style={styles16.contactItem}>|   {p.phone}</Text>}
            {locationStr && <Text style={styles16.contactItem}>|   {locationStr}</Text>}
            {linkedinUrl && (
              <Text style={styles16.contactItem}>
                |   <Link src={linkedinUrl} style={styles16.contactLink}>{formatDisplayLink(p.linkedin!)}</Link>
              </Text>
            )}
            {githubUrl && (
              <Text style={styles16.contactItem}>
                |   <Link src={githubUrl} style={styles16.contactLink}>{formatDisplayLink(p.github!)}</Link>
              </Text>
            )}
            {websiteUrl && (
              <Text style={styles16.contactItem}>
                |   <Link src={websiteUrl} style={styles16.contactLink}>{formatDisplayLink(p.website!)}</Link>
              </Text>
            )}
          </View>
        </View>

        {/* Professional Summary (Omitted for early-career profiles with 3+ projects to guarantee strict 1-page fit) */}
        {(p?.summary || (data as any).summary) && (data.experience?.length || (data.projects?.length ?? 0) < 3) && (
          <View style={styles16.section}>
            <Text style={styles16.sectionTitle}>Professional Summary</Text>
            <Text style={styles16.text}>{p?.summary || (data as any).summary}</Text>
          </View>
        )}

        {/* Work Experience */}
        {data.experience && data.experience.length > 0 && (
          <View style={styles16.section}>
            <Text style={styles16.sectionTitle}>Work Experience</Text>
            {data.experience.map((exp, i) => (
              <View key={i} style={styles16.itemBlock} wrap={false}>
                <View style={styles16.row}>
                  <Text style={styles16.jobTitle}>{exp.job_title}</Text>
                  <Text style={styles16.date}>{exp.start_date} – {exp.end_date || (exp.current ? 'Present' : '')}</Text>
                </View>
                <View style={styles16.row}>
                  <Text style={styles16.company}>{exp.company}</Text>
                  {exp.location ? <Text style={styles16.location}>{exp.location}</Text> : null}
                </View>
                {exp.achievements && exp.achievements.length > 0 ? (
                  exp.achievements.map((ach, j) => (
                    <View key={j} style={styles16.bullet}>
                      <Text style={styles16.bulletDot}>•</Text>
                      {renderBullet(ach)}
                    </View>
                  ))
                ) : exp.description ? (
                  <Text style={styles16.text}>{exp.description}</Text>
                ) : null}
              </View>
            ))}
          </View>
        )}

        {/* Education */}
        {data.education && data.education.length > 0 && (
          <View style={styles16.section}>
            <Text style={styles16.sectionTitle}>Education</Text>
            {data.education.map((edu, i) => (
              <View key={i} style={styles16.itemBlock} wrap={false}>
                <View style={styles16.row}>
                  <Text style={styles16.jobTitle}>{edu.degree}</Text>
                  <Text style={styles16.date}>{edu.start_date} – {edu.end_date}</Text>
                </View>
                <View style={styles16.row}>
                  <Text style={styles16.company}>{edu.institution}</Text>
                  {edu.location ? <Text style={styles16.location}>{edu.location}</Text> : null}
                </View>
                {(edu.gpa || (edu.relevant_coursework && edu.relevant_coursework.length > 0)) && (
                  <Text style={styles16.text}>
                    {[
                      edu.gpa ? `GPA/Score: ${edu.gpa}` : null,
                      edu.relevant_coursework?.length ? `Coursework: ${edu.relevant_coursework.join(', ')}` : null,
                    ].filter(Boolean).join(' • ')}
                  </Text>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Technical Skills */}
        {data.skills && data.skills.length > 0 && (
          <View style={styles16.section}>
            <Text style={styles16.sectionTitle}>Skills & Competencies</Text>
            {data.skills.map((s, i) => (
              <View key={i} style={styles16.skillRow}>
                <Text style={styles16.skillCategory}>{s.category}: </Text>
                <Text style={{ flex: 1, color: '#374151' }}>{Array.isArray(s.items) ? s.items.join(', ') : s.items}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Key Projects */}
        {data.projects && data.projects.length > 0 && (
          <View style={styles16.section}>
            <Text style={styles16.sectionTitle}>Key Projects</Text>
            {data.projects.map((proj, i) => (
              <View key={i} style={styles16.itemBlock} wrap={false}>
                <View style={styles16.row}>
                  <Text style={styles16.jobTitle}>
                    {proj.name}
                    {toHttpUrl(proj.github_link) && (
                      <Link src={toHttpUrl(proj.github_link)!} style={styles16.projectLink}>[Code]</Link>
                    )}
                    {toHttpUrl(proj.demo_link) && (
                      <Link src={toHttpUrl(proj.demo_link)!} style={styles16.projectLink}>[Live Demo]</Link>
                    )}
                  </Text>
                  {(proj.start_date || proj.end_date) && (
                    <Text style={styles16.date}>{proj.start_date || ''} {proj.end_date ? `– ${proj.end_date}` : ''}</Text>
                  )}
                </View>
                {proj.highlights && proj.highlights.length > 0 ? (
                  proj.highlights.map((h, j) => (
                    <View key={j} style={styles16.bullet}>
                      <Text style={styles16.bulletDot}>•</Text>
                      {renderBullet(h)}
                    </View>
                  ))
                ) : proj.description ? (
                  <Text style={styles16.text}>{proj.description}</Text>
                ) : null}
              </View>
            ))}
          </View>
        )}

        {/* Certifications */}
        {certifications.length > 0 && (
          <View style={styles16.section}>
            <Text style={styles16.sectionTitle}>Certifications & Credentials</Text>
            {certifications.map((cert: any, i: number) => (
              <View key={i} style={styles16.skillRow} wrap={false}>
                <Text style={styles16.skillCategory}>{cert.name}</Text>
                <Text style={{ flex: 1, color: '#374151' }}>
                  — {cert.issuer || ''} {cert.issue_date ? `(${cert.issue_date})` : ''}
                  {cert.verification_url && (
                    <Link src={toHttpUrl(cert.verification_url)!} style={styles16.projectLink}>[Verify]</Link>
                  )}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Awards */}
        {awards.length > 0 && (
          <View style={styles16.section} wrap={false}>
            <Text style={styles16.sectionTitle}>Honors & Awards</Text>
            {awards.map((aw: any, i: number) => (
              <View key={i} style={styles16.skillRow}>
                <Text style={styles16.skillCategory}>{aw.title}: </Text>
                <Text style={{ flex: 1, color: '#374151' }}>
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
export default Template16;
