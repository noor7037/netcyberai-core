// @vitest-environment node
import { generateKeyPairSync, randomBytes } from 'crypto';
import { NextRequest } from 'next/server';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
// @ts-expect-error -- a plain script with no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { aiEncryptionKey, sealAiKey } from '@/lib/ai/credentials';
import {
  TurnWords, inputFrame, newTicket, openWithTicket, parseClient, parseServer, resumeFor, resumeHandle, setupFrame, ticketHash, toolResponseFrame, toolUrlOk, upstreamFor, TOOL_ANSWER_MAX,
} from '@/lib/family/live-relay-core';
import { liveBrief, openCall, relayUrl, sealCall } from '@/lib/family/live-relay-call';
import { boardBlock, checkMaths } from '@/lib/family/live-relay-tools';

const moderate = vi.hoisted(() => ({ safe: true }));
vi.mock('@/lib/ai/adapters', async (orig) => {
  const real = await orig<typeof import('@/lib/ai/adapters')>();
  return { ...real, moderationAdapterFor: (p: string) => (p === 'stand-in' ? { providerId: 'stand-in', needsKey: false, capabilities: real.moderationAdapterFor('stand-in', { AI_PLATFORM_STAND_IN: 'on' })!.capabilities, moderate: async () => ({ ok: true, safe: moderate.safe, categories: [], tokensIn: 1, tokensOut: 1 }) } : null) };
});

const ACCOUNT = 'c6560000-0000-4000-8000-0000000000a1';
const CHILD = 'c6560000-0000-4000-8000-0000000000c1';
const FOUNDER = 'c6560000-0000-4000-8000-0000000000f1';
const KEY = `AIza${'k'.repeat(35)}`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
const q = async (sql: string, p: unknown[] = []) => (await db.pg.query(sql, p)).rows;
const day = async () => Number((await q(`select coalesce(sum(voice_seconds), 0)::int as n from family.day_counts where child_id = $1`, [CHILD]))[0].n);
const tickets = () => q(`select ticket_hash, sealed from control.live_relay_tickets order by created_at`);

const token = async (body: unknown) => {
  const { signFamilySession } = await import('@/lib/family/session');
  const { POST } = await import('@/app/api/family/voice/call/token/route');
  const cookie = `ncf_session=${await signFamilySession({ accountId: ACCOUNT, tokenVersion: 0, sessionId: 's1' })}; ncf_child=${CHILD}`;
  return POST(new NextRequest('http://localhost/api/family/voice/call/token', { method: 'POST', headers: { 'content-type': 'application/json', cookie, host: 'localhost' }, body: JSON.stringify(body) }));
};
const tool = async (callToken: string | null, body: unknown) => {
  const { POST } = await import('@/app/api/family/voice/call/tool/route');
  const res = await POST(new NextRequest('http://localhost/api/family/voice/call/tool', { method: 'POST', headers: { 'content-type': 'application/json', ...(callToken ? { authorization: `Bearer ${callToken}` } : {}) }, body: JSON.stringify(body) }));
  return { status: res.status, body: await res.json() };
};

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  process.env.DATABASE_URL = db.url;
  process.env.DB_POOL_MAX = '1';
  process.env.APP_SESSION_SECRET = 'test-only-secret-for-live-call-0123456789abcdef';
  process.env.AI_PLATFORM_STAND_IN = 'on';
  process.env.AI_CREDENTIALS_KEY = randomBytes(32).toString('base64');
  process.env.AI_CREDENTIALS_KEY_VERSION = '1';
  process.env.LIVE_RELAY_URL = 'wss://relay.example.invalid/functions/v1/live-relay';
  process.env.LIVE_RELAY_APP_URL = 'http://localhost';
  await db.pg.exec(`
    insert into family.accounts (account_id, email) values ('${ACCOUNT}', 'live@example.org');
    insert into family.consents (account_id, purpose, granted, verification_method, notice_version) values
      ('${ACCOUNT}', 'study_core', true, 'parent_tap', 'v1'), ('${ACCOUNT}', 'voice_practice', true, 'parent_tap', 'v1');
    insert into family.children (child_id, account_id, first_name, class_level, board_id, language, style, state_code) values ('${CHILD}', '${ACCOUNT}', 'Aarav', 10, 'CBSE', 'en', 'en', 'IN-HR');
    insert into control.ai_providers (provider_id, cleared_for_minors, cleared_terms_url, cleared_at, cleared_by) values ('stand-in', true, 'https://example.org/none', now(), '${FOUNDER}') on conflict do nothing;
    update control.ai_providers set cleared_for_minors = true, cleared_terms_url = 'https://example.org/none', cleared_at = now(), cleared_by = '${FOUNDER}', enabled = true where provider_id in ('stand-in', 'vertex_ai');
    update control.ai_profiles set provider_id = 'stand-in', model = 'guard', fallback = '[]', enabled = true where profile_id = 'family.moderation';
    update control.settings set value = '200'::jsonb where key = 'family.ai.daily_requests';
  `);
  const sealed = sealAiKey(aiEncryptionKey()!, 'vertex_ai', KEY);
  await q(`insert into control.ai_credentials (provider_id, ciphertext, iv, tag, key_version, key_last4, set_by) values ('vertex_ai', $1, $2, $3, $4, 'kkkk', $5)`, [sealed.ciphertext, sealed.iv, sealed.tag, sealed.keyVersion, FOUNDER]);
}, 120_000);
afterAll(async () => {
  delete process.env.AI_PLATFORM_STAND_IN;
  delete process.env.LIVE_RELAY_URL;
  delete process.env.LIVE_RELAY_APP_URL;
  await (await import('@/lib/auth/db')).endPool();
  await db?.stop();
});

