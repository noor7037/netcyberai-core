import { describe, expect, it } from 'vitest';
import { NAMES_FOR_TEST, subjectNamed, subjectUnder } from '@/lib/contracts/subject-names';
import { SUBJECT_IDS } from '@/lib/contracts/subjects';
import { LANGUAGES } from '@/lib/family/languages';
import { en } from '@/lib/i18n/messages/en';
import { hi } from '@/lib/i18n/messages/hi';

// C720: a school names its subjects in its own words and its own language; one table reads them for every board.
describe('the names schools give their subjects', () => {
  it('every subject is known by its English and its Hindi name in the app', () => {
    for (const id of SUBJECT_IDS) {
      expect(subjectNamed((en as Record<string, string>)[`fam.subject.${id}`]), `${id} en`).toBe(id);
      expect(subjectNamed((hi as Record<string, string>)[`fam.subject.${id}`]), `${id} hi`).toBe(id);
    }
  });

  it('a language is known by its own name in its own script', () => {
    for (const l of LANGUAGES) expect(subjectNamed(l.native), l.english).toBe(l.english.toLowerCase());
  });

  it('reads the common short names, other spellings and other scripts', () => {
    const want: Record<string, string> = {
      Maths: 'mathematics', ' MATHS ': 'mathematics', 'S.S.T.': 'social_science', 'E.V.S.': 'evs', 'G.K.': 'general_knowledge', 'Science & Technology': 'science', 'Life Science': 'biology',
      'Biological Science': 'biology', 'Physical Science': 'physical_science', 'Book-keeping and Accountancy': 'accountancy', Civics: 'political_science', Oriya: 'odia', Bangla: 'bengali',
      हिन्दी: 'hindi', हिंदी: 'hindi', अंग्रेज़ी: 'english', अंग्रेजी: 'english', इंग्रजी: 'english', 'परिसर अभ्यास': 'evs', கணிதம்: 'mathematics', 'సాంఘిక శాస్త్రం': 'social_science', ವಿಜ್ಞಾನ: 'science',
    };
    for (const [name, id] of Object.entries(want)) expect(subjectNamed(name), name).toBe(id);
  });

  it('no name stands for two subjects', () => {
    const all = Object.entries({ ...NAMES_FOR_TEST.names }).flatMap(([id, names]) => names!.map((n) => [n, id] as const));
    for (const [name, id] of all) expect(subjectNamed(name), name).toBe(id);
    for (const [id, names] of Object.entries(NAMES_FOR_TEST.parts)) for (const n of names!) expect([subjectUnder(n), subjectNamed(n)], n).toEqual([id, null]);
  });

  it('guesses nothing', () => {
    for (const name of ['', '  ', 'Origami', 'Library', 'Games', 'Class teacher period', 'II', 'Second Language', 'English and Hindi']) {
      expect(subjectNamed(name), name).toBeNull();
      expect(subjectUnder(name), name).toBeNull();
    }
  });

  it('puts a part, a paper or a level of a subject under it for the child, and never fills a part from the library', () => {
    const under: Record<string, string> = { Algebra: 'mathematics', 'Geometry': 'mathematics', 'English II': 'english', 'English Grammar': 'english', 'Maths (Standard)': 'mathematics', 'Hindi (Second Language)': 'hindi', 'Mathematics Part 1': 'mathematics', 'History and Political Science': 'history' };
    for (const [name, id] of Object.entries(under)) {
      expect(subjectUnder(name), name).toBe(id);
      expect(subjectNamed(name), name).toBeNull();
    }
  });
});
