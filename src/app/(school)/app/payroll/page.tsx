import { ModuleComingPage } from '@/components/app-shell/ModuleComingPage';
import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { PayrollView } from '@/components/payroll/PayrollView';
import { PAY_TABS } from '@/lib/payroll/tabs';
import { getServerSession } from '@/lib/auth/server-session';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { PAYROLL_OFFICE } from '@/lib/payroll/store';

// Payroll (C573), Finance: the accountant, the principal and the school admin. Run (draft, check, approve, mark paid, the bank
// file), People and salary (heads with dates, rules that apply, tax carried forward, bank details) and Rules (what NetCyberAI
// has typed with its source, the school's professional tax table, the loss-of-pay basis). A member of staff reads their own
// payslip on My account, not here.
export default async function PayrollPage({ searchParams }: { searchParams?: { tab?: string } }) {
  const session = await getServerSession();
  if (!session || !PAYROLL_OFFICE.includes(session.role)) return <ModuleComingPage moduleId="payroll" />;
  const off = await moduleOffReason('payroll');
  if (off) return <ModuleOffPage moduleId="payroll" reason={off} />;
  const { lang } = getLang(session.sub);
  return (
    <ModulePage moduleId="payroll" help="run-payroll" tour="payroll" title={t(lang, 'pay.page.title')} purpose={t(lang, 'pay.page.purpose')} about={t(lang, 'pay.page.about')}>
      <PayrollView initialTab={PAY_TABS.find((x) => x === searchParams?.tab) ?? 'run'} />
    </ModulePage>
  );
}
