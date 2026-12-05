import Link from 'next/link';
import { getServerSession } from '@/lib/auth/server-session';
import { ModuleComingPage } from '@/components/app-shell/ModuleComingPage';
import { StaffAccounts } from '@/components/account/StaffAccounts';
import { StaffCreateLogin } from '@/components/account/StaffCreateLogin';
import { StaffInvitations } from '@/components/account/StaffInvitations';
import { schoolLoginRoles } from '@/lib/auth/school-logins';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { ListExport } from '@/components/export/ListExport';
import { StaffLeaveOffice } from '@/components/staff/StaffLeaveOffice';
import { StaffLeaveShown } from '@/components/staff/StaffLeaveShown';
import { TeacherSubjects } from '@/components/staff/TeacherSubjects';
import { featureOff, moduleOffReason } from '@/lib/frameworks/page-access';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { isStaffShow } from '@/lib/insights/screens';
import { WordsProvider } from '@/components/app-shell/Words';
import { pageWords } from '@/components/app-shell/page-words';

// Staff, for the principal and the school admin: leave (the requests waiting, who is away, recording leave for
// someone who phoned in; C201), inviting staff (C98), who teaches what with the teachers' proposals (Setup, C231)
// and the school's staff accounts (C89). C564: the principal or school admin also creates a colleague's login on the
// spot, and turns a login off, on again, or deletes it, from the staff accounts list.
//
// Leave is the Staff module's own part: it is left out when the school has Staff switched off or its account is
// paused, and its API refuses in the same way. Inviting colleagues and sending a reset code is running the
// account itself (the access guard, C137), so those two parts are always here.
// ?show=leave-waiting | on-leave-today comes from a dashboard number and lists the leave behind it first (C203):
// a part of leave, so it is left out with it. The lists below are told that a list is drawn above them, so a
// change made there has that list read again.
// (The page takes its props as every page does, with no default for the whole object: Next.js checks a page's
// first argument when it builds, and one that may be left out does not pass that check.)
export default async function StaffPage({ searchParams = {} }: { searchParams?: { show?: string } }) {
  const session = await getServerSession();
  if (session?.role !== 'principal' && session?.role !== 'school_admin') {
    return <ModuleComingPage moduleId="staff" />;
  }
  // Leave is also a part of the plan (C212: 'staff-leave', Growth and Compass).
  const leaveOff = (await moduleOffReason('staff')) ?? ((await featureOff('staff-leave')) ? 'not_in_plan' : null);
  const { lang } = getLang(session.sub);
  const shown = isStaffShow(searchParams.show) ? searchParams.show : null;
  return (
    <ModulePage moduleId="staff" help="send-staff-reset-code" tour="staff" title={t(lang, 'staff.page.title')} purpose={t(lang, 'staff.page.purpose')} about={t(lang, 'staff.page.about')} more={
        <>
          <ListExport lists={['staff']} />
          {/* C572: who is at school today, late, absent or on leave: the staff presence register. */}
          <Link href="/app/staff/presence" data-staff-presence-link className="inline-flex min-h-[44px] items-center text-sm font-semibold text-royal underline">
            {t(lang, 'pres.reg.title')}
          </Link>
        </>
      }>
      <WordsProvider words={pageWords(lang, '/app/staff')}>
      {!leaveOff && shown && <StaffLeaveShown show={shown} />}
      {!leaveOff && <StaffLeaveOffice shownAbove={shown !== null} />}
      {/* C564: "Create a login" beside "Invite staff": side by side on a wide screen, one under the other on a phone. */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <StaffInvitations />
        <StaffCreateLogin roles={schoolLoginRoles(session.role)} />
      </div>
      <TeacherSubjects />
      <StaffAccounts endpoint="/api/app/users" profileBase="/app/staff" manage={{ currentUserId: session.sub, actorRole: session.role }} />
      </WordsProvider>
    </ModulePage>
  );
}
