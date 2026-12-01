// Turns a school book's private chapter references into SQL for content.book_refs (C561), for a person to run in the
// database's SQL editor (Control's own role writes the table; nothing in the app writes it). The references are the
// publisher's text, so they are kept outside this repository: the folder is given on the command line and its files are
// never committed. Every file is checked first (src/lib/content/book-ref.ts); one bad file stops the whole output.
//
// Usage: npx tsx scripts/content/book_refs_sql.ts --book vani.eau3 --key u.c03.english.eau3 --dir /private/folder > out.sql
// The folder holds ch01.json, ch02.json ... (one chapter each). Writes one upsert per chapter, in one transaction.
import fs from 'node:fs';
import path from 'node:path';
import { bookRefProblems, type BookRef } from '../../src/lib/content/book-ref';

function arg(name: string): string {
  const i = process.argv.indexOf(`--${name}`);
  const v = i >= 0 ? process.argv[i + 1] : undefined;
  if (!v) {
    console.error(`missing --${name}`);
    process.exit(2);
  }
  return v;
}

const book = arg('book');
const keyPrefix = arg('key');
const dir = arg('dir');
if (!/^[a-z]{2,8}\.[a-z0-9]{2,16}$/.test(book)) throw new Error('--book looks like vani.eau3');
if (!/^u\.c[0-9]{2}\.[a-z_]{2,30}\.[a-z0-9]{2,16}$/.test(keyPrefix)) throw new Error('--key looks like u.c03.english.eau3');

const files = fs.readdirSync(dir).filter((f) => /^ch\d\d\.json$/.test(f)).sort();
if (files.length === 0) throw new Error(`no chNN.json files in ${dir}`);
const problems: string[] = [];
const refs: BookRef[] = [];
for (const f of files) {
  const n = Number(f.slice(2, 4));
  const raw: unknown = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const p = bookRefProblems(raw, n);
  if (p.length) problems.push(...p.map((x) => `${f}: ${x}`));
  else refs.push(raw as BookRef);
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

// A dollar-quote tag the text cannot contain.
const tag = (s: string) => {
  let t = 'ref';
  while (s.includes(`$${t}$`)) t += 'x';
  return `$${t}$`;
};
const q = (s: string) => {
  const t = tag(s);
  return `${t}${s}${t}`;
};
const out: string[] = ['begin;'];
for (const r of refs) {
  const key = `${keyPrefix}.ch${String(r.chapter_no).padStart(2, '0')}`;
  const json = JSON.stringify(r);
  out.push(
    `insert into content.book_refs (book_id, chapter_no, chapter_key, title, ref) values (${q(book)}, ${r.chapter_no}, ${q(key)}, ${q(r.title)}, ${q(json)}::jsonb)\n` +
      `  on conflict (book_id, chapter_no) do update set chapter_key = excluded.chapter_key, title = excluded.title, ref = excluded.ref, updated_at = now();`
  );
}
out.push('commit;');
process.stdout.write(out.join('\n') + '\n');
console.error(`${refs.length} chapter(s) of ${book}: ${refs.map((r) => r.chapter_no).join(', ')}`);