describe('tickets and the call secret', () => {
  it('a ticket opens only its own row; the database holds a hash and sealed text', async () => {
    const t = newTicket();
    const { sealForTicket } = await import('@/lib/family/live-relay-core');
    const sealed = await sealForTicket(t, { apiKey: KEY });
    expect(sealed).not.toContain('AIza');
    expect(await openWithTicket(t, sealed)).toEqual({ apiKey: KEY });
    expect(await openWithTicket(newTicket(), sealed)).toBeNull();
    expect(await ticketHash(t)).toMatch(/^[0-9a-f]{64}$/);
  });
  it('the call secret expires and cannot be changed', () => {
    const c = { acct: ACCOUNT, tv: 0, device: null, child: CHILD, call: 'x', subject: 'science', day: '2026-12-23', grant: 130, exp: Date.now() + 1000 };
    const s = sealCall(c);
    expect(openCall(s)).toEqual(c);
    expect(openCall(s, Date.now() + 5000)).toBeNull();
    expect(openCall(`${s.slice(0, -4)}AAAA`)).toBeNull();
    expect(openCall(null)).toBeNull();
  });
  it('a resume handle is taken only with this call’s own mark', async () => {
    const r = await resumeFor('k1', 'handle-one');
    expect(await resumeHandle('k1', r)).toBe('handle-one');
    expect(await resumeHandle('k2', r)).toBeNull();
    expect(await resumeHandle('k1', { ...r, handle: 'handle-two' })).toBeNull();
  });
});

