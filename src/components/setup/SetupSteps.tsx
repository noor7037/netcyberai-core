import Link from 'next/link';
import { Icon } from '@/components/visual/Icons';
import { checklistProgress, type ChecklistItem } from '@/lib/setup/checklist';
import { t, type Lang, type MessageKey } from '@/lib/i18n';
import { checkWords } from './ChecklistView';

// The setup steps as one bar and the one next action (C578): every step the onboarding checklist counts, in its order, each
// done or not done from the school's own rows (never ticked here), and under the bar the first step that cannot wait, with
// the way to do it. Drawn from the items of onboardingChecklist() and nothing else. No hooks: it renders on the server and
// in the browser alike.
export function SetupSteps({ items, lang }: { items: readonly ChecklistItem[]; lang: Lang }) {
  const { done, total, complete } = checklistProgress(items);
  const next = items.find((i) => !i.done && !i.optional) ?? items.find((i) => !i.done);
  const title = (i: ChecklistItem) => t(lang, `setup.check.${i.id}.title` as MessageKey);
  return (
    <div lang={lang} data-setup-steps className="flex min-w-0 flex-col gap-3">
      <nav aria-label={t(lang, 'c578g.su.bar')} className="min-w-0 max-w-full">
        <ol className="flex max-w-full gap-2 overflow-x-auto pb-1 lg:grid lg:grid-cols-5 lg:overflow-visible">
          {items.map((it, i) => (
            <li key={it.id} className="relative shrink-0 lg:shrink" data-step={it.id} data-step-done={it.done ? 'yes' : 'no'}>
              <Link
                href={it.href}
                aria-current={next?.id === it.id ? 'step' : undefined}
                className={`flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl border px-3 text-sm font-semibold text-slate focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal lg:whitespace-normal ${next?.id === it.id ? 'border-royal bg-royal/10' : it.done ? 'border-emerald/40 bg-emerald/10' : 'border-slate/20 bg-white'}`}
              >
                <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${it.done ? 'bg-emerald/20' : 'border border-slate/40'}`}>
                  {it.done ? <Icon name="check" className="h-4 w-4" aria-hidden="true" /> : i + 1}
                </span>
                <span className="min-w-0">{title(it)}</span>
                <span className="sr-only">{t(lang, it.done ? 'setup.check.done' : it.optional ? 'setup.check.optional' : 'setup.check.todo')}</span>
              </Link>
            </li>
          ))}
        </ol>
      </nav>
      {next ? (
        <section data-setup-next={next.id} aria-labelledby="setup-next-title" className="flex flex-col gap-2 rounded-2xl border border-royal/40 bg-royal/5 p-4 md:flex-row md:items-center md:justify-between md:gap-4">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate">{t(lang, next.optional ? 'c578g.su.next.optional' : 'c578g.su.next.title', { done, total })}</p>
            <h2 id="setup-next-title" className="text-lg font-bold text-slate">{title(next)}</h2>
            <p className="text-sm text-slate">{checkWords(lang, next)}</p>
          </div>
          <Link href={next.href} className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-md bg-sapphire px-5 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal">
            {t(lang, 'c578g.su.next.go')}
          </Link>
        </section>
      ) : (
        complete && <p role="status" className="rounded-2xl border border-emerald/40 bg-emerald/10 p-4 text-sm font-semibold text-slate">{t(lang, 'setup.check.complete')}</p>
      )}
    </div>
  );
}
