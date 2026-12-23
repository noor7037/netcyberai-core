import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import type { PoolClient } from 'pg';
import { writeAuditLog } from '@/lib/audit/log';
import type { StaffRole } from '@/lib/auth/types';
import { toCsv } from '@/lib/free-tools/report';
import { encryptionKey } from '@/lib/payments/credentials';
import { BANK_COLUMNS, rupeesText } from './rules';

type Sql = Pick<PoolClient, 'query'>;

// A person's bank account number and PAN (C573), kept as the payment credentials are (C171, src/lib/payments/credentials.ts):
//   - sealed in the app with AES-256-GCM under the server's own key (PAYMENT_CREDENTIALS_KEY), each value with its own
//     random iv, and bound to its place (the school, the person and the field), so a row copied onto another person or
//     school does not open;
//   - WRITE-ONLY: a screen gets the last four characters, the holder's name and the IFSC. The full account number leaves
//     the server in ONE place, the bank file of an approved month (openBank -> bankCsv), for the people who pay;
//   - no audit row, log line or response holds either number, nor its last four: only which fields were saved;
//   - every statement runs as the platform role (the app's own role holds no right on payroll_bank_details); the school id
//     is always the caller's verified one, and the route has already shown the person belongs to that school.

const place = (schoolId: string, payeeId: string, field: 'account' | 'pan') => Buffer.from(`${schoolId}:payroll:${payeeId}:${field}`);
type Sealed = { ciphertext: string; iv: string; tag: string };

