import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { TabLinks } from '@/components/engagement/parts';
import { NeedsHelpView } from '@/components/pulse/NeedsHelpView';
import { PulseDraftsView } from '@/components/pulse/PulseDraftsView';
import { PulseSentList } from '@/components/pulse/PulseSentList';
import { PulseShown } from '@/components/pulse/PulseShown';
import { PulseStripView } from '@/components/pulse/PulseStrip';
import { readTab, tabHref } from '@/lib/engagement/tabs';
import { getServerSession } from '@/lib/auth/server-session';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { moduleById } from '@/lib/contracts/modules';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { readRange } from '@/lib/insights/screens';

// Daily Pulse (docs/20 5f). What is live in P2: today's messages, prepared
// from "taught today" and the day's homework in three languages (C151), and
// the "needs help" queue (D6, C148). Sending starts with WhatsApp in P4, and
// the page says so.
// ?show=sent&from=&to= comes from a dashboard number and lists the messages sent for those days (C203). The
// messages list below is told so, and a message sent there has that list read again (C210). The needs-help queue
// changes nothing that list counts.
// C578 school f: three tabs (?tab=today | help | sent) under a strip of numbers. Today's messages come first; the
// needs-help queue and the messages sent this week each have their own tab. The sent-for-days list (?show=sent) stays
// above Today's messages.
// ?fill=<message> comes from Teacher Copilot (W20-C): that message's English box opens with the teacher's approved words.
type Tab = 'today' | 'help' | 'sent';
const TABS: readonly Tab[] = ['today', 'help', 'sent'];

export default async function PulsePage({ searchParams = {} }: { searchParams?: { show?: string; from?: string; to?: string; fill?: string; tab?: string } }) {
  // The coordinator too (W14-A): My Day's open follow-ups open the needs-help queue here.
  const off = await moduleOffReason('pulse', { roles: [...moduleById('pulse').roles, 'academic_coordinator'] });
  if (off) return <ModuleOffPage moduleId="pulse" reason={off} />;
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const range = readRange(searchParams);
  const sent = searchParams.show === 'sent' ? range : null;
  const tab: Tab = readTab(searchParams.tab, TABS) ?? 'today';
  const label: Record<Tab, string> = { today: t(lang, 'c578f.pulse.tab.today'), help: t(lang, 'c578f.pulse.tab.help'), sent: t(lang, 'c578f.pulse.tab.sent') };
  return (
    <ModulePage moduleId="pulse" help="needs-help-queue" tour="pulse" title={t(lang, 'help2.title')} purpose={t(lang, 'help2.purpose')}>
      <div className="flex min-w-0 flex-col gap-4">
        <PulseStripView />
        <TabLinks label={t(lang, 'c578f.tabs.label')} current={tab} tabs={TABS.map((id) => ({ id, label: label[id], href: tabHref('/app/pulse', searchParams as Record<string, string | undefined>, id, id === tab && id === 'today' ? ['show', 'from', 'to'] : []) }))} />
        {tab === 'today' && sent && <PulseShown range={sent} />}
        {tab === 'today' && <PulseDraftsView shownAbove={sent !== null} fill={isUuid(searchParams.fill) ? searchParams.fill : undefined} />}
        {tab === 'help' && <NeedsHelpView />}
        {tab === 'sent' && <PulseSentList />}
      </div>
    </ModulePage>
  );
}
