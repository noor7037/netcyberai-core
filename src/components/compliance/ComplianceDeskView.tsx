'use client';

import { useCallback, useEffect, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { deskView, type DeskView } from '@/lib/compliance/desk-list';
import type { DisclosureItem } from '@/lib/compliance/disclosure';
import type { Form6Advisory } from '@/lib/compliance/form6';
import type { Register } from '@/lib/compliance/qualifications';
import type { Sqaaf } from '@/lib/compliance/sqaaf';
import { ComplianceDeskList } from './ComplianceDeskList';
import { TAP } from './desk-client';
import { DisclosurePanel } from './DisclosurePanel';
import { Form6Panel } from './Form6Panel';
import { QualificationsPanel } from './QualificationsPanel';
import { SqaafPanel } from './SqaafPanel';

// The compliance desk (docs/28 row 10d, C227), for the principal and the school admin: teacher qualifications and TET
// with what ends soon, the mandatory public disclosure data, Form 6 fee data, and SQAAF evidence tagged to CBSE's
// standards. It opens as one list of what is left (C691); a row opens just that thing's own form, and each of the four
// parts opens by its link. What is open is named after "#", so the phone's Back returns to the list.

type Desk = { register: Register; disclosure: DisclosureItem[]; sqaaf: Sqaaf };

export function ComplianceDeskView() {
  const { t, lang } = useT();
  const [data, setData] = useState<Desk | null>(null);
  const [form6, setForm6] = useState<Form6Advisory | null | undefined>(undefined); // undefined: still being read
  const [view, setView] = useState<DeskView>('list');
  const [failed, setFailed] = useState<'failed' | 'notYours' | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch('/api/app/compliance/desk').catch(() => null);
    if (res?.status === 403) return setFailed('notYours');
    const got = res?.ok ? ((await res.json().catch(() => null)) as Desk | null) : null;
    setFailed(got ? null : 'failed');
    if (got) setData(got);
  }, []);
  const loadForm6 = useCallback(async () => {
    const res = await fetch('/api/app/compliance/form6').catch(() => null);
    setForm6(res?.ok ? ((await res.json().catch(() => null)) as Form6Advisory | null) : null);
  }, []);
  useEffect(() => {
    void load();
    void loadForm6();
  }, [load, loadForm6]);
  useEffect(() => {
    const read = () => setView(deskView(window.location.hash));
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  const open = useCallback((next: DeskView) => {
    setNote(null);
    window.location.hash = next === 'list' ? '' : next;
    setView(next);
    window.scrollTo(0, 0);
  }, []);
  // After a save in one thing's own form: back to the list, keeping the words that say it was saved.
  const done = useCallback(() => {
    window.location.hash = '';
    setView('list');
    void loadForm6();
  }, [loadForm6]);
  const say = useCallback((ok: boolean, text: string) => setNote({ ok, text }), []);

  if (failed) return <p role="alert" data-cdk-failed={failed} className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t(failed === 'notYours' ? 'cdk.notYours' : 'cdk.failed')}</p>;
  if (!data || form6 === undefined) return null;
  const teacher = view.startsWith('teacher-') ? view.slice('teacher-'.length) : null;
  // A teacher no longer on the register, or a figure Form 6 does not ask for here, opens the list.
  const shown: DeskView = (teacher && !data.register.staff.some((x) => x.user_id === teacher)) || ((view === 'cpi' || view === 'deadline') && !form6?.jurisdictionApplies) ? 'list' : view;
  return (
    <div lang={lang} data-compliance-desk className="flex flex-col gap-4 text-sm text-slate">
      {note && <p role="status" data-cdk-note={note.ok ? 'ok' : 'refused'} className={`rounded-md px-3 py-2 font-semibold ${note.ok ? 'bg-off-white text-slate' : 'border border-red-800/30 text-red-800'}`}>{note.text}</p>}
      {shown === 'list' ? (
        <ComplianceDeskList input={{ register: data.register, disclosureCount: data.disclosure.length, sqaaf: data.sqaaf.totals, form6 }} open={open} />
      ) : (
        <>
          <button type="button" data-cdk-back className={`${TAP} self-start`} onClick={() => open('list')}>{t('c691.desk.back')}</button>
          {teacher && <QualificationsPanel key={teacher} only={teacher} onDone={done} register={data.register} reload={load} say={say} />}
          {shown === 'qualifications' && <QualificationsPanel register={data.register} reload={load} say={say} />}
          {shown === 'add-disclosure' && <DisclosurePanel addOnly onDone={done} items={data.disclosure} reload={load} say={say} />}
          {shown === 'disclosure' && <DisclosurePanel items={data.disclosure} reload={load} say={say} />}
          {/* The office enters the CPI and the filing deadline here, each with its source and the day read (C232 part B). */}
          {(shown === 'cpi' || shown === 'deadline') && <Form6Panel key={shown} canEnter initial={form6 ?? undefined} only={shown} onDone={(text) => { if (text) say(true, text); done(); }} />}
          {shown === 'form6' && <Form6Panel canEnter onSaved={loadForm6} />}
          {shown === 'sqaaf' && <SqaafPanel sqaaf={data.sqaaf} reload={load} say={say} />}
        </>
      )}
    </div>
  );
}
