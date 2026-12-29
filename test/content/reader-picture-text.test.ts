import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// C674: lesson pictures whose words sat on top of each other. These are the causes that can be read from the file:
// words broken by a find-and-replace and a label with no words.
const files = (readdirSync('reader/content', { recursive: true }) as string[]).filter((f) => /[\\/]u\.[^\\/]+\.json$/.test(f));
type Step = { svg?: string; texts?: Record<string, { en: string; hi: string }> };
const pictures = files.flatMap((f) => {
  const chapter = JSON.parse(readFileSync(join('reader/content', f), 'utf8')) as { topics: { id: string; steps: Step[] }[] };
  return chapter.topics.flatMap((t) => t.steps.flatMap((s, i) => (s.svg ? [{ at: `${f} ${t.id}[${i}]`, svg: s.svg, texts: s.texts ?? {} }] : [])));
});

describe('the words of every lesson picture', () => {
  it('finds the pictures', () => expect(pictures.length).toBeGreaterThan(4000));

  it('has English and Hindi for every label', () => {
    const missing = pictures.flatMap((p) =>
      [...p.svg.matchAll(/data-t="([^"]+)"/g)].filter((m) => !p.texts[m[1]]?.en || !p.texts[m[1]]?.hi).map((m) => `${p.at} ${m[1]}`)
    );
    expect(missing).toEqual([]);
  });

  it('has no Hindi word broken by a find-and-replace', () => {
    const broken = pictures.flatMap((p) => Object.values(p.texts).filter((t) => /परीक्षणोस्टे|परीक्षणर|चरण्स/.test(t.hi)).map((t) => `${p.at} ${t.hi}`));
    expect(broken).toEqual([]);
  });
});
