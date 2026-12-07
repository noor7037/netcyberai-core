import Link from 'next/link';
import { Table, type TableColumn } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { getServerSession } from '@/lib/auth/server-session';
import { withTenantContext } from '@/lib/auth/db';
import { ModulePage, PRIMARY_ACTION } from '@/components/app-ui/ModulePage';
import { Panel, StatStrip, StatusChip, type Stat, type Tone } from '@/components/control/console/Console';
import { t, tOr, type Lang } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { controlHeader } from '@/lib/nav/control-sections';

// All schools, as a console (C576): the numbers on top, each a link to the list it counts, then one joined table. A school
// that has sat in one onboarding stage for more than STUCK_DAYS days is marked: the one signal this page's own data gives.
// Test schools are listed (marked) and never counted in the numbers (C132).
type SchoolRow = { id: string; name: string; stage: string; isTest: boolean; isPilot: boolean; days: number };
const STUCK_DAYS = 14;
const SHOWS = ['live', 'onboarding', 'pilot', 'stuck'] as const;
type Show = (typeof SHOWS)[number];

const columnsFor = (lang: Lang): TableColumn<SchoolRow>[] => [
  {
    key: 'name',
    header: t(lang, 'control.schools.col.name'),
    render: (s) => (
      <Link href={`/control/schools/${s.id}`} data-school-link={s.id} className="inline-flex min-h-[44px] items-center font-semibold text-royal underline">
        {s.name}
      </Link>
    ),
  },
  {
    key: 'status',
    header: t(lang, 'control.schools.col.stage'),
    render: (s) => <StatusChip tone={s.stage === 'go_live' ? 'ok' : 'info'}>{tOr(lang, `onb.stage.${s.stage}`, s.stage.replace(/_/g, ' '))}</StatusChip>,
  },
  {
    key: 'mode',
    header: t(lang, 'control.cc.schools.col.mode'),
    render: (s) => (s.isTest ? <StatusChip tone="off">{t(lang, 'control.cc.schools.mode.test')}</StatusChip> : s.isPilot ? <StatusChip tone="watch">{t(lang, 'onb.pilot.pilot')}</StatusChip> : <StatusChip tone="ok">{t(lang, 'control.cc.schools.mode.live')}</StatusChip>),
  },
  {
    key: 'days',
    header: t(lang, 'control.cc.schools.col.days'),
    render: (s) => {
      if (s.stage === 'go_live') return <span className="text-slate/70">–</span>;
      const tone: Tone = s.days > STUCK_DAYS && !s.isTest ? 'watch' : 'off';
      return <StatusChip tone={tone}>{s.days === 0 ? t(lang, 'control.cc.schools.today') : t(lang, 'control.cc.schools.days', { n: s.days })}</StatusChip>;
    },
  },
];

export default async function SchoolsPage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const asked = Array.isArray(searchParams?.show) ? searchParams?.show[0] : searchParams?.show;
  const show: Show | null = (SHOWS as readonly string[]).includes(asked ?? '') ? (asked as Show) : null;
  const rows: SchoolRow[] = session
    ? await withTenantContext(session, async (client) => {
        const { rows } = await client.query(
          `select school_id, name, onboarding_stage, is_test_fixture, is_pilot,
                  greatest(0, floor(extract(epoch from now() - coalesce(onboarding_stage_updated_at, created_at)) / 86400))::int as days
             from schools order by created_at desc`
        );
        return rows.map((r) => ({ id: r.school_id, name: r.name, stage: r.onboarding_stage, isTest: r.is_test_fixture === true, isPilot: r.is_pilot === true, days: Number(r.days ?? 0) }));
      })
    : [];

  const real = rows.filter((s) => !s.isTest);
  const stuck = real.filter((s) => s.stage !== 'go_live' && s.days > STUCK_DAYS);
  const pick: Record<Show, (s: SchoolRow) => boolean> = {
    live: (s) => !s.isTest && s.stage === 'go_live',
    onboarding: (s) => !s.isTest && s.stage !== 'go_live',
    pilot: (s) => !s.isTest && s.isPilot,
    stuck: (s) => !s.isTest && s.stage !== 'go_live' && s.days > STUCK_DAYS,
  };
  const shown = show ? rows.filter(pick[show]) : rows;
  const stats: Stat[] = [
    { id: 'all', label: t(lang, 'control.cc.schools.stat.all'), value: String(real.length), tone: 'info', note: t(lang, 'control.cc.schools.stat.all.note', { n: rows.length - real.length }), href: '/control/schools#schools' },
    { id: 'live', label: t(lang, 'control.cc.schools.stat.live'), value: String(real.filter(pick.live).length), tone: 'ok', href: '/control/schools?show=live#schools' },
    { id: 'onboarding', label: t(lang, 'control.cc.schools.stat.onboarding'), value: String(real.filter(pick.onboarding).length), tone: 'info', href: '/control/schools?show=onboarding#schools' },
    { id: 'pilot', label: t(lang, 'control.cc.schools.stat.pilot'), value: String(real.filter(pick.pilot).length), tone: real.some(pick.pilot) ? 'watch' : 'off', href: '/control/schools?show=pilot#schools' },
    { id: 'stuck', label: t(lang, 'control.cc.schools.stat.stuck'), value: String(stuck.length), tone: stuck.length > 0 ? 'watch' : 'off', note: t(lang, 'control.cc.schools.stat.stuck.note', { days: STUCK_DAYS }), href: '/control/schools?show=stuck#schools' },
  ];

  return (
    <ModulePage title={t(lang, 'control.schools.title')} purpose={t(lang, 'control.schools.purpose')} {...controlHeader('/control/schools', lang)}
      primary={
        <Link href="/control/onboarding" className={PRIMARY_ACTION}>
          {t(lang, 'control.schools.empty.action')}
        </Link>
      }
    >
      <StatStrip stats={stats} label={t(lang, 'control.cc.schools.stat.aria')} />
      <Panel
        id="schools"
        title={t(lang, show ? `control.cc.schools.show.${show}` : 'control.cc.schools.panel')}
        meta={t(lang, 'control.cc.schools.meta', { n: shown.length })}
        actions={
          show ? (
            <Link href="/control/schools#schools" className="inline-flex min-h-[44px] items-center text-sm font-bold text-royal underline">
              {t(lang, 'control.cc.schools.clear')}
            </Link>
          ) : undefined
        }
        flush
      >
        <Table<SchoolRow>
          columns={columnsFor(lang)}
          rows={shown}
          getRowId={(s) => s.id}
          emptyTitle={t(lang, 'control.schools.empty.title')}
          emptyDescription={t(lang, 'control.schools.empty.text')}
          emptyAction={
            <Button href="/control/onboarding" variant="outline">
              {t(lang, 'control.schools.empty.action')}
            </Button>
          }
        />
      </Panel>
    </ModulePage>
  );
}
