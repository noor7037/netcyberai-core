'use client';

import { useEffect, useState } from 'react';
import { InfoTip } from '@/components/app-ui/InfoTip';
import { useT } from '@/components/app-shell/LangContext';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import type { MessageKey } from '@/lib/i18n';

// How long the school keeps each kind of record (C724): its own written rule, one per kind. Every school has all eight
// from the day it is made (the database gives them). Nothing is deleted because of a rule, and the page says so.

export interface RetentionRule {
  policy_id: string;
  category: string;
  // null: kept for good. The database sends a numeric as text.
  retention_years: number | string | null;
  // The school's own note, if it wrote one; otherwise the page explains the kind of record itself.
  notes: string | null;
}

// What was typed: a whole number of years, null for an empty box (for good), or undefined when it is neither.
export function typedYears(typed: string): number | null | undefined {
  const text = typed.trim();
  if (text === '') return null;
  return /^[1-9]\d?$/.test(text) ? Number(text) : undefined;
}

const years = (rule: RetentionRule) => (rule.retention_years === null ? null : Number(rule.retention_years));

export function RetentionList({ rules, canManage, onSave }: { rules: RetentionRule[]; canManage: boolean; onSave: (category: string, years: number | null) => void }) {
  const { t } = useT();
  // Every kind whose box holds something that is not a number of years: each keeps its message until it is put right.
  const [wrong, setWrong] = useState<readonly string[]>([]);
  return (
    <ul className="flex flex-col gap-2 text-sm" data-retention-rules>
      {rules.map((rule) => {
        const name = t(`retention.kind.${rule.category}` as MessageKey);
        const kept = years(rule);
        return (
          <li key={rule.category} className="flex flex-wrap items-center gap-x-1 gap-y-2 rounded-md border border-slate/10 p-3">
            {canManage ? (
              <div className="w-full max-w-xs">
                <Input
                  id={`retention-${rule.category}`}
                  inputMode="numeric"
                  label={name}
                  defaultValue={kept ?? ''}
                  placeholder={t('retention.forGood')}
                  error={wrong.includes(rule.category) ? t('retention.wrong') : undefined}
                  onBlur={(e) => {
                    const next = typedYears(e.currentTarget.value);
                    setWrong((all) => [...all.filter((c) => c !== rule.category), ...(next === undefined ? [rule.category] : [])]);
                    // Passing through the box saves nothing.
                    if (next !== undefined && next !== kept) onSave(rule.category, next);
                  }}
                />
              </div>
            ) : (
              <p className="font-medium text-slate">{name}</p>
            )}
            <InfoTip label={name}>{rule.notes ?? t(`retention.about.${rule.category}` as MessageKey)}</InfoTip>
            <span className="ml-auto text-slate">{kept === null ? t('retention.forGood') : t(kept === 1 ? 'retention.oneYear' : 'retention.years', { n: String(kept) })}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function RetentionRules({ canManage }: { canManage: boolean }) {
  const { t } = useT();
  const toast = useToast();
  const [rules, setRules] = useState<RetentionRule[] | 'loading' | 'failed'>('loading');

  useEffect(() => {
    fetch('/api/app/compliance/retention')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('not read'))))
      .then((b) => setRules(b.policies))
      .catch(() => setRules('failed'));
  }, []);

  async function save(category: string, next: number | null) {
    const res = await fetch('/api/app/compliance/retention', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category, retentionYears: next }),
    }).catch(() => null);
    if (!res?.ok) {
      toast.show(t('retention.notSaved'), 'danger');
      return;
    }
    const saved = (await res.json()) as RetentionRule;
    setRules((all) => (Array.isArray(all) ? all.map((r) => (r.category === category ? saved : r)) : all));
    toast.show(t('retention.saved'), 'success');
  }

  return (
    <section className="rounded-lg border border-slate/10 p-4">
      <h2 className="mb-1 text-base font-semibold text-slate">{t('retention.title')}</h2>
      <p className="mb-3 text-sm text-slate/70">{t(canManage ? 'retention.how' : 'retention.howRead')}</p>
      {rules === 'loading' ? (
        <p className="text-sm text-slate/70">{t('retention.loading')}</p>
      ) : rules === 'failed' ? (
        <p role="alert" className="text-sm text-slate">{t('retention.failed')}</p>
      ) : (
        <RetentionList rules={rules} canManage={canManage} onSave={(category, next) => void save(category, next)} />
      )}
    </section>
  );
}
