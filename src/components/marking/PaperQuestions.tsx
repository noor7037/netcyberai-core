'use client';

import { useRef, useState, type ReactNode } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { numberWords } from '@/components/exams/exam-format';
import { PRIMARY, TAP } from '@/components/exams/SchemeParts';
import { AnswerFields, kindChange } from '@/components/papers/AnswerFields';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Icon } from '@/components/visual/Icons';
import { MAX_QUESTIONS, QUESTION_KINDS, type MarkingLanguage, type SaveSetupInput } from '@/lib/contracts/marking';
import { tCount } from '@/lib/i18n';
import { formsTotal, groupsOf, newQuestion, toNumber, toSaveBody, type QuestionForm } from '@/lib/marking/question-form';
import { addRead, NOTHING_READ, paperForms, type PaperRead, type ReadSoFar } from '@/lib/marking/question-paper';
import { ChoiceGroups } from './ChoiceGroups';
import { PaperPhotos } from './PaperPhotos';
import { formsNote, KIND_KEYS, type QuestionNote } from './question-words';

// Step 2 of "Check copies" (C684): photograph the question paper, then correct what the AI read. Each question shows
// only its number, its marks and its words; the answer, the options and the kind are one tap away. The full editor
// (QuestionsEditor) has the rest: chapters, marking steps, the bank.

