import { describe, expect, it } from 'vitest';
import { SUBJECT_IDS, isSubject, stageSubjects, subjectsOfClass } from '@/lib/family/subjects';
import { INDIAN_STATES } from '@/lib/contracts/indian-states';
import { en } from '@/lib/i18n/messages/en';
import { hi } from '@/lib/i18n/messages/hi';

// Wave A step 2a (C264): a child studies the subjects of their class. Each stage has its school subjects; the catalog
// adds any other known subject it holds for the class; Nursery to UKG have none (their module is Wave B).
describe('the subjects of a class', () => {
  it('follows the stages: 1–2, 3–5, 6–10, 11–12; none before Class 1', () => {
    expect(stageSubjects(-1)).toEqual([]);
    expect(stageSubjects(1)).toEqual(['mathematics', 'english', 'hindi']);
    expect(stageSubjects(4)).toEqual(['mathematics', 'evs', 'english', 'hindi']);
    expect(stageSubjects(8)).toEqual(['mathematics', 'science', 'social_science', 'english', 'hindi']);
    expect(stageSubjects(12)).toContain('physics');
  });

  it('ICSE (CISCE) Classes 9 and 10 study the separate sciences and History and Civics with Geography (C272)', () => {
    const icse = ['mathematics', 'physics', 'chemistry', 'biology', 'history', 'geography', 'english', 'hindi'];
    expect(stageSubjects(9, 'CISCE')).toEqual(icse);
    expect(stageSubjects(10, 'CISCE')).toEqual(icse);
    // Every other board, and CISCE's other classes, keep the stage's subjects.
    expect(stageSubjects(9, 'CBSE')).toEqual(stageSubjects(9));
    expect(stageSubjects(9, 'ST-UP')).toEqual(stageSubjects(9));
    expect(stageSubjects(8, 'CISCE')).toEqual(stageSubjects(8));
    // ISC keeps the twelve subjects its catalog file holds.
    expect(stageSubjects(11, 'CISCE')).toHaveLength(12);
    expect(stageSubjects(11, 'CISCE').every((s) => stageSubjects(11).includes(s))).toBe(true);
    expect(subjectsOfClass(10, ['physics', 'sanskrit'], 'CISCE')).toEqual([...icse, 'sanskrit']);
  });

  it('a state board’s class has the state’s own language, after English (C720)', () => {
    expect(stageSubjects(8, 'ST-MH')).toEqual(['mathematics', 'science', 'social_science', 'english', 'marathi', 'hindi']);
    expect(stageSubjects(1, 'ST-KA')).toEqual(['mathematics', 'english', 'kannada', 'hindi']);
    expect(stageSubjects(12, 'ST-WB', 'commerce')).toContain('bengali');
    // Tamil Nadu's board teaches Tamil and English: no Hindi, and the NCERT Hindi book does not bring it back.
    expect(subjectsOfClass(9, ['hindi', 'sanskrit'], 'ST-TN')).toEqual(['mathematics', 'science', 'social_science', 'english', 'tamil', 'sanskrit']);
    // Every state's languages are known subjects, and CBSE or a class before Class 1 is as it was.
    for (const st of INDIAN_STATES) expect(stageSubjects(9, `ST-${st.code.slice(3)}`).every(isSubject), st.name).toBe(true);
    expect(stageSubjects(9, 'CBSE')).toEqual(stageSubjects(9));
    expect(stageSubjects(0, 'ST-MH')).toEqual([]);
  });

  it('adds the catalog’s other known subjects after the stage’s, and ignores anything unknown', () => {
    expect(subjectsOfClass(9, ['science', 'sanskrit', 'astrology'])).toEqual(['mathematics', 'science', 'social_science', 'english', 'hindi', 'sanskrit']);
    expect(subjectsOfClass(0, ['mathematics'])).toEqual([]);
    expect(isSubject('astrology')).toBe(false);
  });

  it('every subject has its name in English and Hindi', () => {
    for (const id of SUBJECT_IDS) {
      expect((en as Record<string, string>)[`fam.subject.${id}`], id).toBeTruthy();
      expect((hi as Record<string, string>)[`fam.subject.${id}`], id).toMatch(/[ऀ-ॿ]/);
    }
  });
});
