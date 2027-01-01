import { FORM_PAPERS, GROUPS, chosenFields, formLines, type FormField } from '@/lib/free-tools/admission-form';
import { INK, Pen, SOFT, moved, tint, type Sheet } from './ops';
import { crest, label, letterhead, photo, schoolCtx, signature, title, type Ctx, type SheetDoc, type SheetOptions } from './parts';
import { cutLine } from './letter';

// Blank forms to print and fill in by hand: the admission form (A4) and the enquiry slip (two to an A4). Every line has
// room for a pen, and the labels stay small so the answers are what the eye finds.

export interface FormDoc {
  values: Record<string, string>; // the school's own details
  images: SheetDoc['images'];
  sheet: SheetOptions;
  session: string;
  fields: ReadonlySet<string>;
  papers: ReadonlySet<string>;
}

function boxes(c: Ctx, x: number, y: number, n: number, size: number, marks: string) {
  for (let i = 0; i < n; i++) {
    // A little air between the day, the month and the year.
    const xx = x + i * size + (i > 1 ? 1.4 : 0) + (i > 3 ? 1.4 : 0);
    c.p.rect(xx, y, size, size + 0.6, { stroke: tint(INK, 0.5), w: 0.16 });
    c.p.text(xx + size / 2, y + size * 0.72, marks[i], { size: 6.5, fill: tint(INK, 0.42), anchor: 'middle' });
  }
}

// The least height of a line that asks for a date: the label, then the boxes clear of it.
const DATE_LINE = 10.8;

// One answer: its label, then a line to write on, date boxes, or boxes to tick.
function answer(c: Ctx, f: FormField, x: number, y: number, w: number, h: number) {
  const { p } = c;
  if (f.kind === 'tick') {
    label(c, x, y + 2.8, f.en, f.hi, w, 7.6);
    const options = f.options as [string, string][];
    const each = Math.min(w / options.length, c.both ? 46 : 36);
    // One size for every choice, so none looks less important than another.
    const size = Math.min(...options.map(([en, hi]) => p.fit(c.both ? `${en}  ${hi}` : en, 'sans', 8.6, each - 7, 5.5)));
    options.forEach(([en, hi], i) => {
      p.rect(x + i * each, y + h - 4.6, 3.4, 3.4, { stroke: tint(INK, 0.6), w: 0.18, r: 0.4 });
      label(c, x + i * each + 4.8, y + h - 1.9, en, hi, each - 5, size);
    });
    return;
  }
  label(c, x, y + 2.8, f.en, f.hi, w, 7.6);
  if (f.kind === 'date') return boxes(c, x, y + h - 6.9, 8, 5.2, 'DDMMYYYY');
  p.line(x, y + h - 0.9, x + w, y + h - 0.9, tint(INK, 0.45), 0.16);
  if (f.tall) p.line(x, y + h * 0.56, x + w, y + h * 0.56, tint(INK, 0.45), 0.16);
}

const DECLARATION: [string, string] = ['The details in this form are correct. I will tell the school if any of them change.', 'इस प्रपत्र में दी गई जानकारी सही है। कोई बदलाव होने पर मैं विद्यालय को सूचित करूँगा / करूँगी।'];
const NO_AADHAAR: [string, string] = ['Please do not write an Aadhaar number on this form.', 'कृपया इस प्रपत्र पर आधार संख्या न लिखें।'];

