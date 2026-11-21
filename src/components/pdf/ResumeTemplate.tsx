import React from 'react';
import { Document, Page, Text, View, StyleSheet, Link } from '@react-pdf/renderer';
import { ResumeData } from '@/lib/schemas/resume';

// Helper: Ensure URL is valid and prefixed with https://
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

// Helper: Format clean anchor display text (shows "LinkedIn", "GitHub", "Portfolio")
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

// Helper: Disallow student/undergraduate degree labels as professional title
function isValidProfessionalTitle(title?: string | null): boolean {
  if (!title) return false;
  const t = title.trim();
  if (!t) return false;
  if (/student|undergrad|fresher|pursuing|candidate|b\.?tech|bachelor|master|degree|phd/i.test(t)) {
    return false;
  }
  return true;
}

// Template 1: Professional Classic (Clean, ATS-friendly corporate standard)
const styles = StyleSheet.create({
  page: {
    paddingTop: 22,
    paddingBottom: 20,
    paddingHorizontal: 34,
    fontSize: 8.5,
    fontFamily: 'Helvetica',
    color: '#1a202c',
    lineHeight: 1.25,
  },
  header: {
    textAlign: 'center',
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#cbd5e1',
    paddingBottom: 4,
  },
  fullName: {
    fontSize: 18,
    fontFamily: 'Helvetica-Bold',
    color: '#0f172a',
    marginBottom: 2.5,
    lineHeight: 1.15,
  },
  professionalTitle: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: '#0f766e',
    marginBottom: 2.5,
    lineHeight: 1.15,
  },
  contactRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    fontSize: 8,
    color: '#475569',
    lineHeight: 1.2,
  },
  contactItem: {
    marginHorizontal: 3,
  },
  contactLink: {
    color: '#0f766e',
    textDecoration: 'none',
  },
  section: {
    marginTop: 4,
    marginBottom: 1,
  },
  sectionTitle: {
    fontSize: 8.5,
    fontFamily: 'Helvetica-Bold',
    color: '#0f2942',
    borderBottomWidth: 0.8,
    borderBottomColor: '#cbd5e1',
    paddingBottom: 1.5,
    marginBottom: 2.5,
    textTransform: 'uppercase',
  },
  itemBlock: {
    marginBottom: 3,
  },
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 0.5,
  },
  itemTitle: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 8.5,
    color: '#0f172a',
  },
  itemCompany: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 8,
    color: '#0f766e',
  },
  itemSubtitle: {
    fontFamily: 'Helvetica-Oblique',
    fontSize: 7.5,
    color: '#64748b',
  },
  dateRange: {
    fontSize: 7.5,
    color: '#64748b',
    fontFamily: 'Helvetica',
  },
  bulletList: {
    marginTop: 1,
    paddingLeft: 5,
  },
  bulletItem: {
    flexDirection: 'row',
    marginBottom: 1,
  },
  bulletDot: {
    width: 6,
    fontSize: 7.5,
    color: '#475569',
  },
  bulletContent: {
    flex: 1,
    fontSize: 8,
    color: '#334155',
    lineHeight: 1.25,
  },
  bulletPrefix: {
    fontFamily: 'Helvetica-Bold',
    color: '#0f172a',
  },
  skillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 1.5,
    fontSize: 8,
    lineHeight: 1.2,
  },
  skillCategory: {
    fontFamily: 'Helvetica-Bold',
    color: '#1e293b',
    marginRight: 4,
  },
  skillItems: {
    flex: 1,
    color: '#334155',
  },
  projectLink: {
    fontSize: 7.5,
    color: '#0f766e',
    textDecoration: 'none',
    fontFamily: 'Helvetica',
    marginLeft: 3,
  },
  summaryText: {
    fontSize: 8,
    color: '#334155',
    lineHeight: 1.25,
  },
});

interface ResumeTemplateProps {
  data: ResumeData;
}

