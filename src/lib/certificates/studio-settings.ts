import { browserStore, cleanProfile, type KeyValueStore, type SchoolProfile } from '@/lib/free-tools/school-profile';
import { CERT_DEFS, type CertImage, type CertType, type CertValues } from './definitions';
import { LAYOUTS, type SheetLang } from './sheet';

// What the certificate studio remembers in this browser, and how it fills
// in the school details saved for every free tool (school-profile.ts).
//
//   - Studio settings: how each document sits on paper, the language, the
//     next certificate number, the academic year and the subjects a class
//     takes. None of it is about a person.
//   - Never: a student's details, photo or a stamp. Those stay in the
//     studio's memory and are gone when the tab closes.

export const STUDIO_KEY = 'nca-free-tool:certificate-studio';

export interface StudioSettings {
  layouts: Partial<Record<CertType, string>>;
  lang: SheetLang | ''; // blank until the visitor picks one
  next: Partial<Record<CertType, string>>; // the next certificate number to issue
  year: string; // academic year, such as 2026-27
  subjects: string[]; // the last report card's subjects, in order
}

export const EMPTY_SETTINGS: StudioSettings = { layouts: {}, lang: '', next: {}, year: '', subjects: [] };

// Only known documents, their own layouts and short strings; anything
// else in storage is dropped.
export function cleanSettings(input: unknown): StudioSettings {
  const src = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const obj = (x: unknown) => (x && typeof x === 'object' ? (x as Record<string, unknown>) : {});
  const out: StudioSettings = {
    layouts: {},
    lang: src.lang === 'en' || src.lang === 'both' ? src.lang : '',
    next: {},
    year: typeof src.year === 'string' ? src.year.slice(0, 20) : '',
    subjects: Array.isArray(src.subjects) ? src.subjects.filter((x): x is string => typeof x === 'string' && x.trim() !== '').slice(0, 14).map((x) => x.slice(0, 60)) : [],
  };
  for (const d of CERT_DEFS) {
    const l = obj(src.layouts)[d.type];
    if (typeof l === 'string' && LAYOUTS[d.type].some((x) => x.id === l)) out.layouts[d.type] = l;
    const n = obj(src.next)[d.type];
    if (typeof n === 'string' && n.trim() && d.numberField !== 'rollNo') out.next[d.type] = n.slice(0, 30);
  }
  return out;
}

export function readSettings(store: KeyValueStore | null = browserStore()): StudioSettings {
  if (!store) return { ...EMPTY_SETTINGS };
  try {
    const raw = store.getItem(STUDIO_KEY);
    return raw ? cleanSettings(JSON.parse(raw)) : { ...EMPTY_SETTINGS };
  } catch {
    return { ...EMPTY_SETTINGS };
  }
}

export function writeSettings(s: StudioSettings, store: KeyValueStore | null = browserStore()): boolean {
  if (!store) return false;
  try {
    store.setItem(STUDIO_KEY, JSON.stringify(cleanSettings(s)));
    return true;
  } catch {
    return false;
  }
}

// Studio fields that the saved school profile also holds, by the same id.
export const PROFILE_SCHOOL_IDS = ['schoolName', 'schoolNameHi', 'board', 'affiliation', 'schoolCode', 'udise', 'address', 'phone', 'email', 'place', 'signName', 'signTitle'] as const;

// The saved school's fields by the ids a document prints them under.
export function schoolValues(p: SchoolProfile): CertValues {
  const out: CertValues = {};
  for (const id of PROFILE_SCHOOL_IDS) if (p[id].trim()) out[id] = p[id].trim();
  return out;
}

const picture = (src: string, aspect: number): CertImage | undefined => (src && aspect > 0 ? { src, aspect } : undefined);
export const profileLogo = (p: SchoolProfile) => picture(p.logo, p.logoAspect);
export const profileSignature = (p: SchoolProfile) => picture(p.signature, p.signatureAspect);