describe('the relay’s frames', () => {
  it('the phone can send only a start, sound or typed words: never a setup or a tool answer', () => {
    const t = newTicket();
    expect(parseClient(JSON.stringify({ t: 'start', ticket: t, system: 'x' }))).toEqual({ t: 'start', ticket: t, resume: null });
    expect(parseClient(JSON.stringify({ t: 'audio', data: 'AAAA' }))).toEqual({ t: 'audio', data: 'AAAA' });
    expect(parseClient(JSON.stringify({ t: 'text', text: ` ${'a'.repeat(900)}` }))).toMatchObject({ t: 'text', text: 'a'.repeat(500) });
    for (const bad of [{ setup: { model: 'x' } }, { toolResponse: {} }, { t: 'audio', data: 'not base64!' }, { t: 'start', ticket: 'short' }, { t: 'audio', data: 'A'.repeat(70_000) }]) expect(parseClient(JSON.stringify(bad))).toBeNull();
    expect(JSON.parse(inputFrame({ t: 'audio', data: 'AAAA' }))).toEqual({ realtimeInput: { audio: { mimeType: 'audio/pcm;rate=16000', data: 'AAAA' } } });
  });
  it('the setup is locked: audio only, the five tools, transcripts, resumption and compression', () => {
    const s = JSON.parse(setupFrame('m', 'rules', 'h1')).setup;
    expect(s.tools[0].functionDeclarations.map((f: { name: string }) => f.name)).toEqual(['show_on_board', 'search_book', 'check_maths', 'recall', 'end_or_hand_over']);
    expect(s).toMatchObject({ model: 'm', generationConfig: { responseModalities: ['AUDIO'] }, systemInstruction: { parts: [{ text: 'rules' }] }, sessionResumption: { handle: 'h1' }, contextWindowCompression: { slidingWindow: {} }, inputAudioTranscription: {}, outputAudioTranscription: {} });
  });
  it('reads Vertex’s messages; an unknown tool name is dropped; a tool answer is cut', () => {
    const ev = parseServer(JSON.stringify({ serverContent: { interrupted: true, turnComplete: true, inputTranscription: { text: 'hi' }, modelTurn: { parts: [{ inlineData: { mimeType: 'audio/pcm;rate=24000', data: 'AA==' } }] } }, toolCall: { functionCalls: [{ id: '1', name: 'check_maths', args: {} }, { id: '2', name: 'delete_everything' }] }, sessionResumptionUpdate: { resumable: true, newHandle: 'h' }, goAway: { timeLeft: '5s' } }));
    expect(ev.map((e) => e.t)).toEqual(['interrupted', 'heard', 'audio', 'turn', 'tool', 'handle', 'go_away']);
    expect(ev.find((e) => e.t === 'tool')).toEqual({ t: 'tool', calls: [{ id: '1', name: 'check_maths', args: {} }] });
    expect(parseServer('nonsense')).toEqual([]);
    expect(toolResponseFrame({ id: '1', name: 'search_book', args: {} }, { text: 'x'.repeat(TOOL_ANSWER_MAX * 2) }).length).toBeLessThan(TOOL_ANSWER_MAX * 2);
    const w = new TurnWords();
    w.add('user', 'what is ');
    w.add('user', 'light');
    expect(w.take()).toEqual({ user: 'what is light', assistant: '' });
    expect(w.take()).toBeNull();
  });
  it('the upstream address: express mode on the global host, a service account in its region, nothing odd', () => {
    expect(upstreamFor({ kind: 'express', apiKey: KEY }, 'gemini-3.8-live')).toEqual({ url: 'wss://aiplatform.googleapis.com/ws/google.cloud.aiplatform.v1beta1.LlmBidiService/BidiGenerateContent', headers: { 'x-goog-api-key': KEY }, model: 'publishers/google/models/gemini-3.8-live' });
    expect(upstreamFor({ kind: 'service_account', token: 't', project: 'my-proj', location: 'asia-south1' }, 'gemini-3.8-live')).toMatchObject({ url: 'wss://asia-south1-aiplatform.googleapis.com/ws/google.cloud.aiplatform.v1.LlmBidiService/BidiGenerateContent', model: 'projects/my-proj/locations/asia-south1/publishers/google/models/gemini-3.8-live' });
    expect(upstreamFor({ kind: 'service_account', token: 't', project: 'p1234', location: 'evil.example' }, 'gemini-3.8-live')).toBeNull();
    expect(upstreamFor({ kind: 'express', apiKey: KEY }, '../x')).toBeNull();
    expect(toolUrlOk('https://app.example.org/api/family/voice/call/tool')).toBe(true);
    expect(toolUrlOk('http://app.example.org/api/family/voice/call/tool')).toBe(false);
    expect(toolUrlOk('https://app.example.org/other')).toBe(false);
    expect(relayUrl({ NEXT_PUBLIC_SUPABASE_URL: 'https://abc.supabase.co' })).toBe('wss://abc.supabase.co/functions/v1/live-relay');
    expect(relayUrl({})).toBeNull();
  });
});

