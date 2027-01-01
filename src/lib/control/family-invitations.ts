import { writeAuditLog } from '@/lib/audit/log';
import type { Sql } from '@/lib/jobs/types';

// Control → Family → Who can join (C694): the switch "only invited families" and the emails the founder invited. The
// platform role reads control.family_invitations only, never a family table: "joined" is the day family.sign_in (or the
// table's own trigger, for an account that already existed) wrote on the row. Audit rows hold counts, never an email.

export const INVITE_ONLY_KEY = 'family.invite_only';
export const INVITE_MAX = 500;
const NOT_EMAILS_MAX = 20;
const TEXT_MAX = 60_000;
export const INVITE_PAGE = 50;

// The same rule as the Family sign-in's own (control code may not import family code; a test holds the two together).
const EMAIL = /^[^\s@<>()[\],;:"]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

export function invitationEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const email = raw.trim().toLowerCase();
  return email.length <= 254 && EMAIL.test(email) ? email : null;
}

// One pasted text: "a@x.com, Name <b@x.com>; ..." A word with no @ is a person's name and is passed over, unless it
// looks like an address with the @ lost. Invisible marks that WhatsApp and contact cards add are taken out first: an
// email stored with one would never match what the parent types.
export function parseInviteText(text: string): { emails: string[]; notEmails: string[] } {
  const emails = new Set<string>();
  const bad = new Set<string>();
  for (const part of text.replace(/\p{Cf}/gu, '').split(/[\s,;<>]+/)) {
    const piece = part.replace(/^mailto:/i, '').replace(/^["'(\[]+|["')\].:]+$/g, '');
    if (!piece) continue;
    const email = invitationEmail(piece);
    if (email) emails.add(email);
    else if (piece.includes('@') || /[a-z0-9]\.(com|in|org|net)$/i.test(piece)) bad.add(piece.slice(0, 80));
  }
  return { emails: [...emails], notEmails: [...bad].slice(0, NOT_EMAILS_MAX) };
}

export async function readInviteOnly(db: Sql): Promise<boolean> {
  return (await db.query(`select value from control.settings where key = $1`, [INVITE_ONLY_KEY])).rows[0]?.value !== false;
}

async function audit(db: Sql, by: { userId: string }, eventAction: string, targetType: string, beforeState: unknown, afterState: unknown) {
  await writeAuditLog(db, { schoolId: null, actorUserId: by.userId, actorRole: 'super_admin', eventAction, targetType, targetId: INVITE_ONLY_KEY, beforeState, afterState });
}

export async function setInviteOnly(db: Sql, by: { userId: string }, raw: unknown): Promise<{ ok: true; on: boolean } | { ok: false; code: 'bad_value' }> {
  if (typeof raw !== 'boolean') return { ok: false, code: 'bad_value' };
  const before = await readInviteOnly(db);
  await db.query(
    `insert into control.settings (key, value, updated_by) values ($1, $2::jsonb, $3) on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by`,
    [INVITE_ONLY_KEY, JSON.stringify(raw), by.userId]
  );
  await audit(db, by, 'family.invite_only_set', 'control_setting', { on: before }, { on: raw });
  return { ok: true, on: raw };
}

export type InviteResult = { ok: true; added: number; already: number; notEmails: string[] } | { ok: false; code: 'bad_value' | 'too_many' };

export async function inviteFamilies(db: Sql, by: { userId: string }, text: unknown): Promise<InviteResult> {
  if (typeof text !== 'string' || !text.trim()) return { ok: false, code: 'bad_value' };
  if (text.length > TEXT_MAX) return { ok: false, code: 'too_many' };
  const { emails, notEmails } = parseInviteText(text);
  if (emails.length > INVITE_MAX) return { ok: false, code: 'too_many' };
  let added = 0;
  if (emails.length) {
    added = (await db.query(`insert into control.family_invitations (email, invited_by) select e, $2::uuid from unnest($1::text[]) e on conflict (email) do nothing returning email`, [emails, by.userId])).rows.length;
    if (added) await audit(db, by, 'family.invitations_added', 'family_invitation', null, { added, already: emails.length - added });
  }
  return { ok: true, added, already: emails.length - added, notEmails };
}

// Takes the email off the list only: an account already made keeps working.
export async function removeInvitation(db: Sql, by: { userId: string }, raw: unknown): Promise<{ ok: true; joined: boolean } | { ok: false; code: 'bad_value' | 'not_found' }> {
  const email = invitationEmail(raw);
  if (!email) return { ok: false, code: 'bad_value' };
  const gone = (await db.query(`delete from control.family_invitations where email = $1 returning joined_at`, [email])).rows[0];
  if (!gone) return { ok: false, code: 'not_found' };
  const joined = gone.joined_at !== null;
  await audit(db, by, 'family.invitation_removed', 'family_invitation', null, { removed: 1, joined: joined ? 1 : 0 });
  return { ok: true, joined };
}

export type Invitation = { email: string; invitedAt: string; joinedAt: string | null };
export type InvitationList = { rows: Invitation[]; matching: number; invited: number; joined: number };

export async function listInvitations(db: Sql, opts: { query?: string; limit?: number; offset?: number } = {}): Promise<InvitationList> {
  const query = (opts.query ?? '').trim().toLowerCase().slice(0, 254);
  const limit = Number.isInteger(opts.limit) && opts.limit! > 0 ? Math.min(opts.limit!, INVITE_PAGE) : INVITE_PAGE;
  const offset = Number.isInteger(opts.offset) && opts.offset! > 0 ? opts.offset! : 0;
  // position(), not like: a % or _ in the search is an ordinary letter.
  const totals = (await db.query(`select count(*)::int as invited, count(joined_at)::int as joined, (count(*) filter (where $1 = '' or position($1 in email) > 0))::int as matching from control.family_invitations`, [query])).rows[0] ?? {};
  const { rows } = await db.query(`select email, created_at, joined_at from control.family_invitations where $1 = '' or position($1 in email) > 0 order by created_at desc, email limit $2 offset $3`, [query, limit, offset]);
  const iso = (v: unknown) => new Date(v as string | Date).toISOString();
  return {
    rows: rows.map((r: Record<string, unknown>) => ({ email: String(r.email), invitedAt: iso(r.created_at), joinedAt: r.joined_at ? iso(r.joined_at) : null })),
    matching: Number(totals.matching ?? 0),
    invited: Number(totals.invited ?? 0),
    joined: Number(totals.joined ?? 0),
  };
}
