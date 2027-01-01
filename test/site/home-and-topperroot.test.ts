import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import HomePage from '@/app/page';
import NotFound from '@/app/not-found';
import TopperRootPage from '@/app/topperroot/page';
import { CTASection } from '@/components/home/CTASection';
import { classShelves } from '@/content/class-shelf';
import { plans } from '@/content/pricing';
import { STUDY_CLASSES } from '@/content/study-coverage';
import { INSTALL_WORDS } from '@/lib/install/install-words';
import { pageMeta } from '@/lib/seo';

const words = (html: string) => html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const links = (html: string) => [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);

describe('the home page (Noor, 1 Jan 2027)', () => {
  const html = renderToStaticMarkup(h(HomePage));
  const text = words(html);

  it('says what it is, has one h1, and never calls itself an ERP', () => {
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(text).toContain('One school record. Everyone on the same page.');
    expect(text).toContain('A truly AI-powered schooling ecosystem');
    expect(text).toContain('Smarter Schooling. Brighter Futures.');
    expect(text).not.toMatch(/\bERP\b/);
    expect(text).not.toMatch(/money.?back|never (sends? )?an? automat/i);
  });

  it('opens with exactly two doors, one for a school and one for a family', () => {
    const hero = html.slice(0, html.indexOf('</ul>'));
    expect(links(hero)).toEqual(['/book-demo', '/topperroot']);
  });

  it('takes its price from the pricing data, worked example included', () => {
    const low = Math.min(...plans.flatMap((p) => (p.price ? [p.price.monthly] : [])));
    expect(text).toContain(`From ₹ ${low}`.replace('₹ ', '₹'));
    expect(text).toContain(`₹${(500 * low).toLocaleString('en-IN')} a month`);
    expect(readFileSync('src/components/home/PriceLine.tsx', 'utf8')).not.toMatch(/₹\d/);
  });

  it('asks five questions', () => {
    expect(html.match(/<details/g)).toHaveLength(5);
  });
});

describe('/topperroot, the page for a parent', () => {
  const html = renderToStaticMarkup(h(TopperRootPage));
  const text = words(html);

  it('leads to the app, never to the school form or the old addresses', () => {
    const to = links(html);
    expect(to).toContain('/family');
    expect(to).toContain('/family/install');
    for (const bad of ['/book-demo', '/contact', '/get-started', '/products/family-app', '/solutions/families']) expect(to, bad).not.toContain(bad);
    expect(html).not.toContain('<form');
    expect(text).not.toMatch(/ask us about family plans/i);
  });

  it('lists the chapters of the covered classes, counted from the books, and no other class', () => {
    const shelves = classShelves();
    expect(shelves.map((s) => s.classLevel)).toEqual([...STUDY_CLASSES]);
    const { books } = JSON.parse(readFileSync('reader/content/books.json', 'utf8')) as { books: { class: number; chapters: unknown[] }[] };
    for (const s of shelves) {
      expect(s.chapters).toBe(books.filter((b) => b.class === s.classLevel).reduce((n, b) => n + b.chapters.length, 0));
      expect(s.subjects.join(' ')).not.toContain('fam.subject');
    }
    expect(html).not.toMatch(/<th scope="row"[^>]*>Class (<!-- -->)?11</);
  });

  it('says what each child may open today, as the app decides it', () => {
    // src/lib/family/modules.ts: one free subject per child, the rest with Family Plus, which has no price.
    expect(readFileSync('src/lib/family/modules.ts', 'utf8')).toContain('One free subject per child');
    expect(text).toContain('Each child has one subject free');
    expect(text).toContain('has no price yet');
  });
});

describe('the closing band', () => {
  it('offers a school one demo, and a family the app', () => {
    const school = links(renderToStaticMarkup(h(CTASection)));
    expect(school[0]).toBe('/book-demo');
    expect(school[1]).toMatch(/^https:\/\/wa\.me\//);
    expect(school).toHaveLength(2);
    expect(links(renderToStaticMarkup(h(CTASection, { audience: 'family' })))).toEqual(['/family', '/family/install']);
  });
});

describe('the page that is not there', () => {
  it('gives four ways on', () => {
    expect(links(renderToStaticMarkup(h(NotFound)))).toEqual(['/', '/free-tools', '/pricing', '/topperroot']);
  });
});

describe('old TopperRoot addresses', () => {
  it('reach the new page in one hop on both sites', async () => {
    // @ts-expect-error -- next.config.js is CommonJS
    const config = (await import('../../next.config.js')).default as { redirects: () => Promise<{ source: string; has?: unknown; destination: string; permanent: boolean }[]> };
    const all = await config.redirects();
    for (const source of ['/products/family-app', '/solutions/families']) {
      const other = all.find((r) => !r.has && r.source === source);
      expect(other).toMatchObject({ destination: '/topperroot', permanent: true });
      // On netcyberai.com the first rule that matches wins: it must be the exact one, not the section's.
      const first = all.find((r) => r.has && (r.source === source || r.source === `/${source.split('/')[1]}/:path*`));
      expect(first).toMatchObject({ source, destination: 'https://www.schoolingroot.com/topperroot', permanent: true });
    }
    expect(all.some((r) => !r.has && r.source === '/topperroot')).toBe(false);
  });
});

describe('the installed apps', () => {
  it('are called the same on the install pages as on the phone', () => {
    const named = { family: 'family', teacher: 'teacher', school: 'school' } as const;
    for (const [app, file] of Object.entries(named) as ['family' | 'teacher' | 'school', string][]) {
      const { name } = JSON.parse(readFileSync(`public/${file}.webmanifest`, 'utf8')) as { name: string };
      for (const lang of ['en', 'hi'] as const) {
        expect(INSTALL_WORDS[lang][app].name).toBe(name);
        expect(INSTALL_WORDS[lang][app].what).toContain(name);
        expect(INSTALL_WORDS[lang][app].steps[0]).toContain(name);
      }
    }
    for (const m of [pageMeta.schoolInstall, pageMeta.teacherInstall, pageMeta.familyInstall]) expect(`${m.title} ${m.description}`).not.toMatch(/SchoolingRoot (School|Family|Teacher)\b/);
  });
});
