import { describe, expect, it } from 'vitest';
import { CERT_EXAMPLES, CERT_SCHOOL_EXAMPLE } from '@/demo-fixture/certificate-examples';
import { CERT_DEFS, findCertDef, type CertDoc, type CertType } from './definitions';
import { ASK, askIds, firstNumber, problemsOf, readCells, readSentence, splitFields } from './studio-form';

const doc = (t: CertType, values = {}): CertDoc => ({ def: findCertDef(t)!, template: 'classic', values: { ...CERT_SCHOOL_EXAMPLE, ...CERT_EXAMPLES[t].values, ...values }, rows: CERT_EXAMPLES[t].rows ?? {}, images: {}, options: { stampBox: true, qr: false } });

describe('what the form asks first', () => {
  it('asks few boxes, and every box that must be filled is asked or filled by the tool', () => {
    for (const d of CERT_DEFS) {
      const { ask, more } = splitFields(d, 'simple', {});
      expect(ask.length, d.type).toBeLessThanOrEqual(8);
      expect(new Set([...ask, ...more].map((f) => f.id)).size).toBe(ask.length + more.length);
      const must = d.fields.filter((f) => f.required).map((f) => f.id);
      expect(must.filter((id) => !ASK[d.type].includes(id) && !['number', 'issueDate', 'paymentDate', 'year'].includes(id)), d.type).toEqual([]);
    }
  });
  it('never asks about fees on a transfer certificate up front', () => {
    for (const layout of ['simple', 'cbse']) expect(askIds('transfer', layout, {}).join()).not.toMatch(/dues|fee/i);
    expect(splitFields(findCertDef('transfer')!, 'cbse', {}).more.map((f) => f.id)).toContain('duesMonth');
    expect(splitFields(findCertDef('transfer')!, 'cbse', {}).more.map((f) => f.id)).not.toContain('dues');
  });
  it('asks for a transaction number only when the payment has one', () => {
    expect(askIds('fee-receipt', 'two', { mode: 'Cash' })).not.toContain('transactionId');
    expect(askIds('fee-receipt', 'two', { mode: 'UPI' })).toContain('transactionId');
  });
  it('starts a new school’s numbers at one', () => {
    expect(firstNumber('transfer', '2027-01-01')).toBe('TC/2027/001');
    expect(firstNumber('marksheet', '2027-01-01')).toBe('');
  });
});

describe('problems beside the boxes', () => {
  it('has none for any example', () => {
    for (const d of CERT_DEFS) expect(problemsOf(doc(d.type)), d.type).toEqual([]);
  });
  it('points at the box', () => {
    expect(problemsOf(doc('transfer', { studentName: '', dob: '31/02/2012', schoolName: '' })).map((p) => p.id)).toEqual(['school', 'studentName', 'dob']);
    expect(problemsOf({ ...doc('marksheet'), rows: { subjects: [{ subject: 'Hindi', max: '100', theory: '', practical: '' }] } })[0].text).toMatch(/No marks yet for Hindi/);
    expect(problemsOf({ ...doc('fee-receipt'), rows: { heads: [{ head: 'Tuition fee', amount: '' }] } })).toEqual([{ id: 'rows', text: 'Type the amount.' }]);
  });
});

describe('typing less', () => {
  it('reads a transfer certificate from one sentence', () => {
    expect(readSentence('Aarav Mehta son of Rajesh Mehta and Pooja Mehta, adm 117, DOB 23/4/2012, joined class 1 on 2/4/2018, left class 8, passed', 'transfer')).toEqual({
      studentName: 'Aarav Mehta', fatherName: 'Rajesh Mehta', motherName: 'Pooja Mehta', admissionNo: '117', dob: '2012-04-23', admissionClass: 'class 1', admissionDate: '2018-04-02', lastClass: 'class 8', outcome: 'Passed and promoted',
    });
  });
  it('reads a bonafide from one sentence, and guesses nothing it cannot see', () => {
    expect(readSentence('Diya Nair d/o Suresh Nair, class 7 B, admission no SPS-2020-054, to open a bank account', 'bonafide')).toEqual({ studentName: 'Diya Nair', relation: 'daughter', parentName: 'Suresh Nair', className: '7 B', admissionNo: 'SPS-2020-054', purpose: 'to open a bank account' });
    expect(readSentence('Diya Nair', 'bonafide')).toEqual({ studentName: 'Diya Nair' });
    expect(readSentence('', 'bonafide')).toEqual({});
  });
  it('tells a pasted table from a sentence', () => {
    expect(readCells('a\tb\r\n1\t2\n')).toEqual([['a', 'b'], ['1', '2']]);
    expect(readCells('Diya Nair, class 7')).toBeNull();
  });
});
