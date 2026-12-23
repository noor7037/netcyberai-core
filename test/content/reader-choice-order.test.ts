import { readFileSync, readdirSync, statSync } from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

// The reader shows each item's choices in an order of its own (reader/reader.js, "choice order"). An audit of the Class
// 4 to 9 books found the right answers running A, B, C, D in turn down most checks, so a child could read the answer off
// its place. The order is the reader's own function, loaded here from the file the phone gets.

const reader = readFileSync('reader/reader.js', 'utf8');
const block = reader.slice(reader.indexOf('// choice order: start'), reader.indexOf('// choice order: end'));
type Order = (options: unknown[], id: string, fixed: boolean) => number[];
const choiceOrder = new Function(`${block}; return choiceOrder;`)() as Order;

const four = [{ en: 'iron', hi: 'लोहा' }, { en: 'copper', hi: 'ताँबा' }, { en: 'wood', hi: 'लकड़ी' }, { en: 'silver', hi: 'चाँदी' }];
const identity = (n: number) => Array.from({ length: n }, (_, i) => i);

type Item = { id: string; type?: string; options?: unknown[]; answer?: number };
const walk = (d: string): string[] =>
  readdirSync(d).flatMap((f) => {
    const p = path.join(d, f);
    return statSync(p).isDirectory() ? walk(p) : /^u\..*\.json$/.test(f) ? [p] : [];
  });
const groups: Item[][] = walk('reader/content').flatMap((f) => {
  const ch = JSON.parse(readFileSync(f, 'utf8')) as { topics?: { check?: { items?: Item[] } }[]; test?: { items?: Item[] } };
  return [...(ch.topics ?? []).map((t) => t.check?.items ?? []), ch.test?.items ?? []];
});
const mcq = (items: Item[]) => items.filter((i): i is Item & { options: unknown[]; answer: number } => i.type === 'mcq' && Array.isArray(i.options) && Number.isInteger(i.answer));

describe('the reader orders each item’s choices', () => {
  it('uses every choice once', () => {
    for (const id of ['chk1:q1', 'chk2:q1', 'test9:t-q04', 'st:x#2']) expect([...choiceOrder(four, id, false)].sort()).toEqual(identity(4));
  });

  it('keeps one order for one attempt, and a fresh check usually gets another', () => {
    expect(choiceOrder(four, 'chk17:q3', false)).toEqual(choiceOrder(four, 'chk17:q3', false));
    const orders = new Set(Array.from({ length: 40 }, (_, n) => choiceOrder(four, `chk${n}:q3`, false).join()));
    expect(orders.size).toBeGreaterThan(10);
  });

  it('gives neighbouring questions of one check orders of their own', () => {
    const orders = Array.from({ length: 200 }, (_, n) => choiceOrder(four, `chk1766000000000:c07-m1-ch02-q${String(n).padStart(3, '0')}`, false).join());
    const same = orders.slice(1).filter((o, n) => o === orders[n]).length;
    expect(new Set(orders).size).toBe(24);
    expect(same / 199).toBeLessThan(0.1);
  });

  it('leaves choices that point at the others, assertion–reason and a pair as written', () => {
    expect(choiceOrder(four, 'chk1:ar', true)).toEqual(identity(4));
    expect(choiceOrder(['True', 'False'], 'chk1:tf', false)).toEqual(identity(2));
    for (const last of ['All of the above', 'None of these', 'A and C', { en: 'None of them', hi: 'इनमें से कोई नहीं' }, { en: 'all four', hi: 'उपर्युक्त सभी' }]) {
      const options = [...four.slice(0, 3), last];
      for (let n = 0; n < 20; n++) expect(choiceOrder(options, `chk${n}:q`, false)).toEqual(identity(4));
    }
  });

  it('still orders a choice that only says "both" about the question', () => {
    const options = ['Both are negative.', 'Both are positive.', 'One of each.', 'Both are zero.'];
    const moved = Array.from({ length: 20 }, (_, n) => choiceOrder(options, `chk${n}:q`, false)).filter((o) => o.join() !== identity(4).join());
    expect(moved.length).toBeGreaterThan(15);
  });
});

describe('across the books, the right answer’s place gives nothing away', () => {
  it('lands about equally on A, B, C and D for four-choice items', () => {
    const shown = [0, 0, 0, 0];
    let n = 0;
    for (const items of groups) for (const it of mcq(items)) {
      if (it.options.length !== 4) continue;
      shown[choiceOrder(it.options, `chk1766000000000:${it.id}`, false).indexOf(it.answer)]++;
      n++;
    }
    expect(n).toBeGreaterThan(1000);
    for (const v of shown) expect(v / n).toBeGreaterThan(0.2), expect(v / n).toBeLessThan(0.3);
  });

  it('no longer steps to the next letter down a check', () => {
    let pairs = 0;
    let steps = 0;
    for (const items of groups) {
      const shown = mcq(items).filter((it) => it.options.length === 4).map((it) => choiceOrder(it.options, `chk1766000000000:${it.id}`, false).indexOf(it.answer));
      for (let i = 1; i < shown.length; i++) (pairs++, (steps += shown[i] === (shown[i - 1] + 1) % 4 ? 1 : 0));
    }
    expect(pairs).toBeGreaterThan(1000);
    expect(steps / pairs).toBeLessThan(0.32);
  });
});

describe('the answer kept is the file’s own', () => {
  it('each button carries the choice’s place in the file, and shows the letter of its place on screen', () => {
    expect(reader).toContain('data-o="${i}"');
    expect(reader).toContain('letters[k]');
    expect(reader).toContain('rt(o.options[i])');
  });
  it('the reason lines name the letters the child saw', () => {
    expect(reader).toContain('letters[at.indexOf(chosen)]');
    expect(reader).toContain('letters[at.indexOf(o.answer)]');
    expect(reader).not.toMatch(/letters\[chosen\]|letters\[o\.answer\]/);
  });
});
