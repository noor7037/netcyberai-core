import { createHash, createSign } from 'crypto';

// Vertex AI with a Google service account's JSON key (C656): the one thing pasted into Control. The key stays sealed in
// Control and is opened only on the server, which signs a short JWT with it and trades that for an access token
// (Google's flow, developers.google.com/identity/protocols/oauth2/service-account, read 23 Dec 2026). The token address
// is this file's own constant, never the one the pasted JSON names. Nothing here logs the key or a token.

export const VERTEX_LOCATION = 'asia-south1';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SCOPE = 'https://www.googleapis.com/auth/cloud-platform';
// Google's token lasts an hour; ours is kept for less, so whatever uses it has time left.
const KEPT_MS = 45 * 60_000;
export const SERVICE_ACCOUNT_MAX = 8000;

export type ServiceAccount = { clientEmail: string; privateKey: string; projectId: string; keyId: string };

export function parseServiceAccount(key: string): ServiceAccount | null {
  if (key.length > SERVICE_ACCOUNT_MAX || !key.trimStart().startsWith('{')) return null;
  let j: Record<string, unknown>;
  try {
    j = JSON.parse(key) as Record<string, unknown>;
  } catch {
    return null;
  }
  const { type, client_email: email, private_key: pem, project_id: project, private_key_id: id } = j ?? {};
  if (type !== 'service_account' || typeof email !== 'string' || typeof pem !== 'string' || typeof project !== 'string') return null;
  // The project id becomes part of an address, so nothing else is let in.
  if (!/^[^@\s]{1,100}@[a-z0-9.-]{3,120}$/.test(email) || !pem.includes('PRIVATE KEY') || !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(project)) return null;
  return { clientEmail: email, privateKey: pem, projectId: project, keyId: typeof id === 'string' ? id : '' };
}

const part = (v: unknown) => Buffer.from(JSON.stringify(v)).toString('base64url');

export function serviceAccountJwt(sa: ServiceAccount, nowSeconds: number): string {
  const unsigned = `${part({ alg: 'RS256', typ: 'JWT' })}.${part({ iss: sa.clientEmail, scope: SCOPE, aud: TOKEN_URL, iat: nowSeconds, exp: nowSeconds + 3600 })}`;
  return `${unsigned}.${createSign('RSA-SHA256').update(unsigned).sign(sa.privateKey).toString('base64url')}`;
}

export type AccessToken = { ok: true; token: string; projectId: string } | { ok: false; failure: 'http' | 'network'; status?: number };

const kept = new Map<string, { token: string; until: number }>();

export async function serviceAccountToken(key: string, timeoutMs = 8000): Promise<AccessToken> {
  const sa = parseServiceAccount(key);
  if (!sa) return { ok: false, failure: 'http', status: 401 };
  // Keyed by the whole pasted key, so a replaced key never meets the old one's token.
  const id = createHash('sha256').update(key).digest('hex');
  const have = kept.get(id);
  if (have && have.until > Date.now()) return { ok: true, token: have.token, projectId: sa.projectId };
  let assertion: string;
  try {
    assertion = serviceAccountJwt(sa, Math.floor(Date.now() / 1000));
  } catch {
    return { ok: false, failure: 'http', status: 401 };
  }
  let res: Response;
  try {
    res = await fetch(TOKEN_URL, { method: 'POST', redirect: 'error', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }), signal: AbortSignal.timeout(timeoutMs) });
  } catch {
    return { ok: false, failure: 'network' };
  }
  const body = (await res.json().catch(() => null)) as { access_token?: unknown } | null;
  if (!res.ok || typeof body?.access_token !== 'string') return { ok: false, failure: 'http', status: res.ok ? 500 : res.status };
  kept.set(id, { token: body.access_token, until: Date.now() + KEPT_MS });
  return { ok: true, token: body.access_token, projectId: sa.projectId };
}
