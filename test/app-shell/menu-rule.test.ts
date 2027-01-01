import { describe, expect, it } from 'vitest';
import { activeHref, schoolShellMenu } from '@/components/app-shell/shell-nav';
import { splitSettings } from '@/components/settings/split';
import type { SchoolEntitlements } from '@/lib/contracts/entitlements';
import { MODULE_IDS, PARKED_MODULES, type ModuleId } from '@/lib/contracts/modules';
import { buildNavigation, childHelpTabs } from '@/lib/contracts/navigation';
import { isParkedFor } from '@/lib/contracts/parked';
import { SETTINGS_SCHEMAS } from '@/lib/frameworks/settings-schemas';

const school = (over: Partial<SchoolEntitlements['modules']> = {}): SchoolEntitlements => ({
  schoolId: 's',
  plan: 'p',
  accessMode: 'full',
  modules: { ...Object.fromEntries(MODULE_IDS.map((id) => [id, { enabled: true, source: 'plan' as const }])), ...over },
});
const off = (...ids: ModuleId[]) => school(Object.fromEntries(ids.map((id) => [id, { enabled: false, source: 'plan' as const }])));
const items = (e: SchoolEntitlements, role: Parameters<typeof buildNavigation>[0] = 'principal') => buildNavigation(role, e).groups.flatMap((g) => g.items);
const ids = (e: SchoolEntitlements, role: Parameters<typeof buildNavigation>[0] = 'principal') => items(e, role).map((i) => i.moduleId);

describe('the shorter menu (C690)', () => {
  it('leaves out the parked modules and the check-up of the records', () => {
    const menu = ids(school());
    for (const id of [...PARKED_MODULES, 'school-auditor' as const]) expect(menu).not.toContain(id);
  });

  it('shows a parked module only where the founder switched it on by hand', () => {
    for (const source of ['plan', 'trial', 'complimentary'] as const) expect(isParkedFor(school({ payroll: { enabled: true, source } }), 'payroll')).toBe(true);
    const own = school({ payroll: { enabled: true, source: 'founder_override' } });
    expect(ids(own)).toContain('payroll');
    expect(ids(own)).not.toContain('twin');
    expect(ids(school({ payroll: { enabled: false, source: 'founder_override' } }))).not.toContain('payroll');
    expect(isParkedFor(school(), 'fees')).toBe(false);
  });

  it('has one link for the four pages, opening the first that is on and highlighted on all of them', () => {
    const nav = buildNavigation('principal', school());
    const help = nav.groups.flatMap((g) => g.items).filter((i) => i.childHelp);
    expect(help).toHaveLength(1);
    expect(help[0]).toMatchObject({ href: '/app/early-warning', also: ['/app/learning-genome', '/app/curriculum-gap', '/app/parent-ai'] });
    for (const id of ['learning-genome', 'curriculum-gap', 'parent-ai'] as const) expect(ids(school())).not.toContain(id);
    const menu = schoolShellMenu(nav, 'principal');
    for (const path of ['/app/early-warning', '/app/parent-ai']) expect(activeHref(menu.groups, path)).toBe('/app/early-warning');
    expect(items(off('early-warning')).find((i) => i.childHelp)?.href).toBe('/app/learning-genome');
    expect(items(off('early-warning', 'learning-genome', 'curriculum-gap', 'parent-ai')).some((i) => i.childHelp)).toBe(false);
  });

  it('gives each role only the tabs it may open', () => {
    expect(childHelpTabs('principal', school())).toEqual(['early-warning', 'learning-genome', 'curriculum-gap', 'parent-ai']);
    expect(childHelpTabs('academic_coordinator', school())).toEqual(['early-warning', 'learning-genome', 'curriculum-gap']);
    expect(childHelpTabs('accountant', school())).toEqual([]);
    expect(childHelpTabs('teacher', off('curriculum-gap'))).toEqual(['early-warning', 'learning-genome', 'parent-ai']);
  });

  it('has it once in the coordinator’s frequent work', () => {
    expect(buildNavigation('academic_coordinator', school()).frequent.filter((i) => i.childHelp)).toHaveLength(1);
  });
});

describe('the settings split (C690)', () => {
  it('marks ten everyday settings', () => {
    const marked = SETTINGS_SCHEMAS.flatMap((s) => s.fields.filter((f) => f.everyday).map((f) => `${s.moduleId}.${f.key}`));
    expect(marked.sort()).toEqual(['exams.ai_marking_on', 'exams.children_see_results', 'fees.due_day', 'fees.late_fee_enabled', 'fees.late_fee_rupees', 'fees.reminders_enabled', 'setup.parent_language', 'setup.working_days', 'staff.late_after_min', 'staff.start_time']);
  });

  it('shows the everyday ones first, then the changed ones, and folds the rest', () => {
    const fees = SETTINGS_SCHEMAS.find((s) => s.moduleId === 'fees')!;
    const fields = fees.fields.map((def) => ({ def, isDefault: def.key !== 'sibling_percent' }));
    const { shown, more } = splitSettings(fields);
    expect(shown.map((f) => f.def.key)).toEqual(['due_day', 'reminders_enabled', 'late_fee_enabled', 'late_fee_rupees', 'sibling_percent']);
    expect(shown.length + more.length).toBe(fields.length);
    expect(more.some((f) => f.def.key === 'sibling_percent')).toBe(false);
  });
});
