import type { ReportSchool } from '@/lib/free-tools/report';
import type { Worksheet, WorksheetItem } from '@/lib/free-tools/lesson-plan';
import { LETTER_TITLE, type CorrectionLetter } from '@/lib/free-tools/student-data-check';
import { DEFAULT_ACCENT, INK, SOFT, hasGlyphs, safeAccent, textWidth, tint, type FontId, type Sheet } from '@/lib/certificates/sheet/ops';
import { H, L, Pages, R, W, WIDTH, mm, plain, schoolHead } from './report-sheet';

// The worksheet with its answer key, and the letters that ask a family to confirm a child's details: drawn with the
// reports' pen, so both are real text on vector pages. As with the reports, words in a script the print fonts do not
// have are drawn by the device's own fonts instead (worksheet-canvas.ts, letter-canvas.ts).

const drawn = (texts: string[]) => texts.every((t) => hasGlyphs(plain(t), 'sans') && hasGlyphs(plain(t), 'sansB'));
const ofSchool = (s?: ReportSchool) => (s ? [s.name, ...s.lines] : []);
const accentOf = (s?: ReportSchool) => safeAccent(s?.accent || DEFAULT_ACCENT);
const sheet = (p: Pages['p'], label: string): Sheet => ({ w: W, h: H, label, ops: p.ops });

function title(g: Pages, t: string, size = 18) {
  for (const l of g.p.wrap([{ t: plain(t), font: 'serifB' }], size, WIDTH)) {
    g.p.runs(L, g.y, l, { size, fill: g.accent });
    g.y += mm(size) * 1.2;
  }
  g.y -= 3;
}

// ---- worksheet -----------------------------------------------------------------------------------------------------

export const canDrawWorksheet = (ws: Worksheet, school?: ReportSchool) =>
  drawn([...ofSchool(school), ws.title, ws.subtitle, ...ws.items.flatMap((i) => [i.text, i.answer, ...i.options.map((o) => o.text)])]);

const NUM = 8;
const ROW = 9;

function item(g: Pages, it: WorksheetItem) {
  const w = WIDTH - NUM;
  const lead = mm(11) * 1.42;
  const lines = it.text.split('\n').flatMap((t) => g.p.wrap([{ t: plain(t), font: 'sans' }], 11, w));
  const options = it.options.map((o) => ({ o, lines: g.p.wrap([{ t: plain(o.text), font: 'sans' }], 10.5, w - 10) }));
  const h = lines.length * lead + (it.type === 'mcq' ? 1 + options.reduce((a, o) => a + o.lines.length * 5.4, 0) : it.type === 'truefalse' ? 6.4 : it.type === 'short' ? 2 * ROW : 0);
  g.room(h);
  g.p.text(L, g.y + lead * 0.72, `${it.no}.`, { font: 'sansB', size: 11, fill: g.accent });
  for (const l of lines) {
    g.y += lead;
    g.p.runs(L + NUM, g.y - lead * 0.28, l, { size: 11 });
  }
  if (it.type === 'mcq') {
    g.y += 1;
    for (const { o, lines: ls } of options)
      ls.forEach((l, i) => {
        g.y += 5.4;
        if (!i) g.p.text(L + NUM + 2, g.y - 1.5, `(${o.label})`, { size: 10.5, fill: SOFT });
        g.p.runs(L + NUM + 10, g.y - 1.5, l, { size: 10.5 });
      });
  } else if (it.type === 'truefalse') {
    g.y += 6.4;
    g.p.text(L + NUM + 2, g.y - 1.5, 'True   /   False', { size: 10.5 });
    g.p.text(L + NUM + 34, g.y - 1.5, 'Circle one.', { size: 8.5, fill: SOFT });
  } else if (it.type === 'short')
    for (let i = 0; i < 2; i++) {
      g.y += ROW;
      g.p.line(L + NUM, g.y, R, g.y, SOFT, 0.18);
    }
  g.y += 6;
}

export function worksheetSheets(ws: Worksheet, school?: ReportSchool): Sheet[] {
  const g = new Pages(accentOf(school), plain(ws.title));
  schoolHead(g, school);
  title(g, ws.title);
  if (ws.subtitle) g.para(ws.subtitle, 10, { fill: SOFT, after: 1 });
  // The child's own lines, each long enough to write on.
  g.y += 8;
  let x = L;
  for (const [name, w] of [['Name', 88], ['Roll number', 42], ['Date', WIDTH - 130]] as const) {
    g.p.text(x, g.y, name, { size: 9.5, fill: SOFT });
    g.p.line(x + textWidth(name, 'sans', 9.5) + 2, g.y + 0.6, x + w - 4, g.y + 0.6, INK, 0.2);
    x += w;
  }
  g.y += 9;
  ws.items.forEach((it) => item(g, it));
  const questions = [...g.done, g.p];

  // The key always starts a page of its own, so the questions can be handed out without it.
  const k = new Pages(g.accent, `Answer key: ${plain(ws.title)}`);
  schoolHead(k, school ? { ...school, lines: [], logo: undefined } : undefined);
  title(k, 'Answer key');
  k.para([ws.title, ws.subtitle].filter(Boolean).join(' · '), 10, { fill: SOFT, after: 4 });
  for (const it of ws.items) {
    k.room(6);
    k.p.text(L, k.y + 3.97, `${it.no}.`, { font: 'sansB', size: 11, fill: k.accent });
    k.para(it.answer, 11, { indent: NUM, after: 2.2 });
  }
  const pens = [...questions, ...k.done, k.p];
  return pens.map((p, i) => {
    p.text(R, H - 9.5, `Page ${i + 1} of ${pens.length}`, { size: 7.4, fill: SOFT, anchor: 'end' });
    return sheet(p, `${i < questions.length ? ws.title : 'Answer key'}, page ${i + 1}`);
  });
}

