import type { SettingsTone } from './tones';
import { TONES } from './tones';

// A real switch with its state said in words (On, Off) as well as shown: the track fills with the group's colour and
// the thumb carries a tick when on, so the state never rests on colour alone. 44 px tall; the slide stops under
// reduced motion. The caller names it (labelledBy) and may add data attributes.
export function Switch({
  checked,
  onToggle,
  labelledBy,
  ariaLabel,
  onWord,
  offWord,
  tone,
  data,
}: {
  checked: boolean;
  onToggle: () => void;
  labelledBy?: string;
  ariaLabel?: string;
  onWord: string;
  offWord: string;
  tone: SettingsTone;
  data?: Record<string, string | boolean>;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : ariaLabel}
      {...data}
      onClick={onToggle}
      className="fam-press flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-end gap-2 rounded-full pl-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      <span aria-hidden="true" className="min-w-[1.75rem] text-right text-sm font-bold text-ink">
        {checked ? onWord : offWord}
      </span>
      <span aria-hidden="true" className={`relative block h-8 w-14 rounded-full transition-colors motion-reduce:transition-none ${checked ? TONES[tone].solid : 'bg-slate/60'}`}>
        <span className={`absolute top-1 flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-md transition-[left] motion-reduce:transition-none ${checked ? 'left-7' : 'left-1'}`}>
          {checked && (
            <svg viewBox="0 0 24 24" className={`h-4 w-4 ${TONES[tone].text}`} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          )}
        </span>
      </span>
    </button>
  );
}
