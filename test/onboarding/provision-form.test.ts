import { describe, expect, it } from 'vitest';
import { parseProvisionInput } from '@/lib/onboarding/provision';
import { defaultSession, inClosedPart, provisionDefaults } from '@/lib/onboarding/provision-input';

// Control's new-school form in four boxes (C692): what it starts with, and that four boxes are enough for the route.

const session = defaultSession('2027-01-01');
const start = () => provisionDefaults([{ boardId: 'cisce' }, { boardId: 'cbse' }], session);
const four = () => ({ ...start(), schoolName: 'Sunrise Public School', stateCode: 'IN-HR', principal: { name: 'Meera Iyer', email: 'meera@sunrise.example' } });

describe('the new-school form’s starting answers', () => {
  it('chooses CBSE, every class with one section and this session, and never a state', () => {
    expect(start()).toMatchObject({ boardId: 'cbse', stateCode: '', city: '', sections: 1, session: { label: '2026-27' } });
    expect(start().grades).toHaveLength(15);
    expect(provisionDefaults([{ boardId: 'ib' }], session).boardId).toBe('');
  });

  it('the school, state and principal alone pass the route’s check: no city, teacher or child is needed', () => {
    const read = parseProvisionInput(four());
    expect(read.ok && read.value.classNames).toHaveLength(15);
    expect(read.ok && read.value.teachers).toEqual([]);
    expect(read.ok && read.value.students).toBeNull();
  });

  it('untouched, only the four boxes are wrong, and none of them is in the closed part', () => {
    const read = parseProvisionInput(start());
    const fields = read.ok ? [] : read.problems.map((p) => p.field);
    expect(fields.sort()).toEqual(['principal_email', 'principal_name', 'school_name', 'state']);
    expect(fields.some(inClosedPart)).toBe(false);
    expect(['board', 'grades', 'sections', 'session', 'teacher', 'students'].every(inClosedPart)).toBe(true);
  });
});
