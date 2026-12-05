import { notFound } from 'next/navigation';
import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { ClassIdCardsView } from '@/components/students/ClassIdCardsView';
import { withTenantContext } from '@/lib/auth/db';
import { canWriteMasterData } from '@/lib/auth/require-app-session';
import { getServerSession } from '@/lib/auth/server-session';
import type { StaffRole } from '@/lib/auth/types';
import { classOrderSql } from '@/lib/classes/class-order';
import { storedReader } from '@/lib/documents/certificates';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { supabaseFileStorage } from '@/lib/storage/supabase-file-storage';
import { cardSchool, cardTemplateOf, classCards } from '@/lib/students/id-card-load';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Print the ID cards of a whole class (C565): every current student of the class who holds an active card, in roll
// order, in the school's design, at the true card size and as many to an A4 sheet as fit. The office can issue the
// cards still missing (POST /api/app/students/id-cards); nothing here reissues a card. The office only (the roles that
// issue cards): printing a whole class is the office's task, and a teacher keeps each student's own card page.
export default async function ClassIdCardsPage({ searchParams }: { searchParams: { class?: string } }) {
  const off = await moduleOffReason('students', { roles: ['principal', 'school_admin'] });
  if (off) return <ModuleOffPage moduleId="students" reason={off} />;
  const session = await getServerSession();
  if (!session || !session.schoolId) notFound();
  const schoolId = session.schoolId;
  const classId = searchParams.class && UUID.test(searchParams.class) ? searchParams.class : null;

  const data = await withTenantContext(session, async (client) => {
    const classes = (await client.query(`select c.class_id, c.name from classes c where c.school_id = $1 order by ${classOrderSql('c')}`, [schoolId])).rows as { class_id: string; name: string }[];
    const chosen = classId && classes.some((c) => c.class_id === classId) ? classId : null;
    const school = await cardSchool(client, schoolId, storedReader(supabaseFileStorage));
    const choice = await cardTemplateOf(client, schoolId);
    const result = chosen ? await classCards(client, schoolId, chosen) : null;
    return { classes: classes.map((c) => ({ classId: c.class_id, name: c.name })), chosen, school, template: choice.template, result };
  });

  return (
    <ClassIdCardsView
      classes={data.classes}
      classId={data.chosen}
      school={data.school}
      template={data.template}
      cards={data.result?.cards ?? []}
      withoutCard={data.result?.withoutCard ?? 0}
      mayIssue={canWriteMasterData(session.role as StaffRole)}
    />
  );
}
