'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import { useT } from '@/components/app-shell/LangContext';
import { QUIET_ACTION } from '@/components/app-ui/ModulePage';
import { formatValue } from '@/components/app-ui/format';
import { LEAVE_REASONS } from '@/lib/students/leave-reasons';
import { indiaDate } from '@/lib/time/india';
import type { MessageKey } from '@/lib/i18n';

// A child leaves or comes back (C700): the office's screens for it. Every rule is the server's and the database's.

const PRIMARY = 'min-h-[44px] rounded-md bg-sapphire px-4 text-sm font-semibold text-white disabled:opacity-60';

export const leftDate = (lang: string, iso: string) =>
  new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${iso}T00:00:00+05:30`));

async function send(url: string, body: unknown): Promise<{ ok: boolean; body: Record<string, unknown> }> {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
  return { ok: res?.ok === true, body: ((res ? await res.json().catch(() => null) : null) ?? {}) as Record<string, unknown> };
}

const refusal = (t: (key: MessageKey) => string, body: Record<string, unknown>) =>
  body.reason === 'future' || body.reason === 'before_joined' ? t(`childLeft.err.${body.reason}` as MessageKey) : t('childLeft.failed');

type Gone = { status: 'inactive' | 'transferred'; left_on: string; left_reason: string };

export function MarkLeftButton({ studentId, onDone }: { studentId: string; onDone: (gone: Gone) => void }) {
  const { t } = useT();
  const toast = useToast();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [leftOn, setLeftOn] = useState(() => indiaDate());
  const [reason, setReason] = useState('');
  const [owed, setOwed] = useState(0);
  const [busy, setBusy] = useState(false);

  const show = async () => {
    setOpen(true);
    const res = await fetch(`/api/app/students/left?studentIds=${studentId}`, { cache: 'no-store' }).catch(() => null);
    const body = res?.ok ? await res.json().catch(() => null) : null;
    setOwed(Number(body?.children?.[0]?.owedMinor ?? 0));
  };
  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await send('/api/app/students/left', { studentIds: [studentId], leftOn, reason });
    setBusy(false);
    if (!res.ok) return toast.show(refusal(t, res.body), 'danger');
    setOpen(false);
    onDone({ status: reason === 'another_school' ? 'transferred' : 'inactive', left_on: leftOn, left_reason: reason });
    toast.show(t('childLeft.done'), 'success');
    router.refresh();
  };

  return (
    <>
      <button type="button" data-mark-left onClick={() => void show()} className={QUIET_ACTION}>
        {t('childLeft.mark')}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={t('childLeft.mark')}>
        <form data-mark-left-form onSubmit={save} className="flex flex-col gap-4">
          <Input id="leftOn" label={t('childLeft.day')} type="date" max={indiaDate()} value={leftOn} onChange={(e) => setLeftOn(e.target.value)} required />
          <Select id="leaveReason" label={t('childLeft.reason')} value={reason} onChange={(e) => setReason(e.target.value)} required>
            <option value="">{t('childLeft.reason.choose')}</option>
            {LEAVE_REASONS.map((r) => (
              <option key={r} value={r}>
                {t(`childLeft.reason.${r}` as MessageKey)}
              </option>
            ))}
          </Select>
          {owed > 0 && <p data-mark-left-owes className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t('childLeft.owes', { amount: formatValue(owed, 'inr_paise') })}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className={PRIMARY}>
              {t('childLeft.mark')}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="min-h-[44px] px-4 text-sm text-slate/70">
              {t('childLeft.cancel')}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}

type LeftChild = { student_id: string; class_id: string | null; class_name: string | null; roll_no: string | null; left_on?: string | null; left_reason?: string | null };
type Back = { status: 'active' | 'pending_consent'; class_id: string; class_name: string; roll_no: string | null };

export function LeftPanel({ student, canEdit, onBack }: { student: LeftChild; canEdit: boolean; onBack: (back: Back) => void }) {
  const { t, lang } = useT();
  const toast = useToast();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [classes, setClasses] = useState<{ class_id: string; name: string }[]>([]);
  const [classId, setClassId] = useState(student.class_id ?? '');
  const [rollNo, setRollNo] = useState(student.roll_no ?? '');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const show = async () => {
    setOpen(true);
    setProblem('');
    const res = await fetch('/api/app/classes', { cache: 'no-store' }).catch(() => null);
    const body = res?.ok ? await res.json().catch(() => null) : null;
    const list: { class_id: string; name: string }[] = body?.classes ?? [];
    setClasses(list);
    // A class the school no longer has is not an answer: the office chooses one.
    setClassId((was) => (list.some((c) => c.class_id === was) ? was : ''));
  };
  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setProblem('');
    const res = await send('/api/app/students/back', { studentId: student.student_id, classId, rollNo });
    setBusy(false);
    // A taken roll number names the child who has it; the dialog stays open to choose another.
    if (!res.ok) return setProblem(typeof res.body.error === 'string' && res.body.error !== 'forbidden' ? res.body.error : t('childLeft.failed'));
    setOpen(false);
    onBack({ status: res.body.status as Back['status'], class_id: classId, class_name: classes.find((c) => c.class_id === classId)?.name ?? '', roll_no: rollNo.trim() || null });
    toast.show(t('childLeft.back.done'), 'success');
    router.refresh();
  };

  return (
    <section data-student-left className="flex flex-col gap-3 rounded-lg border border-slate/10 bg-off-white p-4 text-sm text-slate">
      <p className="font-semibold">
        {student.left_on ? t('childLeft.status', { date: leftDate(lang, student.left_on) }) : t('childLeft.status.noDate')}
        {student.left_reason ? ` ${t(`childLeft.reason.${student.left_reason}` as MessageKey)}.` : ''}
      </p>
      {canEdit && (
        <div className="flex flex-wrap gap-2">
          <Link href={`/app/documents-id-cards?tab=issue${student.class_id ? `&classId=${student.class_id}` : ''}`} data-left-tc className={QUIET_ACTION}>
            {t('childLeft.tc')}
          </Link>
          <button type="button" data-bring-back onClick={() => void show()} className={QUIET_ACTION}>
            {t('childLeft.back')}
          </button>
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title={t('childLeft.back')}>
        <form data-bring-back-form onSubmit={save} className="flex flex-col gap-4">
          <Select id="backClass" label={t('childLeft.back.class')} value={classId} onChange={(e) => setClassId(e.target.value)} required>
            {!classes.some((c) => c.class_id === classId) && <option value="">{t('childLeft.back.chooseClass')}</option>}
            {[...classes].sort((a, b) => Number(b.class_id === student.class_id) - Number(a.class_id === student.class_id)).map((c) => (
              <option key={c.class_id} value={c.class_id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Input id="backRoll" label={t('childLeft.back.roll')} value={rollNo} maxLength={20} onChange={(e) => setRollNo(e.target.value)} />
          {problem && <p role="alert" className="text-sm font-semibold text-red-800">{problem}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={busy || !classId || classes.length === 0} className={PRIMARY}>
              {t('childLeft.back')}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="min-h-[44px] px-4 text-sm text-slate/70">
              {t('childLeft.cancel')}
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}

// After a transfer certificate for children still on the roll: one press marks them as left, never by itself.
export function LeaveOffer({ ids, leftOn, onDone }: { ids: string[]; leftOn: string; onDone: () => void }) {
  const { t, tCount, lang } = useT();
  const [done, setDone] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const mark = async () => {
    setBusy(true);
    setProblem('');
    const res = await send('/api/app/students/left', { studentIds: ids, leftOn, reason: 'another_school' });
    setBusy(false);
    if (!res.ok) return setProblem(refusal(t, res.body));
    setDone(Number(res.body.left ?? 0));
    onDone();
  };

  return (
    <div data-leave-offer className="flex flex-col gap-2 rounded-md bg-off-white px-3 py-2">
      {done !== null ? (
        <p role="status" className="font-semibold">{tCount('childLeft.offer.done', done)}</p>
      ) : (
        <>
          <p>
            {tCount('childLeft.offer', ids.length)} {t('childLeft.day')}: {leftDate(lang, leftOn)}.
          </p>
          <button type="button" data-leave-offer-button disabled={busy} onClick={() => void mark()} className={`${PRIMARY} self-start`}>
            {t('childLeft.mark')}
          </button>
          {problem && <p role="alert" className="font-semibold text-red-800">{problem}</p>}
        </>
      )}
    </div>
  );
}
