import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendResult } from '@/components/exams/send-result';

// Telling the parents of a published class from the browser (C688): what is asked of the server, and in which order.
const calls: string[] = [];
const answer = (preview: unknown, post: unknown = { queued: 2, first: true }) =>
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET';
    calls.push(`${method} ${url.split('/classes/c1/')[1]}`);
    const body = method === 'GET' ? preview : post;
    return body === null ? new Response('{}', { status: 500 }) : Response.json(body);
  });
const nobodyToDraw = { pdf: { on: false }, children: [] };
const ask = (data?: never) => sendResult({ examId: 'e1', classId: 'c1', data, to: 'outputs', onPdf: () => undefined });

afterEach(() => {
  calls.length = 0;
  vi.unstubAllGlobals();
});

describe('telling the parents in the same press as publishing (C688)', () => {
  it('reads who will be told, then asks once for the messages', async () => {
    answer(nobodyToDraw);
    expect(await ask()).toEqual({ sent: { queued: 2, first: true }, pdfFailed: 0 });
    expect(calls).toEqual(['GET tell-parents', 'POST outputs']);
  });

  it('sends nothing when who to tell could not be read: a child told without the checked sheets cannot be sent them later', async () => {
    answer(null);
    expect(await ask()).toEqual({ sent: null, pdfFailed: 0 });
    expect(calls).toEqual(['GET tell-parents']);
  });

  it('a refused send is said as not sent', async () => {
    answer(nobodyToDraw, null);
    expect((await ask()).sent).toBeNull();
    expect(calls).toEqual(['GET tell-parents', 'POST outputs']);
  });
});
