import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

// What actually leaves for the model: agentTurn is run whole, with the database, the routes and the AI gateway faked,
// and every request handed to the gateway is read back as one string.
const STUDENT = '11111111-1111-4111-8111-111111111111';
const sent: string[] = [];
const asked: unknown[] = [];
const replies: string[] = [];
// A read that fails inside the app (status 500), and the tickets the agent raises for it.
const faults: unknown[][] = [];
const tickets: { subject: string; body: string }[] = [];

vi.mock('@/lib/auth/db', () => ({
  withTenantContext: async (_c: unknown, fn: (db: unknown) => unknown) =>
    fn({
      query: async (sql: string) => {
        if (sql.includes('count(*)')) return { rows: [{ n: 0 }] };
        if (sql.includes('from schools')) return { rows: [{ name: 'Demo School' }] };
        if (sql.includes('select role, body')) return { rows: [{ role: 'agent', body: 'I could not make this work: Kabir Das already has roll 4. Nothing was changed. Call 98765 43210 about ref:9', names: [] }] };
        return { rows: [] };
      },
    }),
}));
vi.mock('@/lib/ai/platform', () => ({
  streamText: async (_db: unknown, _ctx: unknown, _profile: unknown, request: unknown) => {
    sent.push(JSON.stringify(request));
    return { ok: true, text: replies.shift() ?? '{"say":"done"}' };
  },
}));
vi.mock('@/lib/agent/engine', () => ({
  MAX_STEPS: 20,
  checkPlan: async () => ({ ok: false, steps: [], changes: [], tier: 1, hash: '' }),
  readSteps: async (_c: unknown, steps: { endpoint: string }[]) => {
    asked.push(steps);
    const fault = faults.shift();
    if (fault) return fault;
    return [{
      endpoint: steps[0].endpoint, ok: true, status: 200,
      answer: { students: [{ student_id: STUDENT, name: 'Meera Sharma', class_name: '6-A', admission_no: 'ADM-42', pen_no: 'PEN-1', ppp_id: 'PPP-1', srn: 'SRN-1', registration_no: 'REG-1',
        admission_notes: 'call 9876543210, id 1234 5678 9012', blood_group_added_next_year: 'O-NEG', guardian: { phone: '9123456789', medical: { condition: 'ASTHMA' } } }] },
    }];
  },
}));
vi.mock('@/lib/jobs/pg-queue', () => ({ jobQueue: {} }));
vi.mock('@/lib/jobs/handlers', () => ({ kickJobs: async () => {} }));
vi.mock('@/lib/support/tickets', () => ({ createTicket: async (_db: unknown, _who: unknown, t: { subject: string; body: string }) => (tickets.push(t), { ok: false }) }));

const { agentTurn } = await import('@/lib/agent/loop');
const { redact, newNameBook, resolveRefs, scrub, DROP } = await import('@/lib/agent/redact');
const { sealRequest } = await import('@/lib/agent/outbound');

describe('the serialized request to the school agent model', () => {
  it('carries no identifier, unknown field, contact or raw name, and refs resolve on the way back', async () => {
    replies.push('{"reads":[{"endpoint":"GET students"}]}', '{"reads":[{"endpoint":"GET students","query":{"studentId":"ref:1","q":"[S1]"}}]}', '{"say":"[S1] is in 6-A (ref:1)"}');
    const reply = await agentTurn({ sub: 'u', schoolId: 's', role: 'principal' } as never, 'Which class? Mail a@b.com or +91 98765-43210, APAAR 123456789012', {} as never);
    const all = sent.join('\n');
    expect(sent.length).toBe(3);
    for (const leak of [STUDENT, 'Meera', 'ADM-42', 'PEN-1', 'PPP-1', 'SRN-1', 'REG-1', 'O-NEG', 'ASTHMA', 'a@b.com', '98765', '9876543210', '9123456789', '123456789012', '1234 5678', 'Kabir', 'ref:9', 'blood_group', 'admission_notes']) expect(all).not.toContain(leak);
    for (const kept of ['6-A', '[S1]', 'ref:1', 'hidden_fields']) expect(all).toContain(kept);
    expect(asked[1]).toEqual([{ endpoint: 'GET students', query: { studentId: STUDENT, q: 'Meera Sharma' } }]);
    expect(reply.say).toBe('Meera Sharma is in 6-A (a record)');
  });
});

