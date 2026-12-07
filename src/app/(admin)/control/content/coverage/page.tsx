import Link from 'next/link';
import { StatStrip, type Stat } from '@/components/control/console/Console';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { CoverageView } from '@/components/control/CoverageView';
import { WordsProvider } from '@/components/app-shell/Words';
import { pageWords } from '@/components/app-shell/page-words';
import { withTenantContext } from '@/lib/auth/db';
import { getServerSession } from '@/lib/auth/server-session';
import { coverage } from '@/lib/content/coverage';
import { EMPTY_PILOT_SCOPE, readPilotScope } from '@/lib/content/pilot-scope';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { controlHeader } from '@/lib/nav/control-sections';

// Control → Content → Coverage (W9-D, docs/39 §4): what the library holds against the syllabus, unit by unit. The layout
// already admits only NetCyberAI staff; /api/control/content/coverage/export checks again for the export,
// and /api/control/content/pilot for the pilot scope (super_admin only, W12-D).
export const dynamic = 'force-dynamic';

export default async function CoveragePage() {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const data = session ? await withTenantContext(session, async (db) => ({ coverage: await coverage(db), scope: await readPilotScope(db) })) : null;
  const all = data?.coverage.all;
  const missing = data ? data.coverage.units.filter((u) => u.status === 'missing').length : 0;
  const requests = data ? data.coverage.totals.reduce((a, c) => a + c.openRequests, 0) : 0;
  // The numbers on top are the coverage the page already reads; each opens the unit table below.
  const stats: Stat[] = all
    ? [
        { id: 'units', label: t(lang, 'control.coverage.stat.units'), value: all.units.toLocaleString('en-IN') },
        { id: 'chapters', label: t(lang, 'control.coverage.stat.chapters'), value: all.chapters.toLocaleString('en-IN') },
        { id: 'published', label: t(lang, 'control.coverage.stat.published'), value: all.published.toLocaleString('en-IN'), note: all.publishedShare === null ? undefined : t(lang, 'control.coverage.stat.share', { n: all.publishedShare }), tone: all.publishedShare === null ? undefined : all.publishedShare >= 70 ? 'ok' : all.publishedShare >= 30 ? 'watch' : 'fault' },
        { id: 'missing', label: t(lang, 'control.coverage.stat.missing'), value: missing.toLocaleString('en-IN'), tone: missing > 0 ? 'watch' : 'ok', note: t(lang, 'control.coverage.stat.missing.note') },
        { id: 'requests', label: t(lang, 'control.coverage.stat.requests'), value: requests.toLocaleString('en-IN'), tone: requests > 0 ? 'info' : undefined, href: '/control/content/studio' },
      ]
    : [];
  return (
    <ModulePage
      title={t(lang, 'control.coverage.title')}
      purpose={t(lang, 'control.coverage.purpose')}
      about={t(lang, 'control.coverage.about')}
      {...controlHeader('/control/content', lang)}
      headerLang={lang}
      more={
        <Link href="/control/content" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-sapphire underline">
          {t(lang, 'control.coverage.back')}
        </Link>
      }
    >
      <WordsProvider words={pageWords(lang, '/control/content/coverage')}>
        {all && <div className="mb-4"><StatStrip stats={stats} label={t(lang, 'control.coverage.stat.aria')} /></div>}
        {data && <CoverageView initial={data.coverage} initialScope={data.scope ?? EMPTY_PILOT_SCOPE} canEdit={session?.role === 'super_admin'} />}
      </WordsProvider>
    </ModulePage>
  );
}
