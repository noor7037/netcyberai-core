'use client';

import type { CallWhere as CallPlace } from '@/lib/family/call-context';
import { base64ToBytes, bytesToBase64, fromPcm16, toPcm16 } from '@/lib/family/realtime-frames';
import type { RelayEvent, ResumeToken } from '@/lib/family/live-relay-core';

// The call's live leg (W16-A4; through our relay since C656): a live two-way voice. The token route answers with the
// relay's address and a one-time ticket; the phone opens the relay, sends the ticket, then the microphone's sound, and
// plays what comes back. The model, the safety rules, the tools and the key are all on our side of the relay: nothing
// this phone sends can change them. Nothing is stored.
//   microphone (the call's own stream) → AudioWorklet (ScriptProcessorNode where there is none) → sixteen kHz PCM → relay
//   relay audio → a gapless queue on the call's AudioContext; `interrupted` flushes it (the child talked over)
// One connection lasts one prepaid block of the day's seconds. Shortly before it ends the leg opens the next one with a
// fresh ticket and the resumption mark, keeping the old one until the new one is ready, so speech does not drop. A dropped
// socket is retried once; then the call's chain (listen, answer, speak) takes over.

export type LiveTicket = { relay: string; ticket: string; callId: string; grantSeconds: number; left: number };
export type LiveOpen = ({ available: true } & LiveTicket) | { available: false; reason: 'not_switched_on' | 'voice_cap' | 'failed' };
export type LiveWhere = { subject: string; where: CallPlace | null; callId: string | null };

const secureRelay = (url: string) => url.startsWith('wss://') || /^ws:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url);

export async function openLiveTicket({ subject, where, callId }: LiveWhere): Promise<LiveOpen> {
  let res: Response;
  try {
    res = await fetch('/api/family/voice/call/token', {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subject, ...(where ? { where } : {}), ...(callId ? { callId } : {}) }),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return { available: false, reason: 'failed' };
  }
  const body = (await res.json().catch(() => null)) as (Partial<LiveTicket> & { error?: string }) | null;
  if (!res.ok) return { available: false, reason: body?.error === 'voice_cap' ? 'voice_cap' : body?.error === 'not_switched_on' ? 'not_switched_on' : 'failed' };
  // Only a relay ticket is used: anything else (a provider's own token) keeps the chain.
  if (!body || typeof body.relay !== 'string' || !secureRelay(body.relay) || typeof body.ticket !== 'string' || typeof body.callId !== 'string') return { available: false, reason: 'not_switched_on' };
  return { available: true, relay: body.relay, ticket: body.ticket, callId: body.callId, grantSeconds: Math.max(1, Number(body.grantSeconds) || 1), left: Math.max(0, Number(body.left) || 0) };
}

