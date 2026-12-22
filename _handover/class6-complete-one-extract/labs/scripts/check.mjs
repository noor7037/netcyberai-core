#!/usr/bin/env node
// NetCyberAI Labs checker. Loads every template under Node and checks every lab definition against the contract
// (labs/CONTRACT.md): the chapter exists in the syllabus, each lab's config passes its template's validate(), each
// guided "do" step names a target and an event the template declares, the steps are complete and bilingual, every
// check item explains every wrong option, and the image rows are well formed.
// Usage: node labs/scripts/check.mjs [path under labs/defs to check only that] [--templates-only]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { BANNED_HI, SPOKEN_HI, spokenHits } from '../../scripts/hindi-words.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LABS = path.resolve(HERE, '..');
// Debt baseline: every Hindi word-list hit that exists today, per file. The checker hard-fails on any hit NOT listed
// for that file, and on a listed pair that no longer occurs, so the baseline can only shrink.
const HI_BASE_PATH = path.join(LABS, 'scripts', 'hindi-baseline.json');
const HI_BASE = (() => { try { return JSON.parse(fs.readFileSync(HI_BASE_PATH, 'utf8')).files || {}; } catch { return {}; } })();
const hiBaseUsed = new Set();
const filesSeen = new Set();
const staleWarn = [];
// --write-baseline regenerates the two debt baselines from the tree the run just read. It is the only writer, so the
// exemption list cannot drift from the scan that judges it; run it at merge, then run once with --strict-baseline.
const WRITE_BASE = process.argv.includes('--write-baseline');
const hiGen = {}, langGen = {};
const genAdd = (m, f, v) => { (m[f] = m[f] || new Set()).add(v); };
// Language content in defs: an "en" slot must not carry Hindi prose and a "hi" slot must not carry English prose.
// Same rule as reader/scripts/check.mjs; the def surface is where 28 of them hid because this checker only asked that
// both slots were filled. Debt is baselined per file and word-shape, like the Hindi word lists.
const LANG_BASE_PATH = path.join(LABS, 'scripts', 'lang-baseline.json');
const LANG_BASE = (() => { try { return JSON.parse(fs.readFileSync(LANG_BASE_PATH, 'utf8')).files || {}; } catch { return {}; } })();
const langBaseUsed = new Set();
const WORD_KEY = new Set(['options', 'terms', 'texts', 'text', 'board', 'cells', 'tiles', 'words', 'headword', 'term', 'label', 'labels', 'pairs', 'cards', 'columns', 'rows', 'headers']);
const HI_FN = /(?<![\u0900-\u097F])(है|हैं|नहीं|का|के|की|में|वाला|वाली|होता|होती|करो|करें|कि|और|से|को)(?![\u0900-\u097F])/;
const ROOT = path.resolve(LABS, '..');
const args = process.argv.slice(2);
const only = args.find((a) => !a.startsWith('--'));
const templatesOnly = args.includes('--templates-only');

// ---- load templates ----
globalThis.window = globalThis;
vm.runInThisContext(fs.readFileSync(path.join(LABS, 'lib.js'), 'utf8'), { filename: 'lib.js' });
const tplErrors = [];
for (const f of fs.readdirSync(path.join(LABS, 'templates')).filter((f) => f.endsWith('.js'))) {
  try {
    // A blind digit conversion inside a template is invisible to every other gate: the file loads, the defs pass, and
    // the board draws NaN geometry and unparseable colours. Devanagari digits are for what a child READS; an attribute
    // value is code and must be Latin. Checked here, by name and by attribute, because nothing else can see it.
    const src = fs.readFileSync(path.join(LABS, 'templates', f), 'utf8');
    for (const m of src.matchAll(/([\w-]+)="([^"]*[\u0966-\u096F][^"]*)"/g)) {
      tplErrors.push(`${f}: ${m[1]}="${m[2].slice(0, 40)}" has Devanagari digits in an attribute value - attributes are code, only display text takes them`);
    }
    vm.runInThisContext(src, { filename: f });
    const id = f.replace(/\.js$/, '');
    const T = globalThis.NCA_T.get(id);
    if (!T) { tplErrors.push(`${f}: does not register a template with id "${id}"`); continue; }
    const de = T.validate(T.demo || {});
    if (de.length) tplErrors.push(`${f}: its own demo config fails validate(): ${de.join('; ')}`);
    const k = T.keys(T.demo || {});
    if (!k || !Array.isArray(k.targets) || !Array.isArray(k.events)) tplErrors.push(`${f}: keys() must return { targets: [], events: [] }`);
  } catch (e) {
    tplErrors.push(`${f}: ${e.message}`);
  }
}
const catalogue = JSON.parse(fs.readFileSync(path.join(LABS, 'catalogue.json'), 'utf8'));

