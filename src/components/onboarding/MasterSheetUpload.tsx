'use client';

import { useState } from 'react';
import { useWords } from '@/components/app-shell/Words';
import type { MessageKey } from '@/lib/i18n';

// Upload master sheet (Decision Log C568): the founder's in Control → Provision a school, and a school's own in Setup.
// Download the template, fill it (or one CSV a tab from Google Sheets), then "Check": the whole sheet is made and undone,
// so the counts and every problem (tab, row, column) show first; "Apply" makes it. What uploading again does is said
// on the screen, always. The words are the message files' (msheet.*); tab, column and class names are the sheet's own.

type Scope = 'control' | 'school';
type Tab = 'school' | 'classes' | 'subjects' | 'teachers' | 'students';
const TABS: Tab[] = ['school', 'classes', 'subjects', 'teachers', 'students'];
type Problem = { tab: Tab | null; row?: number; column?: string; code: string; options?: string[]; detail?: string; file?: string };
type Counts = Record<Tab, number>;
type Invite = { role: string; status: 'queued' | 'already_invited' };
type Result = {
  schoolName: string;
  newSchool: boolean;
  plan: { name: string } | null;
  session: { label: string };
  classes: { created: number; alreadyThere: number };
  subjects: { created: number; alreadyThere: number };
  syllabus: { units: number; skipped?: boolean };
  invitations: Invite[];
  students: { imported: number; onRecord: number; alreadyImported: boolean };
  guardians: { created: number };
};
type Answer =
  | { kind: 'idle' }
  | { kind: 'busy'; dryRun: boolean }
  | { kind: 'problems'; problems: Problem[]; counts: Counts | null }
  | { kind: 'exists'; schoolId: string; schoolName: string }
  | { kind: 'error' }
  | { kind: 'result'; dryRun: boolean; result: Result; counts: Counts; renamedFrom: string | null };

const CARD = 'rounded-2xl border border-slate/10 bg-white p-4 shadow-sm md:p-6';
const BUTTON = 'inline-flex min-h-[44px] items-center justify-center rounded-xl px-5 text-sm font-semibold motion-safe:transition motion-safe:duration-150 motion-safe:active:scale-95 disabled:cursor-not-allowed disabled:opacity-60';
const PRIMARY = `${BUTTON} bg-sapphire text-off-white`;
const QUIET = `${BUTTON} border border-slate/20 bg-white text-slate hover:border-sapphire`;

const ENDPOINT: Record<Scope, string> = { control: '/api/control/onboarding/master-sheet', school: '/api/app/setup/master-sheet' };