// One message from the relay, or null for anything it does not say.
export function parseRelay(data: unknown): RelayEvent | null {
  if (typeof data !== 'string') return null;
  let m: Record<string, unknown>;
  try {
    m = JSON.parse(data) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (!m || typeof m !== 'object') return null;
  switch (m.t) {
    case 'ready':
    case 'interrupted':
    case 'turn':
    case 'renew':
      return { t: m.t };
    case 'audio':
      return typeof m.data === 'string' && typeof m.rate === 'number' && m.rate > 0 ? { t: 'audio', data: m.data, rate: m.rate } : null;
    case 'heard':
    case 'said':
      return typeof m.text === 'string' ? { t: m.t, text: m.text } : null;
    case 'board':
      return Array.isArray(m.blocks) ? { t: 'board', blocks: m.blocks } : null;
    case 'resume': {
      const r = m.resume as Partial<ResumeToken> | undefined;
      return r && typeof r.handle === 'string' && typeof r.mac === 'string' ? { t: 'resume', resume: { handle: r.handle, mac: r.mac } } : null;
    }
    case 'end':
      return m.reason === 'unsafe' || m.reason === 'tutor' || m.reason === 'hand_over' || m.reason === 'failed' ? { t: 'end', reason: m.reason } : null;
    default:
      return null;
  }
}

export type LiveCallbacks = {
  speaking: (on: boolean) => void;
  // A piece of the child's words / of the tutor's words.
  heard: (text: string) => void;
  said: (text: string) => void;
  turn: () => void;
  board: (blocks: unknown[]) => void;
  // The tutor ended the call, or the safety check did.
  ended: (reason: 'unsafe' | 'tutor') => void;
  // The live voice is over for this call: the chain takes over.
  fallback: (reason: 'failed' | 'voice_cap') => void;
};

// The microphone tap, as a worklet module made from this text (no separate file to serve).
const TAP = `class NcaTap extends AudioWorkletProcessor { process(inputs) { const c = inputs[0] && inputs[0][0]; if (c && c.length) this.port.postMessage(c.slice(0)); return true; } } registerProcessor('nca-tap', NcaTap);`;

// Longer than the relay's own limit, so it is the relay that gives up first and gives the seconds back.
export const READY_MS = 10_000;
// The connection just left stays open this long for the safety check of its last turn.
const LINGER_MS = 6000;
const CHUNK_SECONDS = 0.1;
// The next block is asked for this long before the current one ends; at a pause in the talk, or at the latest soon after.
export const RENEW_EARLY_MS = 15_000;
const RENEW_LATEST_MS = 3000;

export class LiveLeg {
  private ws: WebSocket | null = null;
  private nodes: AudioNode[] = [];
  private pending: Float32Array[] = [];
  private pendingLen = 0;
  private ready = false;
  private muted = false;
  private typed = '';
  private closed = false;
  private retried = false;
  private renewing = false;
  private renewDue = false;
  private resume: ResumeToken | null = null;
  private callId: string | null = null;
  private soft: ReturnType<typeof setTimeout> | null = null;
  private hard: ReturnType<typeof setTimeout> | null = null;
  private playHead = 0;
  private sources = new Set<AudioBufferSourceNode>();
  private out: GainNode | null = null;
  private rms = 0;

  // `stream` and `ctx` are the call's own (callMic.ts), opened in the child's tap; the leg never stops them.
  constructor(
    private stream: MediaStream,
    private ctx: AudioContext,
    private open: (callId: string | null) => Promise<LiveOpen>,
    private cb: LiveCallbacks
  ) {}

  // false when the live voice cannot be had now: the chain is then used, and nothing was changed.
  async start(): Promise<boolean> {
    if (typeof WebSocket === 'undefined') return false;
    const ticket = await this.open(null);
    if (!ticket.available || this.closed) return false;
    this.callId = ticket.callId;
    try {
      this.out = this.ctx.createGain();
      this.out.connect(this.ctx.destination);
      const ws = await this.connect(ticket);
      if (!ws || this.closed) {
        this.close();
        return false;
      }
      this.adopt(ws, ticket);
      await this.tapMicrophone();
      return !this.closed;
    } catch {
      this.close();
      return false;
    }
  }

  private connect(ticket: LiveTicket): Promise<WebSocket | null> {
    return new Promise((resolve) => {
      let ws: WebSocket;
      try {
        ws = new WebSocket(ticket.relay);
      } catch {
        return resolve(null);
      }
      let settled = false;
      const done = (ok: boolean) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null;
        if (!ok) {
          try {
            ws.close();
          } catch {}
        }
        resolve(ok ? ws : null);
      };
      const timer = setTimeout(() => done(false), READY_MS);
      ws.onopen = () => ws.send(JSON.stringify({ t: 'start', ticket: ticket.ticket, ...(this.resume ? { resume: this.resume } : {}) }));
      ws.onmessage = (e: MessageEvent) => {
        const ev = parseRelay(e.data);
        if (ev?.t === 'ready') done(true);
        else if (ev?.t === 'end') done(false);
      };
      ws.onerror = () => undefined;
      ws.onclose = () => done(false);
    });
  }

  private adopt(ws: WebSocket, ticket: LiveTicket) {
    const old = this.ws;
    this.ws = ws;
    this.ready = true;
    this.renewDue = false;
    // Typed while it was still connecting.
    if (this.typed && ws.readyState === 1) ws.send(JSON.stringify({ t: 'text', text: this.typed }));
    this.typed = '';
    if (old) {
      old.onclose = null;
      old.onmessage = (e: MessageEvent) => {
        const ev = parseRelay(e.data);
        if (ev?.t === 'end' && ev.reason === 'unsafe' && !this.closed) this.onEvent(ev);
      };
      setTimeout(() => {
        try {
          old.close(1000);
        } catch {}
      }, LINGER_MS);
    }
    ws.onmessage = (e: MessageEvent) => {
      const ev = parseRelay(e.data);
      if (ev) this.onEvent(ev);
    };
    ws.onclose = () => {
      if (this.ws !== ws || this.closed) return;
      this.ws = null;
      this.ready = false;
      void this.lost();
    };
    this.clearTimers();
    const block = ticket.grantSeconds * 1000;
    // A block too short to renew is the day's last: it runs out and the chain says so.
    if (block > RENEW_EARLY_MS) {
      this.soft = setTimeout(() => {
        this.renewDue = true;
        if (this.sources.size === 0) void this.renew();
      }, block - RENEW_EARLY_MS);
      this.hard = setTimeout(() => void this.renew(), block - RENEW_LATEST_MS);
    }
  }

  // The next block, opened while the old one still runs. A refusal leaves the old one to finish; its close then falls back.
  private async renew(): Promise<boolean> {
    if (this.closed || this.renewing) return false;
    this.renewing = true;
    this.renewDue = false;
    try {
      const ticket = await this.open(this.callId);
      if (this.closed) return false;
      if (!ticket.available) {
        if (ticket.reason === 'voice_cap') this.giveUp('voice_cap');
        return false;
      }
      const ws = await this.connect(ticket);
      if (!ws) return false;
      if (this.closed) {
        ws.close(1000);
        return false;
      }
      this.adopt(ws, ticket);
      return true;
    } finally {
      this.renewing = false;
    }
  }

  private async lost() {
    if (this.closed || this.renewing) return;
    if (this.retried) return this.giveUp('failed');
    this.retried = true;
    if (!(await this.renew()) && !this.ws) this.giveUp('failed');
  }

  private giveUp(reason: 'failed' | 'voice_cap') {
    if (this.closed) return;
    this.close();
    this.cb.fallback(reason);
  }

  private onEvent(ev: RelayEvent) {
    switch (ev.t) {
      case 'audio':
        this.play(ev.data, ev.rate);
        break;
      case 'heard':
        this.cb.heard(ev.text);
        break;
      case 'said':
        this.cb.said(ev.text);
        break;
      case 'board':
        this.cb.board(ev.blocks);
        break;
      case 'resume':
        this.resume = ev.resume;
        break;
      case 'interrupted':
        // Barge-in: what was still queued is dropped at once.
        this.flush();
        this.cb.speaking(false);
        break;
      case 'turn':
        this.cb.turn();
        if (this.renewDue) void this.renew();
        break;
      case 'renew':
        void this.renew();
        break;
      case 'end':
        if (ev.reason === 'unsafe' || ev.reason === 'tutor') {
          if (ev.reason === 'unsafe') this.flush();
          // The tutor's goodbye is still in the queue: it plays out before the call is closed.
          const wait = Math.max(0, (this.playHead - this.ctx.currentTime) * 1000);
          this.clearTimers();
          if (this.ws) this.ws.onclose = null;
          setTimeout(() => {
            if (!this.closed) this.cb.ended(ev.reason as 'unsafe' | 'tutor');
          }, ev.reason === 'unsafe' ? 0 : wait);
        } else this.giveUp('failed');
        break;
      case 'ready':
        break;
    }
  }

  private send(message: string) {
    if (this.ready && this.ws?.readyState === 1) this.ws.send(message);
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.pending = [];
      this.pendingLen = 0;
      this.send(JSON.stringify({ t: 'audio_end' }));
    }
  }

  setVolume(v: number) {
    if (this.out) this.out.gain.value = v;
  }

  // Typed instead of spoken.
  text(text: string) {
    this.flush();
    this.cb.speaking(false);
    if (this.ready) this.send(JSON.stringify({ t: 'text', text: text.slice(0, 500) }));
    else this.typed = text.slice(0, 500);
  }

  // The loudness for the call's indicator: the tutor's while it speaks, else the child's.
  level(): number {
    return this.muted && this.sources.size === 0 ? 0 : Math.min(1, this.rms * 8);
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.clearTimers();
    const ws = this.ws;
    this.ws = null;
    this.ready = false;
    if (ws) {
      ws.onmessage = ws.onclose = null;
      try {
        ws.close(1000);
      } catch {}
    }
    this.flush();
    this.nodes.forEach((n) => n.disconnect());
    this.nodes = [];
    this.out?.disconnect();
    this.out = null;
  }

  private clearTimers() {
    if (this.soft) clearTimeout(this.soft);
    if (this.hard) clearTimeout(this.hard);
    this.soft = this.hard = null;
  }

  private async tapMicrophone() {
    const ctx = this.ctx;
    const source = ctx.createMediaStreamSource(this.stream);
    const onSamples = (s: Float32Array) => this.capture(s);
    // Wired on to the speakers through a silent gain, so every browser keeps rendering it without playing the microphone.
    const silent = ctx.createGain();
    silent.gain.value = 0;
    try {
      if (!ctx.audioWorklet) throw new Error('no worklet');
      const url = URL.createObjectURL(new Blob([TAP], { type: 'application/javascript' }));
      try {
        await ctx.audioWorklet.addModule(url);
      } finally {
        URL.revokeObjectURL(url);
      }
      if (this.closed) return;
      const node = new AudioWorkletNode(ctx, 'nca-tap', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1 });
      node.port.onmessage = (e: MessageEvent<Float32Array>) => onSamples(e.data);
      source.connect(node);
      node.connect(silent);
      this.nodes.push(source, node, silent);
    } catch {
      if (this.closed) return;
      const node = ctx.createScriptProcessor(4096, 1, 1);
      node.onaudioprocess = (e) => onSamples(new Float32Array(e.inputBuffer.getChannelData(0)));
      source.connect(node);
      node.connect(silent);
      this.nodes.push(source, node, silent);
    }
    silent.connect(ctx.destination);
  }

  private capture(samples: Float32Array) {
    if (!this.ready || this.muted || this.closed) return;
    this.pending.push(samples);
    this.pendingLen += samples.length;
    const rate = this.ctx.sampleRate;
    if (this.pendingLen < rate * CHUNK_SECONDS) return;
    const all = new Float32Array(this.pendingLen);
    let at = 0;
    let sum = 0;
    for (const p of this.pending) {
      all.set(p, at);
      at += p.length;
    }
    for (let i = 0; i < all.length; i++) sum += all[i]! * all[i]!;
    if (this.sources.size === 0) this.rms = Math.sqrt(sum / all.length);
    this.pending = [];
    this.pendingLen = 0;
    this.send(JSON.stringify({ t: 'audio', data: bytesToBase64(toPcm16(all, rate)) }));
  }

  private play(b64: string, rate: number) {
    if (this.closed || !this.out) return;
    let samples: Float32Array;
    try {
      samples = fromPcm16(base64ToBytes(b64));
    } catch {
      return;
    }
    if (!samples.length) return;
    let sum = 0;
    for (let i = 0; i < samples.length; i += 8) sum += samples[i]! * samples[i]!;
    this.rms = Math.sqrt(sum / Math.ceil(samples.length / 8));
    const buffer = this.ctx.createBuffer(1, samples.length, rate);
    buffer.getChannelData(0).set(samples);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(this.out);
    // Gapless: each piece starts where the one before it ends (a little ahead of now when the queue ran dry).
    const at = Math.max(this.ctx.currentTime + 0.03, this.playHead);
    src.start(at);
    this.playHead = at + buffer.duration;
    this.sources.add(src);
    if (this.sources.size === 1) this.cb.speaking(true);
    src.onended = () => {
      this.sources.delete(src);
      if (this.sources.size === 0 && !this.closed) {
        this.rms = 0;
        this.cb.speaking(false);
        if (this.renewDue) void this.renew();
      }
    };
  }

  private flush() {
    for (const s of this.sources) {
      s.onended = null;
      try {
        s.stop();
      } catch {}
    }
    this.sources.clear();
    this.playHead = 0;
  }
}
