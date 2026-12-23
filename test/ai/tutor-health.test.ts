import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { setPaidLimit } from '@/lib/ai/control';
import { AI_UPKEEP_JOB, PAID_LIMIT_REACHED_SHARE, aiUpkeepHandler, monthBounds } from '@/lib/ai/gateway/upkeep';
import { loadTutorHealth } from '@/lib/ai/tutor-health';
import { renderEmail } from '@/lib/email/templates';
import { indiaDate } from '@/lib/time/india';
import { createPgJobQueue } from '@/lib/jobs/pg-queue';
import type { ClaimedJob } from '@/lib/jobs/types';
import { en } from '@/lib/i18n/messages/en';
import { hi } from '@/lib/i18n/messages/hi';

// The tutor health page's numbers and the paid-limit alert, on the real migrations (PGlite). Made-up people only.

const FOUNDER = 'f5640000-0000-4000-8000-0000000000f1';
const FAMILY = 'f5640000-0000-4000-8000-0000000000a1';
const SCHOOL = 'f5640000-0000-4000-8000-0000000000c1';
const TODAY = '2026-10-28';
const NOW = new Date('2026-10-28T08:00:00Z');
const NEXT_MONTH = new Date('2026-11-03T08:00:00Z');
const by = { userId: FOUNDER };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Tx = { query: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }> };
const asRole = <T>(role: string, fn: (tx: Tx) => Promise<T>): Promise<T> =>
  db.pg.transaction(async (tx: Tx) => {
    await tx.query(`set local role ${role}`);
    return fn(tx);
  });
const platform = <T>(fn: (tx: never) => Promise<T>) => asRole('nca_super', (tx) => fn(tx as never));
const q = async (sql: string, params: unknown[] = []) => (await db.pg.query(sql, params)).rows;

