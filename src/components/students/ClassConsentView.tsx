'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition, type ReactNode } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { ModulePage, PRIMARY_ACTION } from '@/components/app-ui/ModulePage';
import { Checkbox } from '@/components/ui/Checkbox';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import { Icon } from '@/components/visual/Icons';
import type { ConsentChild, ConsentClass, SaveResult } from '@/lib/consent/class-consent';
import { explainError } from '@/lib/errors/catalogue';

// Consent for a class (C687): one line for each child, ticked when their signed form is in the person's hand, and one
// Save. The children still waiting come first. There is no "tick everyone": each tick says a parent signed.
type Tick = { school: boolean; daily: boolean };
// What a tick was made over: the "no" its line showed at that moment.
type Held = Tick & { sawNo: Tick };
const NONE: Held = { school: false, daily: false, sawNo: { school: false, daily: false } };
const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal';
const LINK = `inline-flex min-h-[44px] items-center self-start text-sm font-semibold text-sapphire underline ${FOCUS}`;

export function ClassConsentView({ classes, classId, noClass, daily, list, forms }: { classes: ConsentClass[]; classId: string | null; noClass: number; daily: boolean; list: ConsentChild[]; forms: ReactNode }) {
  const { t, tCount, lang } = useT();
  const toast = useToast();
  const router = useRouter();
  const [reading, startReading] = useTransition();
  const [ticks, setTicks] = useState<Record<string, Held>>({});
  const [signer, setSigner] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState('');
  const busy = saving || reading;

  const waiting = list.filter((c) => c.school !== 'yes');
  const done = list.filter((c) => c.school === 'yes');
  // What is ticked and not on record yet: a child saved meanwhile (the answer was lost, or a colleague did it) drops out.
  const ticked = (c: ConsentChild): Tick => {
    const tick = ticks[c.studentId] ?? NONE;
    // A "no" that came after the tick takes the tick off: it is decided again, with the "no" in view.
    const stands = (said: ConsentChild['school'], sawNo: boolean) => said === 'not_asked' || (said === 'no' && sawNo);
    const school = tick.school && stands(c.school, tick.sawNo.school);
    // The daily update is asked on the signed form, so it never stands without one.
    return { school, daily: tick.daily && stands(c.daily, tick.sawNo.daily) && (school || c.school === 'yes') };
  };
  // Who signed: the only guardian, or the one picked. With two, nobody is assumed.
  const signerOf = (c: ConsentChild) => (c.parents.length === 1 ? c.parents[0].parentId : c.parents.find((p) => p.parentId === signer[c.studentId])?.parentId);
  const chosen = list.filter((c) => c.parents.length > 0 && (ticked(c).school || ticked(c).daily));
  const nextClass = classes.find((c) => c.waiting > 0 && c.classId !== classId);
  const nameOf = (id: string) => list.find((c) => c.studentId === id)?.name ?? '';
  // Another class starts with nothing ticked, so what is ticked here is saved first.
  const open = (id: string) => {
    if (chosen.length > 0) setProblem(t('cc.saveFirst'));
    else startReading(() => router.push(`/app/students/consent?class=${id}`));
  };

  async function save() {
    if (!classId) return;
    setProblem('');
    if (chosen.length === 0) {
      setProblem(t('cc.nothing'));
      return;
    }
    const unsigned = chosen.filter((c) => !signerOf(c));
    if (unsigned.length > 0) {
      setProblem(t('cc.whoSigned', { names: unsigned.map((c) => c.name).join(', ') }));
      return;
    }
    setSaving(true);
    const children = chosen.map((c) => {
      return { studentId: c.studentId, parentId: signerOf(c), ...ticked(c), afterNo: (ticks[c.studentId] ?? NONE).sawNo };
    });
    const res = await fetch(`/api/app/classes/${classId}/consent`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ children }) }).catch(() => null);
    const body = await res?.json().catch(() => null);
    setSaving(false);
    if (res && !res.ok) {
      setProblem(explainError(body, t('cc.failed'), lang, res.status));
      return;
    }
    // Read again, also when only the answer was lost: saving the same children twice changes nothing.
    startReading(() => router.refresh());
    if (!res || !body) {
      setProblem(t('cc.noAnswer'));
      return;
    }
    const { saved, saidNo, notSaved } = body as SaveResult;
    setTicks((all) => Object.fromEntries(Object.entries(all).filter(([id]) => !saved.includes(id) && !saidNo.includes(id))));
    if (saved.length > 0) toast.show(tCount('cc.saved', saved.length), 'success');
    const said = [saidNo.length > 0 ? t('cc.saidNoNow', { names: saidNo.map(nameOf).join(', ') }) : '', notSaved.length > 0 ? t('cc.notSaved', { names: notSaved.map(nameOf).join(', ') }) : ''];
    setProblem(said.filter(Boolean).join(' '));
  }

  const row = (c: ConsentChild) => (
    <ChildLine
      key={c.studentId}
      child={c}
      tick={ticked(c)}
      signer={signerOf(c)}
      daily={daily}
      busy={busy}
      onTick={(change) => {
        setProblem('');
        setTicks((all) => ({ ...all, [c.studentId]: { ...ticked(c), ...change, sawNo: { school: c.school === 'no', daily: c.daily === 'no' } } }));
      }}
      onSigner={(parentId) => {
        setProblem('');
        setSigner((all) => ({ ...all, [c.studentId]: parentId }));
      }}
    />
  );

  return (
    <ModulePage
      moduleId="students"
      help="class-consent"
      tour="class-consent"
      title={t('cc.title')}
      purpose={t('cc.purpose')}
      hideHeaderInPrint
      crumbs={[{ label: t('cc.title') }]}
      primary={
        waiting.some((c) => c.school === 'not_asked') ? (
          <button type="button" onClick={() => window.print()} className={`${PRIMARY_ACTION} print:hidden`} data-consent-print>
            {t('cc.print')}
          </button>
        ) : undefined
      }
    >
      <div lang={lang} data-class-consent aria-busy={busy} className="flex max-w-4xl flex-col gap-4 print:hidden">
        {classes.length === 0 ? (
          <p className="text-base text-slate">{t('cc.noClasses')}</p>
        ) : (
          <div className="max-w-xs">
            <Select id="cc-class" label={t('cc.class')} value={classId ?? ''} disabled={busy} onChange={(e) => open(e.target.value)}>
              {classes.map((c) => (
                <option key={c.classId} value={c.classId}>
                  {c.waiting > 0 ? t('cc.class.waiting', { name: c.name, count: c.waiting }) : c.name}
                </option>
              ))}
            </Select>
          </div>
        )}
        {noClass > 0 && (
          <Link href="/app/admissions/waiting" className={LINK}>
            {tCount('cc.noClass', noClass)}
          </Link>
        )}

        {classId && list.length === 0 && <p className="text-base text-slate">{t('cc.empty')}</p>}

        {waiting.length > 0 && (
          <section aria-labelledby="cc-waiting" className="flex flex-col gap-2">
            <h2 id="cc-waiting" className="text-lg font-extrabold text-slate">
              {tCount('cc.waiting', waiting.length)}
            </h2>
            <p className="text-sm text-slate">{t('cc.how')}</p>
            <ul className="flex flex-col gap-2">{waiting.map(row)}</ul>
          </section>
        )}
        {list.length > 0 && waiting.length === 0 && (
          <p data-consent-all className="flex items-center gap-2 text-base font-semibold text-slate">
            <Icon name="check" className="h-5 w-5 text-emerald-text" aria-hidden="true" />
            {t('cc.all')}
          </p>
        )}
        {done.length > 0 && (
          <details data-consent-done open={waiting.length === 0 && daily && done.some((c) => c.daily !== 'yes')} className="rounded-2xl border border-slate/10 bg-white px-4 py-1">
            <summary className={`flex min-h-[44px] cursor-pointer items-center text-sm font-semibold text-sapphire ${FOCUS}`}>{tCount('cc.done', done.length)}</summary>
            <ul className="flex flex-col gap-2 pb-3 pt-1">{done.map(row)}</ul>
          </details>
        )}

        {problem && (
          <p role="alert" data-consent-problem className="rounded-md border border-red-800/30 bg-white px-3 py-2 text-sm font-semibold text-red-800">
            {problem}
          </p>
        )}
        {(waiting.some((c) => c.parents.length > 0) || chosen.length > 0) && (
          <button type="button" data-consent-save disabled={busy} onClick={() => void save()} className={`min-h-[48px] w-full rounded-md bg-sapphire px-6 text-base font-semibold text-white disabled:opacity-60 sm:w-auto sm:self-start ${FOCUS}`}>
            {chosen.length > 0 ? tCount('cc.save', chosen.length) : t('cc.saveNone')}
          </button>
        )}
        {waiting.length === 0 && nextClass && (
          <button type="button" data-consent-next disabled={busy} onClick={() => open(nextClass.classId)} className={`min-h-[48px] self-start rounded-md border border-sapphire bg-white px-5 text-base font-semibold text-sapphire ${FOCUS}`}>
            {t('cc.next', { name: nextClass.name })}
          </button>
        )}
      </div>
      {forms}
    </ModulePage>
  );
}