export function admissionFormSheet(d: FormDoc): Sheet[] {
  const c = schoolCtx(d.values, d.images, d.sheet, 'Admission form');
  const [L, R] = [16, 194];
  const W = R - L;
  const FOOT = 283;
  const HEAD = 7;
  const out: Sheet[] = [];
  const close = () => {
    const note = c.both ? NO_AADHAAR.join('   ') : NO_AADHAAR[0];
    c.p.text(105, 289.4, note, { font: 'sansB', size: 7.4, anchor: 'middle', fill: c.accent });
    out.push({ w: 210, h: 297, label: `Admission form${d.values.schoolName ? `, ${d.values.schoolName}` : ''}, page ${out.length + 1}`, ops: c.p.ops });
  };

  let y = letterhead(c, { x0: L, x1: R, y: 11, crest: 22, size: 21 });
  y += 8.6;
  const photoX = R - 27;
  const mid = (L + photoX) / 2 + 4;
  title(c, mid, y, 'Admission form', 'प्रवेश प्रपत्र', 17, 100);
  label(c, L, y - 3.2, 'Form number', 'प्रपत्र संख्या', 34, 7.6);
  c.p.line(L, y + 4.6, L + 34, y + 4.6, tint(INK, 0.45), 0.16);
  const under = y + (c.both ? 11.6 : 6.4);
  if (d.session) c.p.text(mid, under, `Session ${d.session}`, { font: 'sansB', size: 10, anchor: 'middle' });
  let photoFoot = y + 30;
  photo(c, photoX, y - 5, 27, 33);
  y = under + 2;

  // The lines share the height that is left above the papers, the declaration and the office's part. When that would
  // leave no room for a pen, the form takes the back of the sheet too.
  const lines = formLines(chosenFields(d.fields));
  const papers = FORM_PAPERS.filter((x) => d.papers.has(x.id));
  const papersH = papers.length ? 6.6 + Math.ceil(papers.length / 2) * 5.2 : 0;
  const tail = papersH + 39;
  const groups = new Set(lines.map((l) => l[0].group)).size;
  const units = lines.reduce((a, l) => a + (l.some((f) => f.tall) ? 1.7 : 1), 0);
  const room = FOOT - tail - y - groups * HEAD;
  const dates = lines.filter((l) => l.some((f) => f.kind === 'date')).length;
  const even = room / units;
  const one = even < DATE_LINE ? (room - dates * DATE_LINE) / (units - dates) : even;
  const fits = one >= 8.9;
  const pitch = fits ? Math.min(11.4, one) : 11.4;
  let group = '';
  for (const line of lines) {
    const h = line.some((f) => f.tall) ? pitch * 1.7 : line.some((f) => f.kind === 'date') ? Math.max(pitch, DATE_LINE) : pitch;
    const starts = line[0].group !== group;
    if (!fits && (y + h + (starts ? HEAD + pitch : 0) > FOOT - 4 || (starts && !out.length && y > 190))) {
      c.p.text(R, FOOT, 'Please turn over', { size: 8, fill: SOFT, anchor: 'end' });
      close();
      c.p = new Pen();
      y = 16;
      photoFoot = 0;
    }
    const right = y < photoFoot ? photoX - 5 : R;
    if (starts) {
      group = line[0].group;
      const [en, hi] = GROUPS[line[0].group];
      y += 4.6;
      c.p.runs(L, y, [{ t: en, font: 'sansB' }, ...(c.both ? [{ t: `   ${hi}`, font: 'devaB' as const }] : [])], { size: 9, fill: c.accent });
      c.p.line(L, y + 1.6, right, y + 1.6, c.accent, 0.25);
      y += HEAD - 4.6;
    }
    const gap = 5;
    const total = Math.max(12, line.reduce((a, f) => a + f.w, 0));
    const width = right - L - gap * (line.length - 1);
    let x = L;
    line.forEach((f, i) => {
      // The last box on a short line runs to the edge.
      const w = i === line.length - 1 ? right - x : (width * f.w) / total;
      answer(c, f, x, y, w, h);
      x += w + gap;
    });
    y += h;
  }
  if (!fits && y + tail > FOOT) {
    c.p.text(R, FOOT, 'Please turn over', { size: 8, fill: SOFT, anchor: 'end' });
    close();
    c.p = new Pen();
    y = 12;
  }

  const { p } = c;
  y = !fits ? y + 4 : Math.max(y + 1.5, FOOT - tail);
  if (papers.length) {
    y += 4.4;
    p.runs(L, y, [{ t: 'Papers to bring, photocopies only', font: 'sansB' }, ...(c.both ? [{ t: '   साथ लाने वाले कागज़, केवल फ़ोटोकॉपी', font: 'devaB' as const }] : [])], { size: 9, fill: c.accent });
    const size = Math.min(...papers.map((x) => p.fit(c.both ? `${x.en}  ${x.hi}` : x.en, 'sans', 8, W / 2 - 8, 6)));
    papers.forEach((x, i) => {
      const xx = L + (i % 2) * (W / 2);
      const yy = y + 5 + Math.floor(i / 2) * 5.2;
      p.rect(xx, yy - 2.7, 3.2, 3.2, { stroke: tint(INK, 0.6), w: 0.18, r: 0.4 });
      label(c, xx + 4.8, yy, x.en, x.hi, W / 2 - 6, size);
    });
    y += papersH - 4.4;
  }

  // The parent signs.
  y += 4.4;
  p.text(L, y, DECLARATION[0], { font: 'serifI', size: 10.4 });
  if (c.both) p.text(L, y + 4.2, DECLARATION[1], { font: 'deva', size: 8, fill: SOFT });
  const sy = y + 15;
  signature(c, L, L + 40, sy, { en: 'Date', hi: 'दिनांक' }, 8.2);
  signature(c, R - 78, R, sy, { en: 'Signature of parent or guardian', hi: 'अभिभावक के हस्ताक्षर' }, 8.2);

  // For the office.
  const oy = FOOT - 13.5;
  p.rect(L, oy, W, 13.5, { fill: tint(c.accent, 0.06), stroke: tint(c.accent, 0.5), w: 0.18 });
  p.runs(L + 3, oy + 4, [{ t: 'For the office', font: 'sansB' }, ...(c.both ? [{ t: '  कार्यालय उपयोग के लिए', font: 'devaB' as const }] : [])], { size: 7.6, fill: c.accent });
  const office: [string, string][] = [['Admission number', 'प्रवेश संख्या'], ['Class and section', 'कक्षा व सेक्शन'], ['Date of admission', 'प्रवेश तिथि'], ['Checked by', 'जाँचकर्ता']];
  office.forEach(([en, hi], i) => {
    const w = (W - 6) / 4;
    const x = L + 3 + i * w;
    label(c, x, oy + 12, en, hi, w - 5, 6.8);
    p.line(x, oy + 9.2, x + w - 4, oy + 9.2, tint(INK, 0.45), 0.16);
  });
  close();
  return out;
}

