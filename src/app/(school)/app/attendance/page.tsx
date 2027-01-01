import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { withTenantContext } from '@/lib/auth/db';
import { getServerSession } from '@/lib/auth/server-session';
import { AttendanceView } from '@/components/attendance/AttendanceView';
import { ChronicAbsence } from '@/components/attendance/ChronicAbsence';
import { SectionTabs } from '@/components/academics/SectionTabs';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { AttendanceDays, AttendanceShown } from '@/components/attendance/AttendanceShown';
import { isAttendanceShow } from '@/lib/attendance/day';
import { teacherClassToOpen } from '@/lib/attendance/own-class';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { ATTENDANCE_DAYS_SHOW, readRange } from '@/lib/insights/screens';

// ?class=<id> comes from a My Day card and opens that class directly. Without it, a teacher's own class opens (C686).
// ?show=<filter> comes from a dashboard number and lists the rows behind it (C203): the classes marked or not
// marked today, or the students with a mark; ?show=days&from=&to= lists the marks of each day of those days,
// with the present rate over them. The screen below is told that a list is drawn above it, so a change made there
// has that list read again (C210).
export default async function AttendancePage({ searchParams }: { searchParams: { class?: string; show?: string; from?: string; to?: string; tab?: string } }) {
  const off = await moduleOffReason('attendance');
  if (off) return <ModuleOffPage moduleId="attendance" reason={off} />;
  const session = await getServerSession();
  const canManage =
    session?.role === 'school_admin' ||
    session?.role === 'principal' ||
    session?.role === 'teacher' ||
    session?.role === 'academic_coordinator';
  const range = readRange(searchParams);
  const shown = isAttendanceShow(searchParams.show) ? searchParams.show : null;
  const days = searchParams.show === ATTENDANCE_DAYS_SHOW ? range : null;

  // The chronic-absence signal is its own tab (C578), so the day's marking is the first thing on the page; a dashboard
  // number (?show=) or a My Day card (?class=) always lands on marking.
  const reads = session?.role === 'principal' || session?.role === 'school_admin' || session?.role === 'teacher';
  const tab = reads && searchParams.tab === 'chronic' && !shown && !days && !searchParams.class ? 'chronic' : 'mark';
  let classId = isUuid(searchParams.class) ? searchParams.class : undefined;
  if (!classId && tab === 'mark' && !shown && !days && session?.role === 'teacher' && session.schoolId) {
    const { schoolId, sub } = session;
    // If the class cannot be read just now, the page opens as it always did, with the list to choose from.
    classId = (await withTenantContext(session, (db) => teacherClassToOpen(db, schoolId, sub)).catch(() => null)) ?? undefined;
  }
  return (
    <ModulePage moduleId="attendance" help="mark-attendance" tour="attendance" title="Attendance" purpose="Everyone starts present: tap who is absent or late, then submit.">
      {reads && <SectionTabs page="attendance" current={tab} />}
      {tab === 'chronic' ? (
        <ChronicAbsence />
      ) : (
        <>
          {shown && <AttendanceShown show={shown} />}
          {days && <AttendanceDays range={days} />}
          <AttendanceView canManage={canManage} office={session?.role === 'school_admin' || session?.role === 'principal'} initialClassId={classId} shownAbove={shown !== null || days !== null} />
        </>
      )}
    </ModulePage>
  );
}