// One child: who can have signed, an earlier "no", and the two ticks, or what is on record already.
function ChildLine({ child: c, tick, signer, daily, busy, onTick, onSigner }: { child: ConsentChild; tick: Tick; signer: string | undefined; daily: boolean; busy: boolean; onTick: (change: Partial<Tick>) => void; onSigner: (parentId: string) => void }) {
  const { t, lang } = useT();
  const dayWords = (iso: string) => new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${iso}T00:00:00Z`));
  const can = c.parents.length > 0;
  const any = tick.school || tick.daily;
  return (
    <li data-consent-child={c.studentId} data-school={c.school} data-daily={c.daily} className={`flex flex-col gap-1 rounded-xl border bg-white px-4 py-3 ${any ? 'border-sapphire' : 'border-slate/10'} sm:flex-row sm:items-center sm:justify-between sm:gap-4`}>
      <div className="min-w-0 sm:flex-1">
        <p className="text-base font-bold text-slate">
          {c.name}
          {c.rollNo && <span className="text-sm font-normal text-slate/70"> {t('cc.roll', { no: c.rollNo })}</span>}
        </p>
        {c.parents.length > 1 && any ? (
          <div className="max-w-xs py-1">
            <Select id={`cc-signer-${c.studentId}`} label={t('cc.signedBy')} value={signer ?? ''} disabled={busy} onChange={(e) => onSigner(e.target.value)}>
              <option value="">{t('cc.chooseSigner')}</option>
              {c.parents.map((p) => (
                <option key={p.parentId} value={p.parentId}>
                  {p.name}
                </option>
              ))}
            </Select>
          </div>
        ) : (
          can && <p className="text-sm text-slate/70">{t('cc.parent', { name: c.parents.map((p) => p.name).join(', ') })}</p>
        )}
        {c.noOn && (c.school === 'no' || daily) && <p className="text-sm font-semibold text-red-800">{t(c.school === 'no' ? 'cc.no.school' : 'cc.no.daily', { date: dayWords(c.noOn) })}</p>}
        {!can && (
          <p className="text-sm text-slate">
            {t(c.closed ? 'cc.closed' : 'cc.noParent')}{' '}
            <Link href={`/app/students/${c.studentId}`} className={`inline-flex min-h-[44px] items-center font-semibold text-sapphire underline ${FOCUS}`}>
              {t(c.closed ? 'cc.openChild' : 'cc.addParent')}
            </Link>
          </p>
        )}
      </div>
      {(can || c.school === 'yes') && (
        <div className="flex flex-wrap gap-x-6 sm:flex-nowrap">
          {c.school === 'yes' ? <Recorded words={t('cc.recorded')} /> : <Checkbox id={`cc-school-${c.studentId}`} label={t('cc.signed')} checked={tick.school} disabled={busy} onChange={(e) => onTick({ school: e.target.checked })} />}
          {daily && (c.daily === 'yes' ? <Recorded words={t('cc.daily')} /> : can && <Checkbox id={`cc-daily-${c.studentId}`} label={t('cc.daily')} checked={tick.daily} disabled={busy || !(tick.school || c.school === 'yes')} onChange={(e) => onTick({ daily: e.target.checked })} />)}
        </div>
      )}
    </li>
  );
}

function Recorded({ words }: { words: string }) {
  return (
    <span className="inline-flex min-h-[44px] items-center gap-2 text-base text-slate">
      <Icon name="check" className="h-5 w-5 shrink-0 text-emerald-text" aria-hidden="true" />
      {words}
    </span>
  );
}
