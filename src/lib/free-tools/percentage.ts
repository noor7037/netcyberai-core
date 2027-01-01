import { NINE_POINT } from './cbse-grades';
import { gradeFor, parseGrades, type GradeBand } from './marks';
import { num, type ReportSection, type ToolReport } from './report';

// Marks to a percentage, and CBSE's own way from grades to a CGPA and an indicative percentage. Only a formula the
// board itself published is used: no board's CGPA is turned into a percentage by guesswork.

export type PercentMode = 'total' | 'subjects' | 'cgpa' | 'grades';

export interface PercentInput {
  mode: PercentMode;
  got: string;
  outOf: string;
  subjects: { name: string; got: string; outOf: string }[];
  cgpa: string;
  grades: string[]; // five subjects
  scale: string; // '' is CBSE's nine point scale
}

export const EMPTY_PERCENT: PercentInput = { mode: 'total', got: '', outOf: '', subjects: Array.from({ length: 5 }, () => ({ name: '', got: '', outOf: '100' })), cgpa: '', grades: ['', '', '', '', ''], scale: '' };

const n = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(/,/g, '')));
const two = (x: number) => num(x, 2);

// CBSE Circular 24 of 28 May 2010: overall indicative percentage of marks = 9.5 x CGPA.
export const CBSE_FACTOR = 9.5;
export const indicative = (cgpa: number) => Math.round(CBSE_FACTOR * cgpa * 100) / 100;
// The CGPA is the average of the grade points of five subjects, leaving out an additional sixth.
export const cgpaOf = (points: number[]) => Math.round((points.reduce((a, b) => a + b, 0) / points.length) * 10) / 10;

const bandsOf = (scale: string): GradeBand[] | null => parseGrades(scale.trim() || NINE_POINT.map((g) => `${g.grade}:${g.from}`).join(', '));

export function percentageReport(v: PercentInput): { report: ToolReport | null; errors: string[] } {
  const errors: string[] = [];
  const sections: ReportSection[] = [];
  const own = Boolean(v.scale.trim());
  const scaleName = own ? 'your school’s scale' : 'CBSE’s nine point scale';
  const assumptions: string[] = [];

  if (v.mode === 'total' || v.mode === 'subjects') {
    const bands = bandsOf(v.scale);
    if (!bands) errors.push('Write the grade scale as A:90, B:75, C:60, D:0, with the lowest percentage of each grade.');
    let got = n(v.got);
    let max = n(v.outOf);
    const rows: string[][] = [];
    if (v.mode === 'subjects') {
      got = 0;
      max = 0;
      v.subjects.forEach((s, i) => {
        if (!s.got.trim()) return;
        const name = s.name.trim() || `Subject ${i + 1}`;
        const [g, m] = [n(s.got), n(s.outOf)];
        if (!(g >= 0) || !(m > 0)) return void errors.push(`${name}: write the marks and the maximum as numbers.`);
        if (g > m) return void errors.push(`${name}: the marks are more than the maximum.`);
        got += g;
        max += m;
        rows.push([name, two(g), two(m), `${two((g / m) * 100)}%`, bands ? gradeFor((g / m) * 100, bands) : '']);
      });
      if (!rows.length && !errors.length) errors.push('Type the marks in at least one subject.');
    } else if (!Number.isFinite(got) || !Number.isFinite(max)) errors.push('Type the marks and the maximum.');
    else if (got < 0 || max <= 0) errors.push('Marks cannot be less than zero, and the maximum must be more than zero.');
    else if (got > max) errors.push('The marks are more than the maximum.');
    if (errors.length || !bands) return { report: null, errors };
    const percent = (got / max) * 100;
    const grade = gradeFor(percent, bands);
    const point = own ? undefined : NINE_POINT.find((g) => g.grade === grade)?.point;
    sections.push({
      kind: 'stats',
      items: [
        { label: 'Percentage', value: `${two(percent)}%`, note: `${two(got)} of ${two(max)} marks` },
        { label: 'Grade', value: grade, note: `on ${scaleName}` },
        ...(point !== undefined ? [{ label: 'Grade point', value: point === null ? 'None' : point.toFixed(1), note: point === null ? 'This grade carries no grade point' : 'out of 10' }] : []),
      ],
    });
    if (rows.length) sections.push({ kind: 'table', heading: 'Subject by subject', columns: ['Subject', 'Marks', 'Out of', 'Percentage', 'Grade'], rows, numeric: [false, true, true, true, false] });
    sections.push({ kind: 'text', heading: 'How it is worked out', text: `${two(got)} divided by ${two(max)}, times 100.` });
    assumptions.push('The percentage is rounded to two places. The grade is taken before rounding.');
  } else {
    let cgpa = n(v.cgpa);
    if (v.mode === 'grades') {
      const picked = v.grades.map((g) => NINE_POINT.find((x) => x.grade === g)).filter((g): g is (typeof NINE_POINT)[number] => Boolean(g));
      if (picked.length < 5) errors.push('Choose the grade in all five subjects. Leave out an additional sixth subject.');
      else if (picked.some((g) => g.point === null)) errors.push('E1 and E2 carry no grade point, so a CGPA cannot be worked out until the subject is cleared.');
      if (errors.length) return { report: null, errors };
      cgpa = cgpaOf(picked.map((g) => g.point as number));
    } else if (!Number.isFinite(cgpa)) errors.push('Type the CGPA.');
    else if (cgpa <= 0 || cgpa > 10) errors.push('A CGPA is a number up to 10.');
    if (errors.length) return { report: null, errors };
    sections.push({
      kind: 'stats',
      items: [
        ...(v.mode === 'grades' ? [{ label: 'CGPA', value: cgpa.toFixed(1), note: 'average of five grade points' }] : []),
        { label: 'Indicative percentage', value: `${two(indicative(cgpa))}%`, note: `9.5 times ${num(cgpa, 2)}` },
      ],
    });
    sections.push({ kind: 'text', heading: 'Where this comes from', text: 'CBSE Circular 24 of 28 May 2010: overall indicative percentage of marks is 9.5 times the CGPA. CBSE wrote it for its Class 10 grade statements of that time. Read it as a close idea, not as marks obtained.' });
    assumptions.push('This is CBSE’s formula only. Another board or a university has its own; ask for its published rule before you use a number in a form.');
  }

  const marks = v.mode === 'total' || v.mode === 'subjects';
  if (!own) {
    sections.push({
      kind: 'table',
      heading: 'CBSE’s nine point scale',
      columns: ['Marks out of 100', 'Grade', 'Grade point'],
      rows: NINE_POINT.map((g, i) => [i === NINE_POINT.length - 1 ? `${NINE_POINT[i - 1].from - 1} and below` : `${g.from} to ${i ? NINE_POINT[i - 1].from - 1 : 100}`, g.grade, g.point === null ? 'None' : g.point.toFixed(1)]),
      numeric: [false, false, true],
    });
    if (marks) assumptions.push('In the Class 10 and 12 board results CBSE gives subject grades by rank among those who pass, so the grade on a board mark sheet can differ from this scale.');
  }
  return {
    errors: [],
    report: {
      title: marks ? 'Percentage and grade' : 'CGPA to percentage, by CBSE’s formula',
      sections,
      assumptions,
      disclaimer: marks ? 'A calculation from the marks you typed. The school’s or the board’s own result is the one that counts.' : 'A calculation by a published formula. It is not a mark sheet.',
    },
  };
}
