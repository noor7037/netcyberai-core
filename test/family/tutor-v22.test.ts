import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { resolverPrompt, RESOLVER_PROMPTS } from '@/lib/ai/prompts/family.resolver';
import { resolverSystem as v21System } from '@/lib/ai/prompts/family.resolver/v21';
import { resolverSystem as v22System, FACT_LINE, WHY_HOW_LINE, PROBLEM_LINE, HOMEWORK_HINT_LINE, HOMEWORK_AGAIN_LINE } from '@/lib/ai/prompts/family.resolver/v22';
import { ELABORATION_RULE } from '@/lib/ai/prompts/family.resolver/elaboration-prompt';
import { tutorV22LabCases, TUTOR_V22_QUESTIONS } from '@/lib/ai/lab/tutor-v22';
import { labDataset } from '@/lib/ai/lab/cases';

// Prompt v22: the answer's shape follows the question. On the real migrations (PGlite), the real route and the real
// resolver; the AI platform's calls are stood in for. v22 is opt-in by name, and v21 for the same input does not change.
// Made-up names only.

const ai = vi.hoisted(() => ({ version: 'v22', asked: [] as { profile: string; system: string }[] }));
vi.mock('@/lib/ai/platform', async (original) => ({
  ...(await original<typeof import('@/lib/ai/platform')>()),
  activePromptVersion: async (_db: unknown, profile: string) => (profile === 'family.resolver' ? ai.version : 'v1'),
  prepareText: async (_db: unknown, _ctx: unknown, profile: string, request: { system: string }) => {
    ai.asked.push({ profile, system: request.system });
    const lines = profile === 'family.resolver' ? [JSON.stringify({ type: 'subject', subject: 'science' })] : ['{}'];
    return {
      ok: true,
      text: {
        send: async (onDelta?: (t: string) => void) => {
          for (const l of lines) onDelta?.(`${l}\n`);
          return { result: { ok: true, text: lines.join('\n'), tokensIn: 1, tokensOut: 1, provider: 'stand-in', model: 'm' }, record: async () => {} };
        },
      },
    };
  },
  dailyRequestsLeft: async () => 100,
  prepareModeration: async () => ({ ok: true, moderation: { check: async () => ({ safe: true, categories: [] }), record: async () => {} } }),
}));

const ACCOUNT = 'f6220000-0000-4000-8000-0000000000a1';
const CHILD = 'f6220000-0000-4000-8000-0000000000c1';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let R: any;
let cookie = '';

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  process.env.DATABASE_URL = db.url;
  process.env.DB_POOL_MAX = '1';
  process.env.APP_SESSION_SECRET = 'test-only-secret-for-tutor-v22-answer-shape-0123456789';
  await db.pg.exec(`
    update control.settings set value = '[]'::jsonb where key in ('family.open_subjects', 'family.reviewed_only_subjects');
    insert into family.accounts (account_id, email) values ('${ACCOUNT}', 'tutor-v22@example.org');
    insert into family.consents (account_id, purpose, granted, verification_method, notice_version) values ('${ACCOUNT}', 'study_core', true, 'parent_tap', 'fam-notice-3');
    insert into family.children (child_id, account_id, first_name, class_level, board_id, language, style, state_code, free_subject) values
      ('${CHILD}', '${ACCOUNT}', 'Riya', 10, 'CBSE', 'en', 'en', 'IN-UP', 'science');
  `);
  const { signFamilySession } = await import('@/lib/family/session');
  cookie = `ncf_session=${await signFamilySession({ accountId: ACCOUNT, tokenVersion: 0, sessionId: 's1' })}; ncf_child=${CHILD}`;
  R = { understand: await import('@/app/api/family/understand/route') };
}, 120_000);
afterAll(async () => {
  await (await import('@/lib/auth/db')).endPool();
  await db?.stop();
});
beforeEach(() => {
  ai.asked = [];
  ai.version = 'v22';
});

