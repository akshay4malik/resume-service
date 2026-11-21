/**
 * @file src/lib/templates.ts
 * @description Lightweight template metadata definitions.
 * Separated from PDF renderers to keep page bundles fast and small.
 */

export interface TemplateDefinition {
  id: string;
  name: string;
  category: string;
  description: string;
  previewUrl: string;
}

export const TEMPLATES: TemplateDefinition[] = [
  {
    id: 'template1',
    name: 'Professional Classic',
    category: 'Executive',
    description: 'Clean, ATS-friendly corporate standard.',
    previewUrl: '/previews/template1_preview.png',
  },
  {
    id: 'template12',
    name: 'Modern Minimal',
    category: 'Tech',
    description: 'Minimalist with crisp teal accents.',
    previewUrl: '/previews/template12_preview.png',
  },
  {
    id: 'template15',
    name: 'Academic CV',
    category: 'Academic',
    description: 'Serif academic typography for research & higher education.',
    previewUrl: '/previews/template15_preview.png',
  },
  {
    id: 'template16',
    name: 'ATS-Optimized',
    category: 'General',
    description: 'Maximized parsing efficiency for applicant tracking algorithms.',
    previewUrl: '/previews/template16_preview.png',
  },
  {
    id: 'template17',
    name: 'Tech Startup',
    category: 'Developer',
    description: 'Developer-oriented with badge highlights and modern blue accents.',
    previewUrl: '/previews/template17_preview.png',
  },
  {
    id: 'template19',
    name: 'International Format',
    category: 'Corporate',
    description: 'Structured corporate format with block sections and navy banners.',
    previewUrl: '/previews/template19_preview.png',
  },
  {
    id: 'template21',
    name: 'Analyst Professional',
    category: 'Finance',
    description: 'High-density, structured layout for data analysts and consultants.',
    previewUrl: '/previews/template21_preview.png',
  },
];
