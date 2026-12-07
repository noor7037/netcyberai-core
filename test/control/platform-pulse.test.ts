import { describe, expect, it } from 'vitest';
import { changePct, loadPlatformPulse, perUnit, providerState, sharePct, usd, type PlatformPulse } from '@/lib/control/platform-pulse';
import { platformDecisions } from '@/components/dashboards/ControlPlatformBoard';

// A database that answers each query by a word in it; every other query returns no rows (a platform with nothing yet).
function fakeDb(answers: Record<string, Record<string, unknown>[]> = {}) {
  return {
    query: async (sql: string) => {
      for (const [word, rows] of Object.entries(answers)) if (sql.includes(word)) return { rows };
      return { rows: [] };
    },
  } as never;
}

async function empty(): Promise<PlatformPulse> {
  return loadPlatformPulse(fakeDb());
}

describe('platform pulse maths', () => {
  it('shares and changes are null when there is nothing to compute from', () => {
    expect(sharePct(0, 0)).toBeNull();
    expect(sharePct(1, 3)).toBe(33);
    expect(changePct(null, 5)).toBeNull();
    expect(changePct(5, null)).toBeNull();
    expect(changePct(5, 0)).toBeNull();
    expect(changePct(13, 10)).toBe(30);
    expect(changePct(5, 10)).toBe(-50);
  });
  it('per school and per student costs need a count and a cost', () => {
    expect(perUnit(null, 4)).toBeNull();
    expect(perUnit(10, 0)).toBeNull();
    expect(perUnit(10, 4)).toBe(2.5);
  });
  it('a cost with no price on record stays null', () => {
    expect(usd(null)).toBeNull();
    expect(usd('1.234567')).toBe(1.2346);
    expect(usd(0)).toBe(0);
  });
  it('a provider is down when any model circuit is open', () => {
    expect(providerState({ open: 1, half: 0, probeFailed: 0 })).toBe('down');
    expect(providerState({ open: 0, half: 1, probeFailed: 0 })).toBe('watch');
    expect(providerState({ open: 0, half: 0, probeFailed: 1 })).toBe('watch');
    expect(providerState({ open: 0, half: 0, probeFailed: 0 })).toBe('ok');
  });
});

describe('loadPlatformPulse with no records', () => {
  it('says nothing is known rather than inventing zeros', async () => {
    const p = await empty();
    expect(p.jobs.oldestQueuedSeconds).toBeNull();
    expect(p.jobs.week).toEqual([]);
    expect(p.ai.eval).toBeNull();
    expect(p.ai.qc).toBeNull();
    expect(p.ai.thisMonth.costUsd).toBeNull();
    expect(p.costs.aiUsd.every((v) => v === null)).toBe(true);
    expect(p.costs.messagingPaise).toHaveLength(6);
    expect(p.costs.messagingPaise.every((v) => v === null)).toBe(true);
    expect(p.messages.channels.every((c) => c.deliveryShare === null)).toBe(true);
    expect(p.usage.weekNow).toBeNull();
    expect(p.tickets.oldestOpenDays).toBeNull();
  });
  it('reads the figures it is given', async () => {
    const p = await loadPlatformPulse(
      fakeDb({
        'extract(epoch from now() - min(next_run_at)': [{ queued: 2, running: 1, retrying: 3, dead: 4, oldest: 125.7 }],
        'from control.ai_eval_results': [{ passed: 3, total: 4 }],
        'from control.ai_qc_results': [{ passed: 0, total: 0 }],
        'held_for_us': [
          { channel: 'whatsapp', category: 'utility', total: 10, delivered: 6, sent: 2, failed: 2, held: 0, queued: 0, held_for_us: 0 },
          { channel: 'whatsapp', category: 'marketing', total: 3, delivered: 0, sent: 0, failed: 0, held: 3, queued: 0, held_for_us: 2 },
        ],
      })
    );
    expect(p.jobs).toMatchObject({ queued: 2, running: 1, retrying: 3, dead: 4, oldestQueuedSeconds: 125 });
    expect(p.ai.eval).toEqual({ passed: 3, total: 4, share: 75 });
    expect(p.ai.qc).toBeNull();
    const wa = p.messages.channels.find((c) => c.channel === 'whatsapp');
    expect(wa).toMatchObject({ attempted: 10, delivered: 6, failed: 2, held: 3, deliveryShare: 60 });
    expect(p.messages.heldForUs).toBe(2);
  });
});

describe('platformDecisions', () => {
  it('has nothing to say when all is well', async () => {
    expect(platformDecisions(await empty(), 'en')).toEqual([]);
  });
  it('puts faults before things to watch, each with a link and an action', async () => {
    const p = await empty();
    p.jobs = { ...p.jobs, dead: 2, oldestQueuedSeconds: 3600 };
    p.ai.providers = [{ providerId: 'x', state: 'down', models: 1, openModels: 1 }];
    p.email.failedJobs = 1;
    p.messages.overLimitSchools = 1;
    p.ai.thisMonth.costUsd = 13;
    p.ai.lastMonth.costUsd = 10;
    p.webhooks.refused7d = 1;
    const d = platformDecisions(p, 'en');
    const tones = d.map((x) => x.tone);
    expect(tones.indexOf('watch')).toBeGreaterThan(tones.lastIndexOf('fault'));
    expect(d.map((x) => x.id)).toEqual(expect.arrayContaining(['ai-provider-down', 'jobs-dead', 'email-failed', 'over-limit', 'ai-cost-up', 'jobs-backlog', 'webhooks']));
    for (const x of d) {
      expect(x.href).toMatch(/^\/control\//);
      expect(x.title && x.why && x.action).toBeTruthy();
    }
  });
  it('does not flag a cost rise under 30 per cent', async () => {
    const p = await empty();
    p.ai.thisMonth.costUsd = 12.9;
    p.ai.lastMonth.costUsd = 10;
    expect(platformDecisions(p, 'en').map((x) => x.id)).not.toContain('ai-cost-up');
  });
});
