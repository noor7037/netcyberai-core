// Reading what a student ID card's QR code says (C565). Pure, no server imports, so the scanner, the API and the
// tests share it.
//
// Accepted, in any of these forms, with spaces, line breaks or invisible characters anywhere around or inside it
// (some readers add them; a token never has any):
//   - the address printed since C565:  https://www.netcyberai.com/id/<token>  (any host, http or https, with or
//     without the scheme, a trailing slash, a query or a fragment; also /app/id/<token>)
//   - the form printed before C565:    nca:s:<token>   (the prefix in any letter case)
//   - the bare token, typed by hand.
// The token itself is case-sensitive (base64url) and is never changed: only the wrapping is forgiving.

const TOKEN = '[A-Za-z0-9_-]{22}';
const BARE = new RegExp(`^(${TOKEN})$`);
const PREFIXED = new RegExp(`^nca:s:(${TOKEN})$`, 'i');
const ADDRESS = new RegExp(`^(?:https?://)?[^/?#]+/(?:app/)?id/(${TOKEN})/?(?:[?#].*)?$`, 'i');
const INVISIBLE = /[\s\u200B-\u200D\u2060\uFEFF]+/g;

export function parseQrPayload(payload: unknown): string | null {
  if (typeof payload !== 'string') return null;
  const s = payload.replace(INVISIBLE, '');
  if (s.length === 0 || s.length > 300) return null;
  const m = PREFIXED.exec(s) ?? ADDRESS.exec(s) ?? BARE.exec(s);
  return m ? m[1] : null;
}

// What kind of thing a scan that did not resolve carried, never the value itself: its form, its length and
// whether it had spaces. Logged with an unknown scan so the next failure can be understood (C565).
export type PayloadShape = { kind: 'address' | 'prefix' | 'token' | 'empty' | 'other'; length: number; spaces: boolean };

export function payloadShape(payload: unknown): PayloadShape {
  const raw = typeof payload === 'string' ? payload : '';
  const s = raw.replace(INVISIBLE, '');
  const spaces = s.length !== raw.length;
  const kind: PayloadShape['kind'] =
    s.length === 0 ? 'empty' : /^nca:s:/i.test(s) ? 'prefix' : /^(?:https?:\/\/|[^/?#\s]+\.[a-z]{2,}\/)/i.test(s) ? 'address' : BARE.test(s) ? 'token' : 'other';
  return { kind, length: raw.length, spaces };
}

export function describeShape(shape: PayloadShape): string {
  return `[qr ${shape.kind} len=${shape.length}${shape.spaces ? ' spaces' : ''}]`;
}
