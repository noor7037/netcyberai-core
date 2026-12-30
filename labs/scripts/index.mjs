#!/usr/bin/env node
// Builds labs/index.json (what the gallery lists) from every chapter file in labs/defs and the template catalogue.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const LABS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const walk = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? walk(path.join(d, x.name)) : x.name.endsWith('.json') ? [path.join(d, x.name)] : [])) : []);

// A template declares its own catalogue entry as a `meta` block on its NCA_T.register({...}) call, using catalogue.json's
// own field names (colour, tier, name, about, subjects, config, targets, events, notes). register() ignores the extra key,
// so the template still loads. index.mjs writes any entry the catalogue is missing, in the file's own compact style, and
// leaves the file untouched when nothing is missing: a new template costs no hand-editing anywhere.
const catPath = path.join(LABS, 'catalogue.json');
const cat = JSON.parse(fs.readFileSync(catPath, 'utf8'));
const tplDir = path.join(LABS, 'templates');
const tplFiles = fs.readdirSync(tplDir).filter((f) => f.endsWith('.js')).sort();
const built = new Set(tplFiles.map((f) => f.replace(/\.js$/, '')));

const META_KEYS = ['id', 'colour', 'tier', 'name', 'about', 'subjects', 'config', 'targets', 'events', 'notes'];
function metaOf(file) {
  let captured = null;
  const sandbox = {
    console: { log() {}, warn() {}, error() {} },
    window: { NCA_LIB: { esc: (x) => x, reducedMotion: () => false, tx: (x) => x }, addEventListener() {} },
    NCA_T: { register: (o) => { captured = o; }, get: () => null, all: () => [] },
    document: { createElement: () => ({ style: {}, classList: { add() {}, remove() {} }, appendChild() {} }), addEventListener() {} },
  };
  let err = null;
  try { vm.runInNewContext(fs.readFileSync(path.join(tplDir, file), 'utf8'), sandbox, { timeout: 2000 }); } catch (e) { err = e; }
  const meta = captured && captured.meta;
  if (!meta) return { meta: null, err };
  const id = captured.id;
  if (!id || id !== file.replace(/\.js$/, '')) throw new Error(`templates/${file}: register id must equal the file name`);
  for (const k of META_KEYS) if (k !== 'id' && meta[k] == null) throw new Error(`templates/${file}: meta.${k} is missing`);
  return { meta: Object.assign({ id }, meta) };
}
const have = new Set(cat.templates.map((x) => x.id));
const missing = [];
for (const f of tplFiles) {
  const id = f.replace(/\.js$/, '');
  const { meta, err } = metaOf(f);
  if (!meta) {
    // A template with no catalogue entry and no usable meta would ship with no entry and quietly vanish from the gallery.
    if (!have.has(id)) throw new Error(`templates/${f}: no meta block${err ? `, and the file failed to load: ${err.message}` : ''}`);
    continue;
  }
  if (!have.has(meta.id)) { missing.push(meta); have.add(meta.id); }
}
if (missing.length) {
  const arr = (a) => '[' + a.map((x) => JSON.stringify(x)).join(', ') + ']';
  const block = missing.map((m) => `    { "id": ${JSON.stringify(m.id)}, "colour": ${JSON.stringify(m.colour)}, "tier": ${JSON.stringify(m.tier)},
      "name": { "en": ${JSON.stringify(m.name.en)}, "hi": ${JSON.stringify(m.name.hi)} }, "about": { "en": ${JSON.stringify(m.about.en)}, "hi": ${JSON.stringify(m.about.hi)} },
      "subjects": ${JSON.stringify(m.subjects)},
      "config": ${JSON.stringify(m.config)},
      "targets": ${arr(m.targets)}, "events": ${arr(m.events)},
      "notes": ${JSON.stringify(m.notes)} },\n`).join('\n');
  let text = fs.readFileSync(catPath, 'utf8');
  // Append at the END of the templates array, never at the top: every chapter patch that adds an entry would otherwise
  // insert at the same anchor line and the next one would conflict. The closing bracket is unique in this file.
  const close = text.lastIndexOf('\n  ]');
  if (close < 0) throw new Error('catalogue.json: cannot find the end of the templates array');
  const body = block.replace(/,\n\n$/, ',\n').replace(/,\s*$/, '');
  const head = text.slice(0, close);
  const needsComma = !/\[\s*$/.test(head);
  text = head + (needsComma ? ',' : '') + '\n' + body + text.slice(close);
  JSON.parse(text);
  fs.writeFileSync(catPath, text);
  for (const m of missing) cat.templates.push(m);
  console.log(`catalogue.json: added ${missing.map((m) => m.id).join(', ')} from template meta`);
}
// The books whose section files are chapters of their own (book.json "sections": Class 11 Hornbill), by book code.
const booksDir = path.join(LABS, '../reader/content');
const ownSections = new Set(walk(booksDir).filter((f) => path.basename(f) === 'book.json').flatMap((f) => JSON.parse(fs.readFileSync(f, 'utf8')).sections || []));
const labs = [];
for (const file of walk(path.join(LABS, 'defs')).sort()) {
  let ch;
  try { ch = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { continue; }
  for (const l of ch.labs || []) {
    if (!built.has(l.template)) continue;
    const tp = (ch.topics || []).find((x) => String(x.n) === String(l.topic));
    // A section file (u…ch01.s2.json) holds the labs of one lesson of a chapter: the chapter the child reads is u…ch01,
    // and the tutor finds a chapter's labs by that key. In a book of ownSections the child's chapter is the section itself.
    const readKey = ownSections.has(ch.chapter_key.split('.')[3]) ? ch.chapter_key : ch.chapter_key.replace(/\.s\d+$/, '');
    labs.push({ id: l.id, title: l.title, class: ch.class, subject_id: ch.subject_id, chapter_key: readKey, chapter_title: ch.title, topic: l.topic, topic_title: tp ? tp.title : '', template: l.template, minutes: l.minutes || 5, level: l.level || 'core', lang: l.lang, file: path.relative(LABS, file).split(path.sep).join('/') });
  }
}
labs.sort((a, b) => a.class - b.class || a.subject_id.localeCompare(b.subject_id) || a.chapter_key.localeCompare(b.chapter_key, undefined, { numeric: true }) || String(a.topic).localeCompare(String(b.topic), undefined, { numeric: true }));
const templates = Object.fromEntries(cat.templates.filter((x) => built.has(x.id)).map((x) => [x.id, { name: x.name, about: x.about, colour: x.colour }]));
fs.writeFileSync(path.join(LABS, 'index.json'), JSON.stringify({ generated: new Date().toISOString(), templates, labs }));
console.log(`index.json: ${labs.length} labs on ${Object.keys(templates).length} templates`);
