import { getServerSession } from '@/lib/auth/server-session';
import { withTenantContext } from '@/lib/auth/db';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { LeadsView } from '@/components/control/LeadsView';
import { ConsoleTabs, pickTab, StatStrip, type Stat } from '@/components/control/console/Console';
import { WordsProvider } from '@/components/app-shell/Words';
import { pageWords } from '@/components/app-shell/page-words';
import { LEAD_STATUSES, leadCounts, listLeads, PAGE_SIZE, type LeadCounts, type LeadStatus } from '@/lib/control/leads';
import { autoReplyOn } from '@/lib/leads/reply';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { controlHeader } from '@/lib/nav/control-sections';

// Control → Leads (W7-L): every request the website brought in, newest first. The layout already admits only
// NetCyberAI staff; /api/control/leads checks again for every change, export and import.
// The console (C576): the counts by status on top (each opens the list on that status), then two tabs: the leads, and
// the tools (the automatic first reply, export and import).
export const dynamic = 'force-dynamic';

const TABS = ['leads', 'tools'] as const;

export default async function LeadsPage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const session = await getServerSession();
  const { lang } = getLang(session!.sub);
  const tab = pickTab(searchParams?.tab, TABS);
  const asked = Array.isArray(searchParams?.status) ? searchParams?.status[0] : searchParams?.status;
  const status = (LEAD_STATUSES as readonly string[]).includes(asked ?? '') ? (asked as string) : '';
  const empty: LeadCounts = { byStatus: {}, total: 0, oldestNewDays: null };
  const { first, autoReply, counts } = session
    ? await withTenantContext(session, async (db) => ({
        first: await listLeads(db, { status: (status || null) as LeadStatus | null, source: null, q: null }, 1),
        autoReply: await autoReplyOn(db),
        counts: await leadCounts(db),
      }))
    : { first: { leads: [], total: 0, page: 1, pageSize: PAGE_SIZE }, autoReply: true, counts: empty };

  const n = (s: string) => counts.byStatus[s] ?? 0;
  const fresh = n('new');
  const stats: Stat[] = [
    { id: 'total', label: t(lang, 'control.cc.leads.stat.total'), value: String(counts.total), tone: 'info', href: '/control/leads' },
    { id: 'new', label: t(lang, 'control.cc.leads.stat.new'), value: String(fresh), tone: fresh > 0 ? 'watch' : 'off', note: fresh > 0 && counts.oldestNewDays !== null ? t(lang, 'control.cc.leads.stat.new.old', { n: counts.oldestNewDays }) : t(lang, 'control.cc.leads.stat.new.note'), href: '/control/leads?status=new' },
    { id: 'progress', label: t(lang, 'control.cc.leads.stat.progress'), value: String(n('contacted') + n('qualified')), tone: 'info', note: t(lang, 'control.cc.leads.stat.progress.note'), href: '/control/leads?status=qualified' },
    { id: 'converted', label: t(lang, 'control.cc.leads.stat.converted'), value: String(n('converted')), tone: 'ok', href: '/control/leads?status=converted' },
    { id: 'closed', label: t(lang, 'control.cc.leads.stat.closed'), value: String(n('rejected') + n('duplicate')), tone: 'off', note: t(lang, 'control.cc.leads.stat.closed.note'), href: '/control/leads?status=rejected' },
  ];
  const tabs = [
    { id: 'leads', label: t(lang, 'control.cc.leads.tab.leads'), count: fresh, tone: 'watch' as const },
    { id: 'tools', label: t(lang, 'control.cc.leads.tab.tools') },
  ];

  return (
    <ModulePage title={t(lang, 'control.leads.title')} purpose={t(lang, 'control.leads.purpose')} {...controlHeader('/control/leads', lang)}>
      <StatStrip stats={stats} label={t(lang, 'control.cc.leads.stat.aria')} />
      <ConsoleTabs tabs={tabs} active={tab} base="/control/leads" label={t(lang, 'control.cc.leads.tabs.aria')} />
      <WordsProvider words={pageWords(lang, '/control/leads')}>
        <LeadsView initial={first} autoReply={autoReply} section={tab === 'tools' ? 'tools' : 'list'} initialStatus={status} />
      </WordsProvider>
    </ModulePage>
  );
}