describe('the tools’ inputs', () => {
  it('the board takes only the listed teaching blocks', () => {
    expect(boardBlock({ block: JSON.stringify({ type: 'key_points', points: ['One', 'Two'] }) })).toEqual({ type: 'key_points', points: ['One', 'Two'] });
    for (const bad of [{ type: 'image', query: 'x', caption: 'y' }, { type: 'sources', links: [] }, { type: 'check', items: [] }, { type: 'key_points', points: ['only'] }, { type: 'explanation' }]) expect(boardBlock({ block: JSON.stringify(bad) })).toBeNull();
    expect(boardBlock({ block: '<svg>' })).toBeNull();
    expect(boardBlock({})).toBeNull();
  });
  it('a sum is checked exactly; what cannot be checked says so', () => {
    expect(checkMaths({ equation: '3/4 + 1/8 = 7/8' })).toMatchObject({ checked: true, right: true });
    expect(checkMaths({ equation: '6 × 7 = 41' })).toMatchObject({ checked: true, right: false, correct_value: '42' });
    expect(checkMaths({ equation: '2x = 4' })).toMatchObject({ checked: false });
  });
  it('the brief carries the safety rules and no child’s name', () => {
    const s = liveBrief({ language: 'en', subject: 'science', about: 'Light', chapter: 'Aarav reads about light.', brain: null, memory: null, childFirstNames: ['Aarav'] });
    expect(s).toContain('come before everything else');
    expect(s).toContain('check_maths');
    expect(s).not.toContain('Aarav');
  });
});

