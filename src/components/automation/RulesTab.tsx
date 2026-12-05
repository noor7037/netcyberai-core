'use client';

import { useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { Badge } from '@/components/ui/Badge';
import type { RuleView } from '@/lib/automation/store';
import { explainError } from '@/lib/errors/catalogue';
import type { MessageKey } from '@/lib/i18n';

// The prebuilt rules, each on or off (C570). The principal and the school admin switch them; a rule that is on runs each
// night after midnight in India. A change is read again from the server, so the screen shows what is saved.
const TAP = 'min-h-[44px] rounded-md px-5 text-sm font-semibold disabled:opacity-60';

export function RulesTab({ rules, reload }: { rules: RuleView[]; reload: () => Promise<void> }) {
  const { t, lang } = useT();
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const change = async (rule: RuleView, body: { enabled?: boolean; settings?: { familyDraft: boolean } }, saved: MessageKey) => {
    setBusy(rule.key);
    setNote(null);
    const res = await fetch(`/api/app/automation/rules/${rule.key}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    const got = res ? await res.json().catch(() => null) : null;
    setNote(res?.ok ? { ok: true, text: t(saved) } : { ok: false, text: explainError(got, t('auto.err.other'), lang, res?.status) });
    await reload();
    setBusy(null);
  };

  return (
    <div className="flex flex-col gap-3">
      {note && (
        <p role={note.ok ? 'status' : 'alert'} data-automation-note={note.ok ? 'ok' : 'error'} className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">
          {note.text}
        </p>
      )}
      <ul className="flex flex-col gap-3">
        {rules.map((rule) => (
          <li key={rule.key} data-automation-rule={rule.key} data-enabled={rule.enabled} className="flex flex-col gap-3 rounded-lg border border-slate/10 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="min-w-0 break-words text-base font-bold text-slate">{t(`auto.rule.${rule.key}.name` as MessageKey)}</h3>
              <Badge variant={rule.enabled ? 'success' : 'neutral'}>{rule.enabled ? t('auto.rule.on') : t('auto.rule.off')}</Badge>
            </div>
            <p className="text-sm text-slate/80">{t(`auto.rule.${rule.key}.what` as MessageKey)}</p>
            <p className="text-sm text-slate/70">{t('auto.rule.runsNightly')}</p>
            <label className="flex min-h-[44px] items-center gap-3 text-sm text-slate">
              <input
                type="checkbox"
                className="h-5 w-5"
                checked={rule.settings.familyDraft !== false}
                disabled={busy === rule.key}
                onChange={(e) => void change(rule, { settings: { familyDraft: e.target.checked } }, 'auto.rule.saved.settings')}
              />
              {t('auto.rule.familyDraft')}
            </label>
            <div>
              <button
                type="button"
                disabled={busy === rule.key}
                onClick={() => void change(rule, { enabled: !rule.enabled }, rule.enabled ? 'auto.rule.saved.off' : 'auto.rule.saved.on')}
                className={`${TAP} ${rule.enabled ? 'border border-slate/20 text-slate' : 'bg-sapphire text-white'}`}
              >
                {rule.enabled ? t('auto.rule.turnOff') : t('auto.rule.turnOn')}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
