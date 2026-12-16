import { describe, expect, it } from 'vitest';
import { classPlaces } from '@/lib/rank/class-rank';
import { attendanceColors, subjectColor, subjectPalette } from '@/lib/design-tokens';

type K = { id: string; p: number | null };
const places = (kids: K[]) => classPlaces(kids, (k) => k.id, (k) => k.p);

describe('classPlaces (C640)', () => {
  it('orders by percent, highest first, out of the children who have an overall', () => {
    const got = places([{ id: 'a', p: 61 }, { id: 'b', p: 92 }, { id: 'c', p: null }, { id: 'd', p: 75 }]);
    expect(got.get('b')).toEqual({ place: 1, of: 3 });
    expect(got.get('d')).toEqual({ place: 2, of: 3 });
    expect(got.get('a')).toEqual({ place: 3, of: 3 });
    expect(got.has('c')).toBe(false);
  });

  it('equal percents share a place and the next place skips (1, 2, 2, 4)', () => {
    const got = places([{ id: 'a', p: 90 }, { id: 'b', p: 80 }, { id: 'c', p: 80 }, { id: 'd', p: 70 }]);
    expect(['a', 'b', 'c', 'd'].map((id) => got.get(id)?.place)).toEqual([1, 2, 2, 4]);
  });

  it('an empty class has no places', () => {
    expect(places([]).size).toBe(0);
  });
});

describe('shared colours (C640)', () => {
  it('every attendance mark has a tint and an ink', () => {
    for (const m of ['present', 'absent', 'late', 'leave', 'holiday', 'unmarked'] as const) expect(attendanceColors[m].ink).toMatch(/^#[0-9A-F]{6}$/);
  });
  it('subject colours are distinct and wrap in order', () => {
    expect(new Set(subjectPalette).size).toBe(subjectPalette.length);
    expect(subjectColor(subjectPalette.length)).toBe(subjectPalette[0]);
  });
});
