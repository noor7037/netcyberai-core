import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { IdCard } from '@/components/students/IdCard';
import {
  cardDate,
  cardSizeMm,
  cardsPerA4,
  classLabelOf,
  ID_CARD_TEMPLATES,
  initialsOf,
  isIdCardTemplate,
  ORIENTATION,
  toIdCardStudent,
  type IdCardSchool,
  type IdCardStudentRow,
} from '@/lib/students/id-card';
import { settingsSchemaFor } from '@/lib/frameworks/settings-schemas';

// C565: what each student ID card shows, from the record, and nothing made up.

const ROW: IdCardStudentRow = {
  student_id: 'stu-1',
  name: '  Asha  Kumari Verma ',
  admission_no: 'ADM-2024-0042',
  roll_no: '17',
  dob: '2014-03-09',
  class_name: 'Class 8 A',
  grade: '8',
  section: 'A',
  guardian_phone: '+91 98765 43210',
};
const SCHOOL: IdCardSchool = { name: 'Illustrative Public School', logoUrl: null, signatureSrc: 'data:image/png;base64,iVBORw0KGgo=', sessionLabel: '2026-27', validTill: '2027-03-31' };
const QR = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 41 41"><path fill="#ffffff" d="M0 0h41v41H0z"/></svg>';

describe('the card data (C565)', () => {
  it('maps a full record', () => {
    const s = toIdCardStudent(ROW, 'https://storage.example/photo.jpg');
    expect(s).toEqual({
      studentId: 'stu-1',
      name: 'Asha  Kumari Verma',
      initials: 'AV',
      classLabel: '8-A',
      rollNo: '17',
      admissionNo: 'ADM-2024-0042',
      dob: '2014-03-09',
      bloodGroup: null,
      guardianPhone: '+91 98765 43210',
      photoUrl: 'https://storage.example/photo.jpg',
    });
  });

  it('leaves off what the record does not have, never inventing it', () => {
    const s = toIdCardStudent({ ...ROW, admission_no: ' ', roll_no: null, dob: null, grade: null, section: null, class_name: null, guardian_phone: '' }, null);
    expect(s.admissionNo).toBeNull();
    expect(s.rollNo).toBeNull();
    expect(s.dob).toBeNull();
    expect(s.classLabel).toBeNull();
    expect(s.guardianPhone).toBeNull();
    expect(s.photoUrl).toBeNull();
  });

  it('keeps a blood group only in a known form', () => {
    expect(toIdCardStudent({ ...ROW, blood_group: 'b+' }, null).bloodGroup).toBe('B+');
    expect(toIdCardStudent({ ...ROW, blood_group: 'AB-' }, null).bloodGroup).toBe('AB-');
    expect(toIdCardStudent({ ...ROW, blood_group: 'unknown' }, null).bloodGroup).toBeNull();
  });

  it('class label: grade-section when both are kept, else the class name', () => {
    expect(classLabelOf({ class_name: 'Nursery Rose', grade: null, section: null })).toBe('Nursery Rose');
    expect(classLabelOf({ class_name: '8-A', grade: '8', section: null })).toBe('8-A');
    expect(classLabelOf({ class_name: null, grade: '10', section: 'B' })).toBe('10-B');
  });

  it('initials', () => {
    expect(initialsOf('asha')).toBe('A');
    expect(initialsOf('Mohammed Abdul Rahman')).toBe('MR');
    expect(initialsOf('   ')).toBe('?');
  });

  it('dates are the stored calendar day', () => {
    expect(cardDate('2014-03-09', 'en')).toBe('09 Mar 2014');
    expect(cardDate(null, 'en')).toBeNull();
    expect(cardDate('not a date', 'en')).toBeNull();
  });

  it('CR80 size, both ways round, and the A4 sheet', () => {
    expect(cardSizeMm('classic')).toEqual({ width: 85.6, height: 54 });
    expect(cardSizeMm('lanyard')).toEqual({ width: 54, height: 85.6 });
    expect(cardsPerA4('classic')).toEqual({ columns: 2, rows: 4 });
    expect(cardsPerA4('heritage')).toEqual({ columns: 3, rows: 3 });
    expect(ID_CARD_TEMPLATES.filter((t) => ORIENTATION[t] === 'portrait').length).toBeGreaterThan(0);
    expect(ID_CARD_TEMPLATES.filter((t) => ORIENTATION[t] === 'landscape').length).toBeGreaterThan(0);
  });

  it('the school setting offers exactly the five designs', () => {
    const field = settingsSchemaFor('students')?.fields.find((f) => f.key === 'id_card_template');
    expect(field && 'options' in field ? field.options?.map((o) => o.value) : null).toEqual([...ID_CARD_TEMPLATES]);
    expect(isIdCardTemplate('classic')).toBe(true);
    expect(isIdCardTemplate('gold')).toBe(false);
  });
});

describe('the five designs (C565)', () => {
  const student = toIdCardStudent(ROW, null);
  const render = (template: (typeof ID_CARD_TEMPLATES)[number], side: 'front' | 'back', qr: string | null = QR) =>
    renderToStaticMarkup(createElement(IdCard, { template, side, student, school: SCHOOL, qrSvg: qr }));

  for (const template of ID_CARD_TEMPLATES) {
    it(`${template}: the front has the details and a small QR; the guardian's phone is on the back only`, () => {
      const front = render(template, 'front');
      const back = render(template, 'back');
      const { width, height } = cardSizeMm(template);
      expect(front).toContain(`width:${width}mm;height:${height}mm`);
      expect(front).toContain('Asha  Kumari Verma');
      expect(front).toContain('ADM-2024-0042');
      expect(front).toContain('09 Mar 2014');
      expect(front).toContain('Illustrative Public School');
      expect(front).toContain('data-id-card-qr');
      expect(front).toMatch(/data-id-card-qr[^>]*width:(1[7-9]|2[0-2])(\.\d+)?mm/);
      expect(front).toContain('data-id-card-initials'); // no photo: the initials, never an empty box
      expect(front).not.toContain('98765');
      expect(back).toContain('+91 98765 43210');
      expect(back).toContain('data-id-card-signature');
      expect(back).toContain('Valid till 31 Mar 2027');
      // Colours only from the design tokens: no colour written by hand on the card.
      expect(`${front}${back}`.replace(QR, '')).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(/i);
    });
  }

  it('no guardian phone on record: none on the back; no card issued yet: a note where the QR goes', () => {
    const s = toIdCardStudent({ ...ROW, guardian_phone: null }, null);
    const back = renderToStaticMarkup(createElement(IdCard, { template: 'classic', side: 'back', student: s, school: SCHOOL, qrSvg: null }));
    expect(back).not.toContain('data-id-card-guardian');
    const front = render('classic', 'front', null);
    expect(front).not.toContain('data-id-card-qr');
    expect(front).toContain('The code appears once the card is issued');
  });
});
