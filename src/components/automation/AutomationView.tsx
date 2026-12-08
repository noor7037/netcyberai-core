'use client';

import { useCallback, useEffect, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { AiToolShell } from '@/components/ai-tools/AiToolShell';
import type { DraftView, RuleView, RunView } from '@/lib/automation/store';
import { explainError } from '@/lib/errors/catalogue';
import { ApprovalsTab } from './ApprovalsTab';
import { RulesTab } from './RulesTab';
import { RunsTab } from './RunsTab';

// Automation OS v1 (C570): three tabs. Rules (the prebuilt list, on or off), Approvals (the messages that wait for the
// principal) and Runs (the record of every run). The screen reads /api/app/automation/rules for the first two and
// .../runs for the third; after any change it reads again, so it always shows what is true now.

type Data = { rules: RuleView[]; drafts: DraftView[]; mayDecide: boolean };

export function AutomationView() {
  const { t, lang } = useT();
  const [data, setData] = useState<Data | null>(null);
  const [runs, setRuns] = useState<RunView[]>([]);
  const [failed, setFailed] = useState<{ body: unknown; status?: number } | null>(null);

  const load = useCallback(async () => {
    const [a, b] = await Promise.all([fetch('/api/app/automation/rules').catch(() => null), fetch('/api/app/automation/runs').catch(() => null)]);
    const got = a ? await a.json().catch(() => null) : null;
    const ran = b ? await b.json().catch(() => null) : null;
    if (a?.ok && got) {
      setData(got as Data);
      setRuns(b?.ok && ran ? (ran.runs as RunView[]) : []);
      setFailed(null);
    } else setFailed({ body: got, status: a?.status });
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  if (failed && !data) {
    return (
      <div role="alert" data-automation="failed" className="flex flex-col items-start gap-3 rounded-md bg-off-white px-3 py-2 text-sm text-slate">
        <p>{explainError(failed.body, t('auto.failed'), lang, failed.status)}</p>
        <button type="button" onClick={() => void load()} className="min-h-[44px] rounded-md border border-slate/20 px-4 font-semibold text-slate">
          {t('auto.retry')}
        </button>
      </div>
    );
  }
  if (!data) return null;
  const waiting = data.drafts.filter((d) => d.state === 'waiting').length;
  const on = data.rules.filter((r) => r.enabled).length;
  return (
    <div data-automation="ready">
      <AiToolShell
        id="automation"
        line={t('c578i.line.auto')}
        label={t('auto.tabs.label')}
        stats={[
          { id: 'waiting', label: t('c578i.auto.waiting'), value: waiting, tab: 'approvals', attention: waiting > 0 },
          { id: 'rules', label: t('c578i.auto.rulesOn'), value: `${on}/${data.rules.length}`, tab: 'rules' },
          { id: 'runs', label: t('c578i.auto.runs'), value: runs.length, tab: 'runs' },
        ]}
        tabs={[
          { id: 'approvals', label: t('auto.tab.approvals'), count: waiting, content: <ApprovalsTab drafts={data.drafts} mayDecide={data.mayDecide} reload={load} /> },
          { id: 'rules', label: t('auto.tab.rules'), content: <RulesTab rules={data.rules} reload={load} /> },
          { id: 'runs', label: t('auto.tab.runs'), content: <RunsTab runs={runs} /> },
        ]}
      />
    </div>
  );
}
