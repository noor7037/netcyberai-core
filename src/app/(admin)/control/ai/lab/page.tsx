import Link from 'next/link';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { QualityLab } from '@/components/control/ai/QualityLab';
import { caseSummaries } from '@/lib/ai/lab/cases';
import { curriculumList } from '@/lib/ai/lab/curriculum-cases';
import { listLabRuns, loadLabSetup } from '@/lib/ai/lab/store';
import { loadReplyChecks } from '@/lib/ai/gateway/ledger';
import { StatStrip, type Stat } from '@/components/control/console/Console';
import { ReplyChecksView } from '@/components/control/ai/ReplyChecksView';
import { indiaDate } from '@/lib/time/india';
import { withTenantContext } from '@/lib/auth/db';
import { getServerSession } from '@/lib/auth/server-session';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { WordsProvider } from '@/components/app-shell/Words';
import { pageWords } from '@/components/app-shell/page-words';
import { controlHeader } from '@/lib/nav/control-sections';

// Control → AI → Quality Lab (G4, C372): the same made-up questions to two to four models side by side, scored 1–5 by
// the founder and exported. The founder only (the layout), and only after the authenticator's step (aal2), as
// Control → AI. With no provider key that opens, the screen says Not configured. Below it, the safety checks each real
// reply took over the last week (C390), from control.ai_reply_checks.

export const dynamic = 'force-dynamic';

export default async function QualityLabPage() {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const strong = session?.aal === 'aal2';
  // The numbers on top come from what the page already loads: the lab's questions and runs, and last week's reply checks.
  const stats = (d: { setup: unknown; runs: unknown[]; curriculum: { total: number }; checks: { replies: number; checks: number }[] }): Stat[] => {
    const replies = d.checks.reduce((a, c) => a + c.replies, 0);
    const checks = d.checks.reduce((a, c) => a + c.checks, 0);
    return [
      { id: 'cases', label: t(lang, 'control.ai.lab.stat.cases'), value: String(caseSummaries().length + d.curriculum.total) },
      { id: 'runs', label: t(lang, 'control.ai.lab.stat.runs'), value: String(d.runs.length), note: t(lang, 'control.ai.lab.stat.runsNote') },
      { id: 'replies', label: t(lang, 'control.ai.lab.stat.replies'), value: replies.toLocaleString('en-IN'), note: t(lang, 'control.ai.lab.stat.repliesNote') },
      { id: 'checks', label: t(lang, 'control.ai.lab.stat.checks'), value: replies > 0 ? (Math.round((checks / replies) * 10) / 10).toString() : '0' },
    ];
  };
  // The layout has already refused anyone but the founder; this runs as nca_super.
  const data = session && strong ? await withTenantContext(session, async (db) => ({ setup: await loadLabSetup(db), runs: await listLabRuns(db), curriculum: await curriculumList(db), checks: await loadReplyChecks(db, indiaDate()) })) : null;
  return (
    <ModulePage
      title={t(lang, 'control.ai.lab.title')}
      purpose={t(lang, 'control.ai.lab.purpose')}
      about={t(lang, 'control.ai.lab.about')}
      {...controlHeader('/control/ai', lang)}
      headerLang={lang}
      more={
        <Link href="/control/ai" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-sapphire underline">
          {t(lang, 'control.ai.lab.backToAi')}
        </Link>
      }
      notice={!strong ? <p data-lab-need-aal2 className="rounded-md border border-slate/20 bg-off-white px-3 py-2 text-sm font-semibold text-slate">{t(lang, 'control.ai.lab.needAal2')}</p> : undefined}
    >
      <WordsProvider words={pageWords(lang, '/control/ai/lab')}>
      {data && (
        <div className="flex flex-col gap-4">
          <StatStrip stats={stats(data)} label={t(lang, 'control.ai.lab.stat.aria')} />
          <QualityLab initial={{ ...data.setup, cases: [...caseSummaries(), ...data.curriculum.cases], curriculumTotal: data.curriculum.total, scopes: data.curriculum.scopes, runs: data.runs }} />
          <ReplyChecksView rows={data.checks} lang={lang} />
        </div>
      )}
      </WordsProvider>
    </ModulePage>
  );
}
