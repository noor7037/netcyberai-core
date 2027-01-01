import type { CertType } from '../definitions';
import { achievementSheet } from './achievement';
import { letterSheet } from './letter';
import type { Sheet } from './ops';
import type { SheetDoc, SheetLang } from './parts';
import { receiptSheet } from './receipt';
import { reportCardSheet } from './report-card';
import { salaryPairs, salarySheet } from './salary';
import { transferSheet } from './transfer';

// The nine documents the free tools print. The school app's own register keeps its drawing (../render.ts) until it
// moves here too.

export type { SheetDoc, SheetLang, SheetOptions } from './parts';
export type { Sheet } from './ops';

// The ways each document can sit on paper; the first is what it opens with.
export const LAYOUTS: Record<CertType, { id: string; name: string; note: string }[]> = {
  transfer: [
    { id: 'simple', name: 'Simple', note: 'Only the lines you fill' },
    { id: 'cbse', name: 'CBSE style', note: 'Every usual CBSE line' },
  ],
  bonafide: [
    { id: 'two', name: 'Two on a page', note: 'Family copy and file copy' },
    { id: 'full', name: 'Full page', note: 'One letter on A4' },
  ],
  study: [
    { id: 'two', name: 'Two on a page', note: 'Family copy and file copy' },
    { id: 'full', name: 'Full page', note: 'One letter on A4' },
  ],
  character: [
    { id: 'full', name: 'Full page', note: 'One letter on A4' },
    { id: 'two', name: 'Two on a page', note: 'Family copy and file copy' },
  ],
  birth: [
    { id: 'two', name: 'Two on a page', note: 'Family copy and file copy' },
    { id: 'full', name: 'Full page', note: 'One letter on A4' },
  ],
  salary: [
    { id: 'two', name: 'Two copies', note: 'Employee and office' },
    { id: 'one', name: 'One copy', note: 'Half an A4 sheet' },
  ],
  marksheet: [{ id: 'full', name: 'Full page', note: 'One card on A4' }],
  'fee-receipt': [
    { id: 'two', name: 'Two copies', note: 'Parent and office' },
    { id: 'three', name: 'Three copies', note: 'Parent, office, accounts' },
    { id: 'one', name: 'One copy', note: 'Half an A4 sheet' },
  ],
  achievement: [{ id: 'full', name: 'Landscape', note: 'One certificate on A4' }],
};

// A transfer certificate crosses states, so it opens in both languages; everything else opens in English.
export const defaultLang = (t: CertType): SheetLang => (t === 'transfer' ? 'both' : 'en');

export function drawSheet(doc: SheetDoc): Sheet {
  switch (doc.def.type) {
    case 'transfer':
      return transferSheet(doc);
    case 'marksheet':
      return reportCardSheet(doc);
    case 'fee-receipt':
      return receiptSheet(doc);
    case 'salary':
      return salarySheet(doc);
    case 'achievement':
      return achievementSheet(doc);
    default:
      return letterSheet(doc);
  }
}

// Many documents in one file: a page each, except salary slips, which sit two to a page.
export const drawSheets = (docs: SheetDoc[]): Sheet[] => (docs[0]?.def.type === 'salary' ? salaryPairs(docs) : docs.map(drawSheet));
