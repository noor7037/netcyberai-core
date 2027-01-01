'use client';

import { useEffect, useMemo, useState } from 'react';
import { Icon } from '@/components/visual/Icons';
import { CERT_SCHOOL_EXAMPLE } from '@/demo-fixture/certificate-examples';
import { FEE_REMINDER_EXAMPLE } from '@/demo-fixture/school-documents-example';
import { MONTH_NAMES } from '@/lib/certificates/words';
import { momentOf, reminderHref, reminderText, remindersCsv, remindersFrom, type Moment, type Reminder, type ReminderLang } from '@/lib/free-tools/fee-reminder';
import { readStudentList } from '@/lib/free-tools/list/columns';
import { hasProfile } from '@/lib/free-tools/school-profile';
import { waNumber } from '@/lib/free-tools/whatsapp-draft';
import { downloadBlob } from '@/lib/pdf/browser';
import { indiaDate } from '@/lib/time/india';
import { Choices, FieldInput } from './CertificateFields';
import { ListInput } from './ListInput';
import { btnQuiet, btnSolid } from './ReportActions';
import { SchoolProfilePanel } from './SchoolProfilePanel';
import { ExampleNote, MoreDetails, ToolFrame, panelCls } from './ToolFrame';
import { useSchoolProfile } from './useSchoolProfile';

const EXAMPLE: Reminder = { ...FEE_REMINDER_EXAMPLE, phone: '' };
const WHEN: Record<Moment, string> = { before: 'Before the date', today: 'On the day', after: 'After the date' };
const SHOW = 50;
const inAWeek = (t: string) => new Date(Date.parse(`${t}T00:00:00Z`) + 7 * 86400000).toISOString().slice(0, 10);

