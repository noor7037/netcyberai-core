import { describe, expect, it } from 'vitest';
import { textToTable } from '../list/table';
import { readCell, readTimetable } from './timetable-read';

const read = (t: string) => readTimetable(textToTable(t)).entries.map((e) => `${e.day} ${e.period} ${e.class} ${e.subject}/${e.teacher}`);

describe('reading a timetable as it stands in Excel', () => {
  it('splits a period into subject and teacher in the usual ways', () => {
    for (const s of ['Maths (Anita)', 'Maths - Anita', 'Maths/Anita', 'Maths\nAnita', 'Maths, Anita', 'Maths: Anita']) expect(readCell(s), s).toEqual({ subject: 'Maths', teacher: 'Anita' });
    expect(readCell('Social Science (A. Verma)')).toEqual({ subject: 'Social Science', teacher: 'A. Verma' });
    for (const s of ['', 'Lunch', 'RECESS', '-', 'मध्यावकाश']) expect(readCell(s), s).toBeNull();
    expect(readCell('Maths')).toEqual({ subject: 'Maths', teacher: '' });
  });
  it('a grid for each class, one under the other', () => {
    expect(read('5 A\t1\t2\nMon\tMaths (Anita)\tEnglish (Ravi)\nTue\tHindi (Suresh)\tLunch\n\nClass 5 B\nDay\tI\tII\nMonday\tEnglish (Ravi)\tMaths (Anita)')).toEqual([
      'Mon 1 5 A Maths/Anita', 'Mon 2 5 A English/Ravi', 'Tue 1 5 A Hindi/Suresh', 'Mon 1 5 B English/Ravi', 'Mon 2 5 B Maths/Anita',
    ]);
  });
  it('one sheet for the whole school, with the day written once', () => {
    expect(read('Day\tClass\tP1\tP2\nMon\t5 A\tMaths (Anita)\tHindi (Suresh)\n\t5 B\tHindi (Suresh)\tMaths (Anita)\nTue\t5 A\tArt (Neha)\t')).toEqual([
      'Mon 1 5 A Maths/Anita', 'Mon 2 5 A Hindi/Suresh', 'Mon 1 5 B Hindi/Suresh', 'Mon 2 5 B Maths/Anita', 'Tue 1 5 A Art/Neha',
    ]);
    expect(read('सोमवार\nकक्षा\t1\t2\n5 A\tMaths (Anita)\tHindi (Suresh)')).toEqual(['Mon 1 5 A Maths/Anita', 'Mon 2 5 A Hindi/Suresh']);
  });
  it('the days across the top', () => {
    expect(read('Class 7 C\nPeriod\tMon\tTue\tWed\n1\tMaths (Anita)\tArt (Neha)\t\nBreak\n2\tHindi (Suresh)\t\tMaths (Anita)')).toHaveLength(4);
  });
  it('a plain list, and a count of periods with no teacher', () => {
    expect(read('Day\tPeriod\tClass\tSubject\tTeacher\nMon\t1\t5A\tMaths\tAnita')).toEqual(['Mon 1 5A Maths/Anita']);
    expect(readTimetable(textToTable('5 A\t1\t2\nMon\tMaths\tHindi (Suresh)')).noTeacher).toBe(1);
  });
});
