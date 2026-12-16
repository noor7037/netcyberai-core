'use client';

import { useState, type ReactNode } from 'react';
import type { Words } from '@/lib/family/fill';
import { primeChildSettings, type ChildSettings } from '@/lib/family/child-settings';
import { LANGUAGES } from '@/lib/family/languages';
import { errorWords, familyApi } from '../client';
import type { IconName } from '../parent/parts';
import { Choice } from './Choice';
import { Layer, LayerStack } from './Layer';
import { Switch } from './Switch';
import type { SettingsTone } from './tones';

// W19-C: the child's own switches on /family/settings. Each change is saved at once (PATCH /api/family/settings) and
// shown at once; a failed save puts the switch back and says so. A switch is a real button with role="switch" and
// aria-checked, 44 px and more; the voice speed is two choices. Movement off also stills this page straight away.
type SwitchKey = 'readAloud' | 'tutorFace' | 'motion' | 'handsFree' | 'wordHelp' | 'tapToRead' | 'autoScroll';
const GROUPS: { title: string; icon: IconName; tone: SettingsTone; keys: SwitchKey[] }[] = [
  { title: 'fam.w19.settings.voiceTitle', icon: 'chat', tone: 'sky', keys: ['readAloud', 'handsFree'] },
  { title: 'fam.w19.settings.lookTitle', icon: 'star', tone: 'lilac', keys: ['tutorFace', 'motion'] },
  // w23-b begin
  { title: 'fam.w23.settings.readingTitle', icon: 'book', tone: 'mint', keys: ['wordHelp', 'tapToRead', 'autoScroll'] },
  // w23-b end
];

// The words of a switch: the reading switches (W23-B) have theirs under fam.w23, the older ones under fam.w19.
const NEW_SWITCHES: readonly SwitchKey[] = ['wordHelp', 'tapToRead', 'autoScroll'];
const wordsOf = (k: SwitchKey) => `fam.${NEW_SWITCHES.includes(k) ? 'w23' : 'w19'}.settings.${k}`;

export function SettingsForm({ initial, w, after }: { initial: ChildSettings; w: Words; after?: ReactNode }) {
  const [s, setS] = useState(initial);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const save = async (patch: Partial<ChildSettings>) => {
    const before = s;
    const next = { ...s, ...patch };
    setS(next);
    if ('motion' in patch) document.querySelector('[data-family-settings]')?.setAttribute('data-fam-motion', next.motion ? 'on' : 'off');
    const r = await familyApi<{ settings: ChildSettings }>('/api/family/settings', 'PATCH', patch);
    if (r.ok) {
      primeChildSettings(r.data.settings);
      setStatus({ ok: true, text: w['fam.w19.settings.saved'] });
    } else {
      setS(before);
      setStatus({ ok: false, text: errorWords(w, r.error) });
    }
  };
  const on = w['fam.notify.on'];
  const off = w['fam.notify.off'];
  const row = 'flex flex-col gap-3 py-3';
  return (
    <div className="flex flex-col gap-3">
      <LayerStack>
        {GROUPS.map((g, gi) => (
          <Layer key={g.title} id={`fam-set-${gi}`} title={w[g.title]} icon={g.icon} tone={g.tone} index={gi}>
            {g.keys.map((k) => (
              <div key={k} className="flex items-center justify-between gap-4 py-3">
                <span className="min-w-0">
                  <span id={`fam-set-${k}`} className="block text-base font-bold text-ink">
                    {w[wordsOf(k)]}
                  </span>
                  <span className="block text-sm text-slate">{w[`${wordsOf(k)}Note`]}</span>
                </span>
                <Switch checked={s[k]} labelledBy={`fam-set-${k}`} data={{ 'data-setting': k }} onWord={on} offWord={off} tone={g.tone} onToggle={() => save({ [k]: !s[k] } as Partial<ChildSettings>)} />
              </div>
            ))}
            {gi === 0 && (
              <div className={row}>
                <span id="fam-set-speed" className="text-base font-bold text-ink">
                  {w['fam.w19.settings.speed']}
                </span>
                <Choice
                  labelledBy="fam-set-speed"
                  tone={g.tone}
                  value={s.voiceSpeed}
                  onChange={(v) => save({ voiceSpeed: v as 'slow' | 'normal' })}
                  options={(['slow', 'normal'] as const).map((v) => ({ value: v, label: w[`fam.w19.settings.${v}`], data: { 'data-speed': v } }))}
                />
              </div>
            )}
            {/* w23-b begin */}
            {gi === 2 && (
              <div className={row}>
                <span>
                  <span id="fam-set-meaningLang" className="block text-base font-bold text-ink">
                    {w['fam.w23.settings.meaningLang']}
                  </span>
                  <span className="block text-sm text-slate">{w['fam.w23.settings.meaningLangNote']}</span>
                </span>
                <Choice
                  labelledBy="fam-set-meaningLang"
                  tone={g.tone}
                  cols="grid-cols-2 sm:grid-cols-3"
                  value={s.meaningLang ?? 'app'}
                  onChange={(v) => save({ meaningLang: v === 'app' ? null : (v as ChildSettings['meaningLang']) })}
                  options={[
                    { value: 'app', label: w['fam.w23.settings.meaningLangApp'], data: { 'data-meaning-lang': 'app' } },
                    ...LANGUAGES.map((l) => ({ value: l.code, label: l.native, lang: l.code, data: { 'data-meaning-lang': l.code } })),
                  ]}
                />
              </div>
            )}
            {/* w23-b end */}
          </Layer>
        ))}
        {after}
      </LayerStack>
      <p role="status" data-settings-status className={`min-h-[1.5rem] px-1 text-sm font-semibold ${status?.ok === false ? 'text-red-800' : 'text-emerald-text'}`}>
        {status?.text ?? ''}
      </p>
    </div>
  );
}