describe('the token route and the tool address', () => {
  let callToken = '';
  it('with no live provider it says not_switched_on and writes no ticket', async () => {
    const res = await token({ subject: 'science' });
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: 'not_switched_on' });
    expect(await tickets()).toEqual([]);
  });

  it('routed to Vertex: a relay ticket, and no key, rules or secret to the phone', async () => {
    await q(`update control.ai_profiles set provider_id = 'vertex_ai', model = 'gemini-3.8-live', fallback = '[]', enabled = true where profile_id = 'family.voice_call'`);
    const before = await day();
    const res = await token({ subject: 'science' });
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(Object.keys(body).sort()).toEqual(['callId', 'grantSeconds', 'left', 'provider', 'relay', 'ticket']);
    expect(body.relay).toBe(process.env.LIVE_RELAY_URL);
    expect(JSON.stringify(body)).not.toContain('AIza');
    expect((await day()) - before).toBe(body.grantSeconds);
    const rows = await tickets();
    expect(rows).toHaveLength(1);
    expect(rows[0].ticket_hash).toBe(await ticketHash(body.ticket));
    expect(rows[0].sealed).not.toContain('AIza');
    const setup = (await openWithTicket(body.ticket, rows[0].sealed))!;
    expect(setup).toMatchObject({ auth: { kind: 'express', apiKey: KEY }, model: 'gemini-3.8-live', toolUrl: 'http://localhost/api/family/voice/call/tool' });
    expect(setup.system).toContain('come before everything else');
    callToken = setup.callToken;
    expect(openCall(callToken)).toMatchObject({ acct: ACCOUNT, child: CHILD, subject: 'science' });
  });

  it('a ticket row is single use: the delete that reads it leaves nothing for a second reader', async () => {
    const take = () => q(`delete from control.live_relay_tickets where ticket_hash = (select ticket_hash from control.live_relay_tickets limit 1) and expires_at > now() returning sealed`);
    expect(await take()).toHaveLength(1);
    expect(await take()).toHaveLength(0);
    await q(`insert into control.live_relay_tickets (ticket_hash, account_id, sealed, created_at, expires_at) values ($1, $2, 'x', now() - interval '2 minutes', now() - interval '1 minute')`, ['a'.repeat(64), ACCOUNT]);
    expect(await take()).toHaveLength(0);
  });

  it('the tool address takes only the call’s own secret, and never a child from the body', async () => {
    expect((await tool(null, { action: 'tool', name: 'recall' })).status).toBe(401);
    expect((await tool('a.b.c', { action: 'tool', name: 'recall' })).status).toBe(401);
    expect((await tool(callToken, { action: 'tool', name: 'drop_tables' })).status).toBe(400);
    expect((await tool(callToken, { action: 'tool', name: 'recall', args: { childId: 'other' } })).body).toEqual({ answer: { memory: null } });
    expect((await tool(callToken, { action: 'tool', name: 'check_maths', args: { equation: '2 + 2 = 5' } })).body.answer).toMatchObject({ right: false });
    const other = sealCall({ ...openCall(callToken)!, child: 'c6560000-0000-4000-8000-0000000000c9' });
    expect((await tool(other, { action: 'tool', name: 'recall' })).status).toBe(403);
  });

  it('a drawing and each turn pass the safety check; unsafe says so', async () => {
    const block = JSON.stringify({ type: 'key_points', points: ['Light travels straight', 'Mirrors reflect it'] });
    expect((await tool(callToken, { action: 'tool', name: 'show_on_board', args: { block } })).body).toMatchObject({ answer: { shown: true }, board: [{ type: 'key_points' }] });
    expect((await tool(callToken, { action: 'moderate', user: 'what is light', assistant: 'It is energy.' })).body).toEqual({ safe: true });
    moderate.safe = false;
    expect((await tool(callToken, { action: 'moderate', user: 'x', assistant: 'y' })).body).toEqual({ safe: false });
    const shown = await tool(callToken, { action: 'tool', name: 'show_on_board', args: { block } });
    expect(shown.body).toEqual({ answer: { shown: false } });
    moderate.safe = true;
  });

  it('a session that never started gives the block’s seconds back', async () => {
    const before = await day();
    expect((await tool(callToken, { action: 'failed_start' })).body).toEqual({ ok: true });
    expect(before - (await day())).toBe(openCall(callToken)!.grant);
  });

  it('a service account: only its short token is sealed into the ticket, and nothing of either reaches the phone', async () => {
    const pem = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs8', format: 'pem' }) as string;
    const account = JSON.stringify({ type: 'service_account', project_id: 'nca-test-project', private_key: pem, client_email: 'live@nca-test-project.iam.gserviceaccount.com' });
    const s = sealAiKey(aiEncryptionKey()!, 'vertex_ai', account);
    await q(`update control.ai_credentials set ciphertext = $1, iv = $2, tag = $3 where provider_id = 'vertex_ai'`, [s.ciphertext, s.iv, s.tag]);
    await q(`delete from control.live_relay_tickets`);
    const google = vi.fn(async () => new Response(JSON.stringify({ access_token: 'short-lived-access' }), { status: 200 }));
    vi.stubGlobal('fetch', google);
    try {
      const res = await token({ subject: 'science' });
      const text = await res.text();
      expect(res.status).toBe(200);
      expect(text).not.toContain('short-lived-access');
      expect(text).not.toContain('PRIVATE');
      const rows = await tickets();
      const setup = (await openWithTicket(JSON.parse(text).ticket, rows[0].sealed))!;
      expect(setup.auth).toEqual({ kind: 'service_account', token: 'short-lived-access', project: 'nca-test-project', location: 'asia-south1' });
      expect(JSON.stringify(setup)).not.toContain('PRIVATE');
      // Given back, so the next test still has seconds in the day.
      await tool(setup.callToken, { action: 'failed_start' });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('no safety check set up, no live voice', async () => {
    await q(`update control.ai_profiles set provider_id = null, model = null where profile_id = 'family.moderation'`);
    const before = await day();
    expect((await token({ subject: 'science' })).status).toBe(503);
    expect(await day()).toBe(before);
  });
});

describe('the live call remembers the child (C655, C656)', () => {
  it('recall and the opening brief read the subject note; a call about no subject reads none', async () => {
    const { memoryFor } = await import('@/lib/family/live-relay-tools');
    const asked: string[] = [];
    const db = {
      query: async (sql: string, params?: unknown[]) => {
        asked.push(sql);
        if (sql.startsWith('select summary')) {
          expect(params).toEqual(['child-1', 'mathematics']);
          return { rows: [{ summary: 'Mixes up numerator and denominator; pictures of pizzas help.' }] };
        }
        return { rows: [] };
      },
    };
    expect(await memoryFor(db, 'child-1', 'mathematics')).toBe('Mixes up numerator and denominator; pictures of pizzas help.');
    asked.length = 0;
    expect(await memoryFor(db, 'child-1', 'general')).toBeNull();
    expect(asked).toEqual([]);
  });
});
