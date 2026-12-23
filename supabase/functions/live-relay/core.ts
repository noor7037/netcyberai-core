// The live tutor call's relay, the pure part (docs/54 §2 to §6, C656). No imports and only web-standard APIs, so the same
// file runs in the Supabase Edge Function (Deno, index.ts beside it) and in the app and its tests (Node), which read it
// through src/lib/family/live-relay-core.ts.
//
// The relay exists because Vertex AI gives no browser-safe token: a key or an OAuth token in a phone could rewrite the
// locked child-safety setup. So the phone talks to the relay in the small language below, and only the relay speaks
// Google's. Nothing the phone sends can become a setup, a system text or a tool answer. No audio is stored.
//
// Read on 23 Dec 2026:
//  - Google's own SDK (github.com/googleapis/python-genai, google/genai/live.py and _live_converters.py): the Vertex socket
//    is /ws/google.cloud.aiplatform.<version>.LlmBidiService/BidiGenerateContent; with an express mode API key the key goes
//    in the x-goog-api-key header on the global host; otherwise "Authorization: Bearer <token>" and the model is named
//    projects/<p>/locations/<l>/publishers/google/models/<m>; the setup field names used below.
//  - docs.cloud.google.com/vertex-ai/generative-ai/docs/model-reference/multimodal-live: the model name's form,
//    sessionResumption, contextWindowCompression, goAway, toolCall and toolResponse.
//  - docs.cloud.google.com/gemini/platform/models/gemini/3-8-live: the model id, and its regions (us, eu, us-central1,
//    asia-south1; "global" is not listed).
// UNVERIFIED against a live socket here: every message below, and whether an express mode key is accepted for Live at all.
// Third parties report it refused (close 1007), and express mode's own API reference lists no Live method; so the relay
// also takes a service account (index.ts), which is the way Google documents.

export const IN_MIME = 'audio/pcm;rate=16000';
export const OUT_RATE = 24_000;
export const TICKET_LIFE_MS = 60_000;
export const AUDIO_CHUNK_MAX = 64_000;
export const TEXT_MAX = 500;
export const TOOL_ANSWER_MAX = 4_000;

export type ResumeToken = { handle: string; mac: string };

// ---- secrets ---------------------------------------------------------------------------------------------------------

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
export const b64 = (bytes: Uint8Array) => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export const b64url = (bytes: Uint8Array) => b64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export const newTicket = () => b64url(crypto.getRandomValues(new Uint8Array(32)));
export const TICKET_RE = /^[A-Za-z0-9_-]{43}$/;
// What the database keeps of a ticket: its hash only.
export const ticketHash = async (ticket: string) => hex(await crypto.subtle.digest('SHA-256', enc.encode(ticket)));

async function ticketKey(ticket: string, use: KeyUsage[]): Promise<CryptoKey> {
  const raw = await crypto.subtle.importKey('raw', enc.encode(ticket), 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: enc.encode('nca.live-ticket.v1') }, raw, { name: 'AES-GCM', length: 256 }, false, use);
}

// The ticket's row is sealed with the ticket itself, which the database never holds: a copy of the table gives nothing.
export async function sealForTicket(ticket: string, value: unknown): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const body = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await ticketKey(ticket, ['encrypt']), enc.encode(JSON.stringify(value)));
  return `${b64(iv)}.${b64(new Uint8Array(body))}`;
}
export async function openWithTicket(ticket: string, sealed: string): Promise<RelaySetup | null> {
  try {
    const [iv, body] = sealed.split('.');
    const clear = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv ?? '') }, await ticketKey(ticket, ['decrypt']), unb64(body ?? ''));
    return JSON.parse(new TextDecoder().decode(clear)) as RelaySetup;
  } catch {
    return null;
  }
}

async function hmac(key: string, text: string): Promise<string> {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(text))));
}
export const resumeFor = async (resumeKey: string, handle: string): Promise<ResumeToken> => ({ handle, mac: await hmac(resumeKey, handle) });
// A handle is taken back only with this call's own mark, so one child's session can never be resumed from another's.
export async function resumeHandle(resumeKey: string, resume: ResumeToken | null): Promise<string | null> {
  if (!resume) return null;
  const want = await hmac(resumeKey, resume.handle);
  if (want.length !== resume.mac.length) return null;
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ resume.mac.charCodeAt(i);
  return diff === 0 ? resume.handle : null;
}

