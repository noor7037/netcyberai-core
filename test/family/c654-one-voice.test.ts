import { beforeEach, describe, expect, it, vi } from 'vitest';

// C654: one voice a reading. A part that fails is asked once more; if it fails again the caller gets `temporary`, reads the
// rest of that reading with the phone's voice, and the next reading tries the server voice again. No network.

let answers: ('ok' | 'fail' | 'off' | 'refused')[] = [];
let asked = 0;
class FakeAudio {
  playbackRate = 1;
  paused = true;
  currentTime = 0;
  duration = 1;
  onplaying: (() => void) | null = null;
  onended: (() => void) | null = null;
  play() {
    this.paused = false;
    queueMicrotask(() => this.onended?.());
    return Promise.resolve();
  }
  pause() {
    this.paused = true;
  }
}
const g = globalThis as Record<string, unknown>;
g.window = globalThis;
g.dispatchEvent = () => true;
g.Audio = FakeAudio;
g.requestAnimationFrame = (f: () => void) => setTimeout(f, 5) as unknown as number;
g.cancelAnimationFrame = (id: number) => clearTimeout(id);
vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x');
vi.spyOn(URL, 'revokeObjectURL').mockReturnValue();
g.fetch = vi.fn(async () => {
  asked++;
  const a = answers.shift() ?? 'ok';
  if (a === 'ok') return new Response(new Blob(['x']), { headers: { 'content-type': 'audio/mpeg' } });
  return Response.json({ error: a === 'off' ? 'voice_allowance_reached' : a === 'refused' ? 'not_in_book' : 'failed' }, { status: 503 });
});

const source = { kind: 'chapter' as const, chapterKey: 'c', blockId: 'b', sentence: 0 };
const phone = { text: 'One.', lang: 'en' as const, rate: 1 };
const voice = () => import('@/components/family/voice/lineVoice');

beforeEach(() => {
  answers = [];
  asked = 0;
});

describe('a failed server part', () => {
  it('is asked once more, and plays with the server voice when that works', async () => {
    answers = ['fail', 'ok'];
    const r = await (await voice()).speakLine('server', source, phone);
    expect(r).toEqual({ cancelled: false, mode: 'server' });
    expect(asked).toBe(2);
  });
  it('failing twice gives the phone’s voice for this reading only', async () => {
    answers = ['fail', 'fail'];
    const v = await voice();
    expect(await v.speakLine('server', source, phone)).toEqual({ cancelled: false, mode: 'phone', temporary: true });
    expect(asked).toBe(2);
    // The rest of the reading: the phone's voice, and the server is not asked again.
    expect(await v.speakLine('phone', source, phone)).toEqual({ cancelled: false, mode: 'phone' });
    expect(asked).toBe(2);
  });
  it('a line the server will not read is the phone’s alone: no retry, and the voice stays', async () => {
    answers = ['refused'];
    expect(await (await voice()).speakLine('server', source, phone)).toEqual({ cancelled: false, mode: 'server' });
    expect(asked).toBe(1);
  });
  it('a voice that is off is not retried and stays off', async () => {
    answers = ['off'];
    expect(await (await voice()).speakLine('server', source, phone)).toEqual({ cancelled: false, mode: 'phone' });
    expect(asked).toBe(1);
  });
  it('stopped while waiting to retry, nothing more is asked', async () => {
    answers = ['fail'];
    const v = await voice();
    const reading = v.speakLine('server', source, phone);
    await vi.waitFor(() => expect(asked).toBe(1));
    v.stopLine();
    expect((await reading).cancelled).toBe(true);
    expect(asked).toBe(1);
  });
  it('a sentence asked ahead is kept when the reader moves on, and dropped on stop', async () => {
    const v = await voice();
    const next = { ...source, sentence: 1 };
    v.prefetchLine(next);
    v.haltLine();
    await v.speakLine('server', next, phone);
    expect(asked).toBe(1);
  });
});
