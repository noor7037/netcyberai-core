import Link from 'next/link';
import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { ModulePage, QUIET_ACTION } from '@/components/app-ui/ModulePage';
import { DataDownloadView } from '@/components/reports/DataDownloadView';
import { withTenantContext } from '@/lib/auth/db';
import { getServerSession } from '@/lib/auth/server-session';
import { DATA_EXPORT_ROLES, datasetCatalogue } from '@/lib/export/datasets';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';

// Reports -> Download data (C567): any kind of the school's data as a CSV, for the days and the filters the principal
// chooses. The principal and the school admin only; the download route says the same and writes the audit row. The
// class and subject choices and the current session's days are read here, in the person's own tenant transaction.
export default async function DownloadDataPage() {
  const off = await moduleOffReason('reports', { roles: DATA_EXPORT_ROLES });
  if (off) return <ModuleOffPage moduleId="reports" reason={off} />;
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const schoolId = session?.schoolId ?? null;
  const options = session && schoolId
    ? await withTenantContext(session, async (db) => {
        const classes = await db.query(`select class_id, name from classes where school_id = $1 order by name limit 500`, [schoolId]);
        const subjects = await db.query(`select subject_id, name from subjects where school_id = $1 order by name limit 500`, [schoolId]);
        const current = await db.query(`select label, start_date::text as start_date, end_date::text as end_date from academic_sessions where school_id = $1 and is_current limit 1`, [schoolId]);
        const today = await db.query(`select (now() at time zone 'Asia/Kolkata')::date::text as today`);
        return {
          classes: classes.rows.map((r) => ({ id: String(r.class_id), name: String(r.name) })),
          subjects: subjects.rows.map((r) => ({ id: String(r.subject_id), name: String(r.name) })),
          session: current.rows[0] ? { label: String(current.rows[0].label), startDate: String(current.rows[0].start_date), endDate: String(current.rows[0].end_date) } : null,
          today: String(today.rows[0].today),
        };
      }).catch(() => null)
    : null;
  return (
    <ModulePage
      moduleId="reports"
      help="run-a-report"
      tour="reports"
      title={t(lang, 'dx.page.title')}
      purpose={t(lang, 'dx.page.purpose')}
      about={t(lang, 'dx.page.about')}
      more={
        <Link href="/app/reports" className={QUIET_ACTION}>
          {t(lang, 'dx.back')}
        </Link>
      }
    >
      <DataDownloadView
        datasets={datasetCatalogue()}
        classes={options?.classes ?? []}
        subjects={options?.subjects ?? []}
        session={options?.session ?? null}
        today={options?.today ?? new Date().toISOString().slice(0, 10)}
      />
    </ModulePage>
  );
}
