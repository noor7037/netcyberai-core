import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { getServerSession } from '@/lib/auth/server-session';
import { qrPayloadToToken } from '@/lib/capture/qr';
import { resolveQrScan, type ScanResult } from '@/lib/capture/scan';
import { SCHOOL_ROLES } from '@/lib/contracts/modules';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { t, type MessageKey } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';

const MESSAGE: Record<ScanResult, MessageKey> = {
  resolved: 'idc.lookup.unknown',
  revoked_token: 'idc.lookup.revoked',
  unauthorized: 'idc.lookup.unauthorized',
  cross_tenant_denied: 'idc.lookup.crossTenant',
  unknown_token: 'idc.lookup.unknown',
};

// A student ID card opened from its printed address (/id/<token>, C565) by signed-in school staff: the same check
// as the Scan button (resolveQrScan: same school, a teacher's own classes, every look-up logged with who and when),
// then the student's page, or why not.
export default async function StudentCardLookupPage({ params }: { params: { token: string } }) {
  const off = await moduleOffReason('students', { roles: SCHOOL_ROLES });
  if (off) return <ModuleOffPage moduleId="students" reason={off} />;
  const session = await getServerSession();
  if (!session || !session.schoolId) notFound();
  const ua = headers().get('user-agent')?.slice(0, 200) ?? '';
  const outcome = await resolveQrScan({ ...session, schoolId: session.schoolId }, params.token, 'lookup', `link: ${ua}`, qrPayloadToToken);
  if (outcome.result === 'resolved' && outcome.student) redirect(`/app/students/${outcome.student.studentId}`);
  const { lang } = getLang(session.sub);
  return (
    <ModulePage moduleId="students" help="student-id-cards" tour="id-card" title={t(lang, 'idc.lookup.title')} purpose={t(lang, 'idc.lookup.purpose')} crumbs={[{ label: t(lang, 'idc.lookup.title') }]}>
      <div className="flex flex-col gap-3" data-card-lookup={outcome.result}>
        <p className="rounded-md border border-slate/10 bg-white p-4 text-sm font-semibold text-slate">{t(lang, MESSAGE[outcome.result])}</p>
        <a href="/app" className="inline-flex min-h-[44px] items-center self-start rounded-md border border-slate/20 bg-white px-4 text-sm font-semibold text-slate">
          {t(lang, 'idc.lookup.home')}
        </a>
      </div>
    </ModulePage>
  );
}
