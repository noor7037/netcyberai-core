import { parseCsv, rowsToRecords } from '@/lib/import/csv';
import { IMPORT_COLUMNS, basicRowErrors } from '@/lib/import/rules';
import { indiaDate } from '@/lib/time/india';
import type { ToolReport } from './report';

// Browser-side preview of the real student import (run-import.ts): same
// parser, same row rules. It cannot know which classes a school has set
// up, so it lists the class names found for the school to confirm.

export interface ImportCheckResult {
  rowCount: number;
  columns: string[];
  unknownColumns: string[];
  missingRequired: string[];
  rowIssues: { row: number; name: string; errors: string[] }[];
  duplicateAdmissionNos: { admissionNo: string; rows: number[] }[];
  classNames: { name: string; count: number }[];
  okRows: number;
}

export function checkImportCsv(text: string, today: string = indiaDate()): ImportCheckResult {
  const rows = parseCsv(text);
  const columns = rows.length ? rows[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, '_')).filter(Boolean) : [];
  const known = new Set<string>(IMPORT_COLUMNS.map((c) => c.key));
  const records = rowsToRecords(rows);
  const rowIssues: ImportCheckResult['rowIssues'] = [];
  const byAdmission = new Map<string, number[]>();
  const classes = new Map<string, number>();

  records.forEach((rec, i) => {
    const row = i + 1;
    const errors = basicRowErrors(rec, today);
    if (errors.length) rowIssues.push({ row, name: rec.name?.trim() || '(no name)', errors });
    const adm = rec.admission_no?.trim();
    if (adm) byAdmission.set(adm, [...(byAdmission.get(adm) ?? []), row]);
    const cls = rec.class_name?.trim();
    if (cls) classes.set(cls, (classes.get(cls) ?? 0) + 1);
  });

  return {
    rowCount: records.length,
    columns,
    unknownColumns: columns.filter((c) => !known.has(c)),
    missingRequired: IMPORT_COLUMNS.filter((c) => c.required && !columns.includes(c.key)).map((c) => c.key),
    rowIssues,
    duplicateAdmissionNos: [...byAdmission.entries()].filter(([, r]) => r.length > 1).map(([admissionNo, r]) => ({ admissionNo, rows: r })),
    classNames: [...classes.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })),
    okRows: records.length - rowIssues.length,
  };
}

// The example row leaves the guardian cells empty: a real guardian's name and number are the school's to fill in.
export const IMPORT_TEMPLATE_CSV = `${IMPORT_COLUMNS.map((c) => c.key).join(',')}\nAarav Sharma,A-1001,5-A,12,2015-04-23,,,,\n`;

// The check as the one report shape every tool prints, so it has a PDF, a print and a CSV like the others.
export function importReport(r: ImportCheckResult): ToolReport {
  const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;
  const clean = r.rowIssues.length === 0 && r.missingRequired.length === 0 && r.duplicateAdmissionNos.length === 0;
  return {
    title: 'Student list check',
    subtitle: `${many(r.rowCount, 'student', 'students')} read`,
    sections: [
      {
        kind: 'stats',
        items: [
          { label: 'Ready to import', value: String(r.okRows), tone: r.okRows === r.rowCount ? 'good' : 'neutral' },
          { label: 'Rows to fix', value: String(r.rowIssues.length), tone: r.rowIssues.length ? 'bad' : 'good' },
          { label: 'Admission numbers used twice', value: String(r.duplicateAdmissionNos.length), tone: r.duplicateAdmissionNos.length ? 'warn' : 'good' },
        ],
      },
      ...(clean ? [{ kind: 'text' as const, text: 'Every row passed these checks.' }] : []),
      ...(r.missingRequired.length ? [{ kind: 'notes' as const, heading: 'Columns to add', tone: 'bad' as const, items: r.missingRequired.map((c) => `${c}: add it to the first row.`) }] : []),
      ...(r.rowIssues.length ? [{ kind: 'table' as const, heading: 'Rows to fix', columns: ['Row', 'Student', 'What to fix'], rows: r.rowIssues.slice(0, 200).map((i) => [String(i.row), i.name, i.errors.join('; ')]) }] : []),
      ...(r.duplicateAdmissionNos.length
        ? [{ kind: 'table' as const, heading: 'Admission numbers used more than once', columns: ['Admission number', 'Rows'], rows: r.duplicateAdmissionNos.slice(0, 50).map((d) => [d.admissionNo, d.rows.join(', ')]) }]
        : []),
      ...(r.classNames.length ? [{ kind: 'table' as const, heading: 'Classes in the list', columns: ['Class', 'Students'], rows: r.classNames.map((c) => [c.name, String(c.count)]), numeric: [false, true] }] : []),
      ...(r.unknownColumns.length ? [{ kind: 'notes' as const, heading: 'Columns not used', items: [r.unknownColumns.join(', ')] }] : []),
    ],
    assumptions: ['Row 1 is the first student under the heading row.', 'Each class name must match a class set up in SchoolingRoot before an import.'],
    disclaimer: 'Students who share an admission number would become separate records. Check that they are really different children.',
  };
}
