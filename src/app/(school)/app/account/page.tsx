import { AuthenticatorPanel } from '@/components/account/AuthenticatorPanel';
import { ChangePasswordForm } from '@/components/account/ChangePasswordForm';
import { MyLeavePanel } from '@/components/account/MyLeavePanel';
import { MyPayslipsPanel } from '@/components/payroll/PayslipView';
import { MyQualificationsPanel } from '@/components/account/MyQualificationsPanel';
import { MySubjectsPanel } from '@/components/account/MySubjectsPanel';
import { deviceWords } from '@/components/account/device-words';
import { SecurityPanel } from '@/components/account/SecurityPanel';
import { ConnectedAssistants } from '@/components/account/ConnectedAssistants';
import { assistWords, connectWords } from '@/components/mcp/mcp-words';
import { ConnectWizard } from '@/components/mcp/ConnectWizard';
import { CONNECT_ROLES } from '@/lib/mcp/oauth';
import { AccountLanguage } from '@/components/account/AccountLanguage';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { TabLinks, type TabLink } from '@/components/app-ui/TabLinks';
import { getServerSession } from '@/lib/auth/server-session';
import { REGISTER_ROLES } from '@/lib/compliance/register-rules';
import { featureOff, moduleOffReason } from '@/lib/frameworks/page-access';
import { SCHOOL_ROLES } from '@/lib/contracts/modules';
import { t, type MessageKey } from '@/lib/i18n';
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
export default async function AccountPage({ searchParams = {} }: { searchParams?: { tab?: string } }) {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const leaveOff = (await moduleOffReason('staff', { roles: SCHOOL_ROLES })) ?? ((await featureOff('staff-leave')) ? 'not_in_plan' : null);
  // "My payslips" (C573): the approved and paid months a person is paid in, their own only. A part of Payroll: left out when it is off.
  const payslipsOff = await moduleOffReason('payroll', { roles: SCHOOL_ROLES });
  // C578: the page is in tabs (?tab=): Profile, Sign-in and security, Language, then My leave and My payslips when they are on.
  const showProfilePanels = Boolean(session && REGISTER_ROLES.includes(session.role)) || session?.role === 'teacher';
  const tabs: TabLink[] = [
    { id: 'profile', label: t(lang, 'c578i.account.profile') },
    { id: 'security', label: t(lang, 'c578i.account.security') },
    ...(session && (CONNECT_ROLES.includes(session.role) || session.role === 'teacher') ? [{ id: 'assistants', label: t(lang, 'mcp.connect.tab') }] : []),
    { id: 'language', label: t(lang, 'lang.label') },
    ...(!leaveOff ? [{ id: 'leave', label: t(lang, 'c578i.account.leave') }] : []),
    ...(!payslipsOff ? [{ id: 'payslips', label: t(lang, 'c578i.account.payslips') }] : []),
  ];
  const active = tabs.find((x) => x.id === searchParams?.tab)?.id ?? 'profile';
  return (
    <ModulePage help="set-up-authenticator" title={t(lang, 'account.page.title')} purpose={t(lang, leaveOff ? 'account.page.purpose' : 'account.page.purposeLeave')} icon="lock" tone="sapphire" eyebrow={t(lang, 'shell.account')}>
      <TabLinks path="/app/account" tabs={tabs} active={active} label={t(lang, 'c578i.account.tabs')} />
      {active === 'profile' && (
        <div data-account-tab="profile" className="grid min-w-0 gap-4 lg:grid-cols-2 lg:items-start">
          <section data-account-me className="flex w-full flex-col gap-1 rounded-xl border border-slate/10 bg-white p-4 text-sm text-slate lg:col-span-2">
            <h2 className="text-base font-bold">{t(lang, 'c578i.account.me')}</h2>
            <p>{session ? t(lang, 'c578i.account.role', { role: t(lang, `role.${session.role}` as MessageKey) }) : ''}</p>
            <p className="text-slate/70">{t(lang, showProfilePanels ? 'c578i.account.meMore' : 'c578i.account.meLess')}</p>
          </section>
          {session && REGISTER_ROLES.includes(session.role) && <MyQualificationsPanel />}
          {session?.role === 'teacher' && <MySubjectsPanel />}
        </div>
      )}
      {active === 'security' && (
        <div data-account-tab="security" className="grid min-w-0 gap-4 lg:grid-cols-2 lg:items-start">
          <div className="flex min-w-0 flex-col gap-4">
            <ChangePasswordForm />
            <AuthenticatorPanel />
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <SecurityPanel w={deviceWords(lang)} />
          </div>
        </div>
      )}
      {/* SchoolingRoot Connect (C620): pick the assistant, connect, and the list of connected assistants (docs/45, docs/47). */}
      {active === 'assistants' && (
        <div data-account-tab="assistants" className="grid min-w-0 gap-4 lg:grid-cols-2 lg:items-start">
          <ConnectWizard w={connectWords(lang)} />
          <ConnectedAssistants w={assistWords(lang)} />
        </div>
      )}
      {active === 'language' && <AccountLanguage lang={lang} title={t(lang, 'lang.label')} lead={t(lang, 'c578i.account.languageLead')} saved={t(lang, 'lang.saved')} />}
      {active === 'leave' && !leaveOff && <MyLeavePanel />}
      {active === 'payslips' && !payslipsOff && <MyPayslipsPanel />}
    </ModulePage>
  );
}
