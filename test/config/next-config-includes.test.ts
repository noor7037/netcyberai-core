import { readFileSync } from 'fs';
import { createRequire } from 'module';
import path from 'path';
import { describe, expect, it } from 'vitest';

// C654 follow-up: outputFileTracingIncludes is an object literal, so a route named twice keeps only its last list; the
// voice route once lost the book's chapters that way. Each route is named once, and the voice route carries both lists.
describe('the files bundled with each route', () => {
  const src = readFileSync(path.resolve(__dirname, '../../next.config.js'), 'utf8');
  const block = src.match(/outputFileTracingIncludes: \{([\s\S]*?)\n {4}\},/)?.[1] ?? '';
  const keys = [...block.matchAll(/^\s+'([^']+)':/gm)].map((m) => m[1]);

  it('names each route once', () => {
    expect(keys.length).toBeGreaterThan(5);
    expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
  });

  it('gives the voice route the book chapters and the Tech Lab lessons', () => {
    const cfg = createRequire(__filename)('../../next.config.js') as { experimental: { outputFileTracingIncludes: Record<string, string[]> } };
    const speak = cfg.experimental.outputFileTracingIncludes['/api/family/voice/speak'];
    // C666: the parent's connected assistant reads chapters too; without this line it works here and fails when deployed.
    expect(cfg.experimental.outputFileTracingIncludes['/api/family/mcp']).toEqual(['./packed/reader/content/**']);
    // C668: an improvement group's tests are made from the chapters too.
    expect(cfg.experimental.outputFileTracingIncludes['/api/app/exams/improvement']).toEqual(['./packed/reader/content/**']);
    // C670: and its written practice sheet.
    expect(cfg.experimental.outputFileTracingIncludes['/api/app/exams/improvement/*/practice']).toEqual(['./packed/reader/content/**']);
    // C673: a child's written answer is checked against the chapter's own marking points.
    expect(cfg.experimental.outputFileTracingIncludes['/api/family/book/answer-check']).toEqual(['./packed/reader/content/**']);
    expect(speak).toEqual(expect.arrayContaining(['./packed/reader/content/**', './reader/reader.js', './content/tech/lessons/**']));
  });

  // C660: Class 10 took the plain reader data past 190 MB and main stopped deploying (the Hobby plan's 12 functions).
  it('ships the reader and lab data only packed, and packs it before every build', () => {
    const cfg = createRequire(__filename)('../../next.config.js') as {
      experimental: { outputFileTracingIncludes: Record<string, string[]>; outputFileTracingExcludes: Record<string, string[]> };
    };
    const lists = Object.values(cfg.experimental.outputFileTracingIncludes).flat();
    expect(lists.filter((g) => /^\.\/(reader\/content|labs\/defs)\//.test(g))).toEqual([]);
    expect(lists.filter((g) => /^\.\/labs\/\*\.[^/]*json/.test(g))).toEqual([]);
    expect(lists).toEqual(expect.arrayContaining(['./packed/reader/content/**', './packed/labs/defs/**', './packed/labs/index.json.gz']));
    // An exclude matches anywhere in a path: none may reach the packed folder.
    for (const g of cfg.experimental.outputFileTracingExcludes['**/*']) expect(g.startsWith('./packed/')).toBe(false);
    expect(cfg.experimental.outputFileTracingExcludes['**/*']).toEqual(
      expect.arrayContaining(['./reader/content/**/*.json', './labs/*.json', './labs/defs/**/*.json']),
    );
    const pkg = JSON.parse(readFileSync(path.resolve(__dirname, '../../package.json'), 'utf8')) as { scripts: Record<string, string> };
    // The open chapters are copied in the same command (C711): their folder is not in git, so without it they are missing live.
    expect(pkg.scripts.build).toMatch(/^node scripts\/pack_content\.mjs && node scripts\/open_chapters\.mjs && next build$/);
  });
});
