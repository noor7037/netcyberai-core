import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { MODULE_REGISTRY } from '@/lib/contracts/modules';
import { SCAN_DAILY_READS, SCAN_EVENT } from '@/lib/admissions/document-read';

// C566: POST /api/app/admissions/scan on the real schema, the AI platform's call and the capture OCR stood in for. The
// office only (a teacher and an accountant are refused before anything is read), in its own school; the photo checked
// by its own bytes; an Aadhaar card never sent to the AI and its number never returned; the OCR when no AI answers;
// nothing written but the metering and one audit row of codes and counts. Every name and number is made up.

const state = vi.hoisted(() => ({ claims: null as unknown, tenant: null as unknown }));
const ai = vi.hoisted(() => ({ answer: '{}', ok: true, refuse: null as string | null, asked: [] as { profile: string; images: number; system: string }[], recorded: 0 }));
const ocr = vi.hoisted(() => ({ text: '', read: 0 }));
vi.mock('@/lib/auth/require-session', () => ({ requireSession: async () => state.claims }));
vi.mock('@/lib/auth/server-session', () => ({ getServerSession: async () => state.claims }));
vi.mock('@/lib/auth/db', async (original) => ({
  ...(await original<typeof import('@/lib/auth/db')>()),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  withTenantContext: (claims: any, fn: any) => (state.tenant as any)(claims, fn),
}));
vi.mock('@/lib/capture/ocr', () => ({
  runOcr: async () => {
    ocr.read++;
    if (ocr.text === '__fail__') throw new Error('ocr down');
    return { rawText: ocr.text, words: [] };
  },
}));
vi.mock('@/lib/ai/platform', async (original) => {
  const real = await original<typeof import('@/lib/ai/platform')>();
  return {
    ...real,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    prepareText: async (_db: any, _ctx: any, profile: any, request: { system: string; messages: { images?: unknown[] }[] }) => {
      ai.asked.push({ profile, images: request.messages[0].images?.length ?? 0, system: request.system });
      if (ai.refuse) return { ok: false, reason: ai.refuse };
      return {
        ok: true,
        text: {
          send: async () => ({
            result: ai.ok ? { ok: true, text: ai.answer, tokensIn: 900, tokensOut: 200, provider: 'gemini', model: 'vision-test' } : { ok: false, reason: 'failed' },
            record: async () => {
              ai.recorded++;
            },
          }),
        },
      };
    },
  };
});

import { POST } from '@/app/api/app/admissions/scan/route';

const A = 'c5660000-0000-4000-8000-000000000001';
const B = 'c5660000-0000-4000-8000-000000000002';
const ADMIN = 'c5660000-0000-4000-8000-000000000011';
const TEACHER = 'c5660000-0000-4000-8000-000000000012';
const ACCOUNTANT = 'c5660000-0000-4000-8000-000000000013';
const PRINCIPAL_B = 'c5660000-0000-4000-8000-000000000021';
const AADHAAR = '2345 6789 0124';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
type Who = { role: string; sub: string; school: string };
const admin: Who = { role: 'school_admin', sub: ADMIN, school: A };
const signIn = (w: Who) => {
  state.claims = { sub: w.sub, role: w.role, schoolId: w.school, membershipId: w.sub, tokenVersion: 0, aal: 'aal1', sessionId: w.sub };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  state.tenant = (_c: unknown, fn: (client: any) => Promise<unknown>) =>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    db.pg.transaction(async (tx: any) => {
      await tx.query('set local role app_user');
      for (const [k, v] of [['app.current_tenant_id', w.school], ['app.current_role', w.role], ['app.current_user_id', w.sub]]) await tx.query(`select set_config($1, $2, true)`, [k, v]);
      return fn(tx);
    });
};
const jpeg = (w: number, h: number) =>
  new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x4a, 0x46, 0xff, 0xc0, 0x00, 0x0b, 0x08, h >> 8, h & 255, w >> 8, w & 255, 0x01, 0x01, 0x11, 0x00, 0xff, 0xda, 0x00, 0x02, 0x00, 0xff, 0xd9]);
