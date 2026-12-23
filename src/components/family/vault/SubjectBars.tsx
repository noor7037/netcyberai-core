import type { Words } from '@/lib/family/fill';
import { colorOfSubject, type SubjectTotal } from './stats';

// Questions by subject as horizontal bars, each subject in its own fixed colour with its name beside the bar. A bar
// is a button: it shows only that subject below; pressed again, all subjects.
export function SubjectBars({ w, subjects, selected, onSelect }: { w: Words; subjects: SubjectTotal[]; selected: string | null; onSelect: (subject: string | null) => void }) {
  const max = Math.max(1, ...subjects.map((s) => s.turns));
  return (
    <div className="flex flex-col" data-vault-bars>
      <h2 className="mb-1 text-sm font-extrabold text-slate">{w['fam.vault.bySubject']}</h2>
      <ul className="flex flex-col">
        {subjects.map((s) => {
          const on = selected === s.subject;
          return (
            <li key={s.subject}>
              <button
                type="button"
                data-vault-bar={s.subject}
                aria-pressed={on}
                onClick={() => onSelect(on ? null : s.subject)}
                className={`grid min-h-[44px] w-full grid-cols-[6.5rem_minmax(0,1fr)_2rem] items-center gap-2 rounded-xl px-2 text-left ${selected && !on ? 'opacity-60' : ''} ${on ? 'bg-off-white ring-1 ring-slate/30' : 'hover:bg-off-white'}`}
              >
                <span className="text-sm font-semibold leading-tight text-slate">
                  {s.name}
                  <span className="sr-only"> {w['fam.vault.barLabel']}</span>
                </span>
                <span className="h-3 w-full overflow-hidden rounded-full bg-slate/10" aria-hidden="true">
                  <span className="block h-full rounded-full motion-safe:transition-[width] motion-safe:duration-300" style={{ width: `${Math.max(4, Math.round((s.turns / max) * 100))}%`, backgroundColor: colorOfSubject(s.subject) }} />
                </span>
                <span className="text-right text-sm font-extrabold text-slate tabular-nums">{s.turns}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
