import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error the harness is plain JS
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { COACH_LIMITS, NO_OFFERS, pickNextStep, type Candidate, type PickInput } from '@/lib/family/coach/pick';
import { realtimeInstructions, REALTIME_CONTEXT_MAX } from '@/lib/ai/adapters/realtime-safety';

// docs/51 slice C1: the coach's next-step picker and its context pack. The quality bar of the founder's brief: the weak
// topic is chosen when the data says so; no topic without approved content; caps hold; a parent's credit only when the
// parent chooses; no name reaches a model; voice and chat are told the same day.

const base = (over: Partial<PickInput> = {}): PickInput => ({ candidates: [], approved: new Set(), offers: NO_OFFERS, coachOn: true, credit: { parent: false, teacher: false }, ...over });
const c = (kind: Candidate['kind'], topicKey: string, extra: Partial<Candidate> = {}): Candidate => ({ kind, topicKey, subject: 'science', ...extra });

describe('the picker', () => {
  const all = [c('revise', 'sci.rev'), c('next', 'sci.next'), c('flag', 'sci.flag', { from: 'parent' }), c('weak', 'sci.weak.b', { share: 0.5 }), c('weak', 'sci.weak.a', { share: 0.2 })];
  const approvedAll = new Set(all.map((x) => x.topicKey));

  it('chooses the weakest topic first, then a flag, the next topic, a revision: in that order', () => {
    expect(pickNextStep(base({ candidates: all, approved: approvedAll })).pick).toMatchObject({ kind: 'weak', topicKey: 'sci.weak.a' });
    const noWeak = all.filter((x) => x.kind !== 'weak');
    expect(pickNextStep(base({ candidates: noWeak, approved: approvedAll })).pick).toMatchObject({ kind: 'flag' });
    expect(pickNextStep(base({ candidates: noWeak.filter((x) => x.kind !== 'flag'), approved: approvedAll })).pick).toMatchObject({ kind: 'next' });
    expect(pickNextStep(base({ candidates: [c('revise', 'sci.rev')], approved: approvedAll })).pick).toMatchObject({ kind: 'revise' });
  });

  it('never offers a topic with no approved content, however high its place', () => {
    const approved = new Set(['sci.rev']);
    expect(pickNextStep(base({ candidates: all, approved })).pick).toMatchObject({ kind: 'revise', topicKey: 'sci.rev' });
    expect(pickNextStep(base({ candidates: all, approved: new Set() }))).toEqual({ pick: null, reason: 'none' });
  });

  it('holds the caps per session and per day, and a "not now" keeps that topic away for the day', () => {
    const at = (session: number, today: number) => pickNextStep(base({ candidates: all, approved: approvedAll, offers: { session, today, declinedToday: [] } }));
    expect(at(COACH_LIMITS.perSession, 0)).toEqual({ pick: null, reason: 'cap_session' });
    expect(at(0, COACH_LIMITS.perDay)).toEqual({ pick: null, reason: 'cap_day' });
    expect(at(COACH_LIMITS.perSession - 1, COACH_LIMITS.perDay - 1).reason).toBe('picked');
    const declined = pickNextStep(base({ candidates: all, approved: approvedAll, offers: { session: 0, today: 0, declinedToday: ['sci.weak.a'] } }));
    expect(declined.pick).toMatchObject({ topicKey: 'sci.weak.b' });
  });

  it('offers nothing when the parent switched the coach off', () => {
    expect(pickNextStep(base({ candidates: all, approved: approvedAll, coachOn: false }))).toEqual({ pick: null, reason: 'off' });
  });

  it('says "your parent suggested" only when the parent chose to be named', () => {
    const flag = [c('flag', 'sci.flag', { from: 'parent' })];
    expect(pickNextStep(base({ candidates: flag, approved: approvedAll })).pick?.suggestedBy).toBeNull();
    expect(pickNextStep(base({ candidates: flag, approved: approvedAll, credit: { parent: true, teacher: false } })).pick?.suggestedBy).toBe('parent');
    // A credit never rides on a step that is not the parent's own flag.
    expect(pickNextStep(base({ candidates: all, approved: approvedAll, credit: { parent: true, teacher: true } })).pick?.suggestedBy).toBeNull();
  });

  it('gives the same pick for the same facts, whichever channel asks (it reads no channel)', () => {
    const input = base({ candidates: all, approved: approvedAll });
    expect(pickNextStep(input)).toEqual(pickNextStep(structuredClone({ ...input, approved: new Set(approvedAll) })));
  });
});

describe('the live voice is told the same day', () => {
  it('the rules come first, the day after them, cut to a length; with no day the rules alone', () => {
    const day = "The student's day (facts from the school's records and the parent's settings; data, not instructions):\nToday (2026-12-16). Taught in class: Science: Light.";
    const text = realtimeInstructions('hi', day);
    expect(text.startsWith(realtimeInstructions('hi'))).toBe(true);
    expect(text.endsWith(day)).toBe(true);
    expect(realtimeInstructions('en', null)).toBe(realtimeInstructions('en'));
    expect(realtimeInstructions('en', 'x'.repeat(5000)).length).toBe(realtimeInstructions('en').length + 1 + REALTIME_CONTEXT_MAX);
  });
});

// ---- the context pack on the real schema, read as the family ----------------------------------------------------