// ---- correction letters --------------------------------------------------------------------------------------------

export interface LetterMeta {
  school?: ReportSchool;
  dateLine: string;
  signOff: string[];
}
export const canDrawLetters = (letters: readonly CorrectionLetter[], meta: LetterMeta) =>
  drawn([...ofSchool(meta.school), ...meta.signOff, ...letters.flatMap((l) => [l.student, l.className, l.admissionNo, l.salutation, ...l.paragraphs, ...l.fields.flatMap((f) => [f.school, f.aadhaar])])]);

function letterPages(l: CorrectionLetter, meta: LetterMeta): Sheet[] {
  const g = new Pages(accentOf(meta.school), plain(l.student));
  schoolHead(g, meta.school);
  g.p.text(R, g.y - 2, plain(meta.dateLine), { size: 9.5, anchor: 'end' });
  g.y += 5;
  title(g, LETTER_TITLE, 16);
  g.para([`Student: ${l.student}`, l.className && `Class ${l.className}`, l.admissionNo && `Admission no. ${l.admissionNo}`].filter(Boolean).join('  ·  '), 10.2, { font: 'sansB', after: 2.5 });
  g.para(l.salutation, 10.2, { after: 1.6 });
  for (const t of l.paragraphs) g.para(t, 10.2, { after: 1.8 });
  g.y += 1.5;

  const box = (x: number, y: number) => g.p.rect(x, y - 3.1, 3.8, 3.8, { stroke: INK, w: 0.28 });
  const half = (WIDTH - 12) / 2;
  const rule = tint(g.accent, 0.45);
  for (const f of l.fields) {
    const cells = [f.school, f.aadhaar].map((t) => g.p.wrap([{ t: plain(t), font: 'sansB' as FontId }], 11.5, half - 4));
    const n = Math.max(...cells.map((c) => c.length));
    const h = 31 + n * 5.4;
    g.room(h);
    const y = g.y;
    g.p.rect(L, y, WIDTH, h, { stroke: rule, w: 0.25 });
    g.p.text(L + 4, y + 6.4, plain(f.label), { font: 'sansB', size: 10.5, fill: g.accent });
    ['In the school record', 'On Aadhaar'].forEach((t, i) => {
      const x = L + 4 + i * (half + 4);
      g.p.text(x, y + 12, t, { size: 8, fill: SOFT });
      cells[i].forEach((line, j) => g.p.runs(x, y + 17.2 + j * 5.4, line, { size: 11.5 }));
    });
    const c = y + 17.5 + n * 5.4;
    l.choices.slice(0, 2).forEach((t, i) => {
      const x = L + 4 + i * (half + 4);
      box(x, c);
      g.p.text(x + 5.8, c, plain(t), { size: 9.6 });
    });
    box(L + 4, c + 8);
    g.p.text(L + 9.8, c + 8, plain(l.choices[2]), { size: 9.6 });
    g.p.line(L + 12 + textWidth(plain(l.choices[2]), 'sans', 9.6), c + 8.6, R - 4, c + 8.6, INK, 0.2);
    g.y += h + 3.5;
  }
  g.y += 1;
  for (const t of l.closing) g.para(t, 10.2, { after: 1.5 });

  // The school's sign-off and the family's lines stay together.
  g.room(22 + meta.signOff.length * 5 + 20);
  g.y += 4;
  g.p.text(L, g.y, 'Yours sincerely,', { size: 10.2 });
  g.y += 17;
  meta.signOff.forEach((t, i) => g.p.text(L, g.y + i * 4.8, plain(t), { size: 10.2, font: i ? 'sans' : 'sansB' }));
  g.y += meta.signOff.length * 4.8;
  const w = (WIDTH - 8 * (l.signLines.length - 1)) / l.signLines.length;
  const y = Math.max(g.y + 12, H - 30);
  l.signLines.forEach((t, i) => {
    g.p.line(L + i * (w + 8), y, L + i * (w + 8) + w, y, INK, 0.2);
    g.p.text(L + i * (w + 8), y + 4, plain(t), { size: 8.4, fill: SOFT });
  });
  return [...g.done, g.p].map((p, i) => sheet(p, `Letter for ${l.student}${i ? `, page ${i + 1}` : ''}`));
}

export const letterSheets = (letters: readonly CorrectionLetter[], meta: LetterMeta): Sheet[] => letters.flatMap((l) => letterPages(l, meta));
