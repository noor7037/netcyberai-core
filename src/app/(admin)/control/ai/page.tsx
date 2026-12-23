import Link from 'next/link';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { AiControls } from '@/components/control/ai/AiControls';
import { AI_TABS } from '@/components/control/ai/ai-tabs';
import { pickTab } from '@/components/control/console/Console';
import { LatencyTiles } from '@/components/control/ai/LatencyTiles';
import { TutorUseTiles } from '@/components/control/ai/TutorUseTiles';
import { loadTutorUse } from '@/lib/ai/tutor-use';
import { loadLatencyTiles } from '@/lib/ai/latency';
import { loadAiOverview, loadAiRouting, providerChoices } from '@/lib/ai/control';
import { withTenantContext } from '@/lib/auth/db';
import { getServerSession } from '@/lib/auth/server-session';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { WordsProvider } from '@/components/app-shell/Words';
import { pageWords } from '@/components/app-shell/page-words';
import { controlHeader } from '@/lib/nav/control-sections';

// Control → AI (docs/family-app/10 §3, C249): the AI services and their clearance for children's words, each
// service's key (write-only: its last four characters, who saved it and when), the features with their service,
// model, prompt version and on switch, today's and this month's counts, the daily limit per family, and the recent
// changes with one-step undo; and (G3, C371) each feature's route as Primary, Backup 1 and Backup 2 with promote and
// rollback, each service's state, and the recent attempts from the usage ledger. The founder only (the layout), and only after the authenticator's step (aal2).

export const dynamic = 'force-dynamic';

export default async function AiControlPage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const strong = session?.aal === 'aal2';
  // The layout has already refused anyone but the founder; this runs as nca_super.
  const data = session && strong ? await withTenantContext(session, async (db) => ({ ...(await loadAiOverview(db)), routing: await loadAiRouting(db), latency: await loadLatencyTiles(db), tutorUse: await loadTutorUse(db) })) : null;
  const tab = pickTab(searchParams?.tab, AI_TABS);
  const { latency, tutorUse, ...overview } = data ?? { latency: null, tutorUse: null };
  return (
    <ModulePage
      title={t(lang, 'control.ai.title')}
      purpose={t(lang, 'control.ai.purpose')}
      about={t(lang, 'control.ai.about')}
      {...controlHeader('/control/ai', lang)}
      headerLang={lang}
      more={
        <div className="flex flex-wrap gap-x-6">
          <Link href="/control/ai/lab" data-ai-lab-link className="inline-flex min-h-[44px] items-center text-sm font-semibold text-sapphire underline">
            {t(lang, 'control.ai.lab.link')}
          </Link>
          <Link href="/control/ai/health" data-ai-health-link className="inline-flex min-h-[44px] items-center text-sm font-semibold text-sapphire underline">
            {t(lang, 'control.ai.health.link')}
          </Link>
        </div>
      }
      notice={
        !strong ? (
          <p data-ai-need-aal2 className="rounded-md border border-slate/20 bg-off-white px-3 py-2 text-sm font-semibold text-slate">{t(lang, 'control.ai.needAal2')}</p>
        ) : data && !data.keyReady ? (
          <p data-ai-no-server-key className="rounded-md border border-red-800/30 px-3 py-2 text-sm font-semibold text-red-800">{t(lang, 'control.ai.noServerKey')}</p>
        ) : undefined
      }
    >
      <WordsProvider words={pageWords(lang, '/control/ai')}>
      {data && (
        <AiControls
          tab={tab}
          initial={{ ...(overview as Omit<typeof data, 'latency' | 'tutorUse'>), providerChoices: providerChoices() }}
          usageTop={
            <>
              {tutorUse && <TutorUseTiles use={tutorUse} lang={lang} />}
              {latency && <LatencyTiles tiles={latency} lang={lang} />}
            </>
          }
        />
      )}
      </WordsProvider>
    </ModulePage>
  );
}