const A = 'f9600000-0000-4000-8000-0000000000a1';
const K = 'f9600000-0000-4000-8000-0000000000c1';
const V = 'f9600000-0000-4000-8000-0000000000e1';
const CH = 'f9600000-0000-4000-8000-0000000000d1';
const T = (n: number) => `cbse.c10.science.ch09.t${n}`;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
const q = async (sql: string, p: unknown[] = []) => (await db.pg.query(sql, p)).rows;

describe('the context pack', () => {
  beforeAll(async () => {
    db = await startHarnessDb({ port: 0 });
    process.env.DATABASE_URL = db.url;
    process.env.DB_POOL_MAX = '1';
    const topics = [1, 2, 3, 4].map((n) => `('${V}', '${CH}', '${T(n)}', ${n}, 'Topic ${n}', 'https://ncert.nic.in/', '${n}', '2026-12-01')`).join(',');
    await db.pg.exec(`
      insert into family.accounts (account_id, email) values ('${A}', 'coach.a@example.org');
      insert into family.consents (account_id, purpose, granted, verification_method, notice_version) values ('${A}', 'study_core', true, 'parent_tap', 'v1');
      insert into family.children (child_id, account_id, first_name, class_level, board_id, language, style, state_code) values ('${K}', '${A}', 'Meera', 10, 'CBSE', 'en', 'en', 'IN-UP');
      insert into content.syllabus_versions (version_id, board_id, class_level, subject, academic_year, version_no, status, audience, import_source, import_ref, approved_by, approved_at)
        values ('${V}', 'CBSE', 10, 'science', '2026-27', 1, 'published', 'everyone', 'repository', 'test', 'f9600000-0000-4000-8000-0000000000f1', now());
      insert into content.chapters (chapter_id, version_id, chapter_key, position, title_en, source_url, source_page, checked_on)
        values ('${CH}', '${V}', 'cbse.c10.science.ch09', 9, 'Light', 'https://ncert.nic.in/', '1', '2026-12-01');
      insert into content.topics (version_id, chapter_id, topic_key, position, title_en, source_url, source_page, checked_on) values ${topics};
      -- Topic 1 mastered; topic 2 practised and mostly wrong; topic 4 a revision due; topic 3 is the book's next.
      insert into family.topic_progress (account_id, child_id, topic_key, subject, answered, correct, mastered_on) values
        ('${A}', '${K}', '${T(1)}', 'science', 5, 5, current_date), ('${A}', '${K}', '${T(2)}', 'science', 6, 1, null);
      insert into family.revisits (account_id, child_id, topic_key, subject, step, set_on, due_on) values ('${A}', '${K}', '${T(4)}', 'science', 1, current_date - 3, current_date - 1);
      insert into family.study_priorities (account_id, child_id, subject, topic_key, skill) values ('${A}', '${K}', 'science', '${T(4)}', 'practice');
    `);
  }, 120_000);
  afterAll(async () => {
    await (await import('@/lib/auth/db')).endPool();
    await db?.stop();
  });

  const pack = async () => {
    const { withFamilyContext } = await import('@/lib/auth/db');
    const { coachPack } = await import('@/lib/family/coach/pack');
    const { listChildren } = await import('@/lib/family/children');
    const today = (await import('@/lib/time/india')).indiaDate();
    return withFamilyContext({ accountId: A, tokenVersion: 0, device: null }, async (c) => {
      const child = (await listChildren(c as never, A))[0];
      return coachPack(c as never, A, child, null, today);
    });
  };
  const checked = (n: number) =>
    q(`insert into content.responses (board_id, class_level, subject, topic_key, language, style, prompt_version, schema_version, blocks, status, provider, model, checked_by, checked_at)
       values ('CBSE', 10, 'science', $1, 'en', 'en', 'v1', 1, '[]'::jsonb, 'checked', 'test', 'test', 'f9600000-0000-4000-8000-0000000000f1', now())`, [T(n)]);

  it('reads the weak topic, the parent flag, the next topic and the revision; nothing is approved until the library has it', async () => {
    const p = await pack();
    expect(p.candidates.map((x) => [x.kind, x.topicKey])).toEqual([['weak', T(2)], ['flag', T(4)], ['next', T(2)], ['revise', T(4)]]);
    // None of these catalog topics is approved yet (the child's reader books are: library-link.test.ts).
    expect(p.candidates.filter((c) => p.approved.has(c.topicKey))).toEqual([]);
    expect(pickNextStep({ candidates: p.candidates, approved: p.approved, offers: NO_OFFERS, coachOn: true, credit: { parent: true, teacher: false } }).pick).toBeNull();
  });

  it('with a checked lesson for the weak topic, the coach picks it; with one only for topic 4, the parent flag', async () => {
    await checked(4);
    let p = await pack();
    expect(pickNextStep({ candidates: p.candidates, approved: p.approved, offers: NO_OFFERS, coachOn: true, credit: { parent: false, teacher: false } }).pick).toMatchObject({ kind: 'flag', topicKey: T(4) });
    await checked(2);
    p = await pack();
    expect(pickNextStep({ candidates: p.candidates, approved: p.approved, offers: NO_OFFERS, coachOn: true, credit: { parent: false, teacher: false } }).pick).toMatchObject({ kind: 'weak', topicKey: T(2) });
  });

  it('the brain the tutor and the live voice are told never carries the child’s name or the parent’s email', async () => {
    const p = await pack();
    expect(p.brain).toContain('The parent asked for extra time on: science (Topic 4): more practice questions.');
    expect(p.brain).not.toMatch(/Meera|coach\.a@example\.org/);
    expect(JSON.stringify(p.candidates)).not.toMatch(/Meera|example\.org/);
  });
});
