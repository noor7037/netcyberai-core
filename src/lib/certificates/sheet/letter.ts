import { dateInWords, formatDate } from '../words';
import { academicYear, classLabel, purposeSentence } from './data';
import { INK, Pen, SOFT, moved, tint, type Run, type Sheet } from './ops';
import { ctxOf, exampleTag, label, letterhead, photo, seal, signature, signer, strip, title, watermark, type Cell, type Ctx, type SheetDoc } from './parts';

// Bonafide, study, character and date of birth certificates: one short letter. Two to a page (one for the family, one for the
// office file) or one on a full page, from the same words.

interface Words {
  titleEn: string;
  titleHi: string;
  en: Run[][];
  hi: Run[];
}

const HINDI_RELATION: Record<string, string> = { son: 'पुत्र', daughter: 'पुत्री' };

function words(c: Ctx): Words {
  const { v, doc } = c;
  const T = (t: string): Run => ({ t, font: 'serif' });
  const B = (t: string): Run => ({ t, font: 'serifB' });
  const H = (t: string): Run => ({ t, font: 'deva' });
  const HB = (t: string): Run => ({ t, font: 'serifB' });
  const name: Run = { t: v('studentName') || '____________________', font: 'serifB', fill: c.accent, z: 1.16 };
  const cls = [classLabel(v('className')), v('section')].filter(Boolean).join(' ');
  const year = v('year') || academicYear(v('issueDate'));
  const parent = v('parentName');
  const adm = v('admissionNo');
  const type = doc.def.type;
  const rel = v('relation') || 'ward';
  const child = [T('This is to certify that '), name, ...(parent ? [T(`, ${type === 'character' ? 'ward' : rel} of `), B(parent)] : []), ...(adm && type === 'character' ? [T(' (admission number '), B(adm), T(')')] : [])];
  const purpose = purposeSentence(v('purpose'));
  const dob = v('dob');
  // "पुत्री [name]" is how a school writes it; a ward comes after the guardian's name: "[name] के पाल्य".
  const hiParent = (r: string, names = [parent]): Run[] => {
    const who = names.filter(Boolean).flatMap((n, k) => [...(k ? [H(' एवं ')] : []), HB(n)]);
    if (!who.length) return [];
    return HINDI_RELATION[r] ? [H(`, ${HINDI_RELATION[r]} `), ...who] : [H(', '), ...who, H(' के पाल्य')];
  };
  const hiChild = [H('प्रमाणित किया जाता है कि '), { ...name, font: 'serifB' as const }, ...hiParent(type === 'character' ? 'ward' : rel), ...(adm && type === 'character' ? [H(' (प्रवेश संख्या '), HB(adm), H(')')] : [])];
  const plainClass = cls.replace(/^Class\s+/i, '');

  if (type === 'birth') {
    const past = v('status').startsWith('studied');
    const mother = v('motherName');
    const parents = [...(parent ? [B(parent)] : []), ...(mother ? [T(parent ? ' and ' : ''), B(mother)] : [])];
    return {
      titleEn: 'Date of Birth Certificate',
      titleHi: 'जन्म तिथि प्रमाण पत्र',
      en: [
        [T('This is to certify that '), name, ...(parents.length ? [T(`, ${rel} of `), ...parents] : []), T(past ? ', was a student of this school' : ', is a student of this school'), ...(cls ? [T(past ? ', last in ' : ', studying in '), B(cls)] : []), T('. In the school’s admission register the date of birth is '), B(formatDate(dob) || '____________'), T('.')],
        [...(v('proof') ? [T('Paper seen at admission: '), B(v('proof').replace(/\.$/, '')), T('. ')] : []), ...(purpose ? [T(purpose.replace(/^It is/, 'This certificate is'))] : [])],
      ].filter((x) => x.length),
      hi: [H('प्रमाणित किया जाता है कि '), { ...name, font: 'serifB' as const }, ...hiParent(rel, [parent, mother]), H(', इस विद्यालय के विद्यार्थी '), H(past ? 'थे' : 'हैं'), H('। विद्यालय के प्रवेश रजिस्टर में इनकी जन्म तिथि '), HB(formatDate(dob) || '________'), H(' दर्ज है।')],
    };
  }

  if (type === 'character') {
    const conduct = v('conduct').toLowerCase();
    const span = v('period').match(/^(\S.*?)\s+(?:to|till|से)\s+(\S.*?)(?:\s+तक)?$/i); // "2014-15 to 2025-26" reads "से ... तक" in Hindi
    return {
      titleEn: 'Character Certificate',
      titleHi: 'चरित्र प्रमाण पत्र',
      en: [
        [...child, T(', was a student of this school'), ...(cls ? [T(' up to '), B(cls)] : []), T(' during '), B(v('period') || '____________'), T('.')],
        [T('In this time the student’s character and conduct were '), B(conduct || '____________'), T('.'), ...(v('participation') ? [T(` The student took part in ${v('participation').replace(/\.$/, '')}.`)] : []), ...(v('discipline') ? [T(` ${v('discipline').replace(/\.?$/, '.')}`)] : [])],
        [T('We wish the student every success.'), ...(purpose ? [T(` ${purpose.replace(/^It is/, 'This certificate is')}`)] : [])],
      ],
      hi: [...hiChild, H(', सत्र '), ...(span ? [HB(span[1]), H(' से '), HB(span[2]), H(' तक ')] : [HB(v('period') || '________'), H(' में ')]), H('इस विद्यालय के विद्यार्थी रहे।'), ...(conduct ? [H(' इस अवधि में विद्यार्थी का चरित्र एवं आचरण '), H(({ excellent: 'उत्कृष्ट', 'very good': 'बहुत अच्छा', good: 'अच्छा', satisfactory: 'संतोषजनक' } as Record<string, string>)[conduct] ?? ''), H(' रहा।')] : [])],
    };
  }
  const past = v('status').startsWith('was') || v('status') === 'studied';
  const study = type === 'study';
  const admitted = formatDate(v('admissionDate'));
  return {
    titleEn: study ? 'Study Certificate' : 'Bonafide Certificate',
    titleHi: study ? 'अध्ययन प्रमाण पत्र' : 'बोनाफाइड प्रमाण पत्र',
    en: [
      [
        ...child,
        T(study ? (past ? ', studied in ' : ', is studying in ') : past ? ', was a bonafide student of this school and studied in ' : ', is a bonafide student of this school, studying in '),
        B(cls || 'Class ____'),
        T(study ? ' of this school in the academic year ' : ' in the academic year '),
        B(year || '________'),
        T('.'),
        ...(admitted ? [T(' The student was admitted on '), B(admitted), T('.')] : []),
      ],
      [...(dob ? [T('The date of birth in the school’s records is '), B(formatDate(dob)), T(` (${dateInWords(dob)}).`)] : []), ...(purpose ? [T(`${dob ? ' ' : ''}${purpose.replace(/^It is/, 'This certificate is')}`)] : [])],
    ].filter((x) => x.length),
    hi: [...hiChild, H(', सत्र '), HB(year || '________'), H(` में इस विद्यालय की कक्षा `), HB(plainClass || '____'), H(past ? ' के नियमित विद्यार्थी थे।' : ' के नियमित विद्यार्थी हैं।'), ...(dob ? [H(' विद्यालय अभिलेख के अनुसार जन्म तिथि '), HB(formatDate(dob)), H(' है।')] : []), H(' यह प्रमाण पत्र अभिभावक के अनुरोध पर जारी किया जाता है।')],
  };
}

