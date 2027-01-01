#!/usr/bin/env node
// C711: the one chapter of each class that anyone may open without signing in (Noor, 1 Jan 2027).
//
//   node scripts/open_chapters.mjs [out]    write public/open-chapters/ (or another folder)
//
// The chapter reader and its labs are plain files that load each other by relative paths, and in the app they come from
// a route for signed-in families only (/family/learn/...). This copies just the chapters named in
// src/content/open-chapters.json, with the labs and pictures they use, into a folder served as it is: no server function
// reads them, so nothing here can hand out another chapter. The lists the reader opens first (books.json, index.json) are
// cut to the same chapters. Questions a school keeps for a second test (C679) are left out, by the same file's leaveOut.
// Build output, never committed (.gitignore): written by `npm run build` and `npm run dev`.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

const ROOT = process.cwd();
const OUT = path.resolve(ROOT, process.argv[2] ?? 'public/open-chapters');
const text = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');
const json = (rel) => JSON.parse(text(rel));
const write = (rel, body) => {
  const to = path.join(OUT, rel);
  mkdirSync(path.dirname(to), { recursive: true });
  writeFileSync(to, typeof body === 'string' ? body : JSON.stringify(body));
};
const copy = (rel) => {
  const to = path.join(OUT, rel);
  mkdirSync(path.dirname(to), { recursive: true });
  copyFileSync(path.join(ROOT, rel), to);
};
// Every text in a file's data, wherever it stands.
const texts = (node, out = new Set()) => {
  if (typeof node === 'string') out.add(node);
  else if (node && typeof node === 'object') for (const x of Object.values(node)) texts(x, out);
  return out;
};

const open = json('src/content/open-chapters.json');
if (path.basename(OUT) === 'open-chapters') rmSync(OUT, { recursive: true, force: true });

// The reader, its page named for a visitor and kept out of search (the public page about the chapter is the one to find).
const tag = (rel) => createHash('sha1').update(text(rel)).digest('base64url').slice(0, 12);
write(
  'reader/index.html',
  text('reader/index.html')
    .replace(/<title>[^<]*<\/title>/, '<title>TopperRoot, an open chapter</title>\n<meta name="robots" content="noindex">')
    .replace(/reader\.(js|css)\?v=[A-Za-z0-9_-]+/g, (_m, kind) => `reader.${kind}?v=${tag(`reader/reader.${kind}`)}`)
);
['reader/reader.js', 'reader/reader.css', 'labs/engine.js', 'labs/lib.js', 'labs/styles.css', 'labs/index.html'].forEach(copy);

const labIndex = json('labs/index.json');
const pictures = json('labs/assets/manifest.json');
const books = json('reader/content/books.json').books;
const labs = [];
const openBooks = [];
const shownPictures = {};

for (const { file, leaveOut } of open) {
  const chapter = json(`reader/content/${file}.json`);
  const gone = new Set(leaveOut);
  for (const t of chapter.topics) if (t.check?.items) t.check.items = t.check.items.filter((i) => !gone.has(`${t.id}:${i.id}`));
  write(`reader/content/${file}.json`, chapter);

  const folder = path.dirname(file);
  const index = json(`reader/content/${folder}/index.json`);
  const only = (list) => list.filter((c) => c.key === chapter.chapter_key);
  write(`reader/content/${folder}/index.json`, { ...index, chapters: only(index.chapters) });
  const book = books.find((b) => b.chapters.some((c) => c.key === chapter.chapter_key));
  if (!book) throw new Error(`open_chapters: no book lists ${file}`);
  openBooks.push({ ...book, chapters: only(book.chapters) });

  const said = texts(chapter);
  const base = `labs/assets/${folder}`;
  for (const name of said) {
    if (!/^[A-Za-z0-9_-]+$/.test(name)) continue;
    for (const size of ['.webp', '.640.webp']) if (existsSync(path.join(ROOT, `${base}/${name}${size}`))) copy(`${base}/${name}${size}`);
  }

  const used = labIndex.labs.filter((l) => said.has(l.id));
  labs.push(...used);
  for (const defs of new Set(used.map((l) => l.file))) {
    const data = json(`labs/${defs}`);
    data.labs = data.labs.filter((l) => said.has(l.id));
    write(`labs/${defs}`, data);
    for (const id of texts(data.labs)) if (pictures[id]) shownPictures[id] = pictures[id];
  }
}
const templates = new Set(labs.map((l) => l.template));
for (const t of templates) copy(`labs/templates/${t}.js`);
for (const rel of Object.values(shownPictures)) copy(`labs/assets/${rel}`);
write('labs/assets/manifest.json', shownPictures);
write('labs/index.json', { ...labIndex, templates: Object.fromEntries(Object.entries(labIndex.templates).filter(([id]) => templates.has(id))), labs });
write('reader/content/books.json', { books: openBooks });
console.log(`open_chapters: ${open.length} chapters and ${labs.length} labs are open to everyone.`);