// Session and database seams for the page: the real page code, a controlled session, the platform role.
const session = vi.hoisted(() => ({ current: null as null | { sub: string; role: string; aal: string } }));
const asPlatform = vi.hoisted(() => ({ run: null as null | (<T>(fn: (tx: never) => Promise<T>) => Promise<T>) }));
vi.mock('@/lib/auth/server-session', () => ({ getServerSession: async () => session.current }));
vi.mock('@/lib/auth/db', async (original) => ({ ...(await original<object>()), withTenantContext: (_s: unknown, fn: (tx: never) => Promise<unknown>) => asPlatform.run!(fn) }));
vi.mock('@/lib/i18n/server', () => ({ getLang: () => ({ lang: lang.current, known: true }) }));
const lang = vi.hoisted(() => ({ current: 'en' as 'en' | 'hi' }));
vi.mock('next/navigation', async (original) => ({
  ...(await original<object>()),
  usePathname: () => '/control/ai/health',
  useRouter: () => ({ push: () => {}, replace: () => {}, refresh: () => {}, back: () => {} }),
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`);
  },
}));

const queue = createPgJobQueue(platform as never);
const job = { id: '1', type: AI_UPKEEP_JOB, payload: { at: '2026-10-28T08' }, idempotencyKey: 'ai.upkeep:x', schoolId: null, attempts: 1, maxAttempts: 3 } as unknown as ClaimedJob;
const upkeep = (now: Date) => aiUpkeepHandler({ platform: platform as never, queue, now: () => now })(job);
const ledger = (day: string, usd: number | null, o: { profile?: string; outcome?: string; paid?: boolean; ms?: number | null; source?: string } = {}) =>
  q(`insert into control.ai_usage_ledger (day, profile_id, provider_id, model, route_position, outcome, latency_ms, cost_usd, paid, source) values ($1, $2, 'anthropic', 'm', 0, $3, $4, $5, $6, $7)`, [
    day, o.profile ?? 'family.resolver', o.outcome ?? 'ok', o.ms === undefined ? 1000 : o.ms, usd, o.paid ?? false, o.source ?? 'live',
  ]);
const mails = () => q(`select idempotency_key, payload from jobs where type = 'email.send' and idempotency_key like 'email.send:ai_paid_limit:%' order by idempotency_key`);

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  asPlatform.run = platform;
  await q(`insert into users (user_id, school_id, role, display_name) values ($1, null, 'super_admin', 'Farid Founder')`, [FOUNDER]);
  await q(`insert into family.accounts (account_id, email) values ($1, 'paying.c647@example.org')`, [FAMILY]);
  await q(`insert into schools (school_id, name, jurisdiction) values ($1, 'Test Pilot School', 'IN-HR')`, [SCHOOL]);
}, 90_000);
afterAll(async () => db?.stop());
beforeEach(async () => {
  await db.pg.exec(`delete from jobs where type = 'email.send'; delete from control.ai_usage_ledger; delete from control.ai_paid_customers; delete from control.settings where key = 'ai.paid_limit_usd_per_month'`);
});

describe('the paid-limit alert', () => {
  it('never while the limit is off or the spend is under it', async () => {
    await ledger(TODAY, 50, { paid: true });
    await upkeep(NOW);
    expect(await mails()).toEqual([]);
    expect(await platform((tx) => setPaidLimit(tx, by, 10))).toEqual({ ok: true });
    await db.pg.exec(`delete from control.ai_usage_ledger`);
    await ledger(TODAY, 10 * PAID_LIMIT_REACHED_SHARE - 0.5, { paid: true });
    await ledger(TODAY, 40, { paid: false }); // the free route's cost is not the paid route's
    await upkeep(NOW);
    expect(await mails()).toEqual([]);
  });

  it('once at the limit, not again the same month, again next month', async () => {
    await q(`insert into control.ai_paid_customers (kind, customer_id, set_by) values ('school', $1, $2), ('family', $3, $2)`, [SCHOOL, FOUNDER, FAMILY]);
    expect(await platform((tx) => setPaidLimit(tx, by, 10))).toEqual({ ok: true });
    await ledger(TODAY, 6, { paid: true });
    await ledger('2026-10-02', 3.8, { paid: true });
    await upkeep(NOW);
    await upkeep(NOW);
    await upkeep(new Date('2026-10-30T08:00:00Z'));
    const first = await mails();
    expect(first.map((m: { idempotency_key: string }) => m.idempotency_key)).toEqual(['email.send:ai_paid_limit:2026-10']);
    expect(first[0].payload).toEqual({ to: 'founders', template: 'ai_paid_limit', data: { month: '2026-10', spentUsd: '9.80', limitUsd: '10.00', customers: expect.stringContaining('Test Pilot School'), url: 'https://www.netcyberai.com/control/ai' } });
    const mail = renderEmail('ai_paid_limit', first[0].payload.data, {});
    expect(mail.subject).toBe('Paid AI limit reached for 2026-10');
    expect(mail.text).toContain('now use the free route');
    // A new month starts at nought: no spend, no mail; spend again, and a second mail with its own month.
    await upkeep(NEXT_MONTH);
    expect(await mails()).toHaveLength(1);
    await ledger('2026-11-02', 10, { paid: true });
    await upkeep(NEXT_MONTH);
    expect((await mails()).map((m: { idempotency_key: string }) => m.idempotency_key)).toEqual(['email.send:ai_paid_limit:2026-10', 'email.send:ai_paid_limit:2026-11']);
  });

  it('counts the India month: the months either side are not in it', () => {
    expect(monthBounds('2026-12-31')).toEqual({ month: '2026-12', from: '2026-12-01', to: '2027-01-01' });
    expect(monthBounds('2026-02-09')).toEqual({ month: '2026-02', from: '2026-02-01', to: '2026-03-01' });
  });

  it('the English and Hindi words exist', () => {
    for (const k of Object.keys(en).filter((x) => x.startsWith('control.ai.health.'))) expect((hi as Record<string, string>)[k], k).toBeTruthy();
  });
});

describe('the tutor health numbers', () => {
  const seed = async () => {
    // Today: three answers (one slow), one failed, one cut short, one skipped, a smoke test and a different service.
    await ledger(TODAY, 0.5, { ms: 1000 });
    await ledger(TODAY, 0.5, { ms: 2000 });
    await ledger(TODAY, null, { ms: 9000 });
    await ledger(TODAY, null, { outcome: 'upstream_timeout', ms: 20000 });
    await ledger(TODAY, 0.1, { outcome: 'cut_short', ms: 3000 });
    await ledger(TODAY, null, { outcome: 'skipped_open_circuit', ms: null });
    await ledger(TODAY, 7, { source: 'smoke' });
    await ledger(TODAY, 1, { profile: 'family.quiz', ms: 500 });
    // Ten days ago: inside 30, outside 7.
    await ledger('2026-10-18', 2, { ms: 4000 });
    await q(`insert into control.ai_usage (day, profile_id, provider_id, model, requests, failures, cap_refusals) values ($1, 'family.resolver', 'anthropic', 'm', 9, 1, 4)`, [TODAY]);
    await q(`insert into control.ai_qc_results (day, profile_id, ok, problems, first_text_ms, whole_ms) values ($1, 'family.resolver', true, '{}', 800, 2000), ($1, 'family.resolver', false, '{too_short}', 1200, 1500)`, [TODAY]);
    await q(`insert into control.ai_ops_daily (day, text_turns, failures, cost_usd) values ('2026-10-27', 30, 1, 3), ('2026-10-18', 12, 0, 2)`);
    await q(`insert into content.topic_asks (board_id, class_level, subject, topic_key, language, day, asks) values
      ('CBSE', 7, 'science', 'cbse.c7.sci.ch99.t01', 'en', $1, 5), ('CBSE', 7, 'science', 'cbse.c7.sci.ch99.t01', 'en', '2026-10-27', 2),
      ('CBSE', 8, 'maths', '*', 'hi', $1, 9), ('CBSE', 9, 'science', 'cbse.c9.sci.ch98.t01', 'en', '2026-10-10', 40)`, [TODAY]);
    await q(`delete from content.responses`);
    await q(`insert into content.responses (board_id, class_level, subject, topic_key, language, style, prompt_version, schema_version, blocks, status, provider, model, checked_by, checked_at) values
      ('CBSE', 7, 'science', 'cbse.c7.sci.ch01.t01', 'en', 'en', 'v1', 1, '[]', 'checked', 'p', 'm', $1, now()),
      ('CBSE', 7, 'science', 'cbse.c7.sci.ch01.t02', 'en', 'en', 'v1', 1, '[]', 'ai_made', 'p', 'm', null, null),
      ('CBSE', 7, 'science', 'cbse.c7.sci.ch01.t03', 'en', 'en', 'v1', 1, '[]', 'ai_made', 'p', 'm', null, null)`, [FOUNDER]);
    expect(await platform((tx) => setPaidLimit(tx, by, 20))).toEqual({ ok: true });
    await ledger(TODAY, 4, { paid: true });
    await q(`insert into control.ai_paid_customers (kind, customer_id, set_by) values ('school', $1, $2)`, [SCHOOL, FOUNDER]);
    await q(`insert into control.ai_paid_holds (usd) values (1.5)`);
  };

  it('returns the right figures from the stored rows, and nothing for what is not stored', async () => {
    await seed();
    const h = await platform((tx) => loadTutorHealth(tx, TODAY));
    const today = h.days[0];
    expect(h.days).toHaveLength(30);
    expect(today).toMatchObject({ day: TODAY, answers: 4, failed: 1, cut: 1, capRefusals: 4, checked: 2, flagged: 1, unpriced: 1 });
    expect(today.whole).toEqual({ n: 4, p50: 1500, p95: 7950 });
    expect(today.firstText).toEqual({ n: 2, p50: 1000, p95: 1180 });
    // Cost: every service, every source, priced attempts only: 0.5 + 0.5 + 0.1 + 7 + 1 + 4.
    expect(today.costUsd).toBe(13.1);
    expect(h.days.find((d) => d.day === '2026-10-27')).toMatchObject({ textTurns: 30, answers: 0, costUsd: null, whole: null, firstText: null });
    expect(h.days.find((d) => d.day === '2026-10-26')?.textTurns).toBeNull();
    expect(h.windows[7]).toMatchObject({ answers: 4, failed: 1, cut: 1, textTurns: 30 });
    expect(h.windows[30]).toMatchObject({ answers: 5, failed: 1, cut: 1, textTurns: 42 });
    expect(h.unmet[7].map((u) => [u.topicKey, u.asks])).toEqual([['*', 9], ['cbse.c7.sci.ch99.t01', 7]]);
    expect(h.unmet[30].map((u) => [u.topicKey, u.asks])).toEqual([['cbse.c9.sci.ch98.t01', 40], ['*', 9], ['cbse.c7.sci.ch99.t01', 7]]);
    expect(h.responses).toMatchObject({ checked: 1, aiMade: 2, withdrawn: 0 });
    expect(h.paid).toMatchObject({ month: '2026-10', limitUsd: 20, spentUsd: 4, heldUsd: 1.5 });
    expect(h.paid.customers).toEqual([{ kind: 'school', label: 'Test Pilot School' }]);
  });

  it('an empty store gives zeros and dashes, never invented numbers', async () => {
    await db.pg.exec(`delete from control.ai_usage; delete from control.ai_qc_results; delete from control.ai_ops_daily; delete from content.topic_asks; delete from content.responses; delete from control.ai_paid_holds`);
    const h = await platform((tx) => loadTutorHealth(tx, TODAY));
    expect(h.windows[7]).toMatchObject({ answers: 0, failed: 0, costUsd: null, firstText: null, whole: null });
    expect(h.unmet[30]).toEqual([]);
    expect(h.paid).toMatchObject({ limitUsd: null, spentUsd: 0, customers: [] });
  });
});

describe('the page', () => {
  const open = async () => {
    const mod = await import('@/app/(admin)/control/ai/health/page');
    return renderToStaticMarkup(await mod.default());
  };
  it('a school staff, a family or no session cannot open it', async () => {
    for (const s of [null, { sub: 'x', role: 'school_admin', aal: 'aal2' }, { sub: 'x', role: 'teacher', aal: 'aal2' }, { sub: 'x', role: 'parent', aal: 'aal2' }]) {
      session.current = s;
      await expect(open()).rejects.toThrow('redirect:/login');
    }
  });
  it('the founder without the second step sees the notice and no figure', async () => {
    session.current = { sub: FOUNDER, role: 'super_admin', aal: 'aal1' };
    const html = await open();
    expect(html).toContain('data-health-need-aal2');
    expect(html).not.toContain('data-health-window');
  });
  it('the founder sees both windows, the day table, the paid line and the empty states, in English and in Hindi', async () => {
    session.current = { sub: FOUNDER, role: 'super_admin', aal: 'aal2' };
    await db.pg.exec(`delete from control.ai_usage_ledger; delete from control.ai_usage; delete from control.ai_qc_results; delete from control.ai_ops_daily; delete from content.topic_asks`);
    lang.current = 'en';
    const empty = await open();
    expect(empty).toContain('data-health-empty');
    expect(empty).toContain('data-health-unmet-empty');
    const now = indiaDate();
    await ledger(now, 1);
    await ledger(now, 2, { paid: true });
    await q(`insert into content.topic_asks (board_id, class_level, subject, topic_key, language, day, asks) values ('CBSE', 6, 'science', 'cbse.c6.sci.ch97.t01', 'en', $1, 3)`, [now]);
    await q(`insert into control.ai_paid_customers (kind, customer_id, set_by) values ('school', $1, $2)`, [SCHOOL, FOUNDER]);
    expect(await platform((tx) => setPaidLimit(tx, by, 20))).toEqual({ ok: true });
    const html = await open();
    expect(html).toContain('cbse.c6.sci.ch97.t01');
    expect(html).toContain('data-health-window="7"');
    expect(html).toContain('data-health-window="30"');
    expect(html).toContain('data-health-paid-line');
    expect(html).toContain('Test Pilot School');
    expect(html).not.toContain('data-health-empty');
    lang.current = 'hi';
    expect(await open()).toContain('ट्यूटर की सेहत');
    lang.current = 'en';
  });
});
