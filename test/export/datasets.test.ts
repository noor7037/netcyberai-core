import { NextRequest } from 'next/server';
import { describe, expect, it, vi } from 'vitest';
import { csvCell } from '@/lib/export/csv';
import { DATASETS, DATASET_IDS, buildDatasetQuery, datasetById, mayDownloadData, readDataRange, readFilters } from '@/lib/export/datasets';
import { dataDownload } from '@/lib/export/data-download';
import { presetRange } from '@/lib/export/presets';
import { en } from '@/lib/i18n/messages/en';
import { hi } from '@/lib/i18n/messages/hi';

const SCHOOL = '11111111-1111-4111-8111-111111111111';
const P = (n: number) => '$' + String(n); // a numbered query parameter
const CLASS ='22222222-2222-4222-8222-222222222222';

describe('the dataset registry (C567)', () => {
  it('lists every dataset once, and each has columns, a school column and an order', () => {
    expect(DATASETS.map((d) => d.id).sort()).toEqual([...DATASET_IDS].sort());
    for (const d of DATASETS) {
      expect(d.columns.length).toBeGreaterThan(2);
      expect(new Set(d.columns.map((c) => c.key)).size).toBe(d.columns.length);
      expect(d.school).toMatch(/^[a-z]+\.school_id$/);
      expect(d.orderBy.length).toBeGreaterThan(0);
    }
  });

  it('has a date column for every dataset that is not a plain list, and none for classes and subjects', () => {
    const undated = DATASETS.filter((d) => d.date === null).map((d) => d.id);
    expect(undated.sort()).toEqual(['classes', 'subjects']);
    expect(datasetById('leave')?.date?.kind).toBe('span');
  });

  it('has a label in English and in Hindi for every dataset, column and filter', () => {
    for (const d of DATASETS) {
      for (const key of [d.label, ...d.columns.map((c) => c.label), ...d.filters.map((f) => f.label)]) {
        expect(en[key], `en ${key}`).toBeTruthy();
        expect(hi[key], `hi ${key}`).toBeTruthy();
      }
    }
  });

  it('never selects a secret, a hash, a token, a gateway id, a file address or an Aadhaar number', () => {
    const banned = /password|hash|token|secret|aadhaar|razorpay|receipt_url|credential|otp/i;
    for (const d of DATASETS) for (const c of d.columns) expect(`${c.key} ${c.sql}`, `${d.id}.${c.key}`).not.toMatch(banned);
  });

  it('puts every filter value in a bound parameter, never in the SQL text', () => {
    const students = datasetById('students')!;
    const q = buildDatasetQuery(students, SCHOOL, { class_id: CLASS, status: "active'; drop table students;--" }, { from: '2026-04-01', to: '2026-04-30' });
    expect(q.text).not.toContain('drop table');
    expect(q.text).not.toContain(CLASS);
    expect(q.values).toEqual([SCHOOL, '2026-04-01', '2026-04-30', CLASS, "active'; drop table students;--"]);
    expect(q.text).toContain(`s.school_id = ${P(1)}`);
    expect(q.text).toContain(`between ${P(2)}::date and ${P(3)}::date`);
  });

  it('always scopes to the school, and gives a list with no date column no day condition', () => {
    for (const d of DATASETS) {
      const q = buildDatasetQuery(d, SCHOOL, {}, { from: '2026-04-01', to: '2026-04-30' });
      expect(q.text).toContain(`${d.school} = ${P(1)}`);
      expect(q.values[0]).toBe(SCHOOL);
      expect(q.values.length).toBe(d.date ? 3 : 1);
    }
  });

  it('cuts a leave by overlap, not by its first day', () => {
    const q = buildDatasetQuery(datasetById('leave')!, SCHOOL, {}, { from: '2026-04-10', to: '2026-04-20' });
    expect(q.text).toContain(`l.from_date <= ${P(3)}::date and l.to_date >= ${P(2)}::date`);
  });

  it('keeps the staff list to this school\'s own accounts and guardians to the unmerged', () => {
    expect(buildDatasetQuery(datasetById('staff')!, SCHOOL, {}, null).text).toContain(`m.role::text <> 'parent'`);
    expect(buildDatasetQuery(datasetById('guardians')!, SCHOOL, {}, null).text).toContain('p.merged_into is null');
  });

  it('refuses an unknown filter, an empty one, a bad class id and a value that is not on the list', () => {
    const d = datasetById('attendance')!;
    expect(readFilters(d, { class_id: CLASS, status: 'absent' })).toEqual({ ok: true, filters: { class_id: CLASS, status: 'absent' } });
    expect(readFilters(d, { nope: 'x' }).ok).toBe(false);
    expect(readFilters(d, { status: '' }).ok).toBe(false);
    expect(readFilters(d, { class_id: 'not-a-uuid' }).ok).toBe(false);
    expect(readFilters(d, { status: 'sleeping' }).ok).toBe(false);
    expect(readFilters(datasetById('marks')!, { exam_type: 'unit_test' }).ok).toBe(true);
    expect(readFilters(datasetById('marks')!, { exam_type: "x'; --" }).ok).toBe(false);
  });
});

