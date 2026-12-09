import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { IntelligenceDashboard } from '@/components/showcase/IntelligenceDashboard';
import { ATTENDANCE, EXAM, FEES, HEAT, HEAT_SUBJECTS, INTEL_SCHOOL, STAFF } from '@/demo-fixture/intelligence-dashboard';

describe('intelligence dashboard fixture', () => {
  it('adds up', () => {
    expect(ATTENDANCE.present + ATTENDANCE.absent + ATTENDANCE.late + ATTENDANCE.leave).toBe(ATTENDANCE.enrolled);
    expect(STAFF.signedIn + STAFF.late + STAFF.onLeave + STAFF.notYetIn).toBe(STAFF.total);
    expect(FEES.week[FEES.week.length - 1].amount).toBe(FEES.collectedToday);
    expect(FEES.week).toHaveLength(7);
    for (const r of HEAT) expect(r.vals).toHaveLength(HEAT_SUBJECTS.length);
    expect(EXAM.checkedByAi).toBeGreaterThanOrEqual(EXAM.approvedByTeachers);
    expect(EXAM.approvedByTeachers).toBeGreaterThanOrEqual(EXAM.publishedToParents);
  });
});

describe('IntelligenceDashboard', () => {
  it('renders the school and every panel', () => {
    const html = renderToStaticMarkup(createElement(IntelligenceDashboard));
    expect(html).toContain(INTEL_SCHOOL.name);
    expect(html).toContain(INTEL_SCHOOL.label);
    for (const t of ['Good morning', 'Students present', 'Staff signed in', 'Fees collected today', 'Lessons recorded', 'Parents say understood',
      'Who understood today&#x27;s lessons', 'Topics most children missed', 'Early warning', 'Exams: Half-yearly', 'Fees', 'Staff today',
      'TopperRoot at home', 'Syllabus on track', 'Decide today', 'Re-teach planned']) expect(html, t).toContain(t);
  });
});