// Left of the middle, where the second copy's own top line never meets it.
export function cutLine(p: Pen, y: number, w = 210) {
  p.line(6, y, w - 6, y, tint(INK, 0.45), 0.18, [1.6, 1.4]);
  p.rect(18, y - 2, 16, 4, { fill: '#FFFFFF' });
  p.text(26, y + 0.9, 'Cut here', { size: 6.5, fill: SOFT, anchor: 'middle' });
}

// The facts a desk looks for first, above the sentence.
const letterCells = (c: Ctx): Cell[] =>
  c.doc.def.type === 'birth'
    ? [
        { en: 'Admission number', hi: 'प्रवेश संख्या', value: c.v('admissionNo'), w: 0.9 },
        { en: 'Date of birth', hi: 'जन्म तिथि', value: formatDate(c.v('dob')), w: 0.8 },
        { en: 'In words', hi: 'शब्दों में', value: dateInWords(c.v('dob')), w: 1.9 },
      ].filter((x) => x.value)
    : [
    { en: 'Admission number', hi: 'प्रवेश संख्या', value: c.v('admissionNo') },
    { en: 'Class and section', hi: 'कक्षा', value: [classLabel(c.v('className')).replace(/^Class\s+/i, ''), c.v('section')].filter(Boolean).join(' ') },
    { en: c.doc.def.type === 'character' ? 'Period' : 'Academic year', hi: 'सत्र', value: c.doc.def.type === 'character' ? c.v('period') : c.v('year') || academicYear(c.v('issueDate')) },
  ].filter((x) => x.value);

// What a date of birth letter must say for itself: only the registrar of births issues a birth certificate.
export const NOT_A_BIRTH_CERTIFICATE = 'This is an extract of the school’s admission register. It is not a birth certificate.';
const NOT_A_BIRTH_CERTIFICATE_HI = 'यह विद्यालय के प्रवेश रजिस्टर का विवरण है। यह जन्म प्रमाण पत्र नहीं है।';

