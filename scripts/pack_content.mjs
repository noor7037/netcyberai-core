#!/usr/bin/env node
// C660: the lesson data a server route carries, packed before `next build`.
//
//   node scripts/pack_content.mjs           write packed/<file>.json.gz for every reader and lab data file
//   node scripts/pack_content.mjs --check   exit 1 when a packed copy is missing or older than its file
//
// The reader's chapters and the labs' definitions are plain JSON, about 250 MB in all. Several server routes carry
// them (the reader itself, the tutor's book lookup, the book voice, the live call's book search), and the Hobby plan
// allows a deployment only 12 server functions of at most 250 MB each, so the build stopped deploying once Class 10
// was added. next.config.js now ships only the packed copies (about a fifth of the size) and leaves the plain files
// out; src/lib/family/packed-files.ts reads the plain file when it is there (development, tests) and the packed one
// when it is not (a deployment). The copies live in their own folder, packed/: Next matches an exclude anywhere in a
// path, so "leave out reader/content/x.json" would also drop a copy named reader/content/x.json.gz. They are build
// output and never committed (.gitignore).
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const ROOT = process.cwd();
// The folders whose JSON a server route carries (next.config.js, outputFileTracingIncludes).
const TREES = [
  { dir: 'reader/content', deep: true },
  { dir: 'labs/defs', deep: true },
  { dir: 'labs', deep: false },
];

function jsonFiles(dir, deep) {
  const out = [];
  let entries = [];
  try {
    entries = readdirSync(path.join(ROOT, dir), { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    const rel = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (deep) out.push(...jsonFiles(rel, deep));
    } else if (e.isFile() && e.name.endsWith('.json')) {
      out.push(rel);
    }
  }
  return out;
}

const mtime = (abs) => {
  try {
    return statSync(abs).mtimeMs;
  } catch {
    return -1;
  }
};

const check = process.argv.includes('--check');
let packed = 0;
let kept = 0;
let stale = 0;
let plainBytes = 0;
let packedBytes = 0;
for (const { dir, deep } of TREES) {
  for (const rel of jsonFiles(dir, deep)) {
    const abs = path.join(ROOT, rel);
    const gz = path.join(ROOT, 'packed', `${rel}.gz`);
    const fresh = mtime(gz) >= mtime(abs);
    if (check) {
      if (!fresh) stale += 1;
      continue;
    }
    const body = readFileSync(abs);
    plainBytes += body.length;
    if (fresh) {
      kept += 1;
      packedBytes += statSync(gz).size;
      continue;
    }
    const out = gzipSync(body, { level: 9 });
    mkdirSync(path.dirname(gz), { recursive: true });
    writeFileSync(gz, out);
    packedBytes += out.length;
    packed += 1;
  }
}

const mb = (n) => (n / 1048576).toFixed(1);
if (check) {
  if (stale) {
    console.error(`pack_content: ${stale} data files have no fresh packed copy; run node scripts/pack_content.mjs`);
    process.exit(1);
  }
  console.log('pack_content: every packed copy is fresh.');
} else {
  console.log(`pack_content: ${packed} packed, ${kept} already fresh; ${mb(plainBytes)} MB of data ships as ${mb(packedBytes)} MB.`);
}