const E = (id: string, en: string, hi: string, w: number, more: Partial<FormField> = {}): FormField => ({ id, group: 'child', en, hi, w, why: '', ...more });
const ENQUIRY: FormField[][] = [
  [E('a', 'Child’s name', 'बच्चे का नाम', 7), E('b', 'Class wanted', 'किस कक्षा के लिए', 5)],
  [E('c', 'Date of birth', 'जन्म तिथि', 7, { kind: 'date' }), E('d', 'Present school, if any', 'वर्तमान विद्यालय, यदि हो', 5)],
  [E('e', 'Parent’s name', 'माता-पिता का नाम', 7), E('f', 'Mobile', 'मोबाइल', 5)],
  [E('g', 'Area or village', 'मोहल्ला या गाँव', 7), E('h', 'Good time to call', 'फ़ोन करने का सही समय', 5)],
  [E('i', 'How did you hear about us?', 'हमारे बारे में कैसे पता चला?', 12, { kind: 'tick', options: [['Friend or family', 'मित्र या परिवार'], ['Board or banner', 'बोर्ड या बैनर'], ['Internet', 'इंटरनेट'], ['Passing by', 'आते-जाते']] })],
  [E('j', 'What would you like to ask us?', 'आप क्या जानना चाहते हैं?', 12)],
];

// One enquiry, half an A4. The foot is the school's own: who calls the family back, and when.
function slip(d: FormDoc): Ctx['p'] {
  const c = schoolCtx(d.values, d.images, d.sheet, 'Admission enquiry');
  const { p, v } = c;
  const [L, R] = [16, 194];
  crest(c, L, 8, 16);
  const name = (v('schoolName') || 'Your school’s name').toUpperCase();
  p.text(L + 20, 13.4, name, { font: 'serifB', size: p.fit(name, 'serifB', 16, 104, 8, 0.12), fill: v('schoolName') ? c.accent : tint(c.accent, 0.45), track: 0.12 });
  let y = 13.4;
  if (c.both && v('schoolNameHi')) p.text(L + 20, (y += 4.9), v('schoolNameHi'), { font: 'devaB', size: 10, fill: c.accent });
  for (const l of [v('address'), v('phone') && `Phone ${v('phone')}`].filter(Boolean)) p.text(L + 20, (y += 3.9), l, { size: p.fit(l, 'sans', 7.8, 104, 5.6), fill: SOFT });
  p.text(R, 13.4, 'ADMISSION ENQUIRY', { font: 'serifB', size: 13.5, fill: c.accent, anchor: 'end', track: 0.2 });
  if (c.both) p.text(R, 18.2, 'प्रवेश संबंधी पूछताछ', { font: 'devaB', size: 9, fill: c.accent, anchor: 'end' });
  if (d.session) p.text(R, c.both ? 22.6 : 18.4, `Session ${d.session}`, { size: 8.4, anchor: 'end' });
  p.line(L, 27, R, 27, c.accent, 0.45);
  y = 30;
  const pitch = 13.4;
  for (const line of ENQUIRY) {
    let x = L;
    for (const f of line) {
      const w = ((R - L - 5 * (line.length - 1)) * f.w) / 12;
      answer(c, f, x, y, w, pitch - 1.4);
      x += w + 5;
    }
    y += pitch;
  }
  p.rect(L, 118, R - L, 17, { fill: tint(c.accent, 0.06), stroke: tint(c.accent, 0.5), w: 0.18 });
  p.runs(L + 3, 122.4, [{ t: 'For the office', font: 'sansB' }, ...(c.both ? [{ t: '  कार्यालय उपयोग के लिए', font: 'devaB' as const }] : [])], { size: 7.6, fill: c.accent });
  ([['Date', 'दिनांक'], ['Met by', 'किसने बात की'], ['Call back on', 'दोबारा फ़ोन कब'], ['Result', 'परिणाम']] as const).forEach(([en, hi], i) => {
    const w = (R - L - 6) / 4;
    const x = L + 3 + i * w;
    p.line(x, 129.6, x + w - 4, 129.6, tint(INK, 0.45), 0.16);
    label(c, x, 132.9, en, hi, w - 5, 7);
  });
  return p;
}

export function enquirySheet(d: FormDoc): Sheet[] {
  const p = slip(d);
  const second = moved(p.ops, 148.5);
  p.ops.push(...second);
  cutLine(p, 148.5);
  return [{ w: 210, h: 297, label: 'Admission enquiry form, two to a page', ops: p.ops }];
}
