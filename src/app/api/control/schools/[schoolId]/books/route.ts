import { NextRequest, NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/auth/require-super-admin';
import { asLiveStaff } from '@/lib/control/billing-route';
import { adoptBook, applyBookToSyllabus, readAdoptions, refLessonTitles, removeAdoption, schoolBookChoices } from '@/lib/academics/school-books';
import { isUuid } from '@/lib/frameworks/custom-fields';

// A school's own books, from Control's school page → Academics (C561). NetCyberAI staff only; the school is the one in
// the address.
//   GET     the books the school reads per class level and subject, and the school books on offer
//   POST    { bookId, syllabus?: true }  adopt the book for its class and subject (audited); with syllabus, also write
//           its lessons into the syllabus map of every class of that level that has none for the subject
//   DELETE  ?classLevel=3&subject=english  stop using a book (the syllabus map is the school's and stays)
export const dynamic = 'force-dynamic';

const ACTOR_ROLE = 'super_admin' as const;

async function schoolExists(db: { query: (s: string, p: unknown[]) => Promise<{ rows: unknown[] }> }, schoolId: string): Promise<boolean> {
  return (await db.query(`select 1 from schools where school_id = $1`, [schoolId])).rows.length > 0;
}

export async function GET(req: NextRequest, { params }: { params: { schoolId: string } }) {
  const guard = await requireSuperAdmin(req);
  if ('error' in guard) return guard.error;
  if (!isUuid(params.schoolId)) return NextResponse.json({ error: 'not found' }, { status: 404 });
  const run = await asLiveStaff(guard.claims, async (db) => {
    if (!(await schoolExists(db, params.schoolId))) return null;
    const adoptions = await readAdoptions(db, params.schoolId);
    const keys = (await db.query(`select count(*)::int as n from content.book_refs where book_id = any ($1::text[])`, [adoptions.map((a) => a.bookId)])).rows[0]?.n ?? 0;
    return { adoptions, choices: schoolBookChoices(), answerKeys: Number(keys) };
  });
  if ('refused' in run) return run.refused;
  if (!run.value) return NextResponse.json({ error: 'not found' }, { status: 404 });
  return NextResponse.json(run.value, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(req: NextRequest, { params }: { params: { schoolId: string } }) {
  const guard = await requireSuperAdmin(req);
  if ('error' in guard) return guard.error;
  const b = await req.json().catch(() => null);
  const bookId = typeof b?.bookId === 'string' && /^[a-z]{2,8}\.[a-z0-9]{2,16}$/.test(b.bookId) ? (b.bookId as string) : null;
  if (!isUuid(params.schoolId) || !bookId) return NextResponse.json({ error: 'not sent properly' }, { status: 400 });
  const actor = { schoolId: params.schoolId, userId: guard.claims.sub, role: ACTOR_ROLE };
  const run = await asLiveStaff(guard.claims, async (db) => {
    if (!(await schoolExists(db, params.schoolId))) return { status: 404 as const };
    const adopted = await adoptBook(db, actor, bookId);
    if (!adopted.ok) return { status: 400 as const, code: adopted.reason };
    const syllabus = b?.syllabus === true ? await applyBookToSyllabus(db, actor, bookId, await refLessonTitles(db, bookId)) : null;
    return { status: 200 as const, syllabus };
  });
  if ('refused' in run) return run.refused;
  const r = run.value;
  if (r.status === 404) return NextResponse.json({ error: 'not found' }, { status: 404 });
  if (r.status === 400) return NextResponse.json({ error: 'the book was not adopted', code: r.code }, { status: 400 });
  return NextResponse.json({ ok: true, syllabus: r.syllabus });
}

export async function DELETE(req: NextRequest, { params }: { params: { schoolId: string } }) {
  const guard = await requireSuperAdmin(req);
  if ('error' in guard) return guard.error;
  const level = Number(req.nextUrl.searchParams.get('classLevel'));
  const subject = req.nextUrl.searchParams.get('subject') ?? '';
  if (!isUuid(params.schoolId) || !Number.isInteger(level) || level < -2 || level > 12 || !/^[a-z_]{2,30}$/.test(subject)) return NextResponse.json({ error: 'not sent properly' }, { status: 400 });
  const run = await asLiveStaff(guard.claims, (db) => removeAdoption(db, { schoolId: params.schoolId, userId: guard.claims.sub, role: ACTOR_ROLE }, level, subject));
  if ('refused' in run) return run.refused;
  return run.value ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'not found' }, { status: 404 });
}
