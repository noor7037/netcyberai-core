import { describe, expect, it } from 'vitest';
import { EMPTY_PROFILE, type KeyValueStore } from '@/lib/free-tools/school-profile';
import { STUDIO_KEY, cleanSettings, profileLogo, profileSignature, readSettings, schoolValues, writeSettings, EMPTY_SETTINGS } from './studio-settings';

const LOGO = 'data:image/png;base64,iVBORw0KGgo=';

function memoryStore(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
}

describe('studio settings', () => {
  it('keeps only known documents, their own layouts and short strings', () => {
    const s = cleanSettings({
      layouts: { transfer: 'cbse', bonafide: 'cbse', nope: 'two' },
      lang: 'both',
      subjects: ['English', '', 42, 'Hindi'],
      next: { bonafide: 'SPS/BC/2026/113', marksheet: '14', transfer: 42 },
      year: '2026-27',
      studentName: 'never kept',
    });
    expect(s).toEqual({ layouts: { transfer: 'cbse' }, lang: 'both', next: { bonafide: 'SPS/BC/2026/113' }, year: '2026-27', subjects: ['English', 'Hindi'] });
    expect(cleanSettings(null)).toEqual(EMPTY_SETTINGS);
  });
  it('reads and writes fail-soft', () => {
    const store = memoryStore();
    expect(writeSettings({ ...EMPTY_SETTINGS, layouts: { bonafide: 'full' }, next: { study: 'SC/9' }, year: '2026-27' }, store)).toBe(true);
    expect(readSettings(store).next.study).toBe('SC/9');
    store.data.set(STUDIO_KEY, '{not json');
    expect(readSettings(store)).toEqual(EMPTY_SETTINGS);
    expect(readSettings(null)).toEqual(EMPTY_SETTINGS);
    const full: KeyValueStore = { getItem: () => null, removeItem: () => undefined, setItem: () => { throw new Error('full'); } };
    expect(writeSettings(EMPTY_SETTINGS, full)).toBe(false);
  });
});

describe('school profile in the studio', () => {
  const saved = { ...EMPTY_PROFILE, schoolName: ' Sunrise Public School ', place: 'Panipat', udise: '0000', signName: 'Dr. K. Malhotra', logo: LOGO, logoAspect: 2 };
  it('gives only the filled fields, and the saved pictures', () => {
    expect(schoolValues(saved)).toEqual({ schoolName: 'Sunrise Public School', place: 'Panipat', udise: '0000', signName: 'Dr. K. Malhotra' });
    expect(schoolValues(EMPTY_PROFILE)).toEqual({});
    expect(profileLogo(saved)).toEqual({ src: LOGO, aspect: 2 });
    expect(profileLogo(EMPTY_PROFILE)).toBeUndefined();
    expect(profileSignature({ ...saved, signature: LOGO, signatureAspect: 3 })).toEqual({ src: LOGO, aspect: 3 });
  });
});
