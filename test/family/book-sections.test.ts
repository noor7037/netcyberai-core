import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JS module
import { buildBook } from '../../reader/scripts/books-lib.mjs';

// A book folder and its lab definitions in a temporary place: the index is built from file names only.
function book(names: string[], parts: string[] = [], sections?: string[]) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'book-'));
  const dir = path.join(root, 'content');
  const defs = path.join(root, 'defs', 'c11', 'english');
  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(defs, { recursive: true });
  fs.writeFileSync(path.join(dir, 'book.json'), JSON.stringify({ id: 'ncert.aaaa1', boards: ['CBSE'], parts, sections }));
  for (const n of names) fs.writeFileSync(path.join(defs, `u.c11.english.${n}.json`), JSON.stringify({ chapter_key: `u.c11.english.${n}`, title: n }));
  const out = buildBook({ cls: 'c11', subject: 'english', dir, rel: 'c11/english', files: ['book.json'] }, { labsRoot: path.join(root, 'defs') });
  fs.rmSync(root, { recursive: true });
  return out.chapters.map((c: { key: string; number: number }) => [c.key.replace('u.c11.english.', ''), c.number]);
}

describe('a book whose numbering restarts in each section', () => {
  it('numbers the second section on from the first, then the next part, then reading-only chapters', () => {
    expect(book(['aaaa1.ch01.s1', 'aaaa1.ch02.s1', 'aaaa1.ch01.s2', 'aaaa1.ch02.s2', 'bbbb1.ch01', 'bbbb1.x01'], ['bbbb1'], ['aaaa1'])).toEqual([
      ['aaaa1.ch01.s1', 1], ['aaaa1.ch02.s1', 2], ['aaaa1.ch01.s2', 3], ['aaaa1.ch02.s2', 4], ['bbbb1.ch01', 5], ['bbbb1.x01', 6],
    ]);
  });
  it('is one chapter per number when the book does not say its sections are chapters (Class 12 Flamingo)', () => {
    expect(book(['aaaa1.ch01.s1', 'aaaa1.ch01.s2', 'aaaa1.ch02', 'bbbb1.ch01.s1'], ['bbbb1'])).toEqual([['aaaa1.ch01', 1], ['aaaa1.ch02', 2], ['bbbb1.ch01', 3]]);
  });
  it('leaves a plain book, and a part that already numbers on, as they were', () => {
    expect(book(['aaaa1.ch01', 'aaaa1.ch02', 'bbbb1.ch03', 'bbbb1.ch04'], ['bbbb1'])).toEqual([['aaaa1.ch01', 1], ['aaaa1.ch02', 2], ['bbbb1.ch03', 3], ['bbbb1.ch04', 4]]);
  });
});
