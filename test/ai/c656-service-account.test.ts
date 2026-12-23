// @vitest-environment node
import { createVerify, generateKeyPairSync } from 'crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseServiceAccount, serviceAccountJwt } from '@/lib/ai/adapters/google-service-account';
import { vertexAiAdapter } from '@/lib/ai/adapters/vertex-ai';
import { vertexRealtimeAdapter } from '@/lib/ai/adapters/vertex-live';

// C656: Vertex AI with a service account's JSON key pasted into Control. The key pair is made here and thrown away.

const pair = generateKeyPairSync('rsa', { modulusLength: 2048 });
const fields = {
  type: 'service_account',
  project_id: 'nca-test-project',
  private_key_id: 'abc123',
  private_key: pair.privateKey.export({ type: 'pkcs8', format: 'pem' }) as string,
  client_email: 'live@nca-test-project.iam.gserviceaccount.com',
  token_uri: 'https://elsewhere.example/token',
};
const account = JSON.stringify(fields);

afterEach(() => vi.unstubAllGlobals());

describe('the pasted key', () => {
  it('takes an express key or a whole service account, on one line or as downloaded, and nothing else', () => {
    for (const ok of [account, JSON.stringify(fields, null, 2).replace(/\n/g, ''), `AIza${'k'.repeat(35)}`]) {
      expect(vertexAiAdapter.keyLooksRight(ok)).toBe(true);
      expect(vertexRealtimeAdapter.keyLooksRight(ok)).toBe(true);
    }
    const bad = [{ ...fields, type: 'authorized_user' }, { ...fields, client_email: undefined }, { ...fields, private_key: undefined }, { ...fields, project_id: undefined }, { ...fields, project_id: 'x/../y' }];
    for (const b of bad) expect(vertexAiAdapter.keyLooksRight(JSON.stringify(b))).toBe(false);
    expect(vertexAiAdapter.keyLooksRight('{not json')).toBe(false);
  });

  it('signs a JWT with Google’s own address, the one scope, and an expiry within the hour', () => {
    const [head, claims, signature] = serviceAccountJwt(parseServiceAccount(account)!, 1000).split('.');
    expect(JSON.parse(Buffer.from(head!, 'base64url').toString())).toEqual({ alg: 'RS256', typ: 'JWT' });
    expect(JSON.parse(Buffer.from(claims!, 'base64url').toString())).toEqual({ iss: fields.client_email, scope: 'https://www.googleapis.com/auth/cloud-platform', aud: 'https://oauth2.googleapis.com/token', iat: 1000, exp: 4600 });
    expect(createVerify('RSA-SHA256').update(`${head}.${claims}`).verify(pair.publicKey, Buffer.from(signature!, 'base64url'))).toBe(true);
  });
});

describe('the text adapter', () => {
  const calls: [string, RequestInit][] = [];
  const stub = () => {
    calls.length = 0;
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
      calls.push([url, init]);
      return new Response(url.includes('oauth2') ? JSON.stringify({ access_token: 'short-lived' }) : '{}', { status: 200 });
    }));
  };

  it('a service account goes to the Mumbai endpoint with a Bearer token, for the key test and an answer', async () => {
    stub();
    expect(await vertexAiAdapter.testConnection!(account)).toEqual({ ok: true });
    const base = 'https://asia-south1-aiplatform.googleapis.com/v1/projects/nca-test-project/locations/asia-south1/publishers/google/models';
    expect(calls.map((c) => c[0])).toEqual(['https://oauth2.googleapis.com/token', `${base}/gemini-2.5-flash:countTokens`]);
    expect(calls[1]![1].headers).toMatchObject({ authorization: 'Bearer short-lived' });
    await vertexAiAdapter.streamText({ apiKey: account, model: 'gemini-2.5-flash', system: 's', messages: [{ role: 'user', content: 'hi' }], maxTokens: 100 }, () => {});
    // The token is kept, so the answer asks Google for no second one.
    expect(calls.slice(2).map((c) => c[0])).toEqual([`${base}/gemini-2.5-flash:streamGenerateContent?alt=sse`]);
  });

  it('an express key keeps its own path', async () => {
    stub();
    const key = `AIza${'k'.repeat(35)}`;
    expect(await vertexAiAdapter.testConnection!(key)).toEqual({ ok: true });
    expect(calls).toHaveLength(1);
    expect(calls[0]![0]).toBe('https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-2.5-flash:countTokens');
    expect(calls[0]![1].headers).toMatchObject({ 'x-goog-api-key': key });
  });
});
