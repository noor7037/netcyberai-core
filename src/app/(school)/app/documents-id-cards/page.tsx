import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { ModulePage, QUIET_ACTION } from '@/components/app-ui/ModulePage';
import { CertificateRequests } from '@/components/documents/CertificateRequests';
import { CertificatesView } from '@/components/documents/CertificatesView';
import { PageTabs } from '@/components/records/PageTabs';
import { getServerSession } from '@/lib/auth/server-session';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { t, type MessageKey } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';

// Documents and certificates (docs/28 row 10e, C228): transfer, bonafide, character and study certificates from the
// student record, for one child or a class, behind the fee clearance or the principal's recorded waiver; the issue
// register; withdrawal; the seal and the signature; and sending each to the family. Student ID cards stay with
// Students. The principal and the school admin; the database says the same.
const TABS = ['requests', 'issue', 'register', 'setup', 'idcards'] as const;

export default async function DocumentsIdCardsPage({ searchParams }: { searchParams?: { tab?: string; classId?: string } }) {
  const off = await moduleOffReason('documents');
  if (off) return <ModuleOffPage moduleId="documents" reason={off} />;
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const tab = TABS.find((x) => x === searchParams?.tab) ?? 'requests';
  const tabs = TABS.map((id) => ({ id, href: `/app/documents-id-cards?tab=${id}`, label: t(lang, `c578h.doc.tab.${id}` as MessageKey) }));
  return (
    <ModulePage moduleId="documents" help="issue-certificates" tour="certificates" title={t(lang, 'crt.page.title')} purpose={t(lang, 'crt.page.purpose')} about={t(lang, 'crt.page.about')} primary={tab !== 'issue' ? <a href="/app/documents-id-cards?tab=issue" data-issue-certificate className="inline-flex min-h-[44px] items-center rounded-md bg-sapphire px-5 text-sm font-semibold text-white">{t(lang, 'c578h.doc.issueButton')}</a> : undefined}>
      <div className="flex flex-col gap-4">
        <PageTabs label={t(lang, 'c578h.doc.tabs')} tabs={tabs} current={tab} />
        {tab === 'requests' && <CertificateRequests />}
        {tab === 'issue' && <CertificatesView part="issue" initialClassId={/^[0-9a-f-]{36}$/i.test(searchParams?.classId ?? '') ? searchParams!.classId : ''} />}
        {tab === 'register' && <CertificatesView part="register" />}
        {tab === 'setup' && <CertificatesView part="setup" />}
        {tab === 'idcards' && (
          <section lang={lang} data-id-cards-tab className="flex max-w-2xl flex-col gap-3 rounded-lg border border-slate/10 bg-white p-4 text-sm text-slate">
            <h2 className="text-base font-bold">{t(lang, 'c578h.doc.id.title')}</h2>
            <p>{t(lang, 'c578h.doc.id.how')}</p>
            <a href="/app/students/id-cards" className={QUIET_ACTION}>{t(lang, 'c578h.doc.id.open')}</a>
          </section>
        )}
      </div>
    </ModulePage>
  );
}