function sealText(key: Buffer, schoolId: string, payeeId: string, field: 'account' | 'pan', text: string): Sealed {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(place(schoolId, payeeId, field));
  const ciphertext = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return { ciphertext: ciphertext.toString('base64'), iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64') };
}
function openText(key: Buffer, schoolId: string, payeeId: string, field: 'account' | 'pan', s: Sealed): string {
  const d = createDecipheriv('aes-256-gcm', key, Buffer.from(s.iv, 'base64'));
  d.setAAD(place(schoolId, payeeId, field));
  d.setAuthTag(Buffer.from(s.tag, 'base64'));
  return Buffer.concat([d.update(Buffer.from(s.ciphertext, 'base64')), d.final()]).toString('utf8');
}

// Account numbers are digits (9 to 18); a PAN is five letters, four digits, a letter. A twelve-digit number is not a PAN
// and is refused as one: an Aadhaar number must never be kept here by mistake.
export const ACCOUNT_RE = /^\d{9,18}$/;
export const PAN_RE = /^[A-Z]{5}\d{4}[A-Z]$/;
export const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const clean = (v: unknown) => String(v ?? '').replace(/[\s-]/g, '');

export type BankInput = { holderName: string; ifsc: string; accountNumber: string; pan?: string | null };
export type BankMeta = { payeeId: string; holderName: string; ifsc: string; accountLast4: string; panLast4: string | null; savedAt: string };
export type BankSaved = { ok: true } | { ok: false; reason: 'not_allowed' | 'no_encryption_key' | 'holder' | 'ifsc' | 'account' | 'pan' };

export async function saveBankDetails(db: Sql, actor: { schoolId: string; userId: string; role: StaffRole }, payeeId: string, input: BankInput, env: Record<string, string | undefined> = process.env): Promise<BankSaved> {
  if (!['accountant', 'principal', 'school_admin'].includes(actor.role)) return { ok: false, reason: 'not_allowed' };
  const holder = String(input.holderName ?? '').replace(/\s+/g, ' ').trim();
  const ifsc = clean(input.ifsc).toUpperCase();
  const account = clean(input.accountNumber);
  const pan = input.pan === undefined || input.pan === null || clean(input.pan) === '' ? null : clean(input.pan).toUpperCase();
  if (holder.length < 1 || holder.length > 120) return { ok: false, reason: 'holder' };
  if (!IFSC_RE.test(ifsc)) return { ok: false, reason: 'ifsc' };
  if (!ACCOUNT_RE.test(account)) return { ok: false, reason: 'account' };
  if (pan !== null && !PAN_RE.test(pan)) return { ok: false, reason: 'pan' };
  const k = encryptionKey(env);
  if (!k) return { ok: false, reason: 'no_encryption_key' };
  const a = sealText(k.key, actor.schoolId, payeeId, 'account', account);
  const p = pan ? sealText(k.key, actor.schoolId, payeeId, 'pan', pan) : null;
  await db.query(
    `insert into payroll_bank_details (school_id, payee_id, holder_name, ifsc, account_ciphertext, account_iv, account_tag, account_last4, pan_ciphertext, pan_iv, pan_tag, pan_last4, key_version, saved_by)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
     on conflict (school_id, payee_id) do update set holder_name = excluded.holder_name, ifsc = excluded.ifsc, account_ciphertext = excluded.account_ciphertext, account_iv = excluded.account_iv,
       account_tag = excluded.account_tag, account_last4 = excluded.account_last4,
       pan_ciphertext = coalesce(excluded.pan_ciphertext, payroll_bank_details.pan_ciphertext), pan_iv = coalesce(excluded.pan_iv, payroll_bank_details.pan_iv),
       pan_tag = coalesce(excluded.pan_tag, payroll_bank_details.pan_tag), pan_last4 = coalesce(excluded.pan_last4, payroll_bank_details.pan_last4),
       key_version = excluded.key_version, saved_by = excluded.saved_by, saved_at = now()`,
    [actor.schoolId, payeeId, holder, ifsc, a.ciphertext, a.iv, a.tag, account.slice(-4), p?.ciphertext ?? null, p?.iv ?? null, p?.tag ?? null, pan ? pan.slice(-4) : null, k.version, actor.userId]
  );
  // Which fields were saved: never a number, never its last four.
  await writeAuditLog(db, { schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'payroll.bank_saved', targetType: 'payroll_bank_details', targetId: payeeId, afterState: { fields: pan ? ['holder', 'ifsc', 'account', 'pan'] : ['holder', 'ifsc', 'account'] } });
  return { ok: true };
}

export async function bankMeta(db: Sql, schoolId: string): Promise<BankMeta[]> {
  const { rows } = await db.query(`select payee_id, holder_name, ifsc, account_last4, pan_last4, saved_at from payroll_bank_details where school_id = $1`, [schoolId]);
  return rows.map((r) => ({ payeeId: r.payee_id, holderName: r.holder_name, ifsc: r.ifsc, accountLast4: r.account_last4, panLast4: r.pan_last4 ?? null, savedAt: new Date(r.saved_at).toISOString() }));
}

export type OpenedBank = { payeeId: string; holderName: string; ifsc: string; accountNumber: string };
// THE BANK FILE ONLY: the account numbers of the named people, to write one file for the bank. Never to a response, a log or an audit row.
export async function openBank(db: Sql, schoolId: string, payeeIds: readonly string[], env: Record<string, string | undefined> = process.env): Promise<OpenedBank[] | null> {
  const k = encryptionKey(env);
  if (!k) return null;
  const { rows } = await db.query(
    `select payee_id, holder_name, ifsc, account_ciphertext, account_iv, account_tag, key_version from payroll_bank_details where school_id = $1 and payee_id = any($2::uuid[])`,
    [schoolId, [...payeeIds]]
  );
  const out: OpenedBank[] = [];
  for (const r of rows) {
    if (r.key_version !== k.version) return null;
    out.push({ payeeId: r.payee_id, holderName: r.holder_name, ifsc: r.ifsc, accountNumber: openText(k.key, schoolId, r.payee_id, 'account', { ciphertext: r.account_ciphertext, iv: r.account_iv, tag: r.account_tag }) });
  }
  return out;
}

// The generic payment list (bank formats come later, each from the bank's own document). One row a person, paise written as rupees and paise.
export type BankFile = { ok: true; csv: string; count: number; totalMinor: number; skipped: string[] } | { ok: false; reason: 'bank_missing'; names: string[] };
export function bankCsv(month: string, nets: readonly { payeeId: string; name: string; netMinor: number }[], banks: readonly OpenedBank[], skipMissing = false): BankFile {
  const by = new Map(banks.map((b) => [b.payeeId, b]));
  const paying = nets.filter((n) => n.netMinor > 0);
  const missing = paying.filter((n) => !by.has(n.payeeId)).map((n) => n.name);
  if (missing.length > 0 && !skipMissing) return { ok: false, reason: 'bank_missing', names: missing };
  const rows = paying.filter((n) => by.has(n.payeeId));
  const lines = rows.map((n) => {
    const b = by.get(n.payeeId) as OpenedBank;
    return [b.holderName, b.accountNumber, b.ifsc, rupeesText(n.netMinor), `Salary ${month}`, n.payeeId.slice(0, 8)];
  });
  return { ok: true, csv: toCsv([[...BANK_COLUMNS], ...lines]) + '\r\n', count: rows.length, totalMinor: rows.reduce((s, n) => s + n.netMinor, 0), skipped: missing };
}
