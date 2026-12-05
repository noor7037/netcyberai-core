import { AuthenticatorPanel } from '@/components/account/AuthenticatorPanel';
import { ChangePasswordForm } from '@/components/account/ChangePasswordForm';
import { MyLeavePanel } from '@/components/account/MyLeavePanel';
import { MyPayslipsPanel } from '@/components/payroll/PayslipView';
import { MyQualificationsPanel } from '@/components/account/MyQualificationsPanel';
import { MySubjectsPanel } from '@/components/account/MySubjectsPanel';
import { deviceWords } from '@/components/account/device-words';
import { SecurityPanel } from '@/components/account/SecurityPanel';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { getServerSession } from '@/lib/auth/server-session';
import { REGISTER_ROLES } from '@/lib/compliance/register-rules';
import { featureOff, moduleOffReason } from '@/lib/frameworks/page-access';
import { SCHOOL_ROLES } from '@/lib/contracts/modules';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';

// Every staff role changes its own password, mobile number and devices here
// (C89, C90). Principals and school admins may also add an authenticator app
// (C95); the panel shows only for them.
//
// "My leave" (C201) is here because every role has this page: a person puts
// in a request for leave and reads the answer. It belongs to the Staff
// module, so it is left out when the school has Staff switched off.
//
// "My qualifications" (C230-A, C232 part B): a member of the teaching staff reads their own qualification row as the
// office keeps it on the compliance desk, read-only.
// "What I teach" (C231), for a teacher: the subjects and classes the office has given them, and a proposal of one
// that is missing, for the office to confirm.
export default async function AccountPage() {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const leaveOff = (await moduleOffReason('staff', { roles: SCHOOL_ROLES })) ?? ((await featureOff('staff-leave')) ? 'not_in_plan' : null);
  // "My payslips" (C573): the approved and paid months a person is paid in, their own only. A part of Payroll: left out when it is off.
  const payslipsOff = await moduleOffReason('payroll', { roles: SCHOOL_ROLES });
  return (
    <ModulePage help="set-up-authenticator" title={t(lang, 'account.page.title')} purpose={t(lang, leaveOff ? 'account.page.purpose' : 'account.page.purposeLeave')} icon="lock" tone="sapphire" eyebrow={t(lang, 'shell.account')}>
      {!leaveOff && <MyLeavePanel />}
      {!payslipsOff && <MyPayslipsPanel />}
      {session && REGISTER_ROLES.includes(session.role) && <MyQualificationsPanel />}
      {session?.role === 'teacher' && <MySubjectsPanel />}
      <ChangePasswordForm />
      <AuthenticatorPanel />
      <SecurityPanel w={deviceWords(lang)} />
    </ModulePage>
  );
}
