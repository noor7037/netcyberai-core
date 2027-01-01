import { notFound } from 'next/navigation';
import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { ClassConsentView } from '@/components/students/ClassConsentView';
import { ConsentForms } from '@/components/students/ConsentForms';
import { withTenantContext } from '@/lib/auth/db';
import { getServerSession } from '@/lib/auth/server-session';
import { classConsent, consentClasses } from '@/lib/consent/class-consent';
import { isModuleEnabled } from '@/lib/contracts/entitlements';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { loadEntitlements } from '@/lib/frameworks/entitlements';
import { moduleOffReason } from '@/lib/frameworks/page-access';

// Consent for a class (C687): the office prints a form for each child, and when the signed forms come back ticks those
// children and saves once. The office only: the principal and the school admin record consent. Without ?class= it opens on
// the first class with a child still waiting.
export default async function ClassConsentPage({ searchParams = {} }: { searchParams?: { class?: string } }) {
  const off = await moduleOffReason('parents', { roles: ['principal', 'school_admin'] });
  if (off) return <ModuleOffPage moduleId="parents" reason={off} />;
  const session = await getServerSession();
  if (!session?.schoolId) notFound();
  const schoolId = session.schoolId;
  const data = await withTenantContext(session, async (db) => {
    const { classes, noClass } = await consentClasses(db, schoolId);
    const chosen = classes.find((c) => c.classId === searchParams.class) ?? classes.find((c) => c.waiting > 0) ?? classes[0] ?? null;
    // The parent is asked about the daily update only where the school has it.
    const daily = isModuleEnabled(await loadEntitlements(db, schoolId), 'pulse');
    const school = (await db.query(`select name from schools where school_id = $1`, [schoolId])).rows[0]?.name as string;
    return { classes, noClass, chosen, daily, school, children: chosen && isUuid(chosen.classId) ? await classConsent(db, schoolId, chosen.classId) : [] };
  });
  return (
    <ClassConsentView
      key={data.chosen?.classId}
      classes={data.classes}
      classId={data.chosen?.classId ?? null}
      noClass={data.noClass}
      daily={data.daily}
      list={data.children}
      forms={<ConsentForms school={data.school} className={data.chosen?.name ?? ''} daily={data.daily} list={data.children.filter((c) => c.school === 'not_asked')} />}
    />
  );
}
