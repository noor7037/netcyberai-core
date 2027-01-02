'use client';

import { useEffect, useState } from 'react';
import type { Form6Advisory as Advisory } from '@/lib/compliance/form6';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/components/ui/Toast';
import { useT } from '@/components/app-shell/LangContext';
import { RetentionRules } from './RetentionRules';

export function ComplianceView({ canManage }: { canManage: boolean }) {
  const [advisory, setAdvisory] = useState<Advisory | null>(null);
  const toast = useToast();
  const { t } = useT();

  useEffect(() => {
    fetch('/api/app/compliance/form6')
      .then((r) => r.json())
      .then(setAdvisory)
      .catch(() => setAdvisory(null));
  }, []);

  async function toggleMute() {
    if (!advisory) return;
    const res = await fetch('/api/app/compliance/form6', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ muted: !advisory.advisoryMuted }),
    });
    if (!res.ok) {
      toast.show('Could not update', 'danger');
      return;
    }
    setAdvisory((prev) => (prev ? { ...prev, advisoryMuted: !prev.advisoryMuted } : prev));
    toast.show('Setting recorded', 'success');
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-lg border border-slate/10 p-4">
        <h2 className="mb-2 text-base font-semibold text-slate">Haryana Form 6 fee advisory</h2>
        {advisory === null ? (
          <p className="text-sm text-slate/70">Loading…</p>
        ) : !advisory.jurisdictionApplies ? (
          <p className="text-sm text-slate/70">Does not apply — this school's jurisdiction is not Haryana (IN-HR).</p>
        ) : advisory.advisoryMuted ? (
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate/70">Fee advisory notices are hidden for this school. This setting is recorded.</p>
            {canManage && (
              <button type="button" onClick={toggleMute} className="text-sm font-semibold text-sapphire">
                Show again
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3 text-sm">
            <div>
              <p className="text-slate/70">Current-year CPI</p>
              {advisory.cpiState === 'unknown' ? (
                <Badge variant="warning">CPI not configured</Badge>
              ) : (
                <p className="text-slate">
                  {advisory.cpiPercent}% (source: {advisory.cpiSource ?? '—'}) — permissible increase up to{' '}
                  {advisory.permissibleIncreasePercent}%
                </p>
              )}
              {advisory.proposedIncreasePercent != null && (
                <Badge variant={advisory.cpiState === 'above_advisory' ? 'danger' : 'success'}>
                  Largest rise, {advisory.worstClass}: {advisory.proposedIncreasePercent.toFixed(1)}% —{' '}
                  {advisory.cpiState === 'above_advisory' ? 'above advisory' : 'within advisory'}
                </Badge>
              )}
              {advisory.cpiState === 'no_comparison' && <Badge variant="warning">{t('cdk.f6.cannotTell')}</Badge>}
            </div>
            <div>
              <p className="text-slate/70">Filing deadline</p>
              {advisory.deadlineState === 'unknown' ? (
                <Badge variant="warning">Filing deadline not configured</Badge>
              ) : (
                <p className="text-slate">
                  {advisory.filingDeadline} (source: {advisory.filingDeadlineSource ?? '—'}) —{' '}
                  <Badge variant={advisory.deadlineState === 'past_deadline' ? 'danger' : 'neutral'}>
                    {advisory.deadlineState === 'past_deadline' ? 'past deadline' : 'before deadline'}
                  </Badge>
                </p>
              )}
            </div>
            <p className="text-xs text-slate/70">
              A guide, not legal advice, and it never stops you. Each class is compared with the year before. The compliance desk
              shows every class, and is where a new pay commission year is switched on.
            </p>
            {canManage && (
              <button type="button" onClick={toggleMute} className="min-h-[44px] self-start text-sm font-semibold text-slate/70">
                Hide fee advisory notices
              </button>
            )}
          </div>
        )}
      </section>

      <RetentionRules canManage={canManage} />
    </div>
  );
}