export function PaperQuestions({
  part,
  max,
  canRead,
  children,
  saveLabel,
  onSave,
}: {
  part: string; // the part of the paper these questions count to
  max: number | null; // an office paper's marks, which the questions must come to; null: a class test, which follows them
  canRead: boolean; // the AI may read a photo now; otherwise the questions are typed
  children?: ReactNode; // above the save button: the test's name
  saveLabel: string;
  onSave: (body: SaveSetupInput) => Promise<QuestionNote | null>;
}) {
  const { t, lang } = useT();
  const [step, setStep] = useState<'photos' | 'list'>(canRead ? 'photos' : 'list');
  const [forms, setForms] = useState<QuestionForm[]>(() => (canRead ? [] : [newQuestion([], [part])]));
  const [counts, setCounts] = useState<Record<string, string>>({});
  const [language, setLanguage] = useState<MarkingLanguage>(lang === 'hi' ? 'hi' : 'en');
  const [printed, setPrinted] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<QuestionNote | null>(null);
  const readSoFar = useRef<ReadSoFar>(NOTHING_READ);

  const countOf = (g: string) => counts[g] ?? '1';
  const effective = Object.fromEntries(groupsOf(forms).map((g) => [g, countOf(g)]));
  const total = formsTotal(forms, effective);
  const noMarks = forms.filter((f) => !(toNumber(f.maxMarks) > 0)).length;
  const goal = max ?? printed;
  const set = (i: number, patch: Partial<QuestionForm>) => setForms(forms.map((f, j) => (j === i ? { ...f, ...patch } : f)));

  const fill = (read: PaperRead) => {
    const fresh = paperForms(read, part);
    // A page added or taken again brings its questions; what the teacher already corrected stays as it is.
    const both = addRead({ forms, counts }, fresh, readSoFar.current);
    readSoFar.current = both.read;
    setForms(both.forms);
    setCounts(both.counts);
    setLanguage(fresh.language);
    setPrinted(read.totalMarks);
    setNote(null);
    setStep('list');
  };
  const save = async () => {
    const wrong = formsNote(t, forms, [part], effective);
    if (wrong) return setNote(wrong);
    setBusy(true);
    setNote(null);
    const refused = await onSave(toSaveBody(forms, effective, { language, guidance: '' }));
    // On success the screen moves on, so the button stays busy.
    if (refused) {
      setBusy(false);
      setNote(refused);
    }
  };

  return (
    <div data-paper-questions={step} className="flex flex-col gap-4">
      {canRead && (
        <PaperPhotos
          hidden={step !== 'photos'}
          onRead={fill}
          onType={() => {
            if (!forms.length) setForms([newQuestion([], [part])]);
            setStep('list');
          }}
        />
      )}

      {step === 'list' && (
        <>
          <div data-paper-sum className="flex flex-col gap-1 rounded-md bg-off-white p-3">
            <p className="text-base font-bold">{t('chk.list.sum', { n: forms.length, marks: numberWords(total, lang) })}</p>
            {noMarks > 0 && <p data-paper-no-marks className="flex items-start gap-2 font-semibold text-amber-text"><Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />{tCount(lang, 'chk.list.noMarks', noMarks)}</p>}
            {noMarks === 0 && goal !== null && goal !== total && (
              <p data-paper-differs className="flex items-start gap-2 font-semibold text-amber-text">
                <Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                {t(max !== null ? 'chk.list.max' : 'chk.list.differs', { paper: numberWords(goal, lang), sum: numberWords(total, lang) })}
              </p>
            )}
            {noMarks === 0 && goal !== null && goal === total && <p data-paper-adds className="flex items-center gap-2 text-emerald-text"><Icon name="check" className="h-5 w-5 shrink-0" aria-hidden="true" />{t('mk.q.adds')}</p>}
          </div>

          <ol className="flex flex-col gap-3">
            {forms.map((f, i) => {
              const id = (what: string) => `chk-q-${i}-${what}`;
              const empty = !(toNumber(f.maxMarks) > 0);
              return (
                <li key={f.key} data-paper-question={f.label} className={`flex flex-col gap-2 rounded-lg border p-3 ${note && !note.ok && note.at === i ? 'border-red-800/50' : empty ? 'border-amber/60' : 'border-slate/15'}`}>
                  <div className="grid grid-cols-[5rem_6rem_1fr] items-start gap-2">
                    <Input id={id('label')} label={t('chk.list.no')} maxLength={12} value={f.label} onChange={(e) => set(i, { label: e.target.value })} />
                    <Input id={id('marks')} label={t('mk.q.marks')} inputMode="decimal" value={f.maxMarks} onChange={(e) => set(i, { maxMarks: e.target.value })} />
                    <button type="button" data-paper-remove className="inline-flex h-11 w-11 items-center justify-center justify-self-end rounded-md text-slate/70" aria-label={t('chk.list.remove', { label: f.label || i + 1 })} onClick={() => setForms(forms.filter((_, j) => j !== i))}>
                      <span aria-hidden="true" className="text-lg">×</span>
                    </button>
                  </div>
                  <Textarea id={id('prompt')} label={t('mk.q.prompt')} rows={2} maxLength={4000} value={f.prompt} onChange={(e) => set(i, { prompt: e.target.value })} />
                  <details className="group">
                    <summary className="flex min-h-[44px] cursor-pointer items-center gap-1 font-semibold text-sapphire">
                      {t('chk.list.more')}
                      <Icon name="chevronDown" className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
                    </summary>
                    <div className="mt-1 flex flex-col gap-3">
                      <Textarea id={id('key')} label={t('mk.q.key')} rows={2} maxLength={8000} value={f.answerKey} onChange={(e) => set(i, { answerKey: e.target.value })} />
                      <div className="grid grid-cols-2 gap-3">
                        <Select id={id('kind')} label={t('mk.q.kind')} value={f.kind} onChange={(e) => set(i, kindChange(f, e.target.value as QuestionForm['kind']))}>
                          {QUESTION_KINDS.map((k) => (
                            <option key={k} value={k}>{t(KIND_KEYS[k])}</option>
                          ))}
                        </Select>
                        <Input id={id('group')} label={t('mk.q.group')} maxLength={2} value={f.choiceGroup} onChange={(e) => set(i, { choiceGroup: e.target.value.toUpperCase() })} />
                      </div>
                      <AnswerFields form={f} idPrefix={id('ans')} disabled={false} locked={false} onChange={(patch) => set(i, patch)} />
                    </div>
                  </details>
                </li>
              );
            })}
          </ol>

          <div className="flex flex-wrap gap-2">
            {forms.length < MAX_QUESTIONS && (
              <button type="button" data-paper-add className={TAP} onClick={() => setForms([...forms, newQuestion(forms, [part])])}>
                <Icon name="plus" className="h-4 w-4" aria-hidden="true" />
                {t('mk.q.add')}
              </button>
            )}
            {canRead && <button type="button" data-paper-more className={TAP} onClick={() => setStep('photos')}>{t('chk.list.addPage')}</button>}
          </div>

          <ChoiceGroups forms={forms} countOf={countOf} disabled={false} onCount={(g, n) => setCounts({ ...counts, [g]: n })} />
          {children}
          {note && <p role="alert" data-paper-error className="rounded-md border border-red-800/30 px-3 py-2 font-semibold text-red-800">{note.text}</p>}
          <button type="button" data-paper-save className={`${PRIMARY} w-full sm:w-auto sm:self-start`} disabled={busy || !forms.length} onClick={() => void save()}>
            {busy ? t('chk.saving') : saveLabel}
          </button>
        </>
      )}
    </div>
  );
}
