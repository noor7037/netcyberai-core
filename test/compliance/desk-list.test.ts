import { describe, expect, it } from 'vitest';
import { deskList, deskView, itemView, type DeskInput } from '@/lib/compliance/desk-list';
import type { Form6Advisory } from '@/lib/compliance/form6';
import type { Register, StaffEntry } from '@/lib/compliance/qualifications';

// The compliance desk's one list (C691): the order, and what counts as done.
const person = (id: string, over: Partial<StaffEntry> = {}): StaffEntry => ({ user_id: id, name: id, role: 'teacher', qualification: {} as never, updated_by: null, updated_at: null, gaps: [], endings: [], ...over });
const ends = (days: number) => [{ kind: 'tet' as const, label: 'CTET', until: '2027-01-01', days }];
const register = (staff: StaffEntry[]) => ({ today: '2027-01-01', settings: { window: 60 }, staff, former: [], endings: [], totals: {} }) as unknown as Register;
const form6 = (over: Partial<Form6Advisory> = {}) =>
  ({ jurisdictionApplies: true, cpiPercent: null, cpiState: 'unknown', filingDeadline: null, deadlineState: 'unknown', ...over }) as Form6Advisory;
const input = (over: Partial<DeskInput> = {}): DeskInput => ({ register: register([]), disclosureCount: 0, sqaaf: { standards: 84, withEvidence: 0 }, form6: form6(), ...over });

describe('the order of the list', () => {
  it('ended first, then what ends soon, then what was never entered', () => {
    const { todo } = deskList(input({
      register: register([
        person('gap', { gaps: ['tet'] }),
        person('later', { endings: ends(40) }),
        person('none', { qualification: null }),
        person('passed', { endings: ends(-3) }),
        person('soon', { endings: ends(5) }),
        person('fine'),
      ]),
    }));
    expect(todo.map((i) => (i.kind === 'teacher' ? i.staff.user_id : i.kind))).toEqual(['passed', 'soon', 'later', 'none', 'gap', 'deadlineMissing', 'cpiMissing', 'disclosureMissing', 'sqaafMissing']);
  });
  it('a filing deadline passed or near comes before what is only missing', () => {
    const passed = deskList(input({ form6: form6({ filingDeadline: '2026-12-01', deadlineState: 'past_deadline' }) }));
    expect(passed.todo[0].kind).toBe('deadlinePassed');
    const soon = deskList(input({ register: register([person('n', { qualification: null })]), form6: form6({ filingDeadline: '2027-01-20', deadlineState: 'before_deadline' }) }));
    expect(soon.todo[0].kind).toBe('deadlineSoon');
  });
});

describe('what is done', () => {
  it('only what the data shows', () => {
    const { todo, done } = deskList(input({ register: register([person('fine')]), disclosureCount: 2, sqaaf: { standards: 84, withEvidence: 84 }, form6: form6({ cpiPercent: 4, cpiState: 'within_advisory', filingDeadline: '2027-09-01', deadlineState: 'before_deadline' }) }));
    expect(todo).toEqual([]);
    expect(done.map((i) => i.kind)).toEqual(['teacher', 'deadlineEntered', 'cpiEntered', 'disclosureEntered', 'sqaafDone']);
  });
  it('Form 6 that could not be read is on the list, never silently left out; outside Haryana it is not asked for', () => {
    expect(deskList(input({ form6: null })).todo.map((i) => i.kind)).toContain('form6Failed');
    const other = deskList(input({ form6: form6({ jurisdictionApplies: false }) }));
    expect([...other.todo, ...other.done].map((i) => i.kind)).toEqual(['noStaff', 'disclosureMissing', 'sqaafMissing']);
  });
});

describe('what a row opens', () => {
  it('its own form, named after "#"', () => {
    const { todo } = deskList(input({ register: register([person('u1', { qualification: null })]) }));
    expect(todo.map(itemView)).toEqual(['teacher-u1', 'deadline', 'cpi', 'add-disclosure', 'sqaaf']);
    expect(deskView('#teacher-u1')).toBe('teacher-u1');
    expect(deskView('#anything')).toBe('list');
    expect(deskView('')).toBe('list');
  });
});
