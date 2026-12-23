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
    expect(speak).toEqual(expect.arrayContaining(['./reader/content/**', './reader/reader.js', './content/tech/lessons/**']));
  });
});
