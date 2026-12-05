import { NextRequest, NextResponse } from 'next/server';
import type { PoolClient } from 'pg';
import { writeAuditLog } from '@/lib/audit/log';
import { jsonError, ruleError, type AppClaims } from '@/lib/frameworks/route';
import { DEFAULT_LANG, LANG_COOKIE, readLangCookie, t } from '@/lib/i18n';
import { csvCell, csvResponse } from './csv';
import { buildDatasetQuery, datasetById, mayDownloadData, readDataRange, readFilters } from './datasets';

// GET /api/app/reports/download?dataset=<id>[&from=YYYY-MM-DD&to=YYYY-MM-DD][&f.<filter>=<value>…] (C567): one
// dataset of the school's data as a CSV (UTF-8 with a byte order mark, so Hindi opens in Excel), for the principal and
// the school admin only.
//
//   - The role is checked here, on top of the Reports module's own read guard (the module also serves the accountant
//     and the coordinator, who get no downloads of the whole school's data).
//   - The rows are read in the caller's tenant transaction (row level security in force), through a database cursor in
//     pages of PAGE_ROWS, so the whole result is never one query result in memory at once.
//   - No more than DATA_DOWNLOAD_MAX_ROWS rows: a larger file is refused with the advice to narrow the days, never
//     cut short without saying so.
//   - Every download writes an audit row: who, which dataset, how many rows, which filter keys. Never a value.
//   - Every cell goes through csvCell: a text that begins with = + - @ is made text (CSV injection).

export const DATA_DOWNLOAD_MAX_ROWS = 100_000;
const PAGE_ROWS = 2000;

export async function dataDownload({ claims, db }: { claims: AppClaims; db: PoolClient }, req: NextRequest): Promise<NextResponse> {
  if (!mayDownloadData(claims.role)) return ruleError(403, 'not_allowed');
  const params = req.nextUrl.searchParams;
  const ds = datasetById(params.get('dataset') ?? '');
  if (!ds) return ruleError(400, 'not_sent_properly');
  const asked = readDataRange(params.get('from'), params.get('to'));
  if (!asked.ok) return ruleError(400, 'not_sent_properly');
  const askedFilters: Record<string, string> = {};
  for (const [name, value] of params.entries()) if (name.startsWith('f.')) askedFilters[name.slice(2)] = value;
  const read = readFilters(ds, askedFilters);
  if (!read.ok) return ruleError(400, 'not_sent_properly');

  const lang = readLangCookie(req.cookies.get(LANG_COOKIE)?.value, claims.sub) ?? DEFAULT_LANG;
  const query = buildDatasetQuery(ds, claims.schoolId, read.filters, asked.range);
  const lines: string[] = [ds.columns.map((c) => csvCell(t(lang, c.label))).join(',')];
  let rows = 0;
  await db.query(`declare data_download no scroll cursor for ${query.text}`, query.values);
  try {
    for (;;) {
      const page = await db.query<Record<string, string | null>>(`fetch ${PAGE_ROWS} from data_download`);
      for (const r of page.rows) lines.push(ds.columns.map((_, i) => csvCell(r[`c${i}`])).join(','));
      rows += page.rows.length;
      if (rows > DATA_DOWNLOAD_MAX_ROWS) return jsonError(413, 'too many rows for one file; choose fewer days or a filter', { code: 'too_many_rows', max: DATA_DOWNLOAD_MAX_ROWS });
      if (page.rows.length < PAGE_ROWS) break;
    }
  } finally {
    await db.query('close data_download');
  }

  await writeAuditLog(db, {
    schoolId: claims.schoolId,
    actorUserId: claims.sub,
    actorRole: claims.role,
    eventAction: 'data_download.downloaded',
    targetType: 'dataset',
    targetId: ds.id,
    afterState: { dataset: ds.id, format: 'csv', rows, filterKeys: Object.keys(read.filters).sort(), dateRange: asked.range !== null && ds.date !== null, language: lang },
  });
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  return csvResponse(`${ds.id}-${today}`, `﻿${lines.join('\r\n')}\r\n`);
}