// ---- pass three: the words in template and chrome source ----
// The two word lists were only ever applied to defs and readers. A banned or bookish Hindi word inside a template is
// read by every chapter that uses that template, so it is the most-shared copy of the word and the least checked.
// This pass walks the source text of every template plus the engine chrome, finds the Devanagari string literals, and
// applies the same two lists. Debt is baselined per file per word, and --write-baseline regenerates it.
const WORD_BASE_PATH = path.join(LABS, 'scripts', 'word-baseline.json');
const WORD_BASE = (() => { try { return JSON.parse(fs.readFileSync(WORD_BASE_PATH, 'utf8')).files || {}; } catch { return {}; } })();
const wordBaseUsed = new Set();
const wordGen = {};
const wordProblems = [];
const wordStale = [];
const STR = /'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"/g;
for (const f of (only ? [] : fs.readdirSync(path.join(LABS, 'templates')).filter((x) => x.endsWith('.js')).concat(['../engine.js']))) {
  const rel = f === '../engine.js' ? 'engine.js' : 'templates/' + f;
  const src = fs.readFileSync(path.join(LABS, f === '../engine.js' ? 'engine.js' : 'templates/' + f), 'utf8');
  const seen = new Set();
  for (const line of src.split('\n')) for (const m of line.matchAll(STR)) {
    const lit = m[1] !== undefined ? m[1] : m[2];
    if (!lit || !/[\u0900-\u097F]/.test(lit)) continue;
    for (const w of BANNED_HI) if (lit.includes(w)) seen.add('banned:' + w);
    for (const w of spokenHits(lit)) seen.add('bookish:' + w);
  }
  if (!seen.size) continue;
  const base = WORD_BASE[rel] || [];
  for (const pair of [...seen].sort()) {
    const k = rel + '|' + pair;
    if (WRITE_BASE) { genAdd(wordGen, rel, pair); wordBaseUsed.add(k); continue; }
    if (base.includes(pair)) { wordBaseUsed.add(k); continue; }
    const w = pair.split(':')[1];
    wordProblems.push(`${rel}: ${pair.startsWith('banned:') ? `uses "${w}" (spoken Hindi: CONTRACT §1)` : `says "${w}", say "${SPOKEN_HI[w]}" (everyday Hindi)`} - a template string, so every chapter that uses it shows this`);
  }
}
for (const [f, pairs] of Object.entries(WORD_BASE)) {
  const gone = pairs.filter((x) => !wordBaseUsed.has(f + '|' + x));
  if (gone.length) { if (WRITE_BASE) continue; if (process.argv.includes('--strict-baseline')) wordProblems.push(`${f}: word-baseline.json "${gone.join(', ')}" no longer occurs here - remove it`); else wordStale.push(f + ': ' + gone.join(', ')); }
}

