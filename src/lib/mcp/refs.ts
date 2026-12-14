import { createCipheriv, createDecipheriv, createHmac, hkdfSync, timingSafeEqual } from 'node:crypto';
import { mcpTokenSecret } from '@/lib/auth/env';
import { newNameBook, redact, scrub, UnknownReference, type NameBook } from '@/lib/agent/redact';

// What an assistant sees of a record id and a student's name (docs/45 §4, D1). An MCP conversation spans many calls
// and the server keeps no memory between them, so both are worked out from the grant's own key, the same every time:
//
//   a record id  → "ref_" + the id enciphered (AES-256, one block) + an 8-byte tag. The same record reads the same
//                  within a grant; it opens only under that grant's key, so a reference from another grant (or made
//                  up) is refused, never taken for some other record.
//   a student    → "[S" + six letters of a keyed hash of the name + "]". Stable within the grant and one-way: the
//                  assistant never gets the name, and nothing here turns a token back into one.
//
// The rest is the school agent's own redaction (allowlisted fields, scrubbed text, hidden-field counts), unchanged.

type Keys = { enc: Buffer; mac: Buffer };
function keysFor(grantId: string): Keys {
  const bytes = Buffer.from(hkdfSync('sha256', mcpTokenSecret(), 'nca-mcp-refs-v1', `grant:${grantId}`, 64));
  return { enc: bytes.subarray(0, 32), mac: bytes.subarray(32) };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const REF = /ref_[A-Za-z0-9_-]{32}/g;
const ONE_REF = /^ref_[A-Za-z0-9_-]{32}$/;
const BASE32 = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function encodeRef(grantId: string, id: string, keys = keysFor(grantId)): string {
  const lower = id.toLowerCase();
  if (!UUID.test(lower)) throw new Error('not a record id');
  const cipher = createCipheriv('aes-256-ecb', keys.enc, null).setAutoPadding(false);
  const block = Buffer.concat([cipher.update(Buffer.from(lower.replace(/-/g, ''), 'hex')), cipher.final()]);
  const tag = createHmac('sha256', keys.mac).update(block).digest().subarray(0, 8);
  return `ref_${Buffer.concat([block, tag]).toString('base64url')}`;
}

export function decodeRef(grantId: string, ref: string, keys = keysFor(grantId)): string {
  if (!ONE_REF.test(ref)) throw new UnknownReference(ref);
  const raw = Buffer.from(ref.slice(4), 'base64url');
  if (raw.length !== 24) throw new UnknownReference(ref);
  const block = raw.subarray(0, 16);
  const tag = createHmac('sha256', keys.mac).update(block).digest().subarray(0, 8);
  if (!timingSafeEqual(tag, raw.subarray(16))) throw new UnknownReference(ref);
  const decipher = createDecipheriv('aes-256-ecb', keys.enc, null).setAutoPadding(false);
  const hex = Buffer.concat([decipher.update(block), decipher.final()]).toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function nameToken(grantId: string, name: string, keys = keysFor(grantId)): string {
  const digest = createHmac('sha256', keys.mac).update(`name:${name.trim().toLowerCase()}`).digest();
  let out = '';
  for (let i = 0; i < 6; i++) out += BASE32[digest[i] % 32];
  return `[S${out}]`;
}

// An assistant's values with every reference opened into its record id. Throws UnknownReference on one this grant
// never issued, so nothing runs with it.
export function openRefs<T>(grantId: string, value: T): T {
  const keys = keysFor(grantId);
  const walk = (v: unknown): unknown => {
    if (typeof v === 'string') return v.replace(REF, (r) => decodeRef(grantId, r, keys));
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  return walk(value) as T;
}

// One answer as the assistant may see it: the agent's redaction with a fresh book, then the book's per-request
// references and name tokens replaced by the grant's stable ones.
export function forAssistant(grantId: string, value: unknown, from: string): unknown {
  const keys = keysFor(grantId);
  const book: NameBook = newNameBook();
  const shown = redact(value, book, from);
  const swap = (v: unknown): unknown => {
    if (typeof v === 'string') return stable(v, book, grantId, keys);
    if (Array.isArray(v)) return v.map(swap);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, swap(x)]));
    return v;
  };
  return swap(shown);
}

// Free text (a request's title): scrubbed of ids, emails, phone and identity numbers, ids as the grant's references.
export function textForAssistant(grantId: string, text: string): string {
  const book = newNameBook();
  return stable(scrub(text.slice(0, 400), book), book, grantId, keysFor(grantId));
}

function stable(text: string, book: NameBook, grantId: string, keys: Keys): string {
  return text
    .replace(/ref:\d+/g, (r) => {
      const id = book.idByRef.get(r);
      return id ? encodeRef(grantId, id, keys) : 'a record';
    })
    .replace(/\[S\d+\]/g, (tk) => {
      const name = book.byToken.get(tk);
      return name ? nameToken(grantId, name, keys) : '[S?]';
    });
}
