import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { areaOf } from '@/lib/mcp/activity';
import { CLOSED_WRITES, OPEN_SETTING_FIELDS, readsFor, settingsRefusal, writesFor } from '@/lib/mcp/tools';
import { CATALOG } from '@/lib/agent/catalog.generated';
import type { CatalogEntry } from '@/lib/agent/types';

// What an assistant can look up and prepare, by part of the school (C622), as the public page shows it
// (/features/connect-ai-assistant). The page reads src/content/assistant-capabilities.json; this test rebuilds it from
// tools.ts and fails when they differ, so the page cannot drift from the code. UPDATE_CAPABILITIES=1 rewrites it.
const FILE = 'src/content/assistant-capabilities.json';

const byArea = (entries: readonly CatalogEntry[]) => {
  const out: Record<string, number> = {};
  for (const e of entries) {
    const a = areaOf(e.id);
    if (a) out[a] = (out[a] ?? 0) + 1;
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
};

describe('the public list of what an assistant can do', () => {
  it('matches tools.ts', () => {
    const built = {
      office: { reads: byArea(readsFor({ role: 'principal' })), drafts: byArea(writesFor({ role: 'principal' })) },
      teacher: { reads: byArea(readsFor({ role: 'teacher' })), drafts: byArea(writesFor({ role: 'teacher' })) },
      // 'module' when the whole form is open, 'module:field' for each open field otherwise (C627).
      settings: Object.entries(OPEN_SETTING_FIELDS).flatMap(([m, f]) => (f === 'all' ? [m] : f.map((k) => `${m}:${k}`))).sort(),
    };
    const text = `${JSON.stringify(built, null, 2)}\n`;
    if (process.env.UPDATE_CAPABILITIES === '1') writeFileSync(FILE, text);
    expect(readFileSync(FILE, 'utf8')).toBe(text);
    expect(built.office.reads.payroll).toBeUndefined();
    expect(built.office.drafts.payroll).toBeUndefined();
  });

  it('every closed write names a real route, and nothing that sends to parents or records money can be drafted', () => {
    const ids = new Set(CATALOG.map((e) => e.id));
    for (const id of CLOSED_WRITES) expect(ids.has(id), id).toBe(true);
    const open = new Set([...writesFor({ role: 'principal' }), ...writesFor({ role: 'school_admin' }), ...writesFor({ role: 'teacher' })].map((e) => e.id));
    for (const id of ['POST attendance/chronic/tell', 'POST communication/notices/:noticeId', 'POST communication/threads/:threadId', 'POST fees/reports/:reportId', 'POST fees/rte/claims/:claimId', 'POST exams/:examId/classes/:classId/tell-parents']) {
      expect(open.has(id), id).toBe(false);
    }
  });

  it('a field-level opening refuses every other field of that form (C627)', () => {
    const step = (moduleId: string, body: Record<string, unknown>) => ({ params: { moduleId }, body });
    expect(settingsRefusal('principal', step('students', { baseRevision: 1, set: { id_card_template: 'band' } }))).toBeNull();
    expect(settingsRefusal('principal', step('students', { baseRevision: 1, resetToDefault: ['id_card_template'] }))).toBeNull();
    expect(settingsRefusal('principal', step('students', { baseRevision: 1, set: { id_card_template: 'band', family_code_format: 'F{SEQ:4}' } }))).toMatch(/only these fields/);
    expect(settingsRefusal('principal', step('students', { baseRevision: 1, resetToDefault: ['family_code_format'] }))).toMatch(/only these fields/);
    expect(settingsRefusal('principal', step('students', { baseRevision: 1, set: ['id_card_template'] }))).toMatch(/object/);
    expect(settingsRefusal('principal', step('staff', { baseRevision: 1, set: { start_time: '09:00' } }))).toMatch(/settings open to drafts/);
    expect(settingsRefusal('school_admin', step('students', { baseRevision: 1, set: { id_card_template: 'band' } }))).toMatch(/only a principal/);
    expect(settingsRefusal('principal', step('timetable', { baseRevision: 1, set: { anything: 1 } }))).toBeNull();
  });
});
