import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { BudgetView } from '@/components/communication/BudgetView';
import { CommunicationInsightsView } from '@/components/communication/CommunicationInsightsView';
import { CommunicationStripView } from '@/components/communication/CommunicationStrip';
import { MessagesView } from '@/components/communication/MessagesView';
import { NoticesShown } from '@/components/communication/NoticesShown';
import { NoticesView } from '@/components/communication/NoticesView';
import { ThreadsView } from '@/components/communication/ThreadsView';
import { TabLinks } from '@/components/engagement/parts';
import { getServerSession } from '@/lib/auth/server-session';
import { readTab, tabHref } from '@/lib/engagement/tabs';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { NOTICES_SHOW, readRange } from '@/lib/insights/screens';
import { isMessageState } from '@/lib/whatsapp/delivery';

// Communication (docs/25, P4), as an inbox with four more tabs (C578 school f):
//   Inbox     what parents wrote and the replies (staff: the principal, the office, a teacher for their own classes)
//   Notices   notices written by staff and approved by the principal (slice 7i, C191)
//   Delivery  every WhatsApp message of the school and where it got to (slice 7b, C183): the office
//   Budget    the month's WhatsApp spend: the office
//   Insights  how fast the school answers, parents who read nothing, Pulse replies: the office
// ?state=&from=&to= comes from a dashboard number (C203): it opens Delivery, on those rows.
// ?show=notices comes from the dashboard's "Notices waiting for approval": it opens Notices with those listed first
// and the notices list told so, so a change made there has them read again (C210).
type Tab = 'inbox' | 'notices' | 'delivery' | 'budget' | 'insights';
const TABS: readonly Tab[] = ['inbox', 'notices', 'delivery', 'budget', 'insights'];
type Search = { state?: string; from?: string; to?: string; show?: string; tab?: string; thread?: string };

export default async function CommunicationPage({ searchParams = {} }: { searchParams?: Search }) {
  const off = await moduleOffReason('communication');
  if (off) return <ModuleOffPage moduleId="communication" reason={off} />;
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const office = session?.role === 'principal' || session?.role === 'school_admin';
  const staff = office || session?.role === 'teacher';
  const range = readRange(searchParams) ?? undefined;
  const state = isMessageState(searchParams.state) ? searchParams.state : undefined;
  const opened = Boolean(range || state);
  const noticesShown = searchParams.show === NOTICES_SHOW;
  const allowed: Tab[] = TABS.filter((x) => (x === 'inbox' || x === 'notices' ? staff : office));
  // A dashboard number's address names its tab; otherwise ?tab=, otherwise the first the person may use.
  const asked = opened && allowed.includes('delivery') ? 'delivery' : noticesShown && allowed.includes('notices') ? 'notices' : readTab(searchParams.tab, allowed);
  const tab: Tab = asked ?? allowed[0] ?? 'delivery';
  const keep = tab === 'delivery' ? ['state', 'from', 'to'] : tab === 'notices' ? ['show'] : [];
  const link = (id: Tab) => tabHref('/app/communication', searchParams as Record<string, string | undefined>, id, id === tab ? keep : []);
  const label: Record<Tab, string> = { inbox: t(lang, 'c578f.tab.inbox'), notices: t(lang, 'c578f.tab.notices'), delivery: t(lang, 'c578f.tab.delivery'), budget: t(lang, 'c578f.tab.budget'), insights: t(lang, 'c578f.tab.insights') };
  const body =
    tab === 'inbox' ? (
      <ThreadsView open={searchParams.thread} />
    ) : tab === 'notices' ? (
      <>
        {noticesShown && <NoticesShown />}
        <NoticesView shownAbove={noticesShown} />
      </>
    ) : tab === 'delivery' ? (
      <MessagesView mayRead={office} initialState={state} range={range} />
    ) : tab === 'budget' ? (
      <BudgetView />
    ) : (
      <CommunicationInsightsView />
    );
  return (
    <ModulePage moduleId="communication" help="message-states" tour="communication" title={t(lang, 'msg.page.title')} purpose={t(lang, 'msg.page.purpose')} about={t(lang, 'msg.page.about')}>
      <div className="flex min-w-0 flex-col gap-4">
        <CommunicationStripView />
        <TabLinks label={t(lang, 'c578f.tabs.label')} current={tab} tabs={allowed.map((id) => ({ id, label: label[id], href: link(id) }))} />
        {body}
      </div>
    </ModulePage>
  );
}
