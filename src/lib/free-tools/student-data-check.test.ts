import { describe, expect, it } from 'vitest';
import {
  checkStudents,
  compareDob,
  compareGender,
  compareName,
  countChecks,
  correctionLetter,
  editDistance,
  emptyStudent,
  lettersFor,
  mismatchClasses,
  mismatchRows,
  mismatchesCsv,
  readDate,
  studentsWithMismatch,
} from './student-data-check';

const student = (line: string) => {
  const [admission_no, cls, name_in_school, dob_in_school, gender_in_school, name_in_aadhaar, dob_in_aadhaar, gender_in_aadhaar, parent_name = ''] = line.split(',');
  return { ...emptyStudent(), admission_no, class: cls, name_in_school, dob_in_school, gender_in_school, name_in_aadhaar, dob_in_aadhaar, gender_in_aadhaar, parent_name };
};

describe('student data check: names', () => {
  it('separates exact, spacing or capitals, order, initials and short forms', () => {
    expect(compareName('Aarav Sharma', 'Aarav Sharma')).toBe('exact');
    expect(compareName(' Aarav Sharma ', 'Aarav Sharma')).toBe('exact');
    expect(compareName('AARAV  SHARMA', 'Aarav Sharma')).toBe('format');
    expect(compareName('AaravSharma', 'Aarav Sharma')).toBe('format');
    expect(compareName('A.Sharma', 'A Sharma')).toBe('format');
    expect(compareName('Sharma Aarav', 'Aarav Sharma')).toBe('order');
    expect(compareName('R Kumar Verma', 'Ravi Kumar Verma')).toBe('order');
    expect(compareName('Ravi Kumar Verma', 'R. K. Verma')).toBe('order');
    expect(compareName('Md Arif', 'Mohammed Arif')).toBe('order');
    expect(compareName('Mohd. Arif', 'Mohammad Arif')).toBe('order');
    expect(compareName('Ravi Kr Verma', 'Ravi Kumar Verma')).toBe('order');
  });
  it('calls one or two changed letters a likely slip only on names longer than three letters', () => {
    expect(compareName('Aarav Sharma', 'Arav Sharma')).toBe('spelling');
    expect(compareName('Priya Sharma', 'Pirya Sharma')).toBe('spelling');
    expect(compareName('Sharma Arav', 'Aarav Sharma')).toBe('spelling');
    expect(compareName('Mohd Arif', 'Mohammed Aarif')).toBe('spelling');
    expect(compareName('Ram', 'Raj')).toBe('different');
    expect(compareName('Aarav Sharma', 'Kabir Sharma')).toBe('different');
    expect(compareName('Rahul Sharma', 'Rahul Kumar Sharma')).toBe('different');
  });
  it('marks a blank name as missing', () => {
    expect(compareName('', 'Aarav')).toBe('missing');
    expect(compareName('Aarav', '  ')).toBe('missing');
  });
  it('measures edit distance and stops past the limit', () => {
    expect(editDistance('kitten', 'sitting')).toBe(3);
    expect(editDistance('abc', 'abc')).toBe(0);
    expect(editDistance('a', 'abcdefgh', 2)).toBe(3);
  });
});

describe('student data check: dates of birth', () => {
  it('reads the four accepted formats and rejects others', () => {
    for (const s of ['05-04-2015', '5/4/2015', '05.04.2015', '2015-04-05']) expect(readDate(s), s).toEqual({ y: 2015, m: 4, d: 5 });
    for (const s of ['31-02-2015', '05-04-15', '05/04-2015', '2015/04/05', 'Apr 5 2015', '13-13-2015', '']) expect(readDate(s), s).toBeNull();
    expect(readDate('29-02-2016')).toEqual({ y: 2016, m: 2, d: 29 });
    expect(readDate('29-02-2015')).toBeNull();
  });
  it('finds exact, swapped, different, missing and unreadable', () => {
    expect(compareDob('05-04-2015', '2015-04-05')).toBe('exact');
    expect(compareDob('05-04-2015', '04-05-2015')).toBe('swapped');
    expect(compareDob('05-04-2015', '05-04-2016')).toBe('different');
    expect(compareDob('05-04-2015', '06-04-2015')).toBe('different');
    expect(compareDob('', '05-04-2015')).toBe('missing');
    expect(compareDob('5th April 2015', '05-04-2015')).toBe('unreadable');
  });
});