// Asks as a Class 10 child on the Science tutor; returns the tutor's system prompt and whether the planner was called.
const ask = async (version: string, text: string) => {
  ai.version = version;
  ai.asked = [];
  const res = await R.understand.POST(
    new NextRequest('http://localhost/api/family/understand', { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify({ kind: 'question', text, tutor: { subject: 'science' } }) })
  );
  await res.text();
  return { system: ai.asked.find((a) => a.profile === 'family.resolver')?.system ?? '', planned: ai.asked.some((a) => a.profile === 'family.plan') };
};

describe('v22 in the registry', () => {
  it('is opt-in by name: v21 stays as it was and the default is unchanged', () => {
    expect(RESOLVER_PROMPTS.map((p) => p.version).slice(-2)).toEqual(['v21', 'v22']);
    expect(resolverPrompt('v22', false).version).toBe('v22');
    expect(resolverPrompt(null, false).version).toBe('v10');
    expect(resolverPrompt('v22', false).shapesAnswer).toBe(true);
    expect(resolverPrompt('v21', false).shapesAnswer).toBeUndefined();
    expect(resolverPrompt('v22', false).elaborate).toBe(true);
  });
});

describe('the system prompt under v22', () => {
  const base = { board: 'CBSE', classLevel: 6, subject: 'science', openSubjects: ['science'], classSubjects: ['science'], chapter: null, topic: null, language: 'en', style: 'en', followUp: null, misconception: null, bookSubjects: [] } as const;
  const sys = (question: string, shape?: { intent: string; again: boolean }) => v22System({ ...base, question, ...(shape ? { shape } : {}) } as never);

  it('explain: v21\'s prompt, word for word', () => {
    const a = { ...base, question: 'What is photosynthesis?' } as never;
    expect(v22System(a)).toBe(v21System(a));
    expect(v22System({ ...(a as object), shape: { intent: 'explain', again: false } } as never)).toBe(v21System(a));
    expect(v22System(a)).toContain(ELABORATION_RULE.slice(0, 60));
  });
  it('a topic with no question (a tapped chapter) is v21\'s', () => {
    const a = { ...base, question: null, shape: { intent: 'fact', again: false } } as never;
    expect(v22System(a)).toBe(v21System(a));
  });
  it('a sketch is v21\'s', () => {
    const a = { ...base, question: 'Capital of Bihar', sketch: true, shape: { intent: 'fact', again: false } } as never;
    expect(v22System(a)).toBe(v21System(a));
  });
  it.each([
    ['fact', false, FACT_LINE],
    ['why_how', false, WHY_HOW_LINE],
    ['problem', false, PROBLEM_LINE],
    ['homework', false, HOMEWORK_HINT_LINE],
    ['homework', true, HOMEWORK_AGAIN_LINE],
  ])('%s (again %s) asks for its own shape and not the five steps', (intent, again, line) => {
    const out = sys('A question', { intent, again });
    expect(out).toContain(line);
    expect(out).not.toContain('THE NETCYBERAI ELABORATION FRAMEWORK');
    expect(out).not.toContain('"type":"elaboration"');
    // the shape sits before the closing rules, and asks only for blocks the phone already draws
    expect(out.indexOf(line)).toBeLessThan(out.indexOf('\nRules: '));
    expect(out).toContain('"explanation"');
  });
  it('a homework hint never asks for the final answer, and says every step comes when asked again', () => {
    expect(HOMEWORK_HINT_LINE).toMatch(/Do NOT give the final answer/);
    expect(HOMEWORK_HINT_LINE).toMatch(/ask again/);
    expect(HOMEWORK_AGAIN_LINE).toMatch(/every step/);
  });
  it('v21 ignores a shape it is given', () => {
    const a = { ...base, question: 'What is the capital of Bihar?', shape: { intent: 'fact', again: false } } as never;
    expect(v21System(a)).not.toContain(FACT_LINE);
    expect(v21System(a)).toContain('THE NETCYBERAI ELABORATION FRAMEWORK');
  });
  it('a shaped answer is asked for in the question\'s language, Roman-letter Hindi as Devanagari', () => {
    expect(sys('din aur raat kyun hote hain', { intent: 'why_how', again: false })).toContain('Hindi written in Roman letters and Hinglish are Hindi');
  });
});

