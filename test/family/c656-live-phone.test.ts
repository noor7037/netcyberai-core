// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

describe('the phone’s live leg', () => {
  const answer = (status: number, body: unknown) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status })));
  const ask = async () => (await import('@/components/family/call/RealtimeLeg')).openLiveTicket({ subject: 'science', where: null, callId: null });

  it('falls back to the chain when the live voice is not switched on, spent, or answered with anything but a relay ticket', async () => {
    answer(503, { error: 'not_switched_on' });
    expect(await ask()).toEqual({ available: false, reason: 'not_switched_on' });
    answer(429, { error: 'voice_cap' });
    expect(await ask()).toEqual({ available: false, reason: 'voice_cap' });
    answer(200, { provider: 'gemini', token: 't', url: 'wss://x', model: 'm' });
    expect(await ask()).toEqual({ available: false, reason: 'not_switched_on' });
    answer(200, { relay: 'ws://elsewhere.example/x', ticket: 't', callId: 'c' });
    expect(await ask()).toEqual({ available: false, reason: 'not_switched_on' });
    answer(200, { relay: 'wss://r.example/x', ticket: 't', callId: 'c', grantSeconds: 130, left: 5 });
    expect(await ask()).toEqual({ available: true, relay: 'wss://r.example/x', ticket: 't', callId: 'c', grantSeconds: 130, left: 5 });
    vi.unstubAllGlobals();
  });
  it('reads only the relay’s own messages', async () => {
    const { parseRelay } = await import('@/components/family/call/RealtimeLeg');
    expect(parseRelay('{"t":"end","reason":"unsafe"}')).toEqual({ t: 'end', reason: 'unsafe' });
    expect(parseRelay('{"t":"said","text":"Yes"}')).toEqual({ t: 'said', text: 'Yes' });
    expect(parseRelay('{"t":"audio","data":"AA==","rate":24000}')).toEqual({ t: 'audio', data: 'AA==', rate: 24000 });
    for (const bad of ['{"serverContent":{}}', '{"t":"end","reason":"x"}', 'x', '{"t":"audio","data":1}']) expect(parseRelay(bad)).toBeNull();
  });
});
