// The coach's next-step picker (docs/51 slice C1). Pure code: no database, no model, no words. It chooses at most one
// step for the child from facts the server already holds, in a fixed order, and only a topic that has approved content
// (C610, C631): a step with nothing approved behind it is never offered. What the child hears is a fixed, checked
// sentence chosen by code (C638, slice C2), never a model's words, so the pick never enters a prompt.
//
// Order, first match wins:
//   weak     a topic the child has practised and gets mostly wrong (lowest share right first)
//   flag     a topic a parent (or, from slice T1, a teacher) asked for
//   due      homework or a test coming, when the school's record names the topic
//   next     the next topic of the book after the last one the child mastered
//   english  an English lesson tied to today's topic (slice C4)
//   revise   a spaced revision whose day has come
// The child may say "not now": that topic is not offered again that day. Offers are capped per session and per day.

export const STEP_ORDER = ['weak', 'flag', 'due', 'next', 'english', 'revise'] as const;
export type StepKind = (typeof STEP_ORDER)[number];

export type Candidate = {
  kind: StepKind;
  topicKey: string;
  subject: string;
  // weak: the share answered right (0 to 1); lower comes first. Ignored for the other kinds, which keep their order.
  share?: number;
  // flag: who asked.
  from?: 'parent' | 'teacher';
};

export const COACH_LIMITS = { perSession: 2, perDay: 4 } as const;

export type OfferState = { session: number; today: number; declinedToday: readonly string[] };
export const NO_OFFERS: OfferState = { session: 0, today: 0, declinedToday: [] };

export type PickInput = {
  candidates: readonly Candidate[];
  // Topic keys with approved content the child can be served.
  approved: ReadonlySet<string>;
  offers: OfferState;
  // The parent's switch for the coach (slice C2). Off: nothing is offered.
  coachOn: boolean;
  // Whether the child may be told who asked: the parent chooses (C635 brief: "your parent suggested" only if the parent
  // chooses). A teacher's credit follows the same rule from slice T1.
  credit: { parent: boolean; teacher: boolean };
  limits?: { perSession: number; perDay: number };
};

export type Pick = { kind: StepKind; topicKey: string; subject: string; suggestedBy: 'parent' | 'teacher' | null };
export type PickResult = { pick: Pick | null; reason: 'picked' | 'off' | 'cap_session' | 'cap_day' | 'none' };

export function pickNextStep(input: PickInput): PickResult {
  if (!input.coachOn) return { pick: null, reason: 'off' };
  const limits = input.limits ?? COACH_LIMITS;
  if (input.offers.session >= limits.perSession) return { pick: null, reason: 'cap_session' };
  if (input.offers.today >= limits.perDay) return { pick: null, reason: 'cap_day' };
  const declined = new Set(input.offers.declinedToday);
  const rank = (c: Candidate) => STEP_ORDER.indexOf(c.kind);
  const open = input.candidates
    .map((c, at) => ({ c, at }))
    .filter(({ c }) => STEP_ORDER.includes(c.kind) && input.approved.has(c.topicKey) && !declined.has(c.topicKey))
    .sort((a, b) => rank(a.c) - rank(b.c) || (a.c.kind === 'weak' ? (a.c.share ?? 1) - (b.c.share ?? 1) : 0) || a.at - b.at);
  const first = open[0]?.c;
  if (!first) return { pick: null, reason: 'none' };
  const by = first.kind === 'flag' && first.from && input.credit[first.from] ? first.from : null;
  return { pick: { kind: first.kind, topicKey: first.topicKey, subject: first.subject, suggestedBy: by }, reason: 'picked' };
}