export const ResumeTemplate: React.FC<ResumeTemplateProps> = ({ data }) => {
  const {
    personal_info,
    summary,
    experience = [],
    education = [],
    skills = [],
    projects = [],
    certifications = [],
    awards = [],
  } = data as any;

  const fullName = `${personal_info?.first_name || ''} ${personal_info?.last_name || ''}`.trim() || 'Your Name';
  const locationStr = [personal_info?.city, personal_info?.state || personal_info?.country].filter(Boolean).join(', ');

  const linkedinUrl = toHttpUrl(personal_info?.linkedin);
  const githubUrl = toHttpUrl(personal_info?.github);
  const websiteUrl = toHttpUrl(personal_info?.website);

  // Helper to split "Project Name: Details" into bold prefix and body
  const renderBullet = (bulletText: string) => {
    const colonIdx = bulletText.indexOf(': ');
    if (colonIdx > 0 && colonIdx < 35) {
      const prefix = bulletText.slice(0, colonIdx);
      const rest = bulletText.slice(colonIdx + 2);
      return (
        <Text style={styles.bulletContent}>
          <Text style={styles.bulletPrefix}>{prefix}: </Text>
          {rest}
        </Text>
      );
    }
    return <Text style={styles.bulletContent}>{bulletText}</Text>;
  };

  return (
    <Document title={`${fullName} - Resume`} author={fullName}>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.fullName}>{fullName}</Text>
          {isValidProfessionalTitle(personal_info?.professional_title) && (
            <Text style={styles.professionalTitle}>{personal_info.professional_title}</Text>
          )}
          <View style={styles.contactRow}>
            {personal_info?.email && (
              <Text style={styles.contactItem}>{personal_info.email}</Text>
            )}
            {personal_info?.phone && (
              <Text style={styles.contactItem}>•   {personal_info.phone}</Text>
            )}
            {locationStr && (
              <Text style={styles.contactItem}>•   {locationStr}</Text>
            )}
            {linkedinUrl && (
              <Text style={styles.contactItem}>
                •   <Link src={linkedinUrl} style={styles.contactLink}>{formatDisplayLink(personal_info.linkedin, 'linkedin')}</Link>
              </Text>
            )}
            {githubUrl && (
              <Text style={styles.contactItem}>
                •   <Link src={githubUrl} style={styles.contactLink}>{formatDisplayLink(personal_info.github, 'github')}</Link>
              </Text>
            )}
            {websiteUrl && (
              <Text style={styles.contactItem}>
                •   <Link src={websiteUrl} style={styles.contactLink}>{formatDisplayLink(personal_info.website, 'portfolio')}</Link>
              </Text>
            )}
          </View>
        </View>

        {/* Summary (Omitted for early-career profiles with 3+ projects to guarantee strict 1-page fit matching original upload) */}
        {(summary || personal_info?.summary) && (experience.length > 0 || projects.length < 3) && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Professional Summary</Text>
            <Text style={styles.summaryText}>{summary || personal_info?.summary}</Text>
          </View>
        )}

        {/* Experience */}
        {experience.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Work Experience</Text>
            {experience.map((exp: any, index: number) => (
              <View key={index} style={styles.itemBlock} wrap={false}>
                {/* 2x2 Header Grid */}
                <View style={styles.rowHeader}>
                  <Text style={styles.itemTitle}>{exp.job_title}</Text>
                  <Text style={styles.dateRange}>
                    {exp.start_date || ''} {exp.end_date ? `– ${exp.end_date}` : exp.current ? '– Present' : ''}
                  </Text>
                </View>
                <View style={styles.rowHeader}>
                  <Text style={styles.itemCompany}>{exp.company}</Text>
                  {exp.location ? <Text style={styles.itemSubtitle}>{exp.location}</Text> : null}
                </View>

                {/* Bullets (pure bullets, no redundant description paragraph if achievements exist) */}
                {exp.achievements && exp.achievements.length > 0 ? (
                  <View style={styles.bulletList}>
                    {exp.achievements.map((ach: string, i: number) => (
                      <View key={i} style={styles.bulletItem}>
                        <Text style={styles.bulletDot}>•</Text>
                        {renderBullet(ach)}
                      </View>
                    ))}
                  </View>
                ) : exp.description ? (
                  <Text style={styles.summaryText}>{exp.description}</Text>
                ) : null}
              </View>
            ))}
          </View>
        )}

        {/* Education */}
        {education.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Education</Text>
            {education.map((edu: any, index: number) => (
              <View key={index} style={styles.itemBlock} wrap={false}>
                <View style={styles.rowHeader}>
                  <Text style={styles.itemTitle}>{edu.degree}</Text>
                  <Text style={styles.dateRange}>
                    {edu.start_date || ''} {edu.end_date ? `– ${edu.end_date}` : ''}
                  </Text>
                </View>
                <View style={styles.rowHeader}>
                  <Text style={styles.itemCompany}>{edu.institution}</Text>
                  {edu.location ? <Text style={styles.itemSubtitle}>{edu.location}</Text> : null}
                </View>
                {(edu.gpa || (edu.relevant_coursework && edu.relevant_coursework.length > 0)) && (
                  <Text style={styles.summaryText}>
                    {[
                      edu.gpa ? `GPA/Score: ${edu.gpa}` : null,
                      edu.relevant_coursework?.length ? `Coursework: ${edu.relevant_coursework.join(', ')}` : null,
                    ]
                      .filter(Boolean)
                      .join('   •   ')}
                  </Text>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Technical Skills */}
        {skills.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Technical Skills</Text>
            {skills.map((skill: any, index: number) => (
              <View key={index} style={styles.skillRow}>
                <Text style={styles.skillCategory}>{skill.category}: </Text>
                <Text style={styles.skillItems}>
                  {Array.isArray(skill.items) ? skill.items.join(', ') : skill.items || ''}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Key Projects */}
        {projects.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Key Projects</Text>
            {projects.map((proj: any, index: number) => (
              <View key={index} style={styles.itemBlock} wrap={false}>
                <View style={styles.rowHeader}>
                  <Text style={styles.itemTitle}>
                    {proj.name}
                    {toHttpUrl(proj.github_link) && (
                      <Link src={toHttpUrl(proj.github_link)!} style={styles.projectLink}>[Code]</Link>
                    )}
                    {toHttpUrl(proj.demo_link) && (
                      <Link src={toHttpUrl(proj.demo_link)!} style={styles.projectLink}>[Live Demo]</Link>
                    )}
                  </Text>
                  {(proj.start_date || proj.end_date) && (
                    <Text style={styles.dateRange}>
                      {proj.start_date || ''} {proj.end_date ? `– ${proj.end_date}` : ''}
                    </Text>
                  )}
                </View>

                {/* Bullets when available */}
                {proj.highlights && proj.highlights.length > 0 ? (
                  <View style={styles.bulletList}>
                    {proj.highlights.map((bullet: string, bIdx: number) => (
                      <View key={bIdx} style={styles.bulletItem}>
                        <Text style={styles.bulletDot}>•</Text>
                        {renderBullet(bullet)}
                      </View>
                    ))}
                  </View>
                ) : proj.description ? (
                  <Text style={styles.summaryText}>{proj.description}</Text>
                ) : null}
              </View>
            ))}
          </View>
        )}

        {/* Certifications */}
        {certifications.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Certifications & Credentials</Text>
            {certifications.map((cert: any, index: number) => (
              <View key={index} style={styles.skillRow} wrap={false}>
                <Text style={styles.skillCategory}>{cert.name}</Text>
                <Text style={styles.skillItems}>
                  — {cert.issuer || ''} {cert.issue_date ? `(${cert.issue_date})` : ''}
                  {cert.verification_url && (
                    <Link src={toHttpUrl(cert.verification_url)!} style={styles.projectLink}>[Verify]</Link>
                  )}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Awards */}
        {awards.length > 0 && (
          <View style={styles.section} wrap={false}>
            <Text style={styles.sectionTitle}>Honors & Awards</Text>
            {awards.map((aw: any, index: number) => (
              <View key={index} style={styles.skillRow}>
                <Text style={styles.skillCategory}>{aw.title}: </Text>
                <Text style={styles.skillItems}>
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

export default ResumeTemplate;
