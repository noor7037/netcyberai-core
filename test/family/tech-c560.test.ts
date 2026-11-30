// C560: answers in a fresh order each time, never in the written order; the Level 1 course opens with "What is a computer?".
import { describe, expect, it } from 'vitest';
import { shuffled } from '@/components/family/tech/TechPlayer';
import { courseCatalog } from '@/lib/family/tech/catalog';

describe('the order of choices', () => {
  it('is a real reordering for every size, including seven (the old formula left seven untouched)', () => {
    for (const n of [2, 3, 4, 5, 6, 7, 8]) {
      for (const seed of [0, 1, 42, 4294967295]) {
        const order = shuffled(n, seed);
        expect([...order].sort((a, b) => a - b)).toEqual([...Array(n).keys()]);
        expect(order).not.toEqual([...Array(n).keys()]);
      }
    }
  });
  it('changes from one opening to the next', () => {
    const seen = new Set(Array.from({ length: 20 }, (_, i) => shuffled(5, i * 7919 + 1).join('')));
    expect(seen.size).toBeGreaterThan(5);
  });
});

describe('the Level 1 path', () => {
  it('starts from what a computer is, before using one', () => {
    const level1 = courseCatalog().units.filter((u) => u.level === 1).map((u) => u.id);
    expect(level1.slice(0, 2)).toEqual(['L1.computer-body', 'L1.using-devices']);
  });
});
