'use client';

import { useT } from '@/components/app-shell/LangContext';
import { InfoTip } from '@/components/app-ui/InfoTip';
import { Input } from '@/components/ui/Input';
import { groupsOf, type QuestionForm } from '@/lib/marking/question-form';

// How many questions of each group a child answers ("attempt any 3 of 5"), for the two question screens.
export function ChoiceGroups({ forms, countOf, disabled, onCount }: { forms: readonly QuestionForm[]; countOf: (group: string) => string; disabled: boolean; onCount: (group: string, count: string) => void }) {
  const { t } = useT();
  const groups = groupsOf(forms);
  if (!groups.length) return null;
  return (
    <fieldset data-choice-groups className="flex flex-col gap-2 rounded-md border border-slate/10 p-3">
      <legend className="flex flex-wrap items-center gap-x-1 px-1 text-sm font-semibold">
        {t('mk.group.title')}
        <InfoTip>{t('mk.group.how')}</InfoTip>
      </legend>
      {groups.map((g) => {
        const size = forms.filter((f) => f.choiceGroup.trim().toUpperCase() === g).length;
        return (
          <div key={g} className="flex flex-wrap items-center gap-3">
            <div className="w-28">
              <Input id={`mk-group-${g}`} label={t('mk.group.count', { group: g })} inputMode="numeric" floating={false} value={countOf(g)} disabled={disabled} onChange={(e) => onCount(g, e.target.value)} />
            </div>
            <p>{t('mk.group.of', { group: g, size })}</p>
          </div>
        );
      })}
    </fieldset>
  );
}