// The half page: everything a desk needs, nothing repeated.
function halfLetter(doc: SheetDoc, copy: string): Pen['ops'] {
  const c = ctxOf(doc);
  const { p, v } = c;
  const [L, R] = [16, 194];
  watermark(c, 105, 82, 29);
  exampleTag(c, 105, 3.4);
  let y = letterhead(c, { x0: L, x1: R, y: 11, crest: 19, size: 18 });
  y += 5.4;
  p.text(L, y, v('number') ? `No. ${v('number')}` : '', { font: 'sans', size: 8.8 });
  p.text(R, y, `Date ${formatDate(v('issueDate'))}`, { font: 'sans', size: 8.8, anchor: 'end' });
  const w = words(c);
  y = title(c, 105, y + (c.both ? 3.6 : 6.6), w.titleEn, w.titleHi, 15.5, 110) + 5;
  const ph = doc.images.photo || doc.sheet.photoBox;
  const right = ph ? R - 29 : R;
  if (ph) photo(c, R - 25, y - 3.5, 25, 32);
  const cells = letterCells(c);
  if (cells.length > 1) y = strip(c, L, right, y, 9.6, cells, { size: 9.6, fill: tint(c.accent, 0.04) }) + 7.6;
  else y += 6;
  const bottom = 118;
  if (c.both) {
    const col = (right - L - 8) / 2;
    const all = w.en.flatMap((x, i) => (i ? [{ t: ' ', font: 'serif' as const }, ...x] : x));
    let size = 11.5;
    const lead = (z: number) => z * 0.3528 * 1.42;
    while (size > 8 && Math.max(p.wrap(all, size, col).length * lead(size), p.wrap(w.hi, size * 0.9, col).length * lead(size)) > bottom - y) size -= 0.25;
    p.para(L, y, col, all, { size, lead: lead(size) });
    p.line(L + col + 4, y - 3.5, L + col + 4, bottom - 4, tint(c.accent, 0.35), 0.15);
    p.para(L + col + 8, y, col, w.hi, { size: size * 0.9, lead: lead(size) });
  } else {
    let size = 13.8;
    const lead = (z: number) => z * 0.3528 * 1.6;
    const height = (z: number) => w.en.reduce((a, x) => a + p.wrap(x, z, right - L).length * lead(z) + 2.4, 0);
    while (size > 9 && height(size) > bottom - y) size -= 0.25;
    y += Math.max(0, Math.min(4, (bottom - y - height(size)) / 3));
    for (const para of w.en) y = p.para(L, y, right - L, para, { size, lead: lead(size) }) + 2.4;
  }
  const base = 133.5;
  if (doc.def.type === 'birth') p.text(105, base + 10.6, c.both ? `${NOT_A_BIRTH_CERTIFICATE}  ${NOT_A_BIRTH_CERTIFICATE_HI}` : NOT_A_BIRTH_CERTIFICATE, { size: 7.2, fill: SOFT, anchor: 'middle' });
  label(c, L, base - 4.6, 'Place', 'स्थान');
  p.text(L, base, v('place') || '', { font: 'sansB', size: 9.5 });
  p.text(L, base + 7, copy, { size: 7, fill: SOFT });
  seal(c, 108, base - 7, 12);
  signature(c, 138, R, base, signer(c), 8.2);
  return p.ops;
}

export function letterSheet(doc: SheetDoc): Sheet {
  const c = ctxOf(doc);
  const name = `${doc.def.docTitle}${c.v('schoolName') ? `, ${c.v('schoolName')}` : ''}`;
  if (doc.sheet.layout === 'two') {
    const p = new Pen();
    p.ops.push(...halfLetter(doc, 'Copy for the family'), ...moved(halfLetter(doc, 'School file copy'), 148.5));
    cutLine(p, 148.5);
    return { w: 210, h: 297, label: name, ops: p.ops };
  }

  const { p, v } = c;
  const [L, R] = [22, 188];
  watermark(c, 105, 158, 52);
  exampleTag(c, 105, 5);
  let y = letterhead(c, { x0: L, x1: R, y: 17, crest: 27, size: 24 });
  y += 9;
  p.text(L, y, v('number') ? `No. ${v('number')}` : '', { size: 9.5 });
  p.text(R, y, `Date ${formatDate(v('issueDate'))}`, { size: 9.5, anchor: 'end' });
  const w = words(c);
  y = title(c, 105, y + 20, w.titleEn, w.titleHi, 22) + 14;
  const ph = doc.images.photo || doc.sheet.photoBox;
  const cells = letterCells(c);
  const right = ph ? R - 33 : R;
  if (ph) photo(c, R - 28, y - 4, 28, 35);
  if (cells.length > 1) y = strip(c, L, right, y - 4, 13, cells, { size: 12 }) + 13;
  const size = 14;
  const lead = size * 0.3528 * 1.72;
  for (const para of w.en) y = p.para(L, y, R - L, para, { size, lead }) + 4.5;
  if (c.both) {
    p.line(L, y - 1, R, y - 1, tint(c.accent, 0.35), 0.15);
    p.para(L, y + 7, R - L, w.hi, { size: 12, lead: 7.6 });
  }
  const base = 258;
  if (doc.def.type === 'birth') {
    p.text(105, 279, NOT_A_BIRTH_CERTIFICATE, { size: 8.6, fill: SOFT, anchor: 'middle' });
    if (c.both) p.text(105, 283.6, NOT_A_BIRTH_CERTIFICATE_HI, { size: 8.6, fill: SOFT, anchor: 'middle' });
  }
  label(c, L, base - 5, 'Place', 'स्थान');
  p.text(L, base, v('place'), { font: 'sansB', size: 10.5 });
  seal(c, 106, base - 7, 15);
  signature(c, 134, R, base, signer(c), 9);
  return { w: 210, h: 297, label: name, ops: p.ops };
}
