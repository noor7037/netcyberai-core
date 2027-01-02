import { readFileSync, readdirSync } from 'fs';
import { describe, expect, it } from 'vitest';

// C716: a lab runs in a sandboxed frame, in the tutor's answer and in the chapter reader. The frame allows what the labs
// use, and no more.
const view = readFileSync('src/components/family/blocks/LabBlockView.tsx', 'utf8');
const reader = readFileSync('reader/reader.js', 'utf8').match(/<iframe class="labframe"[^>]*>/)?.[0] ?? '';
const labs = ['labs/engine.js', 'labs/lib.js', ...readdirSync('labs/templates').filter((f) => f.endsWith('.js')).map((f) => `labs/templates/${f}`)].map((f) => [f, readFileSync(f, 'utf8')] as const);

describe('the lab frame', () => {
  it('runs scripts and answer forms on our own address, and cannot open a window or move the app', () => {
    for (const html of [view, reader]) expect(html.match(/sandbox="([^"]*)"/)?.[1].split(' ').sort()).toEqual(['allow-forms', 'allow-same-origin', 'allow-scripts']);
  });

  it('blocks nothing a lab needs: some have answer forms, and none opens a window, a dialog, a download or another page', () => {
    expect(labs.length).toBeGreaterThan(5);
    expect(labs.some(([, js]) => js.includes('<form'))).toBe(true);
    for (const [file, js] of labs) expect([file, js.match(/window\.open\(|\btarget=["']_|\b(alert|confirm|prompt)\(|\.download\b|(window\.)?top\.location/)?.[0] ?? null]).toEqual([file, null]);
  });
});
