import Link from 'next/link';
import { StatStrip, type Stat } from '@/components/control/console/Console';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { HubEntriesView } from '@/components/control/content/HubEntriesView';
import { withTenantContext } from '@/lib/auth/db';
import { getServerSession } from '@/lib/auth/server-session';
import { listHubEntriesForControl } from '@/lib/content/hub-entries';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { WordsProvider } from '@/components/app-shell/Words';
import { pageWords } from '@/components/app-shell/page-words';
import { controlHeader } from '@/lib/nav/control-sections';

// Control → Content → Hubs (W4-3, C387): the entries the Career Hub, the Exam Portal and Schemes & Scholarships show.
// NetCyberAI staff only (the layout refuses anyone else); the list is read as the platform role.
export const dynamic = 'force-dynamic';

export default async function HubsPage() {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const entries = session ? await withTenantContext(session, (db) => listHubEntriesForControl(db)) : null;
  const count = (f: (e: NonNullable<typeof entries>[number]) => boolean) => (entries ? entries.filter(f).length : 0);
  // The numbers on top are the entries the page already lists: live, in draft, withdrawn, and live ones past their review date.
  const stats: Stat[] = entries
    ? [
        { id: 'published', label: t(lang, 'control.hubs.stat.published'), value: String(count((e) => e.status === 'published')), tone: 'ok' },
        { id: 'draft', label: t(lang, 'control.hubs.stat.draft'), value: String(count((e) => e.status === 'draft')), tone: count((e) => e.status === 'draft') > 0 ? 'watch' : undefined },
        { id: 'withdrawn', label: t(lang, 'control.hubs.stat.withdrawn'), value: String(count((e) => e.status === 'withdrawn')) },
        { id: 'expired', label: t(lang, 'control.hubs.stat.expired'), value: String(count((e) => e.expired)), tone: count((e) => e.expired) > 0 ? 'fault' : 'ok', note: t(lang, 'control.hubs.stat.expired.note') },
      ]
    : [];
  return (
    <ModulePage title={t(lang, 'control.hubs.title')} purpose={t(lang, 'control.hubs.purpose')} about={t(lang, 'control.hubs.about')} {...controlHeader('/control/content', lang)} eyebrow={t(lang, 'control.content.title')} headerLang={lang}
      more={
        <Link href="/control/content" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-sapphire underline">
          {t(lang, 'control.content.title')}
        </Link>
      }
    >
      <WordsProvider words={pageWords(lang, '/control/content/hubs')}>
      {entries && (
        <div className="flex flex-col gap-4">
          <StatStrip stats={stats} label={t(lang, 'control.hubs.stat.aria')} />
          <HubEntriesView initial={entries} />
        </div>
      )}
      </WordsProvider>
    </ModulePage>
  );
}
