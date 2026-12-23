// The tutor window's patience with a silent answer stream (W-tutor-failures). The understand route may run for
// ROUTE_SECONDS (its `maxDuration`, a literal there: a test keeps the two equal); a stream that sends no line for a
// quarter of that is treated as failed, so the child is never left with a spinner that cannot end. The route sends a
// quiet `ping` line every few seconds while it works, so a slow answer is not mistaken for a dead one.
export const UNDERSTAND_ROUTE_SECONDS = 300;
export const UNDERSTAND_SILENCE_MS = (UNDERSTAND_ROUTE_SECONDS / 4) * 1000;

// Reads an answer stream of JSON lines to its end. `onLine` gets each non-empty line and says whether it was the last
// line (done or refused). Returns how it ended: 'finished' (the last line came), 'ended' (the stream closed without
// one), 'silent' (no line within `silenceMs`; the reader is cancelled) or 'stale' (`alive` went false: a newer request
// replaced this one, so nothing more is read).
export async function pumpLines(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  silenceMs: number,
  alive: () => boolean,
  onLine: (line: string) => boolean
): Promise<'finished' | 'ended' | 'silent' | 'stale'> {
  const decoder = new TextDecoder();
  let buf = '';
  for (;;) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const quiet = new Promise<'silent'>((resolve) => {
      timer = setTimeout(() => resolve('silent'), silenceMs);
    });
    const next = await Promise.race([reader.read(), quiet]).finally(() => clearTimeout(timer));
    if (next === 'silent') {
      void reader.cancel().catch(() => undefined);
      return 'silent';
    }
    if (!alive()) return 'stale';
    if (next.done) return 'ended';
    buf += decoder.decode(next.value, { stream: true });
    let nl = buf.indexOf('\n');
    while (nl >= 0) {
      const line = buf.slice(0, nl);
      buf = buf.slice(nl + 1);
      nl = buf.indexOf('\n');
      if (!line.trim()) continue;
      if (!alive()) return 'stale';
      if (onLine(line)) return 'finished';
    }
  }
}