// A kind fee reminder in Hindi and English, for one family or from a pasted list. The words are written here; the
// school's own phone sends them.
export function FeeReminderTool() {
  const { profile } = useSchoolProfile();
  const [mode, setMode] = useState('one');
  const [lang, setLang] = useState<ReminderLang>('both');
  const [one, setOne] = useState<Reminder>(EXAMPLE);
  const [touched, setTouched] = useState(false);
  const [due, setDue] = useState(FEE_REMINDER_EXAMPLE.due);
  const [about, setAbout] = useState(FEE_REMINDER_EXAMPLE.about);
  const [today, setToday] = useState('2027-01-02');
  const [upi, setUpi] = useState('');
  const [table, setTable] = useState<string[][] | null>(null);
  const [at, setAt] = useState(0);
  const [opened, setOpened] = useState<ReadonlySet<number>>(new Set());
  const [note, setNote] = useState('');
  useEffect(() => {
    const t = indiaDate();
    setToday(t);
    setDue(inAWeek(t));
    setAbout(MONTH_NAMES[Number(inAWeek(t).slice(5, 7)) - 1]);
  }, []);

  const list = useMemo(() => (table ? readStudentList(table) : null), [table]);
  const rows = useMemo(() => (list ? remindersFrom(list, { due, about }) : []), [list, due, about]);
  const good = rows.filter((r) => !r.problem || r.problem === 'No mobile number');
  const bad = rows.filter((r) => !good.includes(r));
  useEffect(() => {
    setAt(0);
    setOpened(new Set());
  }, [table]);

  const many = mode === 'many' && good.length > 0;
  const example = many ? false : mode === 'many' || !touched;
  const r: Reminder = many ? good[Math.min(at, good.length - 1)].r : mode === 'many' ? { ...EXAMPLE, due, about } : { ...one, due, about };
  const own = hasProfile(profile);
  const school = { name: own ? profile.schoolName : example ? CERT_SCHOOL_EXAMPLE.schoolName : '', nameHi: own ? profile.schoolNameHi : '', phone: own ? profile.phone : example ? CERT_SCHOOL_EXAMPLE.phone : '', upi };
  const textOf = (x: Reminder) => reminderText(x, school, lang, momentOf(x.due, today));
  const text = textOf(r);

  const set = (id: 'student' | 'className' | 'amount' | 'phone') => (v: string) => {
    // The first letter typed replaces the example: no name or amount of its is left behind.
    setOne((o) => ({ ...(touched ? o : { student: '', className: '', amount: '', due: '', about: '', phone: '' }), [id]: v }));
    setTouched(true);
  };
  async function copy(t: string) {
    try {
      await navigator.clipboard.writeText(t);
      setNote('Copied. Paste it into WhatsApp or SMS.');
    } catch {
      setNote('This browser did not allow copying. Select the message and copy it.');
    }
  }
  function open(i: number) {
    setAt(i);
    setOpened((s) => new Set(s).add(i));
  }

  const link = (
    <a href={reminderHref(r.phone, text)} target="_blank" rel="noopener noreferrer" className={`${btnSolid} min-h-[48px] px-5 text-base`} onClick={() => many && open(at)}>
      <Icon name="chat" className="h-5 w-5" /> Open in WhatsApp
    </a>
  );

  return (
    <ToolFrame
      previewLabel="The message"
      primary={link}
      preview={
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden lg:block">{link}</span>
            <button type="button" className={btnQuiet} onClick={() => void copy(text)}>
              Copy the message
            </button>
          </div>
          <p role="status" className="text-sm font-semibold text-slate empty:hidden">
            {note}
          </p>
          {example && <ExampleNote>An example family. Type yours and the words change.</ExampleNote>}
          <div className="rounded-2xl border border-slate/10 bg-sapphire/5 p-4 sm:p-6">
            <p className="mb-2 text-sm font-semibold text-slate">{r.phone && waNumber(r.phone) ? `To ${r.phone}` : 'Pick the parent in WhatsApp when it opens'}</p>
            <div className="max-w-xl whitespace-pre-line rounded-2xl rounded-tl-sm border border-slate/10 bg-white p-4 text-base leading-relaxed text-slate shadow-sm" lang={lang === 'en' ? 'en-IN' : 'hi-IN'}>
              {text}
            </div>
          </div>
          {many && (
            <section aria-label="Every family" className="flex flex-col gap-2 rounded-2xl border border-slate/10 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate">{good.length} families</h2>
                <button type="button" className={btnQuiet} onClick={() => downloadBlob(new Blob(['\uFEFF' + remindersCsv(good.map((x) => x.r), textOf)], { type: 'text/csv;charset=utf-8' }), 'fee-reminders.csv')}>
                  Save all as a sheet
                </button>
              </div>
              <p className="text-sm text-slate/80">Open each one in WhatsApp and press send there. Opened ones are marked, so you can stop and come back while this tab is open.</p>
              <ul className="flex flex-col divide-y divide-slate/10">
                {good.slice(0, SHOW).map(({ r: x, problem }, i) => (
                  <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                    <button type="button" aria-pressed={i === at} className="min-h-[44px] min-w-0 flex-1 rounded-md text-left text-sm text-slate focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal" onClick={() => setAt(i)}>
                      <b className={`block truncate ${i === at ? 'text-royal-deep' : ''}`}>{x.student}</b>
                      <span className="block text-slate/80">{[x.className, `₹${x.amount.replace(/^(₹|rs\.?)\s*/i, '')}`, problem && 'no mobile number'].filter(Boolean).join(', ')}</span>
                    </button>
                    {opened.has(i) && (
                      <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-text">
                        <Icon name="check" className="h-4 w-4" /> Opened
                      </span>
                    )}
                    <a href={reminderHref(x.phone, textOf(x))} target="_blank" rel="noopener noreferrer" aria-label={`Open the message for ${x.student} in WhatsApp`} className={btnQuiet} onClick={() => open(i)}>
                      WhatsApp
                    </a>
                  </li>
                ))}
              </ul>
              {good.length > SHOW && <p className="text-sm text-slate">The first {SHOW} are shown. The sheet has all {good.length}.</p>}
            </section>
          )}
        </div>
      }
    >
      <SchoolProfilePanel />
      <div className={panelCls}>
        <Choices legend="Write to" name="mode" options={['one', 'many']} labels={{ one: 'One family', many: 'A list' }} value={mode} onChange={setMode} />
        {mode === 'one' ? (
          <>
            <FieldInput f={{ id: 'student', label: 'Student’s name', kind: 'text', max: 60 }} idPrefix="fr" value={touched ? one.student : ''} hint={EXAMPLE.student} onChange={set('student')} />
            <div className="grid grid-cols-2 gap-4">
              <FieldInput f={{ id: 'cls', label: 'Class', kind: 'text', max: 20 }} idPrefix="fr" value={touched ? one.className : ''} hint={EXAMPLE.className} onChange={set('className')} />
              <FieldInput f={{ id: 'amount', label: 'Amount, in ₹', kind: 'number', max: 12 }} idPrefix="fr" value={touched ? one.amount : ''} hint={EXAMPLE.amount} onChange={set('amount')} />
            </div>
          </>
        ) : (
          <>
            <ListInput
              label="Paste the list of fees due from Excel"
              hint="With its headings: name, class, amount due and mobile number. A due date column is used when there is one."
              example={'Name\tClass\tAmount due\tMobile\nDiya Nair\t5 A\t4500\t90000 00002'}
              onTable={setTable}
            />
            {list && !good.length && (
              <p role="alert" className="text-sm font-semibold text-red-800">
                No family with a name and an amount was found. The list needs a column for each.
              </p>
            )}
            {bad.length > 0 && good.length > 0 && (
              <p role="status" className="text-sm text-slate">
                Left out: {bad.slice(0, 5).map((b) => `${b.r.student || 'a row'} (${b.problem.toLowerCase()})`).join(', ')}
                {bad.length > 5 && ` and ${bad.length - 5} more`}.
              </p>
            )}
          </>
        )}
        <FieldInput f={{ id: 'due', label: 'Due date', kind: 'date' }} idPrefix="fr" value={due} onChange={setDue} />
        <p className="-mt-3 text-sm text-slate/80">The words follow the date. Now: {WHEN[momentOf(r.due, today)].toLowerCase()}.</p>
        <Choices legend="Language" name="lang" options={['both', 'hi', 'en']} labels={{ both: 'Hindi and English', hi: 'Hindi', en: 'English' }} value={lang} onChange={(l) => setLang(l as ReminderLang)} />
        <MoreDetails count={mode === 'one' ? 3 : 2}>
          <FieldInput f={{ id: 'about', label: 'Which fee', kind: 'text', max: 40, help: 'A month, a term or a name, like April or Transport. Blank says school fee.' }} idPrefix="fr" value={about} onChange={setAbout} />
          <FieldInput f={{ id: 'upi', label: 'School’s UPI ID', kind: 'text', max: 60, help: 'Only if parents may pay by UPI.' }} idPrefix="fr" value={upi} onChange={setUpi} />
          {mode === 'one' && <FieldInput f={{ id: 'phone', label: 'Parent’s mobile number', kind: 'text', max: 16 }} idPrefix="fr" value={touched ? one.phone : ''} onChange={set('phone')} />}
        </MoreDetails>
      </div>
      <p className="flex items-start gap-2 text-sm text-slate/70">
        <Icon name="lock" className="mt-0.5 h-4 w-4 shrink-0" /> The list stays in this tab and we send nothing. When you open WhatsApp, the message goes to WhatsApp on your own phone or computer, and you press send.
      </p>
    </ToolFrame>
  );
}
