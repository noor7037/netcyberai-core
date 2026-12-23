import { InstallPage } from '@/components/install/InstallPage';
import { appJsonLd, breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';

// Install the School app (the principal's and the office's dashboard) from the phone's browser (founder, C550). It
// opens /app: signed-out visitors are sent to /login by the middleware, signed-in staff land on their home screen.
export const metadata = { ...buildMetadata(pageMeta.schoolInstall), manifest: '/school.webmanifest' };

const DEFINITION =
  'SchoolingRoot is the connected school management and parent engagement web app for principals, school admins and school trusts across India. It brings attendance, admissions, UPI fee collection, exams, report cards and 1-on-1 WhatsApp parent updates together into one validated school record.';

export default function SchoolInstallPage() {
  return (
    <>
      <InstallPage app="school" startUrl="/app" definition={DEFINITION} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.schoolInstall)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(appJsonLd('school')) }} />
    </>
  );
}