describe('the allowlist', () => {
  it('keeps legitimate academic and attendance fields', () => {
    const out = JSON.stringify(redact({ exams: [{ exam_name: 'Half yearly', subjects: [{ name: 'Science', maxMarks: 80, score: 61 }] }], attendance: { present: 31, absent: 2 } }, newNameBook(), 'exams'));
    for (const kept of ['Half yearly', 'Science', '80', '61', '31']) expect(out).toContain(kept);
  });
  it('hides a name in an exam or threads row that has no student id', () => {
    for (const from of ['exams', 'threads', 'anything']) expect(JSON.stringify(redact([{ name: 'Meera Sharma', score: 3 }], newNameBook(), from))).not.toContain('Meera');
  });
  it('keeps staff and class names, as before', () => {
    expect(JSON.stringify(redact({ classes: [{ name: '6-B' }] }, newNameBook(), 'classes'))).toContain('6-B');
    expect(JSON.stringify(redact({ staff: [{ display_name: 'R. Verma' }] }, newNameBook(), 'staff'))).toContain('R. Verma');
    expect(JSON.stringify(redact({ name: '6-C' }, newNameBook(), 'classes', true))).toContain('6-C');
  });
  it('never sends a whole answer that is plain text', () => {
    expect(redact('name,phone\nMeera,9', newNameBook())).toBe('[not shown]');
  });
  it('keeps the second lock for the named identifiers', () => {
    for (const k of ['pen', 'pen_no', 'permanent_education_number', 'srn', 'ppp_id', 'family_id', 'samagra_id', 'gr_no', 'scholar_no', 'reg_no', 'registration_id', 'enrolment_no', 'admission_id', 'roll_id']) expect(k).toMatch(DROP);
    for (const k of ['enrollment_number_of_seats', 'admission_notes', 'open_count']) expect(k).not.toMatch(DROP);
  });
});

describe('ids, summaries and references', () => {
  const id = '22222222-2222-4222-8222-222222222222';
  it('drops an id column nobody listed and keeps a listed code', () => {
    const out = redact({ rows: [{ class_id: id, samagra_uid: 'x', health_record_id: id, board_id: 'CBSE' }] }, newNameBook(), 'classes') as { rows: Record<string, unknown>[] };
    expect(out.rows[0]).toEqual({ class_id: 'ref:1', board_id: 'CBSE', hidden_fields: 2 });
  });
  it('scrubs contacts inside an allowed summary, however the number is spaced', () => {
    const out = JSON.stringify(redact({ summary: 'a@b.in, +91 987 654 3210, 9876-543-210, 98765 43210, 1234-5678-9012' }, newNameBook()));
    expect(out).not.toMatch(/a@b|987|654|1234|9012/);
  });
  it('leaves dates and marks alone', () => {
    expect(scrub('2026-12-11: marks 61 72 80 90 55', newNameBook())).toBe('2026-12-11: marks 61 72 80 90 55');
  });
  it('rejects a reference it never issued', () => {
    expect(() => resolveRefs({ params: { studentId: 'ref:99' } }, newNameBook())).toThrow('ref:99');
  });
  it('runs nothing when the model invents a reference', async () => {
    sent.length = 0;
    asked.length = 0;
    replies.push('{"reads":[{"endpoint":"GET students","params":{"studentId":"ref:99"}}]}', '{"say":"ok"}');
    await agentTurn({ sub: 'u', schoolId: 's', role: 'principal' } as never, 'hello', {} as never);
    expect(asked).toEqual([]);
    expect(sent[1]).toContain('UNKNOWN REFERENCE');
  });
  it('scrubs the instructions too', () => {
    expect(sealRequest('School of a@b.in, 9876543210', [], newNameBook()).system).toBe('School of [email], [phone]');
  });
});

describe('the ticket the agent raises by itself', () => {
  it('carries no contact, identity number, record id or known student name', async () => {
    tickets.length = 0;
    const id = '33333333-3333-4333-8333-333333333333';
    // First a read that fails inside the app with an error sentence full of personal data, then a read that names the
    // student (so the book knows her by the time the ticket is written).
    replies.push('{"reads":[{"endpoint":"GET students"}]}', '{"reads":[{"endpoint":"GET students"}]}', '{"say":"done"}');
    faults.push([{ endpoint: 'GET students', ok: false, status: 500, error: `Meera Sharma (${id}) failed: mail meera@x.in or 98765 43210, aadhaar 1234 5678 9012` }]);
    await agentTurn({ sub: 'u', schoolId: 's', role: 'principal' } as never, 'Why is Meera Sharma not in 6-A? Call +91 98111 22233 or mail p@q.in', {} as never);
    expect(tickets).toHaveLength(1);
    const all = JSON.stringify(tickets[0]);
    for (const leak of ['Meera', id, 'meera@x.in', 'p@q.in', '98765', '43210', '98111', '1234 5678', 'ref:']) expect(all).not.toContain(leak);
    expect(tickets[0].body).toContain('answer 500');
    expect(tickets[0].body).toContain('[S1]');
    expect(tickets[0].body).toContain('a record');
  });
});

describe('one way out', () => {
  it('only loop.ts calls the model, and only through sealRequest', () => {
    const calls = readdirSync('src/lib/agent').flatMap((f) => (readFileSync(`src/lib/agent/${f}`, 'utf8').match(/(streamText|generateText|prepareText)\([^\n]*/g) ?? []).map((line) => ({ f, line })));
    expect(calls.map((c) => c.f)).toEqual(['loop.ts']);
    expect(calls[0].line).toContain('sealRequest(system, messages, book)');
  });
});
