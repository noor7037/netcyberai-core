import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { SCHOOL_ROLES } from '@/lib/contracts/modules';
import { notFound } from 'next/navigation';
import { getServerSession } from '@/lib/auth/server-session';
import { withTenantContext } from '@/lib/auth/db';
import { StudentDetailView } from '@/components/students/StudentDetailView';
import { studentOverview } from '@/lib/students/overview';
import { isStudentTab } from '@/lib/students/tabs';

// dob is read as text (YYYY-MM-DD): the driver would otherwise hand the page
// a Date object, which cannot be shown as it is and broke this page for
// every student with a date of birth (found by the screenshot harness, C133).
async function fetchStudent(schoolId: string, studentId: string, claims: Parameters<typeof withTenantContext>[0]) {
  return withTenantContext(claims, async (client) => {
    const { rows } = await client.query(
      `select s.student_id, s.admission_no, s.name, s.class_id, c.name as class_name,
              s.roll_no, s.dob::text as dob, s.gender, s.joined_on::text as joined_on, s.status,
              s.left_on::text as left_on, d.reason as left_reason
       from students s
       left join classes c on c.school_id = s.school_id and c.class_id = s.class_id
       left join student_departures d on d.school_id = s.school_id and d.student_id = s.student_id and d.back_at is null
       where s.school_id = $1 and s.student_id = $2`,
      [schoolId, studentId]
    );
    return rows[0] ?? null;
  });
}

export default async function StudentDetailPage({ params, searchParams }: { params: { studentId: string }; searchParams?: { tab?: string } }) {
  const off = await moduleOffReason('students', { roles: SCHOOL_ROLES });
  if (off) return <ModuleOffPage moduleId="students" reason={off} />;
  const session = await getServerSession();
  if (!session || !session.schoolId) notFound();

  const student = await fetchStudent(session.schoolId, params.studentId, session);
  if (!student) notFound();

  // The Attendance, Marks and Fees tabs: figures read in the reader's own session (a part that cannot be read is null).
  const schoolId = session.schoolId;
  const overview = await withTenantContext(session, (client) => studentOverview(client, schoolId, params.studentId, session.role));
  return <StudentDetailView student={student} canEdit={session.role === 'school_admin' || session.role === 'principal'} overview={overview} tab={isStudentTab(searchParams?.tab) ? searchParams.tab : 'profile'} />;
}
