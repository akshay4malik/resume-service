import React from 'react';
import { ResumeData } from '@/lib/schemas/resume';
import { ResumeTemplate as Template1 } from './ResumeTemplate';
import { Template12 } from './templates/Template12';
import { Template15 } from './templates/Template15';
import { Template16 } from './templates/Template16';
import { Template17 } from './templates/Template17';
import { Template19 } from './templates/Template19';
import { Template20 } from './templates/Template20';
import { Template21 } from './templates/Template21';
import { TEMPLATES, TemplateDefinition } from '@/lib/templates';

export type { TemplateDefinition };
export { TEMPLATES };

export const DynamicResumeTemplate: React.FC<{ templateId?: string; data: ResumeData }> = ({
  templateId = 'template1',
  data,
}) => {
  switch (templateId) {
    case 'template12':
      return <Template12 data={data} />;
    case 'template15':
      return <Template15 data={data} />;
    case 'template16':
      return <Template16 data={data} />;
    case 'template17':
      return <Template17 data={data} />;
    case 'template19':
      return <Template19 data={data} />;
    case 'template20':
      return <Template20 data={data} />;
    case 'template21':
      return <Template21 data={data} />;
    case 'template1':
    default:
      return <Template1 data={data} />;
  }
};
export default DynamicResumeTemplate;

