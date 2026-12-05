import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { SCHOOL_ROLES } from '@/lib/contracts/modules';
import { notFound } from 'next/navigation';
import { getServerSession } from '@/lib/auth/server-session';
import { withTenantContext } from '@/lib/auth/db';
import { canWriteMasterData } from '@/lib/auth/require-app-session';
import type { StaffRole } from '@/lib/auth/types';
import { storedReader } from '@/lib/documents/certificates';
import { supabaseFileStorage } from '@/lib/storage/supabase-file-storage';
import { cardSchool, cardStudent, cardTemplateOf } from '@/lib/students/id-card-load';
import { IdCardView } from '@/components/students/IdCardView';

// One student's ID card (C565): the record's own details, the school's logo, signature and session, and the design
// the school chose. The card's token and QR code are fetched by the screen (issue, reissue and revoke change them).
export default async function IdCardPage({ params }: { params: { studentId: string } }) {
  const off = await moduleOffReason('students', { roles: SCHOOL_ROLES });
  if (off) return <ModuleOffPage moduleId="students" reason={off} />;
  const session = await getServerSession();
  if (!session || !session.schoolId) notFound();
  const schoolId = session.schoolId;

  const data = await withTenantContext(session, async (client) => {
    const student = await cardStudent(client, schoolId, params.studentId);
    if (!student) return null;
    const classId = (await client.query(`select class_id from students where school_id = $1 and student_id = $2`, [schoolId, params.studentId])).rows[0]?.class_id ?? null;
    const school = await cardSchool(client, schoolId, storedReader(supabaseFileStorage));
    const choice = await cardTemplateOf(client, schoolId);
    return { student, school, choice, classId: classId as string | null };
  });
  if (!data) notFound();

  const office = canWriteMasterData(session.role as StaffRole);
  return (
    <IdCardView
      student={data.student}
      school={data.school}
      template={data.choice.template}
      settingsRevision={data.choice.revision}
      mayChooseForSchool={office}
      mayIssue={office}
      classId={data.classId}
    />
  );
}