describe('student data check: gender', () => {
  it('normalises the usual words', () => {
    expect(compareGender('M', 'Male')).toBe('exact');
    expect(compareGender('Boy', 'MALE')).toBe('exact');
    expect(compareGender('Girl', 'F')).toBe('exact');
    expect(compareGender('Other', 'Transgender')).toBe('exact');
    expect(compareGender('T', 't')).toBe('exact');
    expect(compareGender('M', 'Female')).toBe('different');
    expect(compareGender('', 'F')).toBe('missing');
    expect(compareGender('X', 'F')).toBe('missing');
  });
});

describe('student data check: results and letters', () => {
  const list = [
    'ADM-1,5A,Aarav Sharma,05-04-2015,M,Aarav Sharma,05-04-2015,Male,',
    'ADM-2,5A,AARAV KUMAR,05-04-2015,M,Aarav Kumar,05-04-2015,M,',
    'ADM-3,5B,Riya Sen,05-04-2015,F,Riya Sen,04-05-2015,F,Meena Sen',
    'ADM-4,4A,Kabir Das,01-01-2016,M,Ishaan Das,01-01-2016,F,',
  ].map(student);
  const checked = checkStudents(list);

  it('counts matching, needing a check and real differences by student', () => {
    expect(countChecks(checked)).toEqual({ rows: 4, allMatching: 1, needCheck: 2, realDifferences: 1 });
  });
  it('sorts differences most serious first', () => {
    const rows = mismatchRows(checked);
    expect(rows.map((r) => `${r.c.student.admission_no}:${r.f.field}:${r.f.finding}`)).toEqual(['ADM-4:name:different', 'ADM-4:gender:different', 'ADM-3:dob:swapped', 'ADM-2:name:format']);
    expect(studentsWithMismatch(checked).map((c) => c.student.admission_no)).toEqual(['ADM-4', 'ADM-3', 'ADM-2']);
  });
  it('compares only the details both records are in the list for', () => {
    expect(checkStudents(list, ['name']).map((c) => c.fields.map((f) => f.field))).toEqual([['name'], ['name'], ['name'], ['name']]);
  });
  it('builds a mismatches CSV', () => {
    const csv = mismatchesCsv(checked);
    expect(csv.split('\r\n')).toHaveLength(5);
    expect(csv).toContain('ADM-3,5B,Riya Sen,Date of birth,05-04-2015,04-05-2015,Day and month swapped,Meena Sen,');
  });
  it('writes one letter per student with a difference, with only the differing details', () => {
    const letters = lettersFor(checked);
    expect(letters.map((l) => l.admissionNo)).toEqual(['ADM-4', 'ADM-3', 'ADM-2']);
    const a3 = correctionLetter(checked[2]);
    expect(a3.salutation).toBe('Dear Meena Sen,');
    expect(a3.fields).toEqual([{ label: 'Date of birth', school: '05-04-2015', aadhaar: '04-05-2015', finding: 'Day and month swapped' }]);
    expect(a3.choices).toEqual(['School record is correct', 'Aadhaar is correct', 'Neither — the correct details are:']);
    expect(correctionLetter(checked[3]).salutation).toBe('Dear parent or guardian,');
    expect(lettersFor(checked, '5A').map((l) => l.admissionNo)).toEqual(['ADM-2']);
    expect(mismatchClasses(checked)).toEqual(['4A', '5A', '5B']);
  });
});
