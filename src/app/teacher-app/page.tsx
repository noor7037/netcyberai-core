import { InstallPage } from '@/components/install/InstallPage';
import { appJsonLd, breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';

// Teachers install the School app here (C552): the same app as /school-app (one app per phone; on one phone the apps share
// one sign-in). It opens /app: signed-out visitors are sent to /login, signed-in teachers land on My Day.
export const metadata = { ...buildMetadata(pageMeta.teacherInstall), manifest: '/teacher.webmanifest' };

const DEFINITION =
  'TeacherRoot is the mobile-first daily web app for classroom teachers across modern schools. After signing in with your school login, it shows your live timetable, classes, attendance, taught-today logs, homework, copy checking, and your private Teacher Impact Card inside one workspace.';

export default function TeacherInstallPage() {
  return (
    <>
      <InstallPage app="teacher" startUrl="/app" definition={DEFINITION} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.teacherInstall)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(appJsonLd('teacher')) }} />
    </>
  );
}
