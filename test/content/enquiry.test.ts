import { existsSync } from 'fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import BookDemoPage from '@/app/book-demo/page';
import ContactPage from '@/app/contact/page';
import { metadata as registerMeta } from '@/app/register-school/page';
import sitemap from '@/app/sitemap';
import { EnquiryForm } from '@/components/marketing/EnquiryForm';
import { EMPTY_PHONE } from '@/components/marketing/PhoneWithCountry';
import { BOOK_DEMO_FAQS } from '@/content/faqs';
import { CALL_WHEN, checkEnquiry, enquiryBody, type EnquiryKind, type EnquiryValues } from '@/lib/leads/enquiry';

// One short enquiry form on every door of the website: three things from a school, email never required, one page for a
// demo with the old pages redirected to it.

const values = (over: Partial<EnquiryValues> = {}): EnquiryValues => ({
  enquirer: 'school',
  contactName: 'Asha Example',
  phone: { ...EMPTY_PHONE, phone: '98765 43210' },
  schoolName: 'Made-up Valley School, Palwal',
  message: '',
  contactEmail: '',
  callWhen: '',
  studentCountBand: '',
  headache: '',
  startWith: '',
  ...over,
});
const required = (kind: EnquiryKind) => [...renderToStaticMarkup(h(EnquiryForm, { kind })).matchAll(/<(?:input|select|textarea)[^>]*\bid="([^"]+)"[^>]*>/g)].filter((m) => /aria-required="true"/.test(m[0])).map((m) => m[1]);

describe('the enquiry form', () => {
  it('asks a school for three things: name, WhatsApp number, school and city', () => {
    const three = (k: string) => [`${k}-contactName`, `${k}-phone`, `${k}-schoolName`];
    expect(required('demo')).toEqual(three('demo'));
    expect(required('callback')).toEqual(three('callback'));
    expect(required('quote')).toEqual([...three('quote'), 'quote-studentCountBand']);
    expect(required('contact')).toEqual([...three('contact'), 'contact-message']);
    for (const kind of ['demo', 'callback'] as const) {
      expect(checkEnquiry(kind, values())).toEqual({});
      expect(Object.keys(checkEnquiry(kind, values({ contactName: '', phone: EMPTY_PHONE, schoolName: ' ' })))).toEqual(['contactName', 'phone', 'schoolName']);
    }
    expect(Object.keys(checkEnquiry('quote', values()))).toEqual(['studentCountBand']);
  });

  it('checks an email only when one is typed', () => {
    expect(checkEnquiry('demo', values({ contactEmail: 'office@school.test' }))).toEqual({});
    expect(Object.keys(checkEnquiry('demo', values({ contactEmail: 'office@' })))).toEqual(['contactEmail']);
  });

  it('asks only a school for the school’s name on the contact form, and sends none for a parent', () => {
    for (const enquirer of ['parent', 'other'] as const) {
      const v = values({ enquirer, schoolName: 'Typed before the choice changed', message: 'Hello' });
      expect(checkEnquiry('contact', { ...v, schoolName: '' })).toEqual({});
      expect(enquiryBody('contact', v, '')).not.toHaveProperty('schoolName');
    }
    expect(enquiryBody('contact', values({ enquirer: 'parent', message: 'Hello' }), '')).toMatchObject({ source: 'contact', orgType: 'Parent', requirements: 'Hello' });
    expect(Object.keys(checkEnquiry('contact', values({ schoolName: '' })))).toEqual(['schoolName', 'message']);
  });

  it('sends the taps as words Control shows, within the intake route’s limits, and the honeypot as typed', () => {
    const v = values({ callWhen: 'Call tomorrow', studentCountBand: '200-500', headache: 'Fees', startWith: 'A few classes first' });
    expect(enquiryBody('demo', v, 'bot')).toEqual({
      source: 'book_demo',
      contactName: 'Asha Example',
      contactPhone: '98765 43210',
      countryCode: '+91',
      schoolName: 'Made-up Valley School, Palwal',
      preferredTime: 'Call tomorrow',
      studentCountBand: '200-500',
      requirements: 'Biggest headache: Fees\nStart with: A few classes first',
      contactEmail: '',
      website: 'bot',
    });
    for (const c of CALL_WHEN) expect(c.value.length).toBeLessThanOrEqual(16);
  });

  it('puts no typed detail in the page address: no field but the honeypot and the radio choice has a name', () => {
    for (const kind of ['demo', 'callback', 'quote', 'contact'] as const) {
      const names = [...renderToStaticMarkup(h(EnquiryForm, { kind })).matchAll(/<(?:input|select|textarea)[^>]*\sname="([^"]+)"/g)].map((m) => m[1]);
      expect(names.filter((n) => n !== 'website' && n !== 'contact-enquirer')).toEqual([]);
    }
  });
});

describe('the pages', () => {
  it('/book-demo leads with the form, gives a call link and keeps the pilot section', () => {
    const html = renderToStaticMarkup(h(BookDemoPage));
    expect(html.indexOf('id="demo-contactName"')).toBeLessThan(html.indexOf('What happens next'));
    expect(html).toContain('href="tel:+91');
    expect(html).toContain('href="https://wa.me/');
    expect(html).toContain('id="pilot"');
    expect(new Set(BOOK_DEMO_FAQS.map((f) => f.question)).size).toBe(BOOK_DEMO_FAQS.length);
  });

  it('/contact gives the phone, WhatsApp, email and address before the form, and #callback still lands', () => {
    const html = renderToStaticMarkup(h(ContactPage));
    const at = ['href="tel:+91', 'href="https://wa.me/', 'href="mailto:', 'Office', 'id="contact-contactName"', 'id="callback"', 'id="callback-phone"'].map((s) => html.indexOf(s));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it('no page says anything about a money-back guarantee in its questions', () => {
    expect(JSON.stringify(BOOK_DEMO_FAQS)).not.toMatch(/money.?back/i);
  });

  it('/register-school is out of search and out of the sitemap', () => {
    expect(registerMeta.robots).toEqual({ index: false, follow: true });
    expect(sitemap().map((e) => new URL(e.url).pathname)).not.toContain('/register-school');
  });

  it('/get-started and /start-pilot are gone and go to /book-demo in one step, on both hosts', async () => {
    // @ts-expect-error -- next.config.js is CommonJS
    const config = (await import('../../next.config.js')).default as { redirects: () => Promise<{ source: string; has?: unknown[]; destination: string; permanent: boolean }[]> };
    const all = await config.redirects();
    for (const source of ['/get-started', '/start-pilot']) {
      expect(existsSync(`src/app${source}/page.tsx`)).toBe(false);
      const rules = all.filter((r) => r.source === source);
      expect(rules.map((r) => [Boolean(r.has), r.destination, r.permanent])).toEqual([
        [true, 'https://www.schoolingroot.com/book-demo', true],
        [false, '/book-demo', true],
      ]);
    }
  });
});
