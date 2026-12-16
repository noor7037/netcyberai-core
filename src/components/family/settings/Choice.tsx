import type { SettingsTone } from './tones';
import { TONES } from './tones';

// A choice of a few short options as big selectable tiles (44 px and more). The chosen tile fills with the group's
// colour, turns its text white and shows a tick, so it is never told apart by colour alone. A radio group by role:
// one choice at a time, named by `labelledBy`.
export type ChoiceOption = { value: string; label: string; lang?: string; data?: Record<string, string> };

export function Choice({ labelledBy, options, value, onChange, tone, cols = 'grid-cols-2' }: { labelledBy: string; options: ChoiceOption[]; value: string; onChange: (value: string) => void; tone: SettingsTone; cols?: string }) {
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className={`grid gap-2 ${cols}`}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            lang={o.lang}
            aria-checked={on}
            {...o.data}
            onClick={() => !on && onChange(o.value)}
            className={`fam-press flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-3 text-center text-sm font-bold leading-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${on ? `${TONES[tone].solid} text-white` : 'bg-white text-ink ring-1 ring-inset ring-slate/30'}`}
          >
            {on && (
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            )}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
