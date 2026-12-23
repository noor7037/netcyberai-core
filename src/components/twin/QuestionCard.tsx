'use client';

import { useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import type { MessageKey } from '@/lib/i18n';
import type { TwinKind } from '@/lib/twin/rules';

// One of the three questions, in plain words, with its small form (C571). The form sends exactly the fields the
// route reads; the answer is shown by the parent. Nothing typed is lost when an answer fails.

export type TwinOptions = { heads: { id: string; name: string }[]; classes: { id: string; name: string }[]; subjects: { id: string; name: string }[] };

const FIELD = 'min-h-[44px] w-full rounded-md border border-slate/30 bg-white px-3 text-base text-slate focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal';
const LABEL = 'flex min-w-0 flex-col gap-1 text-sm font-semibold text-slate';
const PRIMARY = 'inline-flex min-h-[44px] items-center justify-center rounded-md bg-sapphire px-5 text-sm font-semibold text-white disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal';

export function QuestionCard({ kind, options, busy, onAsk }: { kind: TwinKind; options: TwinOptions; busy: boolean; onAsk: (body: Record<string, unknown>) => void }) {
  const { t } = useT();
  const [percent, setPercent] = useState('5');
  const [head, setHead] = useState('');
  const [cls, setCls] = useState('');
  const [own, setOwn] = useState('');
  const [teachers, setTeachers] = useState('1');
  const [subject, setSubject] = useState('');
  const [target, setTarget] = useState('90');
  const title = t(`twin.q.${kind}.title` as MessageKey);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (kind === 'fee_change') onAsk({ kind, percent, headId: head, classId: cls, ownLeavingPercent: own });
    else if (kind === 'hiring') onAsk({ kind, teachers, subjectId: subject });
    else onAsk({ kind, targetPercent: target });
  };

  return (
    <form data-twin-card={kind} onSubmit={submit} className="flex min-w-0 flex-col gap-3 rounded-xl border border-slate/10 bg-white p-4">
      <div className="min-w-0">
        <h2 className="text-base font-extrabold text-slate">{title}</h2>
        <p className="text-sm text-slate">{t(`twin.q.${kind}.text` as MessageKey)}</p>
      </div>
      {kind === 'fee_change' && (
        <>
          <label className={LABEL}>
            {t('twin.f.percent')}
            <input className={FIELD} type="number" inputMode="decimal" step="any" min={-50} max={100} required value={percent} onChange={(e) => setPercent(e.target.value)} />
          </label>
          <label className={LABEL}>
            {t('twin.f.head')}
            <select className={FIELD} value={head} onChange={(e) => setHead(e.target.value)}>
              <option value="">{t('twin.f.all')}</option>
              {options.heads.map((h) => (
                <option key={h.id} value={h.id}>{h.name}</option>
              ))}
            </select>
          </label>
          <label className={LABEL}>
            {t('twin.f.class')}
            <select className={FIELD} value={cls} onChange={(e) => setCls(e.target.value)}>
              <option value="">{t('twin.f.all')}</option>
              {options.classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <label className={LABEL}>
            {t('twin.f.own')}
            <input className={FIELD} type="number" inputMode="decimal" step="any" min={0} max={100} value={own} onChange={(e) => setOwn(e.target.value)} />
            <span className="font-normal text-slate/70">{t('twin.f.own.help')}</span>
          </label>
        </>
      )}
      {kind === 'hiring' && (
        <>
          <label className={LABEL}>
            {t('twin.f.teachers')}
            <input className={FIELD} type="number" inputMode="numeric" step={1} min={1} max={50} required value={teachers} onChange={(e) => setTeachers(e.target.value)} />
          </label>
          <label className={LABEL}>
            {t('twin.f.subject')}
            <select className={FIELD} value={subject} onChange={(e) => setSubject(e.target.value)}>
              <option value="">{t('twin.f.all')}</option>
              {options.subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </label>
        </>
      )}
      {kind === 'attendance_target' && (
        <label className={LABEL}>
          {t('twin.f.target')}
          <input className={FIELD} type="number" inputMode="decimal" step="any" min={1} max={100} required value={target} onChange={(e) => setTarget(e.target.value)} />
        </label>
      )}
      <div>
        <button type="submit" disabled={busy} className={PRIMARY}>
          {busy ? t('twin.asking') : t('twin.ask')}
        </button>
      </div>
    </form>
  );
}
