import { describe, expect, it } from 'vitest';
import { parseProvisionInput } from '@/lib/onboarding/provision';
import { boardsForState, defaultSession, inClosedPart, provisionDefaults } from '@/lib/onboarding/provision-input';

// Control's new-school form in five boxes (C692, C721: the board): what it starts with, and that four boxes are enough for the route.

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
    expect(inClosedPart('board')).toBe(false);
    expect(['grades', 'sections', 'session', 'teacher', 'students'].every(inClosedPart)).toBe(true);
  });
});

describe('the boards of the new-school form (C721)', () => {
  const boards = ['caie', 'cbse', 'cisce', 'st-mh', 'st-or', 'st-up'].map((boardId) => ({ boardId, name: boardId }));
  const first = (state: string) => boardsForState(boards, state).first.map((b) => b.boardId);

  it('puts CBSE, the board of the chosen state and CISCE first, and every other board after them', () => {
    expect(first('IN-MH')).toEqual(['cbse', 'st-mh', 'cisce']);
    expect(first('IN-OR')).toEqual(['cbse', 'st-or', 'cisce']);
    expect(boardsForState(boards, 'IN-MH').rest.map((b) => b.boardId)).toEqual(['caie', 'st-or', 'st-up']);
  });

  it('a state with no board of its own, and no state yet, still list every board once', () => {
    for (const state of ['IN-DL', '']) {
      expect(first(state)).toEqual(['cbse', 'cisce']);
      expect(boardsForState(boards, state).rest).toHaveLength(4);
    }
  });
});
