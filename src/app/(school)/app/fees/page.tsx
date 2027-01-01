import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { FeesBankView } from '@/components/fees/FeesBankView';
import { FeesCollectView } from '@/components/fees/FeesCollectView';
import { FeesDuesView } from '@/components/fees/FeesDuesView';
import { FeesFirstLoad } from '@/components/fees/FeesFirstLoad';
import { FeesVerifyView } from '@/components/fees/FeesVerifyView';
import { FeesRecoveryView } from '@/components/fees/FeesRecoveryView';
import { FeesSetupView } from '@/components/fees/FeesSetupView';
import { FeesSummaryStrip } from '@/components/fees/FeesSummaryStrip';
import { PageTabs } from '@/components/records/PageTabs';
import { FeesShown } from '@/components/fees/FeesShown';
import { Form6Panel } from '@/components/compliance/Form6Panel';
import { withTenantContext } from '@/lib/auth/db';
import { computeForm6Advisory, type Form6Advisory } from '@/lib/compliance/form6';
import { isFeesShow, readRange, type FeesShow } from '@/lib/insights/screens';
import { getServerSession } from '@/lib/auth/server-session';
import { FINANCE } from '@/lib/fees/structures';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { t, type MessageKey } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';

// Fees (docs/23, P3). Live so far: fee heads and each class's versioned fee
// structure (6a, C157); raising a month's dues, concessions and RTE marks
// (6b, C159). Payments and receipts follow; the page says what is not there yet.
// ?show=<filter> (with ?from=&to= for receipts) comes from a dashboard number and lists the rows behind it (C203).
// The parts below are told that a list is drawn above them, so a change made there has that list read again (C210).
// C688: Fees opens on Collect, the counter's own work: find the child, the amount, the receipt. A dashboard number or a
// My Day card that names a list (?show=) opens the tab that list belongs to. The UPI payments parents reported are
// checked against the bank, so they stand on Payments, whose tab says how many wait.
const TABS = ['collect', 'dues', 'payments', 'plans', 'more'] as const;
const TAB_OF: Record<FeesShow, (typeof TABS)[number]> = { overdue: 'dues', owed: 'dues', promises: 'dues', collected: 'payments', verify: 'payments' };

export default async function FeesPage({ searchParams = {} }: { searchParams?: { show?: string; from?: string; to?: string; tab?: string } }) {
  const off = await moduleOffReason('fees');
  if (off) return <ModuleOffPage moduleId="fees" reason={off} />;
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const shown = isFeesShow(searchParams.show) ? searchParams.show : null;
  const tab = TABS.find((x) => x === searchParams.tab) ?? (shown ? TAB_OF[shown] : 'collect');
  // Each tab carries the other address parts (?show=, ?from=, ?to=) along.
  const keep = new URLSearchParams(Object.entries(searchParams).filter(([k, v]) => k !== 'tab' && typeof v === 'string') as [string, string][]).toString();
  const toVerify =
    session?.schoolId && FINANCE.includes(session.role)
      ? await withTenantContext(session, async (db) => Number((await db.query(`select count(*) as c from payment_reports where school_id = $1 and status in ('reported', 'awaiting_principal')`, [session.schoolId])).rows[0]?.c ?? 0)).catch(() => 0)
      : 0;
  const tabs = TABS.map((id) => ({ id, href: `/app/fees?tab=${id}${keep ? `&${keep}` : ''}`, label: t(lang, `c578h.fee.tab.${id}` as MessageKey), badge: id === 'payments' ? toVerify : null }));
  // The accountant reads Haryana's Form 6 advisory here, read-only (C230-A, C232 part B): the same advisory the
  // compliance desk shows, worked out from the fee structures, with no qualification data. Worked out on the server, so
  // the page still opens with one data call (C180). Nothing when Form 6 does not apply to the school.
  const schoolId = session?.schoolId ?? null;
  const form6: Form6Advisory | null =
    session && schoolId && session.role === 'accountant'
      ? await withTenantContext(session, async (client) => {
          const { rows } = await client.query(`select jurisdiction from schools where school_id = $1`, [schoolId]);
          return computeForm6Advisory(client, schoolId, String(rows[0]?.jurisdiction ?? ''));
        }).catch(() => null)
      : null;
  return (
    <ModulePage moduleId="fees" help="take-fee-payment" tour="fees" title={t(lang, 'fee.title')} purpose={t(lang, 'fee.purpose')} about={<>{t(lang, 'fee.about')} {t(lang, 'fee.notYet')}</>}>
      <FeesFirstLoad key={tab} shownAbove={shown !== null || toVerify > 0}>
      <div className="flex flex-col gap-4">
        {shown && <FeesShown show={shown} range={readRange(searchParams)} />}
        {tab !== 'collect' && <FeesSummaryStrip />}
        <PageTabs label={t(lang, 'c578h.fee.tabs')} tabs={tabs} current={tab} />
        {tab === 'dues' && (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
            <FeesRecoveryView />
            <details data-raise-dues className="rounded-lg border border-slate/10 bg-white lg:sticky lg:top-4">
              <summary className="flex min-h-[44px] cursor-pointer items-center px-4 text-base font-bold text-slate">{t(lang, 'c578h.fee.raise')}</summary>
              <div className="px-4 pb-4"><FeesDuesView /></div>
            </details>
          </div>
        )}
        {tab === 'collect' && (
          <>
            <div className="max-w-3xl"><FeesCollectView part="collect" /></div>
            <FeesSummaryStrip />
          </>
        )}
        {tab === 'payments' && (
          <>
            <FeesVerifyView />
            <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
              <FeesCollectView part="receipts" />
              <FeesBankView />
            </div>
          </>
        )}
        {tab === 'plans' && <FeesSetupView />}
        {tab === 'more' && (
          <div className="flex flex-col gap-4">
            <ul data-fees-more className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {([['/app/settings?tab=payments', 'c578h.fee.more.pay'], ['/app/fees/rte', 'c578h.fee.more.rte'], ['/app/fees?tab=payments', 'c578h.fee.more.receipts']] as const).filter(([href]) => !href.startsWith('/app/settings') || session?.role === 'principal' || session?.role === 'school_admin').map(([href, key]) => (
                <li key={href}>
                  <a href={href} className="flex h-full min-h-[44px] flex-col gap-1 rounded-2xl border border-slate/10 bg-white p-4 text-sm text-slate shadow-sm hover:bg-slate/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal">
                    <span className="text-base font-bold">{t(lang, key)}</span>
                    <span>{t(lang, `${key}.d` as MessageKey)}</span>
                  </a>
                </li>
              ))}
            </ul>
            {form6?.jurisdictionApplies && <Form6Panel initial={form6} place="fees" />}
          </div>
        )}
      </div>
      </FeesFirstLoad>
    </ModulePage>
  );
}
