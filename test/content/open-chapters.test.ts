import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import files from '@/content/open-chapters.json';
import { openChapters, openReaderSrc } from '@/content/open-chapters';
import { STUDY_CLASSES } from '@/content/study-coverage';
import { keptForSecondTest, type BankChapter } from '@/lib/contracts/kept-questions';
import { chapterOutline } from '@/lib/open-chapters/outline';

// The chapters open to everyone (C711): one for each class, and nothing else of the app's lessons in the public folder.
const read = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const allFiles = (dir: string): string[] => readdirSync(dir, { recursive: true, withFileTypes: true }).flatMap((e) => (e.isFile() ? [path.relative(dir, path.join(e.parentPath, e.name))] : []));

let out = '';
beforeAll(() => {
  out = mkdtempSync(path.join(tmpdir(), 'open-'));
  execFileSync('node', ['scripts/open_chapters.mjs', out]);
});
afterAll(() => rmSync(out, { recursive: true, force: true }));

describe('the chapters open to everyone', () => {
  it('has one for every class with chapters, and no other class', () => {
    expect(openChapters.map((c) => c.classLevel)).toEqual([...STUDY_CLASSES]);
    expect(files).toHaveLength(STUDY_CLASSES.length);
  });

  it('holds back the questions a school keeps for a second test', () => {
    const due = files.map((f) => ({ file: f.file, leaveOut: [...keptForSecondTest(read(`reader/content/${f.file}.json`) as BankChapter)].sort() }));
    if (process.env.WRITE_OPEN) writeFileSync('src/content/open-chapters.json', `${JSON.stringify(due, null, 2)}\n`);
    else expect(files).toEqual(due);
    for (const { file, leaveOut } of files) {
      const c = read(path.join(out, `reader/content/${file}.json`)) as BankChapter;
      const shown = c.topics.flatMap((t) => (t.check?.items ?? []).map((i) => `${t.id}:${i.id}`));
      expect(shown.filter((id) => (leaveOut as string[]).includes(id))).toEqual([]);
    }
  });

  it('copies only the chapters named, and the lists name no other', () => {
    const chapters = allFiles(path.join(out, 'reader/content')).filter((f) => /\/u\./.test(f));
    expect(chapters.sort()).toEqual(files.map((f) => `${f.file}.json`).sort());
    const keys = files.map((f) => path.basename(f.file));
    const books = read(path.join(out, 'reader/content/books.json')).books as { chapters: { key: string }[] }[];
    expect(books.flatMap((b) => b.chapters.map((c) => c.key))).toEqual(keys);
    for (const f of files) expect((read(path.join(out, `reader/content/${path.dirname(f.file)}/index.json`)).chapters as unknown[]).length).toBe(1);
  });

  it('has every lab, template and picture the chapters name', () => {
    const labs = read(path.join(out, 'labs/index.json')).labs as { id: string; file: string; template: string }[];
    for (const f of files) {
      const text = readFileSync(path.join(out, `reader/content/${f.file}.json`), 'utf8');
      for (const [, id] of text.matchAll(/"lab":"([^"]+)"/g)) {
        const lab = labs.find((l) => l.id === id);
        expect(lab, id).toBeTruthy();
        expect((read(path.join(out, 'labs', lab!.file)).labs as { id: string }[]).some((l) => l.id === id)).toBe(true);
        expect(existsSync(path.join(out, `labs/templates/${lab!.template}.js`))).toBe(true);
      }
      for (const [, name] of text.matchAll(/"image":"([^"]+)"/g)) expect(existsSync(path.join(out, `labs/assets/${path.dirname(f.file)}/${name}.640.webp`)), name).toBe(true);
    }
  });

  it('opens the named chapter and prints what it holds', () => {
    for (const c of openChapters) {
      const o = chapterOutline(c.file);
      expect(openReaderSrc(c)).toContain(`#${c.file}`);
      expect(o.topics.every((t) => t.points.length > 0)).toBe(true);
      expect(o.labs).toBeGreaterThan(2);
    }
  });
});
