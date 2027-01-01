// Reads the first filled sheet of an Excel file (.xlsx) in the browser, with nothing to download and nothing sent: an
// .xlsx is a zip of small XML files, and the browser can already unpack one (DecompressionStream). Only cell values
// are read. Dates come back as DD/MM/YYYY, because Excel stores a date as a number of days and marks it by its style.

const MAX_PART = 30_000_000; // unpacked size of one part, so a crafted file cannot fill the memory

async function unpack(bytes: Uint8Array): Promise<Map<string, () => Promise<string>>> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('not a zip');
  const files = new Map<string, () => Promise<string>>();
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  for (let i = 0; i < count && view.getUint32(at, true) === 0x02014b50; i++) {
    const method = view.getUint16(at + 10, true);
    const size = view.getUint32(at + 20, true);
    const nameLen = view.getUint16(at + 28, true);
    const local = view.getUint32(at + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLen));
    files.set(name, async () => {
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const raw = bytes.slice(start, start + size);
      if (method === 0) return new TextDecoder().decode(raw);
      const reader = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
      const parts: Uint8Array[] = [];
      let total = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.length;
        if (total > MAX_PART) throw new Error('too large');
        parts.push(value);
      }
      const out = new Uint8Array(total);
      let o = 0;
      for (const p of parts) {
        out.set(p, o);
        o += p.length;
      }
      return new TextDecoder().decode(out);
    });
    at += 46 + nameLen + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  return files;
}

const ENTITY: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const text = (s: string) => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e: string) => (e[0] === '#' ? String.fromCodePoint(Number(e[1].toLowerCase() === 'x' ? `0${e.slice(1)}` : e.slice(1)) || 32) : (ENTITY[e] ?? m)));
// The plain text of a string item; the small reading marks over Japanese text (rPh) are left out.
const strings = (xml: string) => [...xml.replace(/<rPh[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => text(m[1])).join('');
const attr = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1] ?? '';

const two = (n: number) => String(n).padStart(2, '0');
// Excel's day count (day 1 is 1 January 1900; its false 29 February 1900 is stepped over) as DD/MM/YYYY.
export function excelDate(serial: number, from1904 = false): string {
  const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(serial + (from1904 ? 1462 : 0)) * 86_400_000);
  return `${two(d.getUTCDate())}/${two(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}

// Which cell styles show a date: Excel's own date formats, or a custom one that spells a day, a month or a year.
function dateStyles(xml: string): boolean[] {
  const custom = new Map<string, boolean>();
  for (const m of xml.matchAll(/<numFmt\s[^>]*>/g)) custom.set(attr(m[0], 'numFmtId'), /[dy]|mmm/i.test(text(attr(m[0], 'formatCode')).replace(/"[^"]*"|\[[^\]]*\]|\\./g, '')));
  const xfs = xml.match(/<cellXfs[\s\S]*?<\/cellXfs>/)?.[0] ?? '';
  return [...xfs.matchAll(/<xf\s[^>]*>/g)].map((m) => {
    const id = attr(m[0], 'numFmtId');
    const n = Number(id);
    return custom.get(id) ?? ((n >= 14 && n <= 17) || n === 22 || (n >= 27 && n <= 36) || (n >= 50 && n <= 58));
  });
}

const column = (ref: string) => [...(ref.match(/^[A-Z]+/)?.[0] ?? 'A')].reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1;

export async function readXlsx(data: ArrayBuffer | Uint8Array): Promise<string[][]> {
  const files = await unpack(data instanceof Uint8Array ? data : new Uint8Array(data));
  const part = async (name: string) => (await files.get(name)?.()) ?? '';
  const workbook = await part('xl/workbook.xml');
  if (!workbook) throw new Error('not an Excel file');
  const shared = [...(await part('xl/sharedStrings.xml')).matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>|<si\s*\/>/g)].map((m) => strings(m[1] ?? ''));
  const isDate = dateStyles(await part('xl/styles.xml'));
  const from1904 = /date1904="(1|true)"/.test(workbook);
  const rels = new Map([...(await part('xl/_rels/workbook.xml.rels')).matchAll(/<Relationship\s[^>]*>/g)].map((m) => [attr(m[0], 'Id'), attr(m[0], 'Target').replace(/^\/?(xl\/)?/, 'xl/')] as const));
  const order = [...workbook.matchAll(/<sheet\s[^>]*>/g)].map((m) => rels.get(attr(m[0], 'r:id')) ?? '').filter((n) => files.has(n));
  const sheets = order.length ? order : [...files.keys()].filter((n) => /^xl\/worksheets\/[^/]+\.xml$/.test(n)).sort();

  for (const name of sheets) {
    const xml = await part(name);
    const rows: string[][] = [];
    for (const r of xml.matchAll(/<row(?:\s[^>]*)?>([\s\S]*?)<\/row>/g)) {
      const row: string[] = [];
      for (const c of r[1].matchAll(/<c(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const tag = ` ${c[1] ?? ''}`;
        const inner = c[2] ?? '';
        const type = attr(tag, 't');
        const v = text(inner.match(/<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/)?.[1] ?? '');
        let out = type === 's' ? (shared[Number(v)] ?? '') : type === 'inlineStr' ? strings(inner) : type === 'b' ? (v === '1' ? 'Yes' : 'No') : type === 'e' ? '' : v;
        if (!type || type === 'n') {
          if (v !== '' && isDate[Number(attr(tag, 's') || 0)] && Number(v) > 0) out = excelDate(Number(v), from1904);
          // A long number Excel keeps as 9.81E+9, and the tail a sum in binary leaves behind (33.300000000000004).
          else if (v !== '' && Number.isFinite(Number(v))) out = String(Number(Number(v).toPrecision(15)));
        }
        const ref = attr(tag, 'r');
        const i = ref ? column(ref) : row.length;
        if (i > 400) continue;
        while (row.length < i) row.push('');
        row[i] = out.trim();
      }
      if (row.some(Boolean)) rows.push(row);
    }
    if (rows.length) return rows;
  }
  return [];
}
