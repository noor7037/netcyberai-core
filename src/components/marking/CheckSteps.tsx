'use client';

import { useT } from '@/components/app-shell/LangContext';
import { Icon } from '@/components/visual/Icons';
import { CHECK_STEPS, type CheckStep } from '@/lib/contracts/check-copies';
import type { MessageKey } from '@/lib/i18n';

// Where the teacher is in "Check copies" (C684): class, question paper, copies, approve. The same strip stands on top
// of each of the screens, so four screens read as one job. On a phone it is one line with the step's name; from a
// tablet up every step is named. It only shows: it is not a menu.

const STEP_KEYS: Record<CheckStep, MessageKey> = { class: 'chk.step.class', paper: 'chk.step.paper', copies: 'chk.step.copies', approve: 'chk.step.approve' };

export function CheckSteps({ step, done = false }: { step: CheckStep; done?: boolean }) {
  const { t } = useT();
  const at = CHECK_STEPS.indexOf(step);
  return (
    <div data-check-steps={done ? 'done' : step} className="flex flex-col gap-1.5 text-sm text-slate">
      <p className="font-semibold md:sr-only">{t('chk.step.of', { n: at + 1, total: CHECK_STEPS.length, name: t(STEP_KEYS[step]) })}</p>
      <ol aria-hidden="true" className="grid grid-cols-4 gap-1.5">
        {CHECK_STEPS.map((s, i) => {
          const past = done || i < at;
          const here = !done && i === at;
          return (
            <li key={s} className="flex min-w-0 flex-col gap-1">
              <span className={`h-1.5 rounded-full ${past ? 'bg-emerald' : here ? 'bg-sapphire' : 'bg-slate/15'}`} />
              <span className={`hidden items-center gap-1 md:flex ${here ? 'font-bold' : past ? 'font-semibold' : 'text-slate/70'}`}>
                {past && <Icon name="check" className="h-4 w-4 shrink-0 text-emerald-text" />}
                {t(STEP_KEYS[s])}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
