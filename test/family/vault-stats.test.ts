import { describe, expect, it } from 'vitest';
import { colorOfSubject, lastDays, overview, subjectIndex } from '@/components/family/vault/stats';
import { subjectColor } from '@/lib/design-tokens';

const conv = (subject: string, turns: number, files: number, at: string[]) => ({ conversationId: `${subject}-${turns}`, subject, subjectName: subject, turns, files, lastAt: '2026-12-16T05:00:00Z', removed: false, summary: null, questions: at.map((a) => ({ text: 'q', at: a })) });

describe('vault overview', () => {
  it('adds up questions, files and active days from what is loaded', () => {
    const o = overview(
      [
        { childId: 'a', firstName: 'A', conversations: [conv('science', 3, 1, ['2026-12-15T05:00:00Z', '2026-12-15T06:00:00Z', '2026-12-10T05:00:00Z']), conv('mathematics', 2, 0, ['2026-12-16T05:00:00Z', '2026-12-15T06:00:00Z'])] },
        { childId: 'b', firstName: 'B', conversations: [conv('science', 1, 2, ['2026-12-14T05:00:00Z'])] },
      ],
      '2026-12-16'
    );
    expect(o.questions).toBe(6);
    expect(o.files).toBe(3);
    expect(o.daysActive).toBe(4);
    expect(o.subjects.map((s) => [s.subject, s.turns])).toEqual([['mathematics', 2], ['science', 4]]);
    expect(o.days.map((d) => d.count)).toEqual([1, 0, 0, 0, 1, 3, 1]);
  });
  it('keeps a subject in its own fixed colour', () => {
    expect(colorOfSubject('mathematics')).toBe(subjectColor(0));
    expect(subjectIndex('science')).toBe(1);
    expect(lastDays('2026-03-02', 3)).toEqual(['2026-02-28', '2026-03-01', '2026-03-02']);
  });
});