// ---- syllabus ----
function parseCSV(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift().map((h) => h.replace(/^﻿/, ''));
  return rows.filter((r) => r.length > 1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
const chapters = new Map(parseCSV(fs.readFileSync(path.join(ROOT, 'data/content/universal/syllabus/chapters.csv'), 'utf8')).map((c) => [c.key, c]));
// A school book's chapters (C561): reader/content/c<NN>/<subject>.<code>/book.json with audience "school" makes every key
// u.c<NN>.<subject>.<code>.chNN a chapter of that class and subject (the book is not in the national syllabus).
const schoolBooks = [];
const readerContent = path.join(ROOT, 'reader/content');
for (const c of fs.existsSync(readerContent) ? fs.readdirSync(readerContent).filter((d) => /^c\d\d$/.test(d)) : []) {
  for (const f of fs.readdirSync(path.join(readerContent, c)).filter((d) => /^[a-z_]+\.[a-z0-9]+$/.test(d))) {
    try {
      const meta = JSON.parse(fs.readFileSync(path.join(readerContent, c, f, 'book.json'), 'utf8'));
      if (meta.audience === 'school') schoolBooks.push({ prefix: `u.${c}.${f}.ch`, class: String(+c.slice(1)), subject_id: f.split('.')[0] });
    } catch (e) {}
  }
}
const syllabusRow = (key) => chapters.get(key) || (() => {
  const b = schoolBooks.find((x) => typeof key === 'string' && key.startsWith(x.prefix) && /^\d\d$/.test(key.slice(x.prefix.length)));
  return b ? { class: b.class, subject_id: b.subject_id } : undefined;
})();

// ---- labs ----
const DEV = /[ऀ-ॿ]/;
const bi = (x, where, errs) => {
  if (typeof x === 'string') { if (!x.trim()) errs.push(`${where}: empty`); return; }
  if (!x || typeof x !== 'object' || !x.en || !x.hi) { errs.push(`${where}: needs both en and hi`); return; }
  if (!DEV.test(x.hi)) errs.push(`${where}: hi is not in Devanagari`);
};
let MANIFEST = {};
try { MANIFEST = JSON.parse(fs.readFileSync(path.join(LABS, 'assets', 'manifest.json'), 'utf8')); } catch (e) {}
const KINDS = ['OBJ', 'SCN', 'CUT', 'SEQ', 'MAC', '3DM', 'MAP', 'DIA'];
const ids = new Map();
let files = 0, labs = 0, images = 0, topics = 0, noLab = 0;
const problems = [];
function walk(dir) { return fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : d.name.endsWith('.json') ? [path.join(dir, d.name)] : [])) : []; }
const defsDir = path.join(LABS, 'defs');
const target = only ? path.resolve(only) : defsDir;
for (const file of templatesOnly ? [] : walk(fs.statSync(target).isDirectory() ? target : path.dirname(target)).filter((f) => !only || f.startsWith(target))) {
  files++;
  const rel = path.relative(LABS, file);
  filesSeen.add(rel);
  const errs = [];
  const warns = [];
  let ch;
  try { ch = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { problems.push({ file: rel, errors: ['not valid JSON: ' + e.message] }); continue; }
  const syl = syllabusRow(ch.chapter_key);
  if (!syl) errs.push(`chapter_key ${ch.chapter_key} is not in the syllabus`);
  else {
    if (Number(syl.class) !== ch.class) errs.push(`class ${ch.class} does not match the syllabus (${syl.class})`);
    if (syl.subject_id !== ch.subject_id) errs.push(`subject_id ${ch.subject_id} does not match the syllabus (${syl.subject_id})`);
    if (path.basename(file) !== ch.chapter_key + '.json') errs.push('file name must be <chapter_key>.json');
  }
  // Hindi word hygiene, from the same list the reader checker uses: a banned or bookish word a child reads in a lab
  // is refused here too, so the two checkers cannot disagree about the same word.
  (function hiSweep(x, where) {
    if (Array.isArray(x)) return x.forEach((v, i) => hiSweep(v, `${where}[${i}]`));
    if (!x || typeof x !== 'object') return;
    if (typeof x.hi === 'string') {
      for (const w of BANNED_HI) if (x.hi.includes(w)) { const k = rel + '|banned:' + w; if (WRITE_BASE) { genAdd(hiGen, rel, 'banned:' + w); hiBaseUsed.add(k); } else if ((HI_BASE[rel] || []).includes('banned:' + w)) hiBaseUsed.add(rel + '|' + 'banned:' + w); else errs.push(`${where}.hi: Hindi uses "${w}" (spoken Hindi: CONTRACT §1)`); }
      for (const w of spokenHits(x.hi)) { const k = rel + '|bookish:' + w; if (WRITE_BASE) { genAdd(hiGen, rel, 'bookish:' + w); hiBaseUsed.add(k); continue; } if ((HI_BASE[rel] || []).includes('bookish:' + w)) { hiBaseUsed.add(k); continue; } const m = `${where}.hi: say "${SPOKEN_HI[w]}", not "${w}" (everyday Hindi)`; if (Number(ch.class) <= 8) errs.push(m); else warns.push(m); }
    }
    // Path segments arrive with their array index attached ("options[2]"), so strip it before the word-field test -
    // otherwise a term, an option or a card text never matches and a correct bilingual word is accused of being prose.
    const segs = where.split('.').map((x) => x.replace(/\[\d+\]$/, ''));
    const wordField = WORD_KEY.has(segs[segs.length - 1]) || WORD_KEY.has(segs[segs.length - 2]);
    for (const slot of ['en', 'hi']) {
      if (wordField) continue;
      const v = x[slot];
      if (typeof v !== 'string' || !v.trim()) continue;
      const key = rel + '|' + slot + '|' + (slot === 'en' ? 'hi-prose' : 'en-prose');
      const bad = (slot === 'en' && DEV.test(v) && !/[A-Za-z]/.test(v) && HI_FN.test(v)) || (slot === 'hi' && !DEV.test(v) && /[A-Za-z]{3,}/.test(v));
      if (!bad) continue;
      const pair = slot + ':' + (slot === 'en' ? 'hi-prose' : 'en-prose');
      if (WRITE_BASE) { genAdd(langGen, rel, pair); langBaseUsed.add(key); continue; }
      if ((LANG_BASE[rel] || []).includes(pair)) { langBaseUsed.add(key); continue; }
      errs.push(slot === 'en' ? `${where}.en: a Hindi sentence in an English slot ("${v.slice(0, 40)}")` : `${where}.hi: English prose in a Hindi slot ("${v.slice(0, 40)}")`);
    }
    for (const [k, v] of Object.entries(x)) if (k !== 'svg') hiSweep(v, `${where}.${k}`);
  })(ch, 'chapter');
  if (!Array.isArray(ch.topics) || !ch.topics.length) errs.push('topics: at least one');
  const topicNs = new Set((ch.topics || []).map((x) => String(x.n)));
  for (const tp of ch.topics || []) {
    topics++;
    if (!tp.title) errs.push(`topic ${tp.n}: title`);
    if (!Array.isArray(tp.labs)) errs.push(`topic ${tp.n}: labs must be an array`);
    else if (!tp.labs.length) { noLab++; if (!tp.why_no_lab) errs.push(`topic ${tp.n}: no lab and no why_no_lab`); }
    for (const id of tp.labs || []) if (!(ch.labs || []).some((l) => l.id === id)) errs.push(`topic ${tp.n}: lab ${id} is not defined in this file`);
  }
  for (const lab of ch.labs || []) {
    labs++;
    const w = `lab ${lab.id}`;
    if (!/^c\d{1,2}-[a-z_]+-[a-z0-9]+-[a-z0-9]+-[a-z0-9-]+$/.test(lab.id || '')) errs.push(`${w}: id must look like c10-science-jesc1-ch01-slug`);
    if (ids.has(lab.id)) errs.push(`${w}: id also used in ${ids.get(lab.id)}`); else ids.set(lab.id, rel);
    if (!topicNs.has(String(lab.topic))) errs.push(`${w}: topic ${lab.topic} is not in topics`);
    bi(lab.title, `${w} title`, errs);
    // Real photos shown above the stage: every id must be in assets/manifest.json and its file must exist.
    if (lab.photos !== undefined) {
      if (!Array.isArray(lab.photos)) errs.push(`${w}: photos must be an array`);
      else lab.photos.forEach((p, j) => {
        bi(p.caption, `${w} photo ${j + 1} caption`, errs);
        const f = MANIFEST[p.img];
        if (!f) errs.push(`${w} photo ${j + 1}: ${p.img} is not in assets/manifest.json`);
        else if (!fs.existsSync(path.join(LABS, 'assets', f))) errs.push(`${w} photo ${j + 1}: file assets/${f} is missing`);
      });
    }
    const T = globalThis.NCA_T.get(lab.template);
    if (!T) { errs.push(`${w}: template "${lab.template}" does not exist yet`); continue; }
    let ve = [];
    try { ve = T.validate(lab.config || {}); } catch (e) { ve = ['validate threw: ' + e.message]; }
    ve.forEach((m) => errs.push(`${w} config: ${m}`));
    let k = { targets: [], events: [] };
    try { k = T.keys(lab.config || {}); } catch (e) { errs.push(`${w}: keys() threw: ${e.message}`); }
    const st = lab.steps || [];
    if (st.length < 5 || st.length > 12) errs.push(`${w}: 5 to 12 steps`);
    const kinds = st.map((s) => s.kind);
    if (!kinds.includes('do')) errs.push(`${w}: needs a do step`);
    if (!kinds.includes('predict')) errs.push(`${w}: needs a predict step`);
    if (!kinds.includes('explain')) errs.push(`${w}: needs an explain step`);
    if (!kinds.includes('check')) errs.push(`${w}: needs a check step`);
    if (kinds[kinds.length - 1] !== 'explore') errs.push(`${w}: the last step must be explore`);
    st.forEach((s, i) => {
      const sw = `${w} step ${i + 1} (${s.kind})`;
      if (!['do', 'predict', 'explain', 'check', 'explore'].includes(s.kind)) { errs.push(`${sw}: unknown kind`); return; }
      if (s.kind !== 'check') bi(s.say, `${sw} say`, errs);
      if (s.kind === 'do') {
        if (!s.target || !k.targets.some((p) => globalThis.NCA_LIB.matches(p, s.target) || p === s.target)) errs.push(`${sw}: target "${s.target}" is not one the template declares`);
        // `then` is a KEY STRING the driver taps as [data-key="<then>"]. An object here passes any shape check and the
        // driver then looks for [data-key="[object Object]"], finds nothing and never taps - silently, because the
        // step's own expect can still fire on the first tap. So `then` must be a string naming a declared target.
        if (s.then !== undefined) {
          // `then` is what the driver taps after the first control: a key string, or an ARRAY of key strings for a
          // multi-tap step (grammar's build mode is the live case). An object is the fault this rule exists for - it
          // becomes [data-key="[object Object]"] and the driver taps nothing, silently. So: string or string array,
          // every element a target the template declares, object rejected.
          const thens = Array.isArray(s.then) ? s.then : [s.then];
          if (Array.isArray(s.then) ? !s.then.length : typeof s.then !== 'string') errs.push(`${sw}: then must be a key string or a non-empty array of key strings, not ${Array.isArray(s.then) ? 'an empty array' : typeof s.then}`);
          else thens.forEach((t, i) => {
            const where = Array.isArray(s.then) ? `then[${i}]` : 'then';
            if (typeof t !== 'string' || !t) { errs.push(`${sw}: ${where} must be a key string`); return; }
            if (!k.targets.some((p) => globalThis.NCA_LIB.matches(p, t) || p === t)) errs.push(`${sw}: ${where} "${t}" is not a target the template declares, so that tap can never happen`);
          });
        }
        if (!s.expect || !k.events.some((p) => globalThis.NCA_LIB.matches(p, s.expect) || p === s.expect)) errs.push(`${sw}: expect "${s.expect}" is not an event the template declares`);
      }
      if (s.kind === 'predict') {
        if (!Array.isArray(s.options) || s.options.length < 2 || s.options.length > 4) errs.push(`${sw}: 2 to 4 options`);
        else { s.options.forEach((o, j) => { if (!o.id) errs.push(`${sw}: option ${j + 1} needs an id`); bi({ en: o.en, hi: o.hi }, `${sw} option ${j + 1}`, errs); }); if (!s.options.some((o) => o.id === s.answer)) errs.push(`${sw}: answer is not an option id`); }
      }
      if (s.kind === 'check') {
        if (!Array.isArray(s.items) || s.items.length < 1 || s.items.length > 3) errs.push(`${sw}: 1 to 3 items`);
        (s.items || []).forEach((it, j) => {
          const iw = `${sw} item ${j + 1}`;
          bi(it.q, `${iw} q`, errs); bi(it.why, `${iw} why`, errs);
          if (!Array.isArray(it.options) || it.options.length < 2 || it.options.length > 4) { errs.push(`${iw}: 2 to 4 options`); return; }
          it.options.forEach((o, x) => bi(o, `${iw} option ${x + 1}`, errs));
          if (!Number.isInteger(it.answer) || it.answer < 0 || it.answer >= it.options.length) errs.push(`${iw}: answer must be an option index`);
          if (!Array.isArray(it.wrong) || it.wrong.length !== it.options.length) errs.push(`${iw}: wrong needs one entry per option`);
          else it.wrong.forEach((x, o) => { if (o === it.answer) { if (x !== '') errs.push(`${iw}: wrong[${o}] must be "" (it is the answer)`); } else bi(x, `${iw} wrong ${o + 1}`, errs); });
        });
      }
    });
  }
  for (const im of ch.images || []) {
    images++;
    if (!KINDS.includes(im.kind)) errs.push(`image ${im.n}: kind must be one of ${KINDS.join(' ')}`);
    for (const f of ['n', 'use', 'shows', 'view', 'right']) if (!im[f]) errs.push(`image ${im.n}: ${f} missing`);
  }
  if (errs.length) problems.push({ file: rel, errors: errs });
}

// A baselined pair that no longer occurs is stale: cleaning a chapter must force its removal, not leave a stale pass.
for (const [f, pairs] of Object.entries(HI_BASE)) {
  if (!filesSeen.has(f)) continue; // only judge files this run read: a single-file run must not report the tree stale
  const gone = pairs.filter((p) => !hiBaseUsed.has(f + '|' + p));
  if (gone.length) {
    // A baseline cut against an older tree produces noise rather than findings, so a stale pair is a warning unless the
    // run asks for strictness. Regenerate the baseline at merge, then run with --strict-baseline once.
    if (process.argv.includes('--strict-baseline')) problems.push({ file: f, errors: gone.map((p) => `hindi-baseline.json: "${p}" no longer occurs here, so its exemption is stale - remove it`) });
    else { staleWarn.push(f + ': ' + gone.join(', ')); }
  }
}
// Stacked vowel signs. Two vowel signs on one consonant is never legal in Devanagari, Bengali, Gujarati, Gurmukhi or
// Odia, and it renders as a broken glyph - a character a child sees as a black diamond instead of a word. It found four
// real defects across the tree in twenty minutes (दरवाज़ाों for दरवाज़ों, हिस्सेों for हिस्सों, नदिी for नदी).
// The scan reads RAW FILE TEXT, not parsed strings, so it also sees a regex character class or a \u escape - a hit
// inside one of those is a code hit and is dismissed as such; that is the right trade because a scan over parsed strings
// cannot see a JSON escape at all.
// REPORT ONLY, never a failure: a sandhi lab showing रविाय before the vowels join, and an MCQ distractor showing a wrong
// spelling, are both deliberate, and a grep hit is a lead until someone who owns the text has read it. (18 Dec 2026)
const STACK = /[\u093E-\u094C\u0962\u0963]{2}|[\u09BE-\u09CC]{2}|[\u0ABE-\u0ACC]{2}|[\u0A3E-\u0A4C]{2}|[\u0B3E-\u0B4C]{2}/;
const textHits = [];
const scanText = (file, rel) => {
  let src;
  try { src = fs.readFileSync(file, 'utf8'); } catch { return; }
  src.split('\n').forEach((line, i) => {
    if (!STACK.test(line)) return;
    const m = line.match(STACK);
    const at = line.indexOf(m[0]);
    textHits.push(`${rel}:${i + 1}: stacked vowel signs "${m[0]}" …${line.slice(Math.max(0, at - 20), at + 24)}…`);
  });
};
const walkDefs = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) walkDefs(f);
    else if (e.name.endsWith('.json')) scanText(f, path.relative(ROOT, f));
  }
};
if (!templatesOnly) { walkDefs(path.join(LABS, 'defs')); }
// The reader is the page a child actually reads, and three of the four defects this check found were there, not in a def:
// reader/content/c05/hindi ch04's नदिी, c10/science ch10's हिस्सेों and c05/evs ch02's दरवाज़ाों. Scanning defs alone would
// have reported two of six. The .json files under reader/content are the same shape as a def, so the same walk reads them -
// including search.json and book.json, which carry a copy of the chapter text, so a hit there also tells you the index needs
// rebuilding. (18 Dec 2026)
if (!templatesOnly && fs.existsSync(path.join(ROOT, 'reader/content'))) { walkDefs(path.join(ROOT, 'reader/content')); }
for (const f of fs.readdirSync(path.join(LABS, 'templates')).filter((x) => x.endsWith('.js')).concat(['../engine.js'])) {
  scanText(path.join(LABS, f === '../engine.js' ? 'engine.js' : 'templates/' + f), f === '../engine.js' ? 'labs/engine.js' : 'labs/templates/' + f);
}
const missingTpl = catalogue.templates.filter((x) => !globalThis.NCA_T.get(x.id)).map((x) => x.id);
console.log(`templates: ${globalThis.NCA_T.all().length} loaded, ${tplErrors.length} with problems; catalogue templates not built yet: ${missingTpl.length ? missingTpl.join(', ') : 'none'}`);
tplErrors.forEach((e) => console.log('  TEMPLATE ' + e));
if (!templatesOnly) {
  console.log(`defs: ${files} chapter files, ${topics} topics (${noLab} without a lab), ${labs} labs, ${images} image rows; ${problems.length} files with problems`);
  for (const p of problems) { console.log(`  ${p.file}`); p.errors.slice(0, 40).forEach((e) => console.log(`    - ${e}`)); if (p.errors.length > 40) console.log(`    … ${p.errors.length - 40} more`); }
}
if (WRITE_BASE) {
  const dump = (m) => ({ generated: new Date().toISOString(), files: Object.fromEntries(Object.keys(m).sort().map((f) => [f, [...m[f]].sort()])) });
  fs.writeFileSync(HI_BASE_PATH, JSON.stringify(dump(hiGen), null, 2) + '\n');
  fs.writeFileSync(LANG_BASE_PATH, JSON.stringify(dump(langGen), null, 2) + '\n');
  fs.writeFileSync(WORD_BASE_PATH, JSON.stringify(dump(wordGen), null, 2) + '\n');
  console.log(`baseline written: ${Object.keys(hiGen).length} file(s) with Hindi pairs, ${Object.keys(langGen).length} with language pairs`);
  process.exit(0);
}
if (!only) console.log(`template words: ${wordProblems.length} problem(s)`);
if (!only) {
  console.log(`text: ${textHits.length} stacked-vowel-sign hit(s) (report only - a hit is a lead until the owner of the text reads it)`);
  textHits.slice(0, 20).forEach((h) => console.log('  TEXT ' + h));
  if (textHits.length > 20) console.log(`  … ${textHits.length - 20} more`);
}
wordProblems.forEach((e) => console.log('  WORD ' + e));
if (wordStale.length) console.log(`word baseline: ${wordStale.length} file(s) carry exemptions that no longer occur here (warning; run --strict-baseline after regenerating at merge)`);
if (staleWarn.length) console.log(`baseline: ${staleWarn.length} file(s) carry exemptions that no longer occur here (warning; run --strict-baseline after regenerating at merge)`);
process.exit(tplErrors.length || problems.length || (only ? 0 : wordProblems.length) ? 1 : 0);
