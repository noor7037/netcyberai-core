'use client';

import { useEffect, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { Checkbox } from '@/components/ui/Checkbox';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import type { HeadStudent } from '@/lib/fees/head-students';

// Who uses an optional head (C696): choose the class, tick the children, say from which month. Only the ticked
// children are charged; an unticked one is charged up to the month before.
type Props = {
  head: { head_id: string; name: string };
  classes: { class_id: string; name: string }[];
  thisMonth: string;
  classId?: string;
  onClose: () => void;
  onSaved: () => void;
};

export function HeadStudents({ head, classes, thisMonth, classId: startClass = '', onClose, onSaved }: Props) {
  const { t, lang } = useT();
  const toast = useToast();
  const [classId, setClassId] = useState(startClass);
  const [month, setMonth] = useState(thisMonth);
  const [students, setStudents] = useState<HeadStudent[] | null>(null);
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const url = `/api/app/fees/heads/${head.head_id}/students`;

  useEffect(() => {
    setStudents(null);
    setTicked(new Set());
    setSearch('');
    if (!classId) return;
    // A slower answer for an earlier class is dropped.
    let current = true;
    void (async () => {
      const res = await fetch(`${url}?classId=${classId}`).catch(() => null);
      const body = (await res?.json().catch(() => null)) as { students?: HeadStudent[] } | null;
      if (!current) return;
      if (!res?.ok || !body?.students) return toast.show(t('fee.failed'), 'danger');
      setStudents(body.students);
      setTicked(new Set(body.students.filter((s) => s.on).map((s) => s.student_id)));
    })();
    return () => {
      current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId, url]);

  const shown = (students ?? []).filter((s) => s.name.toLowerCase().includes(search.trim().toLowerCase()));
  const allShown = shown.length > 0 && shown.every((s) => ticked.has(s.student_id));
  const tick = (ids: string[], on: boolean) =>
    setTicked((was) => {
      const next = new Set(was);
      for (const id of ids) on ? next.add(id) : next.delete(id);
      return next;
    });
  const monthWord = (m: string) => new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${m}-01T00:00:00Z`));

  async function save() {
    setBusy(true);
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ classId, studentIds: [...ticked], fromMonth: month }) }).catch(() => null);
    const body = (await res?.json().catch(() => null)) as { added?: number; ended?: number; monthRaised?: boolean } | null;
    setBusy(false);
    if (!res?.ok) return toast.show(t('fee.failed'), 'danger');
    const saved = t('fee.use.saved', { added: body?.added ?? 0, ended: body?.ended ?? 0 });
    toast.show(body?.monthRaised ? `${saved} ${t((body.ended ?? 0) > 0 ? 'fee.use.checkAgain' : 'fee.use.raiseAgain', { month: monthWord(month) })}` : saved, 'success');
    onSaved();
    onClose();
  }

  return (
    <Modal open onClose={onClose} title={t('fee.use.title', { head: head.name })}>
      <div lang={lang} data-head-students className="flex flex-col gap-3">
        <Select id="use-class" label={t('fee.class')} value={classId} onChange={(e) => setClassId(e.target.value)}>
          <option value="">{t('fee.class.choose')}</option>
          {classes.map((c) => (
            <option key={c.class_id} value={c.class_id}>
              {c.name}
            </option>
          ))}
        </Select>
        {students !== null && (
          <>
            <Input id="use-search" type="search" label={t('fee.use.search')} value={search} onChange={(e) => setSearch(e.target.value)} autoComplete="off" />
            {shown.length === 0 ? (
              <p className="text-sm text-slate/70">{t('fee.use.none')}</p>
            ) : (
              <>
                <div className="border-b border-slate/10">
                  <Checkbox id="use-all" label={<span className="font-semibold">{t('fee.use.all')}</span>} checked={allShown} onChange={() => tick(shown.map((s) => s.student_id), !allShown)} />
                </div>
                <ul className="max-h-64 overflow-y-auto">
                  {shown.map((s) => (
                    <li key={s.student_id} data-use-row>
                      <Checkbox id={`use-${s.student_id}`} label={s.name} description={s.on && s.from_month ? t('fee.use.since', { month: monthWord(s.from_month) }) : undefined} checked={ticked.has(s.student_id)} onChange={(e) => tick([s.student_id], e.target.checked)} />
                    </li>
                  ))}
                </ul>
              </>
            )}
            <Input id="use-from" type="month" label={t('fee.use.from')} value={month} onChange={(e) => setMonth(e.target.value)} />
            <button type="button" data-use-save disabled={busy || !month} className="min-h-[44px] rounded-md bg-sapphire px-5 text-sm font-semibold text-white disabled:opacity-60" onClick={() => void save()}>
              {t('fee.use.save')}
            </button>
          </>
        )}
      </div>
    </Modal>
  );
}