export function MasterSheetUpload({ scope }: { scope: Scope }) {
  const { t, has } = useWords();
  const [files, setFiles] = useState<File[]>([]);
  const [answer, setAnswer] = useState<Answer>({ kind: 'idle' });
  const [existingSchoolId, setExistingSchoolId] = useState<string | null>(null);
  // "Apply" only after a clean check of these very files.
  const [checked, setChecked] = useState(false);

  const pick = (list: FileList | null) => {
    setFiles(list ? Array.from(list) : []);
    setChecked(false);
    setExistingSchoolId(null);
    setAnswer({ kind: 'idle' });
  };

  async function send(dryRun: boolean, addTo: string | null = existingSchoolId) {
    if (files.length === 0) return;
    setAnswer({ kind: 'busy', dryRun });
    const form = new FormData();
    for (const f of files) form.append('files', f);
    if (dryRun) form.append('dryRun', '1');
    if (addTo) form.append('existingSchoolId', addTo);
    try {
      const res = await fetch(ENDPOINT[scope], { method: 'POST', body: form });
      const body = await res.json().catch(() => null);
      if (res.status === 400 && body?.problems) {
        setChecked(false);
        setAnswer({ kind: 'problems', problems: body.problems, counts: body.counts ?? null });
      } else if (res.status === 409 && body?.error === 'school_exists') {
        setChecked(false);
        setAnswer({ kind: 'exists', schoolId: body.schoolId, schoolName: body.schoolName });
      } else if ((res.status === 200 || res.status === 201) && body?.result) {
        setChecked(dryRun);
        setAnswer({ kind: 'result', dryRun, result: body.result, counts: body.counts, renamedFrom: body.renamedFrom ?? null });
      } else {
        setAnswer({ kind: 'error' });
      }
    } catch {
      setAnswer({ kind: 'error' });
    }
  }

  const tabName = (tab: Tab | null) => (tab ? t(`msheet.tab.${tab}` as MessageKey) : t('msheet.tab.file'));
  const where = (p: Problem) => {
    if (p.file) return t('msheet.where.file', { file: p.file });
    if (p.row && p.column) return t('msheet.where.cell', { tab: tabName(p.tab), row: p.row, column: p.column });
    if (p.row) return t('msheet.where.row', { tab: tabName(p.tab), row: p.row });
    return t('msheet.where.tab', { tab: tabName(p.tab) });
  };
  const what = (p: Problem) => {
    const key = `msheet.problem.${p.code}`;
    const text = has(key) ? t(key, { options: (p.options ?? []).join(', ') }) : t('msheet.problem.other');
    return p.detail ? `${text} ${p.detail}` : text;
  };
  const busy = answer.kind === 'busy';

  return (
    <section className={CARD} aria-labelledby={`msheet-${scope}`} data-master-sheet={scope}>
      <h2 id={`msheet-${scope}`} className="text-lg font-bold text-slate">
        {t('msheet.title')}
      </h2>
      <p className="mt-1 text-sm text-slate">{t(scope === 'control' ? 'msheet.lead.control' : 'msheet.lead.school')}</p>

      <ol className="mt-4 flex list-decimal flex-col gap-1 pl-5 text-sm text-slate">
        <li>
          <a href={ENDPOINT[scope]} download className="inline-flex min-h-[44px] items-center font-semibold text-sapphire underline underline-offset-4" data-master-sheet-template>
            {t('msheet.step.download')}
          </a>
        </li>
        <li>{t('msheet.step.fill')}</li>
        <li>{t('msheet.step.upload')}</li>
      </ol>

      <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center">
        <label htmlFor={`msheet-file-${scope}`} className="text-sm font-semibold text-slate">
          {t('msheet.file.label')}
        </label>
        <input
          id={`msheet-file-${scope}`}
          type="file"
          multiple
          accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
          onChange={(e) => pick(e.target.files)}
          className="min-h-[44px] w-full max-w-full text-sm text-slate file:mr-3 file:min-h-[44px] file:rounded-xl file:border-0 file:bg-sapphire/10 file:px-4 file:font-semibold file:text-sapphire md:w-auto"
          data-master-sheet-file
        />
      </div>
      {files.length > 0 ? <p className="mt-2 break-words text-xs text-slate">{t('msheet.file.chosen', { n: files.length, names: files.map((f) => f.name).join(', ') })}</p> : null}

      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" className={QUIET} disabled={files.length === 0 || busy} onClick={() => send(true)} data-master-sheet-check>
          {busy && answer.dryRun ? t('msheet.checking') : t('msheet.check')}
        </button>
        <button type="button" className={PRIMARY} disabled={!checked || busy} onClick={() => send(false)} data-master-sheet-apply>
          {busy && !answer.dryRun ? t('msheet.applying') : t('msheet.apply')}
        </button>
      </div>

      <p className="mt-4 rounded-xl bg-sapphire/5 p-3 text-sm text-slate" data-master-sheet-sync>
        <span className="font-semibold">{t('msheet.sync.title')}</span> {t('msheet.sync.body')}
        {scope === 'school' ? ` ${t('msheet.schoolTab')}` : null}
      </p>

      <div aria-live="polite">
        {answer.kind === 'error' ? <p className="mt-4 rounded-xl bg-coral/10 p-4 text-sm text-slate">{t('msheet.error')}</p> : null}

        {answer.kind === 'exists' ? (
          <div className="mt-4 flex flex-col gap-3 rounded-xl bg-amber/10 p-4 text-sm text-slate" data-master-sheet-exists>
            <p>{t('msheet.exists', { name: answer.schoolName })}</p>
            <button
              type="button"
              className={QUIET}
              onClick={() => {
                setExistingSchoolId(answer.schoolId);
                void send(true, answer.schoolId);
              }}
            >
              {t('msheet.addTo', { name: answer.schoolName })}
            </button>
          </div>
        ) : null}

        {answer.kind === 'problems' ? (
          <div className="mt-4" data-master-sheet-result="problems">
            {answer.counts ? <CountTiles counts={answer.counts} t={t} /> : null}
            <p className="mt-3 text-sm font-semibold text-slate">{t('msheet.problems', { n: answer.problems.length })}</p>
            <ul className="mt-2 flex flex-col gap-2 rounded-xl bg-coral/10 p-4 text-sm text-slate">
              {answer.problems.slice(0, 200).map((p, i) => (
                <li key={i} className="break-words">
                  <span className="font-semibold">{where(p)}</span> {what(p)}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {answer.kind === 'result' ? (
          <div className="mt-4" data-master-sheet-result={answer.dryRun ? 'preview' : 'done'}>
            <p className="text-sm font-semibold text-slate">
              {answer.dryRun ? t('msheet.preview', { name: answer.result.schoolName }) : t('msheet.done', { name: answer.result.schoolName })}
            </p>
            <CountTiles counts={answer.counts} t={t} />
            <ul className="mt-3 flex list-disc flex-col gap-1 pl-5 text-sm text-slate">
              {answer.renamedFrom ? <li>{t('msheet.out.renamed', { from: answer.renamedFrom, to: answer.result.schoolName })}</li> : null}
              {scope === 'control' && answer.result.newSchool ? <li>{t('msheet.out.newSchool', { plan: answer.result.plan?.name ?? '' })}</li> : null}
              <li>{t('msheet.out.session', { label: answer.result.session.label })}</li>
              <li>{t('msheet.out.classes', { made: answer.result.classes.created, kept: answer.result.classes.alreadyThere })}</li>
              <li>{t('msheet.out.subjects', { made: answer.result.subjects.created, kept: answer.result.subjects.alreadyThere })}</li>
              <li>
                {t('msheet.out.invites', {
                  made: answer.result.invitations.filter((i) => i.status === 'queued').length,
                  kept: answer.result.invitations.filter((i) => i.status === 'already_invited').length,
                })}
              </li>
              <li>{t('msheet.out.students', { made: answer.result.students.imported, kept: answer.result.students.onRecord })}</li>
              <li>{t('msheet.out.guardians', { made: answer.result.guardians.created })}</li>
              <li>{answer.result.syllabus.skipped ? t('msheet.out.syllabusSchool') : t('msheet.out.syllabus', { units: answer.result.syllabus.units })}</li>
              <li>{t('msheet.out.assignments')}</li>
            </ul>
            {answer.dryRun ? <p className="mt-3 text-sm text-slate">{t('msheet.previewNote')}</p> : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function CountTiles({ counts, t }: { counts: Counts; t: ReturnType<typeof useWords>['t'] }) {
  return (
    <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5" data-master-sheet-counts>
      {TABS.map((tab) => (
        <div key={tab} className="rounded-xl border border-slate/10 bg-off-white p-3">
          <dt className="text-xs text-slate">{t(`msheet.tab.${tab}` as MessageKey)}</dt>
          <dd className="text-xl font-bold tabular-nums text-slate">{counts[tab]}</dd>
        </div>
      ))}
    </dl>
  );
}
