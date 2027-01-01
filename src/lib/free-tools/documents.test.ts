import { describe, expect, it } from 'vitest';
import { PERCENTAGE_EXAMPLE, FEE_STRUCTURE_EXAMPLE, ID_CARD_EXAMPLE } from '@/demo-fixture/school-documents-example';
import { FORM_FIELDS, chosenFields, formLines, startFields, startPapers, FORM_PAPERS } from './admission-form';
import { momentOf, reminderHref, reminderText, remindersCsv, remindersFrom, type Reminder } from './fee-reminder';
import { feeSheet, payDays, timesAYear } from './fee-structure';
import { cardsFrom, matchedKeys, photoKey } from './id-list';
import { readStudentList } from './list/columns';
import { cgpaOf, indicative, percentageReport, type PercentInput } from './percentage';

const rs = (n: string) => `₹${n}`;
const pc = (n: number) => `${n}%`;

describe('a fee reminder', () => {
  const r: Reminder = { student: 'Diya Nair', className: '5 A', amount: '4500', due: '2027-01-10', about: 'January', phone: '98111 22233' };
  const school = { name: 'Sunrise Public School', nameHi: '', upi: 'sunrise@upi', phone: '0180 000 0000' };
  it('follows the due date', () => {
    expect([momentOf('2027-01-10', '2027-01-05'), momentOf('2027-01-10', '2027-01-10'), momentOf('2027-01-10', '2027-01-12'), momentOf('', '2027-01-12')]).toEqual(['before', 'today', 'after', 'before']);
  });
  it('names the child, the amount and the date, and offers time', () => {
    const en = reminderText(r, school, 'en', 'before');
    for (const x of ['Diya Nair (Class 5 A)', `January fee of ${rs('4,500')}`, '10/01/2027', 'already paid, thank you', 'a little more time', '0180 000 0000', 'sunrise@upi', 'Sunrise Public School']) expect(en).toContain(x);
    const hi = reminderText(r, school, 'hi', 'before');
    for (const x of ['कक्षा 5 A', `जनवरी की फ़ीस ${rs('4,500')}`, 'थोड़ा और समय']) expect(hi).toContain(x);
    expect(reminderText(r, school, 'both', 'before')).toBe(`${hi}\n\n${en}`);
  });
  it('never threatens, whatever the date', () => {
    for (const when of ['before', 'today', 'after'] as const)
      for (const lang of ['en', 'hi'] as const) expect(reminderText(r, school, lang, when)).not.toMatch(/late fee|fine|penalty|defaulter|not be allowed|strict|immediately|action|जुर्माना|कार्रवाई|विलंब|दंड|तुरंत/i);
  });
  it('reads well with almost nothing filled in', () => {
    const bare = { ...r, student: '', className: '', amount: '', due: '', about: '', phone: '' };
    expect(reminderText(bare, { name: '', upi: '', phone: '' }, 'en', 'before')).toContain('the school fee for your child is due soon.');
    expect(reminderText(bare, { name: '', upi: '', phone: '' }, 'hi', 'before')).toContain('आपके बच्चे की स्कूल की फ़ीस');
  });
  it('opens WhatsApp for that family only', () => {
    expect(reminderHref(r.phone, 'नमस्ते')).toBe(`https://wa.me/919811122233?text=${encodeURIComponent('नमस्ते')}`);
    expect(reminderHref('', 'x')).toBe('https://wa.me/?text=x');
  });
  it('makes one for each family that owes, and says what is missing', () => {
    const rows = remindersFrom(readStudentList([['Name', 'Class', 'Amount due', 'Mobile', 'Due date'], ['Diya Nair', '5 A', '4,500', '98111 22233', '15-Jan-2027'], ['Kabir Singh', '5 A', '0', '98111 22234', ''], ['Meera Pillai', '5 A', '', '98111 22235', ''], ['Rohan Das', '5 A', rs('2000'), '', '15/01/2027']]), { due: '2027-01-10', about: '' });
    expect(rows.map((x) => [x.r.student, x.problem, x.r.due])).toEqual([['Diya Nair', '', '2027-01-15'], ['Meera Pillai', 'No amount', expect.any(String)], ['Rohan Das', 'No mobile number', '2027-01-15']]);
    expect(remindersCsv([{ ...r, student: '=1+1' }], () => 'a\nb').split('\n')[1]).toMatch(/^"?'=1\+1/);
  });
});

describe('a fee structure', () => {
  it('counts each fee as often as its heading says', () => {
    expect(['Tuition fee a month', 'Quarterly fee', 'Half-yearly exam fee', 'Annual charges', 'Admission fee, once', 'Term fee', 'मासिक शुल्क'].map(timesAYear)).toEqual([12, 4, 2, 1, 1, 0, 12]);
    const f = feeSheet(FEE_STRUCTURE_EXAMPLE, true);
    expect(f.rows[0].total).toBe(3000 + 4000 + 1400 * 12);
    expect(f.rows[0].cells).toEqual(['3,000', '4,000', '1,400']);
    expect(f.note).toContain('12 times');
  });
  it('prints no total it cannot be sure of', () => {
    expect(feeSheet({ columns: ['Class', 'Term fee', 'Annual'], rows: [['1', '100', '200']] }, true).hasTotal).toBe(false);
    expect(feeSheet({ columns: ['Class', 'Tuition', 'Total'], rows: [['1', '100', '100']] }, true).hasTotal).toBe(false);
    expect(feeSheet({ columns: ['Class', 'A', 'B'], rows: [['1', '12x', '5']] }, true).problems).toHaveLength(1);
  });
  it('writes the days parents pay by from April', () => {
    expect(payDays('Quarterly', 10)).toEqual(['10 April', '10 July', '10 October', '10 January']);
    expect(payDays('Monthly', 5)).toHaveLength(12);
    expect(payDays('', 5)).toEqual([]);
  });
});

describe('identity cards from a list', () => {
  const list = readStudentList(ID_CARD_EXAMPLE);
  it('makes a card for each student with the facts the card prints', () => {
    const { students, problems } = cardsFrom(list, new Map());
    expect(problems).toEqual([]);
    expect(students).toHaveLength(8);
    expect(students[0]).toMatchObject({ name: 'Aarav Mehta', classLabel: '5 A', admissionNo: '1201', bloodGroup: 'B+', photoUrl: null });
  });
  it('matches photo files by admission number, name, or class and roll', () => {
    const photos = new Map([['1201.JPG', 'a'], ['diya nair.png', 'b'], ['5A-3.jpeg', 'c'], ['holiday.jpg', 'd']].map(([f, s]) => [photoKey(f), s]));
    const { students } = cardsFrom(list, photos);
    expect(students.slice(0, 4).map((s) => s.photoUrl)).toEqual(['a', 'b', 'c', null]);
    expect(matchedKeys(students, photos).size).toBe(3);
  });
  it('never takes a bare roll number for an admission number, and says which date it could not read', () => {
    const out = cardsFrom(readStudentList([['Name', 'Class', 'Roll No', 'Adm No', 'DOB'], ['Aarav Mehta', '5 A', '1', '1201', 'soon'], ['', '5 A', '2', '1202', '']]), new Map([['1', 'x']]));
    expect(out.students).toHaveLength(1);
    expect(out.students[0].photoUrl).toBeNull();
    expect(out.problems.join(' ')).toMatch(/soon.*left off/);
  });
});

describe('a percentage and a CGPA', () => {
  const run = (p: Partial<PercentInput>) => percentageReport({ ...PERCENTAGE_EXAMPLE, ...p });
  const stats = (p: Partial<PercentInput>) => run(p).report!.sections.find((s) => s.kind === 'stats')!.items.map((i) => i.value);
  it('works out marks, by total and by subject', () => {
    expect(stats({ mode: 'total' })).toEqual([pc(82.4), 'A2', '9.0']);
    expect(stats({ mode: 'subjects' })).toEqual([pc(82.4), 'A2', '9.0']);
    expect(stats({ mode: 'total', scale: 'A:80, B:60, C:0' })).toEqual([pc(82.4), 'A']);
  });
  it('uses CBSE’s own formula for a CGPA', () => {
    expect(indicative(8.6)).toBe(81.7);
    expect(cgpaOf([9, 8, 10, 9, 8])).toBe(8.8);
    expect(stats({ mode: 'grades', grades: ['A2', 'B1', 'A1', 'A2', 'B1'] })).toEqual(['8.8', pc(83.6)]);
  });
  it('says what is wrong in place of a wrong answer', () => {
    expect(run({ mode: 'total', got: '600' }).errors).toHaveLength(1);
    expect(run({ mode: 'cgpa', cgpa: '11' }).errors).toHaveLength(1);
    expect(run({ mode: 'grades', grades: ['A1', 'E1', 'A1', 'A1', 'A1'] }).errors[0]).toMatch(/no grade point/);
    expect(run({ mode: 'grades', grades: ['A1', '', 'A1', 'A1', 'A1'] }).errors).toHaveLength(1);
  });
});

describe('an admission form', () => {
  it('never offers an Aadhaar number, and gives a reason for every question', () => {
    for (const f of [...FORM_FIELDS, ...FORM_PAPERS]) expect(`${f.en} ${f.hi}`).not.toMatch(/aadhaar|आधार/i);
    for (const f of FORM_FIELDS) expect(f.why.length, f.id).toBeGreaterThan(10);
  });
  it('keeps what a school cannot do without, and lays every chosen question out once', () => {
    expect(chosenFields(new Set()).map((f) => f.id)).toEqual(FORM_FIELDS.filter((f) => f.always).map((f) => f.id));
    const all = chosenFields(new Set(FORM_FIELDS.map((f) => f.id)));
    const lines = formLines(all);
    expect(lines.flat()).toEqual(all);
    for (const l of lines) expect(l.reduce((a, f) => a + f.w, 0)).toBeLessThanOrEqual(12);
    expect(startFields().size).toBeGreaterThan(10);
    expect(startPapers().has('birth')).toBe(true);
  });
});
