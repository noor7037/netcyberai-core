import { loadQuiz, quizCards, type QuizCard, type SessionQuiz } from './quiz';

// What a child is served of the Quick quiz (C636). The quiz is made by a model from the child's own tutor session, and
// nothing a model writes may reach a child until a person has approved that exact version (C610, C631). So the quiz is
// stopped: no card, no quiz page, no take, and its job asks no model. The rows already made stay where they are, unread.
// It comes back only as the session wrap-up of docs/51 (slice C3), whose questions are approved library items: that
// slice changes where the questions come from and opens this gate. The quiz engine (quiz.ts, quiz-play.ts) is unchanged.
export const AI_SESSION_QUIZ_SERVED = false;

type Db = Parameters<typeof quizCards>[0];
type Who = { accountId: string; childId: string };

export async function servedQuizCards(db: Db, who: Who, today: string, opts: Parameters<typeof quizCards>[3] = {}): Promise<QuizCard[]> {
  return AI_SESSION_QUIZ_SERVED ? quizCards(db, who, today, opts) : [];
}

export async function servedQuiz(db: Db, who: Who, quizId: unknown): Promise<SessionQuiz | null> {
  return AI_SESSION_QUIZ_SERVED ? loadQuiz(db, who, quizId) : null;
}