const send = async (w: Who, files: Uint8Array[] = [jpeg(400, 300)]) => {
  signIn(w);
  const form = new FormData();
  files.forEach((f) => form.append('photo', new File([f], 'document.jpg', { type: 'image/jpeg' })));
  const res = await POST(new NextRequest('http://localhost/api/app/admissions/scan', { method: 'POST', body: form }));
  return { status: res.status, body: await res.json() };
};
const audits = async (school = A) => (await db.pg.query(`select actor_role, after_state from audit_log where school_id = $1 and event_action = $2 order by occurred_at`, [school, SCAN_EVENT])).rows;

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  await db.pg.exec(`
    insert into schools (school_id, name, jurisdiction) values ('${A}', 'School A', 'IN-HR'), ('${B}', 'School B', 'IN-HR');
    insert into users (user_id, school_id, email, role, display_name, is_active) values
      ('${ADMIN}', '${A}', 'office@school-a.example', 'school_admin', 'Office Person', true),
      ('${TEACHER}', '${A}', 'teacher@school-a.example', 'teacher', 'Teacher Person', true),
      ('${ACCOUNTANT}', '${A}', 'accounts@school-a.example', 'accountant', 'Accounts Person', true),
      ('${PRINCIPAL_B}', '${B}', 'principal@school-b.example', 'principal', 'Principal B', true);
    insert into school_module_entitlements (school_id, module_id, enabled, source)
      select s, m, true, 'plan' from unnest(array['${A}'::uuid, '${B}'::uuid]) s, unnest(array[${MODULE_REGISTRY.map((m) => `'${m.id}'`).join(', ')}]) m
      on conflict (school_id, module_id) do update set enabled = true;
  `);
}, 120_000);
afterAll(async () => {
  await db?.stop();
});

