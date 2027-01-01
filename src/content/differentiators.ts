import type { IconName } from '@/components/visual/Icons';
import type { ModuleId } from '@/demo-fixture/principal-dashboard';

// The three jobs on the home page that the school app takes off a school's desk. Each card says where it stands today
// and links one free tool a school can use now. differentiators.test.ts checks the status against
// src/content/module-status.ts, so this list cannot run ahead of the product.

export type DifferentiatorStatus = 'app' | 'switching-on' | 'planned';

export const DIFFERENTIATOR_STATUS_LABEL: Record<DifferentiatorStatus, string> = {
  app: 'In the app today',
  'switching-on': 'Built, not switched on yet',
  planned: 'Planned',
};

export interface Differentiator {
  id: string;
  title: string;
  body: string;
  points: string[];
  icon: IconName;
  status: DifferentiatorStatus;
  // The module whose status backs this card.
  moduleId: ModuleId;
  freeTool: string;
  more: { href: string; label: string };
}

export const differentiators: Differentiator[] = [
  {
    id: 'fee-follow-up',
    title: 'Fee follow-up that stays kind',
    body: 'The fee desk opens a list, oldest dues first, and a person decides the hard cases.',
    points: ['Every promise to pay has a date and someone following it up', 'Parents pay by UPI straight into the school’s own account'],
    icon: 'fees',
    status: 'app',
    moduleId: 'fees',
    freeTool: 'fee-promise-tracker',
    more: { href: '/products/fees-billing', label: 'How fees work' },
  },
  {
    id: 'compliance-and-data',
    title: 'Student data and compliance, ready early',
    body: 'Mistakes are found before they hold up an APAAR ID, a UDISE+ update or an inspection.',
    points: ['Names and dates of birth compared with what Aadhaar prints, never the number itself', 'Teacher TET register, public disclosure and Form 6 data kept through the year'],
    icon: 'compliance',
    status: 'app',
    moduleId: 'compliance',
    freeTool: 'student-data-check',
    more: { href: '/products/compliance-security', label: 'What is covered' },
  },
  {
    id: 'teacher-evenings',
    title: 'Marking and lesson plans, with AI',
    body: 'AI prepares the first version. Nothing counts until the teacher has checked and approved it.',
    points: ['Answer sheets read from a PDF or photos and marked question by question', 'Lesson plans and worksheets drafted from what was taught today'],
    icon: 'copilot',
    status: 'app',
    moduleId: 'teacher-copilot',
    freeTool: 'lesson-plan-worksheet-maker',
    more: { href: '/features/ai-answer-sheet-marking', label: 'How AI marking works' },
  },
];
