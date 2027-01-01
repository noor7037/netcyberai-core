import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import SchoolInstallPage from '@/app/school-app/page';
import TeacherInstallPage from '@/app/teacher-app/page';
import ProductPage from '@/app/products/[slug]/page';
import TopperRootPage from '@/app/topperroot/page';
import CompareSchoolDayPage from '@/app/compare/school-day/page';
import sitemap from '@/app/sitemap';
import { GET as getLlmsTxt } from '@/app/llms.txt/route';
import { GET as getLlmsFullTxt } from '@/app/llms-full.txt/route';
import { VideoEmbed } from '@/components/content/VideoEmbed';
import { wrap } from '@/lib/email/templates';
import { appJsonLd, videoJsonLd } from '@/lib/seo';

describe('Part T growth additions (T1–T5)', () => {
  it('T1: appJsonLd generates per-app SoftwareApplication metadata without ratings, reviews, or unpriced offers', () => {
    const cases = [
      { key: 'school' as const, name: 'SchoolingRoot', os: 'Web', url: 'https://www.schoolingroot.com/school-app' },
      { key: 'teacher' as const, name: 'TeacherRoot', os: 'Web', url: 'https://www.schoolingroot.com/teacher-app' },
      { key: 'family' as const, name: 'TopperRoot', os: 'Web, Android', url: 'https://www.schoolingroot.com/topperroot' },
      { key: 'focus' as const, name: 'Focus Lock', os: 'Android', url: 'https://www.schoolingroot.com/products/focus-lock' },
    ];
    for (const c of cases) {
      const ld = appJsonLd(c.key) as Record<string, unknown>;
      expect(ld['@type']).toBe('SoftwareApplication');
      expect(ld.name).toBe(c.name);
      expect(ld.applicationCategory).toBe('EducationalApplication');
      expect(ld.operatingSystem).toBe(c.os);
      expect(ld.url).toBe(c.url);
      expect((ld.publisher as Record<string, unknown>)?.name).toBe('SchoolingRoot');
      expect((ld.creator as Record<string, unknown>)?.name).toBe('NetCyberAI');
      expect(ld.isPartOf).toBeTruthy();
      expect((ld.isRelatedTo as unknown[]).length).toBe(3);
      expect(ld.aggregateRating).toBeUndefined();
      expect(ld.review).toBeUndefined();
      expect(ld.offers).toBeUndefined();
    }
  });

  it('T1 & T2: renders SoftwareApplication JSON-LD and concise definition copy on all four app pages without rating fields', () => {
    const schoolHtml = renderToStaticMarkup(h(SchoolInstallPage));
    const teacherHtml = renderToStaticMarkup(h(TeacherInstallPage));
    const familyHtml = renderToStaticMarkup(h(TopperRootPage));
    const focusHtml = renderToStaticMarkup(h(ProductPage, { params: { slug: 'focus-lock' } }));

    expect(schoolHtml).toContain('"name":"SchoolingRoot"');
    expect(schoolHtml).toContain('connected school management and parent engagement web app for principals');
    expect(teacherHtml).toContain('"name":"TeacherRoot"');
    expect(teacherHtml).toContain('mobile-first daily web app for classroom teachers');
    expect(familyHtml).toContain('"name":"TopperRoot"');
    expect(familyHtml).toContain('an AI tutor and study app for children and parents');
    expect(focusHtml).toContain('"name":"Focus Lock"');
    expect(focusHtml).toContain('Android app by NetCyberAI that keeps games, videos, social apps and browsers closed');

    for (const html of [schoolHtml, teacherHtml, familyHtml, focusHtml]) {
      expect(html).not.toContain('aggregateRating');
      expect(html).not.toContain('"review"');
    }
  });

  it('T3: /compare/school-day renders all 6 comparison rows honestly and appears in sitemap and llms files', async () => {
    const html = renderToStaticMarkup(h(CompareSchoolDayPage));
    expect(html).toContain('<table');
    for (const row of ['Attendance', 'Homework', 'Marks', 'Report cards', 'Fees', 'Parent updates']) {
      expect(html).toContain(row);
    }

    const entries = sitemap();
    expect(entries.some((e) => e.url === 'https://www.schoolingroot.com/compare/school-day')).toBe(true);

    const llms = await getLlmsTxt().text();
    const llmsFull = await getLlmsFullTxt().text();
    expect(llms).toContain('https://www.schoolingroot.com/compare/school-day');
    expect(llmsFull).toContain('https://www.schoolingroot.com/compare/school-day');
  });

  it('T4: videoJsonLd and VideoEmbed render youtube-nocookie click-to-load markup without autoplay', () => {
    const ld = videoJsonLd({
      youtubeId: 'abc123XYZ',
      name: 'SchoolingRoot walkthrough',
      description: 'How principals use SchoolingRoot daily.',
      uploadDate: '2026-12-11',
      duration: 'PT2M30S',
    }) as Record<string, unknown>;
    expect(ld['@type']).toBe('VideoObject');
    expect(ld.embedUrl).toBe('https://www.youtube-nocookie.com/embed/abc123XYZ');

    const html = renderToStaticMarkup(h(VideoEmbed, { youtubeId: 'abc123XYZ', title: 'SchoolingRoot walkthrough' }));
    expect(html).toContain('<button');
    expect(html).not.toContain('<iframe');
    expect(html).not.toContain('autoplay=1');
  });

  it('T5: email footer includes Search SchoolingRoot on Google', () => {
    const html = wrap('<p>Update</p>');
    expect(html).toContain('Search SchoolingRoot on Google');
  });
});