describe('the resolver', () => {
  it('explain under v22 is the five steps and skips the planner, exactly as v21 does', async () => {
    const v22 = await ask('v22', 'What is the Tyndall effect?');
    const v21 = await ask('v21', 'What is the Tyndall effect?');
    expect(v22.system).toContain('THE NETCYBERAI ELABORATION FRAMEWORK');
    // the chat's earlier turns (this test's own earlier questions) differ between the calls; the framework and every rule after it may not
    const rules = (t: string) => t.slice(t.indexOf('THE NETCYBERAI ELABORATION FRAMEWORK'));
    expect(rules(v22.system)).toBe(rules(v21.system));
    expect(v22.planned).toBe(false);
    expect(v21.planned).toBe(false);
  });
  it('a why question under v22 is the picture-sequence shape, with no five steps and no planner call', async () => {
    const r = await ask('v22', 'Why is the sky blue?');
    expect(r.system).toContain(WHY_HOW_LINE);
    expect(r.system).not.toContain('THE NETCYBERAI ELABORATION FRAMEWORK');
    expect(r.planned).toBe(false);
  });
  it('the same why question under v21 is still the five steps', async () => {
    const r = await ask('v21', 'Why is the sky blue?');
    expect(r.system).toContain('THE NETCYBERAI ELABORATION FRAMEWORK');
    expect(r.system).not.toContain(WHY_HOW_LINE);
    expect(r.planned).toBe(false);
  });
  it('a definition under v22 is the short fact shape; under v21 the five steps', async () => {
    const r = await ask('v22', 'Define scattering of light');
    expect(r.system).toContain(FACT_LINE);
    expect(r.system).not.toContain('THE NETCYBERAI ELABORATION FRAMEWORK');
    expect((await ask('v21', 'Define scattering of light')).system).toContain('THE NETCYBERAI ELABORATION FRAMEWORK');
  });
  it('a sum under v22 is solved with worked steps and the similar question, no five steps; v21 teaches then solves', async () => {
    const q = 'A lens has focal length 20 cm and the object is 30 cm away. Find the image distance';
    const r = await ask('v22', q);
    expect(r.system).toContain(PROBLEM_LINE);
    expect(r.system).toContain('THIS QUESTION IS A MATHS SUM: SOLVE IT FIRST');
    expect(r.system).not.toContain('THE NETCYBERAI ELABORATION FRAMEWORK');
    const old = await ask('v21', q);
    expect(old.system).toContain('THE NETCYBERAI ELABORATION FRAMEWORK');
    expect(old.system).toContain('TEACH THE CONCEPT, THEN SOLVE IT');
  });
  it('a homework ask under v22 is a hint first: the sum is not solved', async () => {
    const r = await ask('v22', 'Solve my homework: a lens has focal length 20 cm and the object is 30 cm away, find the image distance');
    expect(r.system).toContain(HOMEWORK_HINT_LINE);
    expect(r.system).not.toContain('SOLVE IT FIRST');
    expect(r.system).not.toContain('THE NETCYBERAI ELABORATION FRAMEWORK');
  });
});

describe('the Quality Lab set', () => {
  const cases = tutorV22LabCases();
  it('has each question under v21 and under v22, with the real prompts, in the dataset with unique ids', () => {
    expect(cases).toHaveLength(TUTOR_V22_QUESTIONS.length * 2);
    for (const q of TUTOR_V22_QUESTIONS) {
      const before = cases.find((c) => c.id === `t22-${q.id}-v21`)!;
      const after = cases.find((c) => c.id === `t22-${q.id}-v22`)!;
      expect(before.system).toContain('THE NETCYBERAI ELABORATION FRAMEWORK');
      if (q.intent === 'explain') expect(after.system).toBe(before.system);
      else {
        expect(after.system).not.toBe(before.system);
        expect(after.system).not.toContain('THE NETCYBERAI ELABORATION FRAMEWORK');
      }
    }
    const all = labDataset().cases;
    expect(all.filter((c) => c.area === 'tutor_v22')).toHaveLength(cases.length);
    expect(new Set(all.map((c) => c.id)).size).toBe(all.length);
  });
  it('covers every intent', () => {
    for (const i of ['explain', 'fact', 'why_how', 'problem', 'homework']) expect(TUTOR_V22_QUESTIONS.some((q) => q.intent === i)).toBe(true);
  });
});