describe('scanning an admission document', () => {
  it('the profile’s row: no service of its own, children’s words', async () => {
    expect((await db.pg.query(`select provider_id, model, prompt_version, carries_child_words, enabled from control.ai_profiles where profile_id = 'admissions.document_read'`)).rows).toEqual([
      { provider_id: null, model: null, prompt_version: 'v1', carries_child_words: true, enabled: true },
    ]);
  });

  it('the office only: a teacher and an accountant are refused before anything is read', async () => {
    expect((await send({ role: 'teacher', sub: TEACHER, school: A })).status).toBe(403);
    expect((await send({ role: 'accountant', sub: ACCOUNTANT, school: A })).status).toBe(403);
    expect(ai.asked).toHaveLength(0);
    expect(ocr.read).toBe(0);
  });

  it('a file that is not one photo is refused before anything is read', async () => {
    expect(await send(admin, [])).toEqual({ status: 400, body: { error: 'no_file' } });
    expect(await send(admin, [jpeg(400, 300), jpeg(400, 300)])).toEqual({ status: 400, body: { error: 'too_many' } });
    expect(await send(admin, [new TextEncoder().encode('%PDF-1.4 not a photo')])).toEqual({ status: 400, body: { error: 'not_a_page' } });
    expect(await send(admin, [new TextEncoder().encode('name,dob')])).toEqual({ status: 400, body: { error: 'not_a_page' } });
    expect(await send(admin, [jpeg(100, 100)])).toEqual({ status: 400, body: { error: 'too_small' } });
    expect(ai.asked).toHaveLength(0);
  });

  it('reads the fields through the AI gateway, strips an Aadhaar number, meters the call and audits codes only', async () => {
    ocr.text = 'TRANSFER CERTIFICATE';
    ai.answer = JSON.stringify({ document: 'transfer_certificate', child_name: 'Meera Example', dob: '05/09/2016', gender: 'F', father_name: 'Sunil Example', address: `Ward 4, Karnal ${AADHAAR}`, phones: ['98123 45678'] });
    const got = await send(admin);
    expect(got.status).toBe(200);
    expect(got.body).toMatchObject({ source: 'ai', document: 'transfer_certificate', aadhaarNotCopied: true, fields: { child_name: 'Meera Example', dob: '2016-09-05', gender: 'female', father_name: 'Sunil Example', address: 'Ward 4, Karnal', phones: ['9812345678'] } });
    expect(JSON.stringify(got.body)).not.toMatch(/6789|0124/);
    // The request: the profile and the one picture; no name, no school.
    expect(ai.asked).toEqual([expect.objectContaining({ profile: 'admissions.document_read', images: 1 })]);
    expect(ai.asked[0].system).not.toMatch(/School A/);
    expect(ai.recorded).toBe(1);
    const rows = await audits();
    expect(rows).toEqual([{ actor_role: 'school_admin', after_state: { source: 'ai', ai: 'read', fields: 6, document: 'transfer_certificate', numberLeftOut: true, provider: 'gemini', model: 'vision-test' } }]);
    expect(JSON.stringify(rows)).not.toMatch(/Meera|Sunil|Karnal|98123/);
  });

  it('when the server’s own look fails, the photo is never sent to the AI (fail closed)', async () => {
    ocr.text = '__fail__';
    ai.answer = JSON.stringify({ document: 'birth_certificate', child_name: 'Meera Example' });
    const before = ai.asked.length;
    await send(admin);
    expect(ai.asked).toHaveLength(before);
    ocr.text = '';
  });

  it('an Aadhaar card (by the server’s own OCR) is never sent to the AI; its number is never returned', async () => {
    const asked = ai.asked.length;
    ocr.text = ['GOVERNMENT OF INDIA', 'Meera Example', 'DOB: 05/09/2016', 'FEMALE', AADHAAR, 'Aadhaar - Aam Aadmi ka Adhikar'].join('\n');
    const got = await send(admin);
    expect(got.status).toBe(200);
    expect(got.body).toMatchObject({ source: 'ocr', document: 'aadhaar_card', aadhaarNotCopied: true, fields: { dob: '2016-09-05', gender: 'female' } });
    expect(JSON.stringify(got.body)).not.toMatch(/2345|6789|0124/);
    expect(ai.asked).toHaveLength(asked);
    expect((await audits()).at(-1).after_state).toMatchObject({ source: 'ocr', ai: 'skipped_aadhaar', document: 'aadhaar_card', numberLeftOut: true });
  });

  it('with no AI set up, or an answer that is not JSON, the OCR’s labelled lines are used; nothing read is 422', async () => {
    ocr.text = 'Name of the pupil: Meera Example\nDate of Birth: 05/09/2016';
    ai.refuse = 'not_switched_on';
    expect(await send(admin)).toMatchObject({ status: 200, body: { source: 'ocr', fields: { child_name: 'Meera Example', dob: '2016-09-05' } } });
    ai.refuse = null;
    ai.answer = 'Sorry, the photo is blurred.';
    expect(await send(admin)).toMatchObject({ status: 200, body: { source: 'ocr' } });
    ocr.text = '';
    expect(await send(admin)).toEqual({ status: 422, body: { error: 'unreadable' } });
    expect((await audits()).slice(-3).map((r: { after_state: Record<string, unknown> }) => [r.after_state.source, r.after_state.ai])).toEqual([['ocr', 'not_switched_on'], ['ocr', 'not_json'], ['none', 'not_json']]);
  });

  it('in the caller’s own school: another school’s principal is audited in theirs, and the daily number is per school', async () => {
    ocr.text = 'Name: Meera Example';
    ai.answer = JSON.stringify({ document: 'birth_certificate', child_name: 'Meera Example' });
    const before = (await audits()).length;
    expect((await send({ role: 'principal', sub: PRINCIPAL_B, school: B })).status).toBe(200);
    expect(await audits(B)).toHaveLength(1);
    expect(await audits()).toHaveLength(before);
    for (let i = before; i < SCAN_DAILY_READS; i++) {
      await db.pg.query(`insert into audit_log (school_id, actor_user_id, actor_role, event_action, after_state) values ($1, $2, 'school_admin', $3, '{"fields":0}')`, [A, ADMIN, SCAN_EVENT]);
    }
    const asked = ai.asked.length;
    expect(await send(admin)).toEqual({ status: 429, body: { error: 'daily_limit' } });
    expect(ai.asked).toHaveLength(asked);
    expect((await send({ role: 'principal', sub: PRINCIPAL_B, school: B })).status).toBe(200);
  });
});
