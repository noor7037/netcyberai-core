import Link from 'next/link';
import { Table, type TableColumn } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { getServerSession } from '@/lib/auth/server-session';
import { withTenantContext } from '@/lib/auth/db';
import { ModulePage, PRIMARY_ACTION } from '@/components/app-ui/ModulePage';
import { Badge } from '@/components/ui/Badge';
import { t, tOr, type Lang } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { controlHeader } from '@/lib/nav/control-sections';

type SchoolRow = { id: string; name: string; status: string };

const columnsFor = (lang: Lang): TableColumn<SchoolRow>[] => [
  {
    key: 'name',
    header: t(lang, 'control.schools.col.name'),
    render: (s) => (
      <Link href={`/control/schools/${s.id}`} className="inline-flex min-h-[44px] items-center font-medium text-sapphire underline">
        {s.name}
      </Link>
    ),
  },
  {
    key: 'status',
    header: t(lang, 'control.schools.col.stage'),
    render: (s) => <Badge variant={s.status === 'go_live' ? 'success' : 'neutral'}>{tOr(lang, `onb.stage.${s.status}`, s.status.replace(/_/g, ' '))}</Badge>,
  },
];

export default async function SchoolsPage() {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const rows: SchoolRow[] = session
    ? await withTenantContext(session, async (client) => {
        const { rows } = await client.query(
          `select school_id, name, onboarding_stage from schools order by created_at desc`
        );
        return rows.map((r) => ({ id: r.school_id, name: r.name, status: r.onboarding_stage }));
      })
    : [];

  return (
    <ModulePage title={t(lang, 'control.schools.title')} purpose={t(lang, 'control.schools.purpose')} {...controlHeader('/control/schools', lang)}
      primary={
        <Link href="/control/onboarding" className={PRIMARY_ACTION}>
          {t(lang, 'control.schools.empty.action')}
        </Link>
      }
    >
      <section className="rounded-xl border border-slate/10 bg-white p-2 sm:p-4">
      <Table<SchoolRow>
        columns={columnsFor(lang)}
        rows={rows}
        getRowId={(s) => s.id}
        emptyTitle={t(lang, 'control.schools.empty.title')}
        emptyDescription={t(lang, 'control.schools.empty.text')}
        emptyAction={
          <Button href="/control/onboarding" variant="outline">
            {t(lang, 'control.schools.empty.action')}
          </Button>
        }
      />
      </section>
    </ModulePage>
  );
}
