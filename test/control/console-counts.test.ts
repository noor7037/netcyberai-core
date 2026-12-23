import { readFileSync } from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, type TestDb } from '../db/pglite-harness';
import { leadCounts } from '@/lib/control/leads';
import { accountCounts } from '@/lib/control/people';
import { ticketCounts } from '@/lib/control/ticket-counts';

// The numbers on top of the console's Leads, Users and Support screens (C576), counted by the platform role on real
// Postgres (PGlite): each is a count only, by status, and the oldest wait where the screen says one.

const ROOT = path.resolve(__dirname, '../..');
const LEADS_MIGRATIONS = [
  '20260925061202_leads_table.sql',
  '20260925090000_leads_sources_contact_callback_pilot.sql',
  '20260927100000_leads_quote_source_preferred_contact.sql',
  '20260927200000_leads_free_tools_source.sql',
];
let db: TestDb;
const SCHOOL = randomUUID();

beforeAll(async () => {
  db = await createTestDb();
  for (const f of LEADS_MIGRATIONS) await db.pg.exec(readFileSync(path.join(ROOT, 'supabase/migrations', f), 'utf8'));
  await db.query(`insert into schools (school_id, name, jurisdiction) values ($1, 'Made-up School', 'IN-HR')`, [SCHOOL]);
}, 60000);

describe('the counts on the console screens', () => {
  it('leads: by status, and how long the oldest new one has waited', async () => {
    expect(await db.platform((q) => leadCounts(q))).toEqual({ byStatus: {}, total: 0, oldestNewDays: null });
    await db.query(`insert into leads (source, school_name, contact_name, contact_phone, status, created_at) values
      ('contact', 'A School', 'A One', '9810000001', 'new', now() - interval '5 days'),
      ('contact', 'B School', 'B Two', '9810000002', 'new', now() - interval '1 day'),
      ('contact', 'C School', 'C Three', '9810000003', 'converted', now() - interval '9 days')`);
    expect(await db.platform((q) => leadCounts(q))).toEqual({ byStatus: { new: 2, converted: 1 }, total: 3, oldestNewDays: 5 });
  });

  it('accounts: all, on, off, platform admins and the ones with no email', async () => {
    await db.query(`insert into users (user_id, school_id, role, display_name, email, is_active) values
      ($1, null, 'super_admin', 'Farid Founder', 'founder@example.test', true),
      ($2, $4, 'principal', 'Priya Principal', 'priya@example.test', true),
      ($3, $4, 'teacher', 'Tara Teacher', null, true),
      ($5, $4, 'teacher', 'Off Teacher', 'off@example.test', false)`, [randomUUID(), randomUUID(), randomUUID(), SCHOOL, randomUUID()]);
    expect(await db.platform((q) => accountCounts(q))).toEqual({ total: 4, active: 3, off: 1, admins: 1, noEmail: 1 });
  });

  it('tickets: by status, and the oldest open one', async () => {
    expect(await db.platform((q) => ticketCounts(q))).toEqual({ open: 0, inProgress: 0, waiting: 0, resolved: 0, oldestOpenDays: null });
    const user = randomUUID();
    for (const [status, days] of [['open', 3], ['open', 1], ['in_progress', 2], ['waiting_on_school', 2], ['resolved', 7]] as const) {
      await db.query(
        `insert into support_tickets (school_id, raised_by, raised_role, category, subject, body, status, created_at) values ($1, $2, 'teacher', 'other', 'subject', 'a long enough body for the ticket', $3, now() - ($4 || ' days')::interval)`,
        [SCHOOL, user, status, String(days)]
      );
    }
    expect(await db.platform((q) => ticketCounts(q))).toEqual({ open: 2, inProgress: 1, waiting: 1, resolved: 1, oldestOpenDays: 3 });
  });
});
