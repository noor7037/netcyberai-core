import { describe, expect, it } from 'vitest';
import { saysSomething } from '@/lib/family/resolver';

// C653: the tutor's test of a finished answer, which the AI platform uses to ask the next provider. Made-up text only.
const SUBJECT = '{"type":"subject","subject":"science"}';
const askedBy = { known: null, open: ['science', 'mathematics'], classSubjects: ['science', 'mathematics'], tab: null } as Parameters<typeof saysSomething>[1];

describe('saysSomething', () => {
  it('the subject line alone, for a subject this child is taught, says nothing', () => {
    expect(saysSomething(SUBJECT, askedBy)).toBe(false);
    expect(saysSomething(`${SUBJECT}\n`, askedBy)).toBe(false);
  });
  it('no answer at all, plain words with no block, or a block cut off before it closed, says nothing', () => {
    expect(saysSomething('', askedBy)).toBe(false);
    expect(saysSomething('Light scatters in the air.', askedBy)).toBe(false);
    expect(saysSomething(`${SUBJECT}\n{"type":"explanation","text":"Light sca`, askedBy)).toBe(false);
  });
  it('a block after the subject line is an answer, and so is the model refusing', () => {
    expect(saysSomething(`${SUBJECT}\n{"type":"explanation","text":"Light scatters."}`, askedBy)).toBe(true);
    expect(saysSomething('{"type":"refuse","reason":"not_school_study"}', askedBy)).toBe(true);
  });
  it('a subject the tutor refuses is a whole answer: another subject, one outside the class, one not open to this child', () => {
    expect(saysSomething('{"type":"subject","subject":"cooking"}', askedBy)).toBe(true);
    expect(saysSomething('{"type":"subject","subject":"english"}', askedBy)).toBe(true);
    expect(saysSomething(SUBJECT, { ...askedBy, open: ['mathematics'] })).toBe(true);
  });
  it('when the server already knows the subject, the subject line is never the answer', () => {
    expect(saysSomething(SUBJECT, { ...askedBy, known: 'science' })).toBe(false);
    expect(saysSomething('{"type":"subject","subject":"cooking"}', { ...askedBy, known: 'science' })).toBe(false);
  });
});