// ---- what the ticket holds -------------------------------------------------------------------------------------------

export type RelaySetup = {
  model: string;
  system: string;
  // The sign-in to Google: an express mode key, or a service account's short access token. Never the account's key.
  auth: VertexAuth;
  // The app's tool address and this call's secret for it.
  toolUrl: string;
  callToken: string;
  resumeKey: string;
  grantSeconds: number;
};

// The tool address comes from our own server; still, only a secure one (or a developer's own machine) is called.
export function toolUrlOk(url: string): boolean {
  try {
    const u = new URL(url);
    return u.pathname === '/api/family/voice/call/tool' && !u.username && !u.password && (u.protocol === 'https:' || (u.protocol === 'http:' && /^(localhost|127\.0\.0\.1)$/.test(u.hostname)));
  } catch {
    return false;
  }
}

// ---- the phone's side ------------------------------------------------------------------------------------------------

export type ClientMessage =
  | { t: 'start'; ticket: string; resume: ResumeToken | null }
  | { t: 'audio'; data: string }
  | { t: 'audio_end' }
  | { t: 'text'; text: string };

// Anything not one of these four, or out of bounds, is null and dropped.
export function parseClient(raw: unknown): ClientMessage | null {
  if (typeof raw !== 'string' || raw.length > AUDIO_CHUNK_MAX + 200) return null;
  let m: Record<string, unknown>;
  try {
    m = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (!m || typeof m !== 'object') return null;
  if (m.t === 'audio') return typeof m.data === 'string' && m.data.length > 0 && m.data.length <= AUDIO_CHUNK_MAX && /^[A-Za-z0-9+/]+={0,2}$/.test(m.data) ? { t: 'audio', data: m.data } : null;
  if (m.t === 'audio_end') return { t: 'audio_end' };
  if (m.t === 'text') {
    const text = typeof m.text === 'string' ? m.text.trim().slice(0, TEXT_MAX) : '';
    return text ? { t: 'text', text } : null;
  }
  if (m.t === 'start') {
    if (typeof m.ticket !== 'string' || !TICKET_RE.test(m.ticket)) return null;
    const r = m.resume as { handle?: unknown; mac?: unknown } | null | undefined;
    const resume = r && typeof r.handle === 'string' && r.handle.length <= 2000 && typeof r.mac === 'string' && r.mac.length <= 100 ? { handle: r.handle, mac: r.mac } : null;
    return { t: 'start', ticket: m.ticket, resume };
  }
  return null;
}

// What the relay tells the phone.
export type RelayEvent =
  | { t: 'ready' }
  | { t: 'audio'; data: string; rate: number }
  | { t: 'heard'; text: string }
  | { t: 'said'; text: string }
  | { t: 'interrupted' }
  | { t: 'turn' }
  | { t: 'board'; blocks: unknown[] }
  | { t: 'resume'; resume: ResumeToken }
  | { t: 'renew' }
  | { t: 'end'; reason: 'unsafe' | 'tutor' | 'hand_over' | 'failed' };

// ---- the tools (docs/54 §3) ------------------------------------------------------------------------------------------

export const TOOL_NAMES = ['show_on_board', 'search_book', 'check_maths', 'recall', 'end_or_hand_over'] as const;
export type ToolName = (typeof TOOL_NAMES)[number];

const str = (description: string) => ({ type: 'STRING', description });
const decl = (name: ToolName, description: string, properties: Record<string, unknown>, required: string[]) => ({ name, description, ...(required.length ? { parameters: { type: 'OBJECT', properties, required } } : {}) });

const BOARD_SHAPES =
  'One JSON object, one of: {"type":"key_points","points":["..","..."]} ; {"type":"worked_example","problem":"..","steps":[{"text":"..","expression":"3*4","result":"12"}],"answer":".."} ; {"type":"table","title":"..","columns":[".."],"rows":[[".."]]} ; {"type":"steps","title":"..","items":[{"label":"..","text":".."}]} (three to five items) ; {"type":"timeline","title":"..","items":[{"when":"..","text":".."}]} ; {"type":"diagram","title":"..","kind":"flow","nodes":[{"id":"a","label":".."}],"edges":[{"from":"a","to":"b"}]} ; {"type":"mind_map","title":"..","root":"..","branches":[{"label":"..","leaves":[".."]}]} ; {"type":"number_line","title":"..","from":0,"to":10,"step":1,"marks":[{"value":3}]} ; {"type":"fraction_model","title":"..","shape":"bar","fractions":[{"n":1,"d":2}]}. Plain text only, no HTML.';

export const TOOL_DECLARATIONS = [
  decl('show_on_board', 'Draw on the child\'s screen: key points, a worked example, a table, steps, a timeline, a diagram, a mind map, a number line or fractions. Use it while you explain.', { block: str(BOARD_SHAPES) }, ['block']),
  decl('search_book', 'Find passages in the child\'s own school book. Use it before stating what the book says.', { query: str('A few words about the topic.') }, ['query']),
  decl('check_maths', 'Check a calculation exactly. Always call it before you say a number is right or wrong.', { equation: str('The whole equation with the answer to check, for example "3/4 + 1/8 = 7/8".') }, ['equation']),
  decl('recall', 'What you remember about this child in this subject.', {}, []),
  decl('end_or_hand_over', 'End the call kindly after saying goodbye.', { action: { type: 'STRING', enum: ['end', 'hand_over'], description: 'end, or hand_over to the simpler call.' } }, ['action']),
];

export type ToolCall = { id: string; name: ToolName; args: Record<string, unknown> };

// ---- Google's side ---------------------------------------------------------------------------------------------------

export type Upstream = { url: string; headers: Record<string, string>; model: string };
export type VertexAuth = { kind: 'service_account'; token: string; project: string; location: string } | { kind: 'express'; apiKey: string };

const LOCATION_RE = /^[a-z0-9-]{2,30}$/;
const MODEL_RE = /^[a-z0-9][a-z0-9.-]{1,79}$/;

export function upstreamFor(auth: VertexAuth, model: string): Upstream | null {
  if (!MODEL_RE.test(model) || model.includes('..')) return null;
  const path = (v: string) => `/ws/google.cloud.aiplatform.${v}.LlmBidiService/BidiGenerateContent`;
  if (auth.kind === 'express') return { url: `wss://aiplatform.googleapis.com${path('v1beta1')}`, headers: { 'x-goog-api-key': auth.apiKey }, model: `publishers/google/models/${model}` };
  const { location, project } = auth;
  if (!LOCATION_RE.test(location) || !/^[a-z0-9:.-]{4,60}$/.test(project)) return null;
  const host = location === 'global' ? 'aiplatform.googleapis.com' : location === 'us' || location === 'eu' ? `aiplatform.${location}.rep.googleapis.com` : `${location}-aiplatform.googleapis.com`;
  return { url: `wss://${host}${path('v1')}`, headers: { Authorization: `Bearer ${auth.token}` }, model: `projects/${project}/locations/${location}/publishers/google/models/${model}` };
}

export function setupFrame(model: string, system: string, handle: string | null): string {
  return JSON.stringify({
    setup: {
      model,
      generationConfig: { responseModalities: ['AUDIO'] },
      systemInstruction: { parts: [{ text: system }] },
      tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
      inputAudioTranscription: {},
      outputAudioTranscription: {},
      sessionResumption: handle ? { handle } : {},
      contextWindowCompression: { slidingWindow: {} },
    },
  });
}

export function inputFrame(m: Extract<ClientMessage, { t: 'audio' | 'audio_end' | 'text' }>): string {
  if (m.t === 'audio') return JSON.stringify({ realtimeInput: { audio: { mimeType: IN_MIME, data: m.data } } });
  if (m.t === 'audio_end') return JSON.stringify({ realtimeInput: { audioStreamEnd: true } });
  return JSON.stringify({ realtimeInput: { text: m.text } });
}

// A tool answer goes back as data, cut to a size.
export function toolResponseFrame(call: ToolCall, answer: unknown): string {
  let text = JSON.stringify(answer ?? null);
  if (text.length > TOOL_ANSWER_MAX) text = JSON.stringify({ cut: text.slice(0, TOOL_ANSWER_MAX) });
  return JSON.stringify({ toolResponse: { functionResponses: [{ id: call.id, name: call.name, response: { output: JSON.parse(text) } }] } });
}

export type ServerEvent =
  | { t: 'ready' }
  | { t: 'audio'; data: string; rate: number }
  | { t: 'heard'; text: string }
  | { t: 'said'; text: string }
  | { t: 'interrupted' }
  | { t: 'turn' }
  | { t: 'tool'; calls: ToolCall[] }
  | { t: 'tool_cancel'; ids: string[] }
  | { t: 'handle'; handle: string }
  | { t: 'go_away' }
  | { t: 'error' };

const rec = (v: unknown) => (v && typeof v === 'object' ? (v as Record<string, unknown>) : null);
const textOf = (v: unknown) => (typeof rec(v)?.text === 'string' ? (rec(v)!.text as string) : '');

// One server message into what it carries, in the order to act: an interruption first, the end of the turn last.
export function parseServer(frame: string): ServerEvent[] {
  let m: Record<string, unknown> | null;
  try {
    m = rec(JSON.parse(frame));
  } catch {
    return [];
  }
  if (!m) return [];
  const out: ServerEvent[] = [];
  if (m.setupComplete !== undefined) out.push({ t: 'ready' });
  const sc = rec(m.serverContent);
  if (sc) {
    if (sc.interrupted === true) out.push({ t: 'interrupted' });
    const heard = textOf(sc.inputTranscription);
    if (heard) out.push({ t: 'heard', text: heard });
    const parts = rec(sc.modelTurn)?.parts;
    for (const p of Array.isArray(parts) ? parts : []) {
      const inline = rec(rec(p)?.inlineData);
      if (inline && typeof inline.data === 'string' && inline.data) {
        const rate = /rate=(\d+)/.exec(typeof inline.mimeType === 'string' ? inline.mimeType : '');
        out.push({ t: 'audio', data: inline.data, rate: rate ? Number(rate[1]) : OUT_RATE });
      }
    }
    const said = textOf(sc.outputTranscription);
    if (said) out.push({ t: 'said', text: said });
    if (sc.turnComplete === true) out.push({ t: 'turn' });
  }
  const calls = rec(m.toolCall)?.functionCalls;
  if (Array.isArray(calls)) {
    const ok: ToolCall[] = [];
    for (const c of calls) {
      const f = rec(c);
      if (f && typeof f.id === 'string' && TOOL_NAMES.includes(f.name as ToolName)) ok.push({ id: f.id, name: f.name as ToolName, args: rec(f.args) ?? {} });
    }
    if (ok.length) out.push({ t: 'tool', calls: ok });
  }
  const cancel = rec(m.toolCallCancellation)?.ids;
  if (Array.isArray(cancel)) out.push({ t: 'tool_cancel', ids: cancel.filter((i): i is string => typeof i === 'string') });
  const up = rec(m.sessionResumptionUpdate);
  if (up && up.resumable === true && typeof up.newHandle === 'string' && up.newHandle) out.push({ t: 'handle', handle: up.newHandle });
  if (m.goAway !== undefined) out.push({ t: 'go_away' });
  if (m.error !== undefined) out.push({ t: 'error' });
  return out;
}

// The words of both sides since the last check: taken whole at the end of a turn (or an interruption) for moderation.
export class TurnWords {
  private user = '';
  private tutor = '';
  add(who: 'user' | 'tutor', text: string) {
    if (who === 'user') this.user = (this.user + text).slice(-4000);
    else this.tutor = (this.tutor + text).slice(-4000);
  }
  take(): { user: string; assistant: string } | null {
    const t = { user: this.user.trim(), assistant: this.tutor.trim() };
    this.user = '';
    this.tutor = '';
    return t.user || t.assistant ? t : null;
  }
}
