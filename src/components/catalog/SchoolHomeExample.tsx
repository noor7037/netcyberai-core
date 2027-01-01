import { ModuleIcon } from '@/components/app-ui/ModuleIcon';
import { tabLabel } from '@/components/dashboards/school/OfficeParts';
import { Icon } from '@/components/visual/Icons';
import { schoolHomePicture as x } from '@/demo-fixture/product-pictures';
import { moduleById } from '@/lib/contracts/modules';
import { t, tCount, type MessageKey } from '@/lib/i18n';
import { say, sayNumber } from '@/lib/insights/dashboard';
import { DASHBOARD_TABS } from '@/lib/insights/range';

// The principal's first page as the school app draws it (C688): My Day, with the work that waits on top
// (src/components/dashboards/MyDayView.tsx), then "The school in numbers" (OfficeDashboardView.tsx): five numbers, the
// tabs and the classes. The words come from the app's own message file, so this picture cannot say something the screen
// does not; the numbers are example data (src/demo-fixture/product-pictures.ts). It is a picture: nothing in it can be
// pressed, because the real links need a school's sign-in.

const MODULE_OF: Record<(typeof x.cards)[number]['card'], Parameters<typeof moduleById>[0]> = {
  'attendance-school': 'attendance',
  'leave-waiting': 'staff',
  'payments-to-verify': 'fees',
  'consent-waiting': 'students',
};

const label = (id: string) => say('en', `fact.${id}.label`);
const m = x.measures;
const MEASURES: { label: string; value: string; detail: string | null; change: string | null }[] = [
  { label: label('attendance.present_rate'), value: sayNumber(m.present.value, 'percent'), ...pick(m.present) },
  { label: label('fees.collected'), value: sayNumber(m.collected.value, 'inr_paise'), ...pick(m.collected) },
  { label: label('fees.overdue'), value: sayNumber(m.overdue.value, 'inr_paise'), ...pick(m.overdue) },
  { label: t('en', 'c578b.kpi.homework'), value: sayNumber(m.homework.value, 'percent'), change: m.homework.change, detail: t('en', 'c578b.kpi.homework.detail', { done: x.homeworkDone.done, checked: x.homeworkDone.checked }) },
  { label: label('syllabus.coverage'), value: sayNumber(m.syllabus.value, 'percent'), ...pick(m.syllabus) },
];
function pick({ detail, change }: { detail: string | null; change: string | null }) {
  return { detail, change };
}

// `compact`: the work that waits and four numbers, for the side of a page. Without it, the whole first screen.
export function SchoolHomeExample({ compact = false }: { compact?: boolean }) {
  const cards = compact ? x.cards.slice(0, 3) : x.cards;
  return (
    <div className="overflow-hidden rounded-3xl border border-slate/10 bg-off-white shadow-xl shadow-sapphire/5">
      <div className="bg-midnight px-5 py-5 text-white md:px-7">
        <p className="text-sm">{x.greeting}</p>
        <p className="mt-1 text-xl font-extrabold">{x.school}</p>
        <p className="mt-2 font-semibold">{tCount('en', 'myDay.waiting', x.cards.length)}</p>
      </div>
      <div className={`space-y-5 p-4 ${compact ? '' : 'md:p-6'}`}>
        <div>
          <p className="font-extrabold text-slate">{t('en', 'myDay.band.waiting')}</p>
          <ul className="mt-2 divide-y divide-slate/10 rounded-2xl border border-slate/10 bg-white px-4">
            {cards.map((c) => {
              const mod = moduleById(MODULE_OF[c.card]);
              return (
                <li key={c.card} className="flex items-center gap-3 py-3">
                  <ModuleIcon name={mod.icon} tone={mod.tone[0]} size="sm" />
                  <p className="min-w-0 flex-1 text-sm font-bold text-slate">{tCount('en', `today.${c.card}.todo`, c.count)}</p>
                  {compact ? null : (
                    <span className="hidden shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-sapphire px-3 py-2 text-sm font-semibold text-white sm:inline-flex">
                      {t('en', `today.${c.card}.action` as MessageKey)} <Icon name="arrow" className="h-4 w-4" />
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
        <div>
          <p className="font-extrabold text-slate">{t('en', 'c688.numbers.title')}</p>
          <ul className={`mt-2 grid gap-3 ${compact ? 'grid-cols-2' : 'grid-cols-2 md:grid-cols-3 xl:grid-cols-5'}`}>
            {(compact ? MEASURES.slice(0, 4) : MEASURES).map((k) => (
              <li key={k.label} className="min-w-0 rounded-2xl border border-slate/10 bg-white p-3">
                <p className="text-sm text-slate/70">{k.label}</p>
                <p className={`mt-1 font-extrabold tabular-nums tracking-tight text-slate ${compact ? 'text-xl' : 'text-2xl'}`}>{k.value}</p>
                {k.change ? <p className="text-xs font-semibold text-slate">{k.change}</p> : null}
                {k.detail ? <p className="text-xs text-slate/70">{k.detail}</p> : null}
              </li>
            ))}
          </ul>
        </div>
        {compact ? null : (
          <>
            <ul aria-label={t('en', 'c578b.tabs.label')} className="flex flex-wrap border-b border-slate/10">
              {DASHBOARD_TABS.map((tab) => (
                <li key={tab} className={`px-3 py-3 text-sm font-semibold ${tab === 'today' ? 'border-b-2 border-sapphire text-slate' : 'text-slate/70'}`}>
                  {tabLabel('en', tab)}
                </li>
              ))}
            </ul>
            <div className="rounded-2xl border border-slate/10 bg-white p-4">
              <p className="font-bold text-slate">{t('en', 'chart.attendance-by-class.title' as MessageKey, { value: 14, total: 16 })}</p>
              <ul className="mt-3 grid gap-x-10 gap-y-3 md:grid-cols-2">
                {x.classes.map((c) => (
                  <li key={c.name} className="flex items-center gap-3 text-sm text-slate">
                    <span className="w-10 shrink-0">{c.name}</span>
                    <span aria-hidden="true" className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-slate/10">
                      <span className="block h-full rounded-full bg-royal" style={{ width: `${c.value}%` }} />
                    </span>
                    <span className="w-10 shrink-0 text-right font-semibold tabular-nums">{sayNumber(c.value, 'percent')}</span>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
