import { describe, expect, it } from 'vitest';
import {
  admitProposal,
  enquiryProposal,
  fieldsFromOcrText,
  fillEmpty,
  parseDocumentAnswer,
  readDob,
  readPhone,
  stripAadhaar,
} from '@/lib/admissions/document-fields';
import { passportCrop, PASSPORT_RATIO } from '@/lib/admissions/passport-photo';
import { hasAadhaarNumber } from '@/lib/privacy/aadhaar';

// C566: the admission autofill's clean-up (JSON or OCR text -> fields), the Aadhaar strip, and "only the EMPTY fields
// are filled". Every name, number and address is made up; the Aadhaar-shaped numbers are synthetic (test/fixtures).

const TODAY = '2026-12-05';
const AADHAAR = '2345 6789 0124';

describe('the model’s JSON answer', () => {
  it('reads the fields, converts the date and gender, and drops keys outside the schema', () => {
    const got = parseDocumentAnswer(
      '```json\n' +
        JSON.stringify({
          document: 'transfer_certificate',
          child_name: '  Meera   Example ',
          dob: '05/09/2016',
          gender: 'Girl',
          father_name: 'Sunil Example',
          mother_name: 'Asha Example',
          guardian_name: null,
          address: 'Ward 4, Model Town, Karnal',
          previous_school: 'Example Public School',
          last_class: 'IV',
          phones: ['+91 98123 45678', '098765 43210', '12345'],
          religion: 'not asked for',
        }) +
        '\n```',
      TODAY
    );
    expect(got).toEqual({
      document: 'transfer_certificate',
      aadhaarStripped: false,
      fields: {
        child_name: 'Meera Example',
        dob: '2016-09-05',
        gender: 'female',
        father_name: 'Sunil Example',
        mother_name: 'Asha Example',
        guardian_name: null,
        address: 'Ward 4, Model Town, Karnal',
        previous_school: 'Example Public School',
        last_class: 'IV',
        phones: ['9812345678', '9876543210'],
      },
    });
  });

  it('is null for an answer that is not one JSON object', () => {
    expect(parseDocumentAnswer('Sorry, the photo is blurred.', TODAY)).toBeNull();
    expect(parseDocumentAnswer('[{"child_name": "A"}]', TODAY)).toBeNull();
    expect(parseDocumentAnswer('{"child_name": ', TODAY)).toBeNull();
  });

  it('never returns an Aadhaar number: stripped from every field, and said so', () => {
    const got = parseDocumentAnswer(
      JSON.stringify({
        document: 'aadhaar_card',
        child_name: `Meera Example ${AADHAAR}`,
        dob: `05/09/2016\n${AADHAAR}`,
        address: `House 12, Karnal 132001, Aadhaar ${AADHAAR.replace(/ /g, '')}`,
        father_name: AADHAAR,
        previous_school: '2345-6789-0125', // Aadhaar-LIKE (a misread check digit) is stripped too
        phones: [AADHAAR, '919812345678'],
      }),
      TODAY
    )!;
    expect(got.aadhaarStripped).toBe(true);
    expect(got.document).toBe('aadhaar_card');
    expect(got.fields.child_name).toBe('Meera Example');
    expect(got.fields.dob).toBe('2016-09-05');
    expect(got.fields.address).toBe('House 12, Karnal 132001, Aadhaar');
    expect(got.fields.father_name).toBeNull();
    expect(got.fields.previous_school).toBeNull();
    expect(got.fields.phones).toEqual([]);
    const all = JSON.stringify(got);
    expect(hasAadhaarNumber(all)).toBe(false);
    expect(all).not.toMatch(/2345.?6789.?012/);
  });

  it('Devanagari digits are digits for the strip and the date', () => {
    expect(stripAadhaar('नाम २३४५ ६७८९ ०१२४').stripped).toBe(true);
    expect(readDob('०५/०९/२०१६', TODAY)).toBe('2016-09-05');
  });
});

describe('dates and phones', () => {
  it('reads India’s day-first dates and refuses impossible or future ones', () => {
    expect(readDob('5-9-2016', TODAY)).toBe('2016-09-05');
    expect(readDob('05.09.2016', TODAY)).toBe('2016-09-05');
    expect(readDob('5th September, 2016', TODAY)).toBe('2016-09-05');
    expect(readDob('2016-09-05', TODAY)).toBe('2016-09-05');
    expect(readDob('31/02/2016', TODAY)).toBeNull();
    expect(readDob('05/09/2030', TODAY)).toBeNull();
    expect(readDob('sometime in 2016', TODAY)).toBeNull();
  });

  it('a phone is a ten-digit Indian mobile; a bare twelve-digit run is never one', () => {
    expect(readPhone('98123-45678')).toBe('9812345678');
    expect(readPhone('+91 98123 45678')).toBe('9812345678');
    expect(readPhone('919812345678')).toBeNull();
    expect(readPhone('0172 2345678')).toBeNull();
  });
});

