import { describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { TUTOR_QUIZ_JOB } from '@/lib/ai/agents/jobs';
import { AI_SESSION_QUIZ_SERVED, servedQuiz, servedQuizCards } from '@/lib/family/quiz-served';

// C636: the Quick quiz is written by a model from the child's own session, so it is stopped until its questions are
// approved library items (docs/51, slice C3). Nothing of it is shown, taken or made.
const WHO = { accountId: 'f0000000-0000-4000-8000-00000000c636', childId: 'f0000000-0000-4000-8000-00000000c637' };
const QUIZ = 'f0000000-0000-4000-8000-00000000c638';

describe('the Quick quiz is stopped (C636)', () => {
  it('is shut in code', () => {
    expect(AI_SESSION_QUIZ_SERVED).toBe(false);
  });

  it('serves no card and no quiz, and reads nothing to find out', async () => {
    const db = { query: vi.fn() };
    expect(await servedQuizCards(db as never, WHO, '2026-12-16', { all: true })).toEqual([]);
    expect(await servedQuiz(db as never, WHO, QUIZ)).toBeNull();
    expect(db.query).not.toHaveBeenCalled();
  });

  it('refuses a take like a missing quiz', async () => {
    process.env.APP_SESSION_SECRET = 'test-only-secret-for-c636-quiz-stopped-0123456789';
    const { signFamilySession } = await import('@/lib/family/session');
    const { POST } = await import('@/app/api/family/quiz/route');
    const cookie = `ncf_session=${await signFamilySession({ accountId: WHO.accountId, tokenVersion: 0, sessionId: 's1' })}`;
    const res = await POST(new NextRequest('https://www.netcyberai.test/api/family/quiz', { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify({ quizId: QUIZ, answers: [] }) }));
    expect(res.status).toBe(404);
  });

  it('its job ends at once: no database, no model', async () => {
    const { productionHandlers } = await import('@/lib/jobs/handlers');
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    await expect(productionHandlers()[TUTOR_QUIZ_JOB]({ payload: { conversationId: QUIZ, day: '2026-12-16' }, attempts: 1 } as never)).resolves.toBeUndefined();
    info.mockRestore();
  });
});
