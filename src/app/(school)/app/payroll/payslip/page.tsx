import { ModuleComingPage } from '@/components/app-shell/ModuleComingPage';
import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { PayslipView } from '@/components/payroll/PayslipView';
import { getServerSession } from '@/lib/auth/server-session';
import { SCHOOL_ROLES } from '@/lib/contracts/modules';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// A payslip (C573), printable. ?run=<month> alone is the signed-in person's own; ?person= is the payroll office opening someone's.
// Every role may open its own: the database shows a person only their own lines, once the month is approved.
export default async function PayslipPage({ searchParams = {} }: { searchParams?: { run?: string; person?: string } }) {
  const session = await getServerSession();
  if (!session) return <ModuleComingPage moduleId="payroll" />;
  const off = await moduleOffReason('payroll', { roles: SCHOOL_ROLES });
  if (off) return <ModuleOffPage moduleId="payroll" reason={off} />;
  const { lang } = getLang(session.sub);
  const run = searchParams.run && ID.test(searchParams.run) ? searchParams.run : null;
  const person = searchParams.person && ID.test(searchParams.person) ? searchParams.person : null;
  return (
    <ModulePage moduleId="payroll" help="read-my-payslip" tour="payslip" title={t(lang, 'pay.slip.title')} purpose={t(lang, 'pay.slip.purpose')} hideHeaderInPrint>
      {run ? <PayslipView runId={run} payeeId={person} /> : <p>{t(lang, 'pay.slip.pick')}</p>}
    </ModulePage>
  );
}
