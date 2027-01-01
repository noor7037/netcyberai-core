import { parseCsv } from '@/lib/import/csv';
import { readXlsx } from './xlsx';

// One way in for every list a tool takes: rows copied from Excel, a CSV, or an Excel file.

// Text as rows. Cells copied from Excel are separated by tabs, and a cell with two lines in it comes in quotes.
export function textToTable(text: string): string[][] {
  const t = text.replace(/^\ufeff/, '');
  const tabs = t.includes('\t');
  const rows = tabs ? parseTabs(t) : parseCsv(t);
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some(Boolean));
}

function parseTabs(t: string): string[][] {
  const rows: string[][] = [[]];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (quoted) {
      if (ch === '"' && t[i + 1] === '"') cell += t[++i];
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === '\t' || ch === '\n') {
      rows[rows.length - 1].push(cell);
      cell = '';
      if (ch === '\n') rows.push([]);
    } else if (ch !== '\r') cell += ch;
  }
  rows[rows.length - 1].push(cell);
  return rows;
}

export const tableToText = (rows: readonly (readonly string[])[]) => rows.map((r) => r.map((c) => (/[\t\n"]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join('\t')).join('\n');

export const LIST_FILES = '.csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

// A chosen file as rows. Every message says what to do next.
export async function fileToTable(file: File, maxBytes = 5 * 1024 * 1024): Promise<string[][]> {
  if (file.size > maxBytes) throw new Error(`That file is over ${Math.round(maxBytes / 1024 / 1024)} MB. Split it by class and open each part.`);
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    try {
      return await readXlsx(bytes);
    } catch {
      throw new Error('That Excel file could not be read. Copy the rows from Excel and paste them here.');
    }
  }
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) throw new Error('That is an old Excel file (.xls) or one with a password. Copy the rows from Excel and paste them here.');
  if (bytes[0] === 0x25 && bytes[1] === 0x50) throw new Error('That is a PDF. Open the list in Excel, or copy its rows and paste them here.');
  return textToTable(new TextDecoder().decode(bytes));
}