describe('the capture OCR’s text (the fallback)', () => {
  it('reads labelled lines only, and strips an Aadhaar number', () => {
    const text = [
      'GOVERNMENT SCHOOL TRANSFER CERTIFICATE',
      'Name of the pupil: Meera Example',
      "Father's Name: Sunil Example",
      "Mother's Name : Asha Example",
      'Date of Birth: 05/09/2016',
      'Sex: Female',
      'Class in which the pupil last studied: IV',
      'Name of the school: Example Public School',
      'Address - Ward 4, Karnal',
      'Mobile No. 98123 45678',
      `Aadhaar: ${AADHAAR}`,
    ].join('\n');
    const got = fieldsFromOcrText(text, TODAY);
    expect(got.fields).toEqual({
      child_name: 'Meera Example',
      dob: '2016-09-05',
      gender: 'female',
      father_name: 'Sunil Example',
      mother_name: 'Asha Example',
      guardian_name: null,
      address: 'Ward 4, Karnal',
      previous_school: 'Example Public School',
      last_class: 'IV',
      phones: ['9812345678'],
    });
    expect(hasAadhaarNumber(JSON.stringify(got))).toBe(false);
  });

  it('an Aadhaar card’s own gender line', () => {
    expect(fieldsFromOcrText('पुरुष / MALE', TODAY).fields.gender).toBe('male');
  });
});

describe('filling the form: only what is empty', () => {
  const fields = parseDocumentAnswer(
    JSON.stringify({ child_name: 'Meera Example', dob: '05/09/2016', gender: 'F', father_name: 'Sunil Example', mother_name: 'Asha Example', previous_school: 'Example Public School', last_class: 'IV', address: 'Ward 4, Karnal', phones: ['9812345678', '9876543210'] }),
    TODAY
  )!.fields;
  const label = (k: string) => k;
  const gender = (g: string) => g;

  it('the enquiry form: an empty field is filled, a typed one is kept', () => {
    const form = { childName: '', guardianName: 'Typed Guardian', phone: '  ', classId: 'c1', note: '' };
    const { next, filled } = fillEmpty(form, enquiryProposal(fields, label, gender));
    expect(filled).toEqual(['childName', 'phone', 'note']);
    expect(next.childName).toBe('Meera Example');
    expect(next.guardianName).toBe('Typed Guardian');
    expect(next.phone).toBe('9812345678');
    expect(next.classId).toBe('c1');
    // The rest goes into the note: the mother (the father is the parent), the second phone, the school and the address.
    expect(next.note.split('\n')).toEqual(['dob: 05-09-2016', 'gender: female', 'mother: Asha Example', 'phone: 9876543210', 'previous_school: Example Public School', 'last_class: IV', 'address: Ward 4, Karnal']);
  });

  it('Admit: the date of birth and the gender, only when empty', () => {
    expect(fillEmpty({ admissionNo: '', dob: '2016-01-01', gender: '' }, admitProposal(fields))).toEqual({ next: { admissionNo: '', dob: '2016-01-01', gender: 'female' }, filled: ['gender'] });
  });
});

describe('the passport crop', () => {
  it('is 35:45, inside the picture, for a wide and a tall photo', () => {
    for (const [w, h] of [[1600, 1200], [1200, 1600], [450, 350]]) {
      for (const shift of [-1, 0, 1]) {
        const c = passportCrop(w, h, shift);
        expect(Math.abs(c.sw / c.sh - PASSPORT_RATIO)).toBeLessThan(0.01);
        expect(c.sx).toBeGreaterThanOrEqual(0);
        expect(c.sy).toBeGreaterThanOrEqual(0);
        expect(c.sx + c.sw).toBeLessThanOrEqual(w);
        expect(c.sy + c.sh).toBeLessThanOrEqual(h);
      }
    }
    expect(passportCrop(1600, 1200)).toEqual({ sx: 334, sy: 0, sw: 933, sh: 1200 });
  });
});