describe('the date range', () => {
  it('is every day with neither date, two real days in order otherwise, and nothing else', () => {
    expect(readDataRange(null, null)).toEqual({ ok: true, range: null });
    expect(readDataRange('2026-04-01', '2026-04-30')).toEqual({ ok: true, range: { from: '2026-04-01', to: '2026-04-30' } });
    for (const [a, b] of [['2026-04-30', '2026-04-01'], ['2026-02-30', '2026-03-01'], ['2026-04-01', null], [null, '2026-04-01'], ['yesterday', 'today'], ['2000-01-01', '2026-04-01']] as const) {
      expect(readDataRange(a, b).ok, `${a} ${b}`).toBe(false);
    }
  });

  it('has presets for today, this week (from Monday), this month and this session', () => {
    const session = { startDate: '2026-04-01', endDate: '2027-03-31' };
    expect(presetRange('all', '2026-12-05', session)).toBeNull();
    expect(presetRange('today', '2026-12-05', session)).toEqual({ from: '2026-12-05', to: '2026-12-05' });
    expect(presetRange('week', '2026-12-05', session)).toEqual({ from: '2026-11-30', to: '2026-12-05' }); // a Saturday
    expect(presetRange('week', '2026-12-06', session)).toEqual({ from: '2026-11-30', to: '2026-12-06' }); // a Sunday
    expect(presetRange('month', '2026-12-05', session)).toEqual({ from: '2026-12-01', to: '2026-12-05' });
    expect(presetRange('session', '2026-12-05', session)).toEqual({ from: '2026-04-01', to: '2027-03-31' });
    expect(presetRange('session', '2026-12-05', null)).toBeNull();
  });
});

describe('CSV cells', () => {
  it('make a formula text, keep plain numbers, quote commas, quotes and line breaks', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('+91 98765')).toBe(`'+91 98765`);
    expect(csvCell('-cmd')).toBe(`'-cmd`);
    expect(csvCell('@sum')).toBe(`'@sum`);
    expect(csvCell('-120.50')).toBe('-120.50');
    expect(csvCell('Sharma, Anil "Raju"')).toBe('"Sharma, Anil ""Raju"""');
    expect(csvCell('राम')).toBe('राम');
    expect(csvCell(null)).toBe('');
  });
});

describe('the download', () => {
  const req = (qs: string) => new NextRequest(`http://localhost/api/app/reports/download?${qs}`);
  const fakeDb = (pages: Record<string, string | null>[][]) => {
    const calls: string[] = [];
    const query = vi.fn(async (text: string, _values?: unknown[]) => {
      calls.push(text.split(' ')[0]);
      if (text.startsWith('fetch')) return { rows: pages.shift() ?? [] };
      return { rows: [] };
    });
    return { db: { query } as never, calls, query };
  };
  const claims = (role: string) => ({ sub: 'u1', schoolId: SCHOOL, role }) as never;

  it('allows the principal and the school admin and nobody else', () => {
    expect(mayDownloadData('principal')).toBe(true);
    expect(mayDownloadData('school_admin')).toBe(true);
    for (const role of ['teacher', 'accountant', 'academic_coordinator', 'parent', 'super_admin', '']) expect(mayDownloadData(role)).toBe(false);
  });

  it('refuses every other role before it reads anything', async () => {
    for (const role of ['teacher', 'accountant', 'academic_coordinator']) {
      const { db, query } = fakeDb([]);
      const res = await dataDownload({ claims: claims(role), db }, req('dataset=students'));
      expect(res.status).toBe(403);
      expect(query).not.toHaveBeenCalled();
    }
  });

  it('refuses an unknown dataset, a half range and a bad filter', async () => {
    for (const qs of ['dataset=passwords', 'dataset=students&from=2026-04-01', 'dataset=students&f.class_id=x', 'dataset=students&f.sql=1']) {
      const { db, query } = fakeDb([]);
      expect((await dataDownload({ claims: claims('principal'), db }, req(qs))).status, qs).toBe(400);
      expect(query).not.toHaveBeenCalled();
    }
  });

  it('writes a BOM, a header, safe cells and an audit row with counts and filter keys but no values', async () => {
    const { db, query } = fakeDb([[{ c0: '=1+1', c1: 'A1', c2: 'Class 5', c3: '1', c4: null, c5: 'male', c6: 'active', c7: '2026-04-02', c8: null, c9: 'no' }]]);
    const res = await dataDownload({ claims: claims('school_admin'), db }, req(`dataset=students&from=2026-04-01&to=2026-04-30&f.class_id=${CLASS}`));
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('text/csv');
    const bytes = new Uint8Array(await res.clone().arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const lines = (await res.text()).split('\r\n'); // text() drops the byte order mark
    expect(lines[0]).toBe('Name,Admission no,Class,Roll no,Date of birth,Gender,Status,Recorded on,Left on,RTE admission');
    expect(lines[1].startsWith("'=1+1,A1,Class 5")).toBe(true);
    const audit = query.mock.calls.find((c) => String(c[0]).includes('insert into audit_log'));
    expect(audit).toBeTruthy();
    const after = JSON.parse(String((audit![1] as unknown[])[7]));
    expect(after).toMatchObject({ dataset: 'students', rows: 1, filterKeys: ['class_id'], dateRange: true });
    expect(JSON.stringify(after)).not.toContain(CLASS);
  });

  it('pages through the cursor and closes it', async () => {
    const row = { c0: 'a', c1: 'b', c2: 'c', c3: '1', c4: null, c5: 'x', c6: 'y', c7: 'z', c8: null, c9: 'no' };
    const { db, calls } = fakeDb([Array.from({ length: 2000 }, () => row), [row]]);
    const res = await dataDownload({ claims: claims('principal'), db }, req('dataset=students'));
    expect((await res.text()).split('\r\n').length).toBe(1 + 2001 + 1);
    expect(calls.filter((c) => c === 'fetch')).toHaveLength(2);
    expect(calls).toContain('close');
  });
});
