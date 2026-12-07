import type { ReactNode } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import { schoolDetailTabs } from '@/lib/nav/nav-items';
import { getServerSession } from '@/lib/auth/server-session';
import { withTenantContext } from '@/lib/auth/db';
import { SchoolOnboardingPanel, type OnboardingSection } from '@/components/control/SchoolOnboardingPanel';
import { SchoolEntitlements } from '@/components/control/SchoolEntitlementsPanel';
import { BoardSchoolPanel } from '@/components/control/BoardSchoolPanel';
import { SchoolStudentsPanel } from '@/components/control/SchoolStudentsPanel';
import { SchoolStaffPanel } from '@/components/control/SchoolStaffPanel';
import { SchoolAttendancePanel } from '@/components/control/SchoolAttendancePanel';
import { SchoolFeesPanel } from '@/components/control/SchoolFeesPanel';
import { SchoolChecklistPanel } from '@/components/control/SchoolChecklistPanel';
import { SchoolBooksPanel } from '@/components/control/SchoolBooksPanel';
import { SchoolPeoplePanel } from '@/components/control/SchoolPeoplePanel';
import { SubTabLinks } from '@/components/control/SubTabLinks';
import { PaymentRailsPanel } from '@/components/payments/PaymentRailsPanel';
import { SchoolBrandingCard } from '@/components/settings/SchoolBrandingCard';
import { ConsoleTabs, Panel, pickTab, StatStrip, type ConsoleTab, type Stat } from '@/components/control/console/Console';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { t, tOr } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { checklistProgress, onboardingChecklist, type ChecklistItem } from '@/lib/setup/checklist';
import { WordsProvider } from '@/components/app-shell/Words';
import { pageWords } from '@/components/app-shell/page-words';
import { controlHeader } from '@/lib/nav/control-sections';

// The school's page in Control, as the console (C576): the numbers that matter on top, then one job at a time. The
// tabs are links (?tab=…, and ?sub=… for the second row), so every view has its own address:
//   Overview (setup steps, stage, pilot, consent) | People (students, staff, logins and View as, invitations)
//   | Attendance | Fees (fees, payment setup) | Academics (board, books) | Settings (modules and access, name and
//   logo, feature flags, and the sections not built yet).
// Nothing about a section changed: each panel is the one it was, moved to the tab where the founder does that job.
// The Overview tab also shows the school's onboarding checklist (C244), counted from that school's own records by the
// same function the school's Setup screen uses. The page runs as the platform role, which reads every school, so the
// school's id is passed. If it cannot be counted the tab says so and the rest of the page is unchanged.
const TABS = ['overview', 'people', 'attendance', 'fees', 'academics', 'settings'] as const;
type Tab = (typeof TABS)[number];
const SUBS: Record<Tab, readonly string[]> = {
  overview: [],
  people: ['students', 'staff', 'logins', 'invite'],
  attendance: [],
  fees: ['fees', 'payments'],
  academics: ['board', 'books'],
  settings: ['modules', 'branding', 'flags', 'later'],
};
// The sections the old page listed that nothing is built behind yet.
const BUILT = new Set(['overview', 'modules-access', 'exams', 'students', 'staff', 'attendance', 'fees', 'academics']);
const STAGES = ['tenant_created', 'admin_invited', 'data_imported', 'data_validated', 'consent_collection', 'configuration', 'training', 'pilot_outbound_approved', 'go_live'];

export default async function SchoolDetailPage({ params, searchParams }: { params: { schoolId: string }; searchParams?: Record<string, string | string[] | undefined> }) {
  const session = await getServerSession();
  let checklist: ChecklistItem[] | null = null;
  const school =
    session && params.schoolId !== 'shell-preview'
      ? await withTenantContext(session, async (client) => {
          const { rows } = await client.query(
            `select school_id, name, onboarding_stage, is_pilot, pilot_allow_outbound
             from schools where school_id = $1`,
            [params.schoolId]
          );
          if (rows[0]) {
            await client.query('savepoint school_checklist');
            try {
              checklist = await onboardingChecklist(client, rows[0].school_id);
              await client.query('release savepoint school_checklist');
            } catch {
              await client.query('rollback to savepoint school_checklist');
            }
          }
          return rows[0] ?? null;
        })
      : null;
  const { lang } = getLang(session?.sub ?? '');
  const base = `/control/schools/${params.schoolId}`;
  const tab = pickTab(searchParams?.tab, TABS);
  const subs = SUBS[tab];
  const sub = subs.length > 0 ? pickTab(searchParams?.sub, subs) : '';

  if (!school) {
    return (
      <ModulePage
        title="School detail"
        purpose={params.schoolId === 'shell-preview' ? 'Shell preview: no real school exists behind this id yet.' : `No school found for id: ${params.schoolId}`}
        {...controlHeader('/control/schools', lang)}
        eyebrow="School"
      >
        <EmptyState title={t(lang, 'control.cc.school.none.title')} description={t(lang, 'control.cc.school.none.text')} />
      </ModulePage>
    );
  }

  const progress = checklist ? checklistProgress(checklist) : null;
  const count = (id: string) => checklist?.find((i) => i.id === id)?.count ?? null;
  const stageNo = STAGES.indexOf(school.onboarding_stage) + 1;
  const stats: Stat[] = [
    {
      id: 'stage',
      label: t(lang, 'control.cc.school.stat.stage'),
      value: tOr(lang, `onb.stage.${school.onboarding_stage}`, String(school.onboarding_stage).replace(/_/g, ' ')),
      note: stageNo > 0 ? t(lang, 'control.cc.school.stat.stage.note', { n: stageNo, total: STAGES.length }) : undefined,
      tone: school.onboarding_stage === 'go_live' ? 'ok' : 'info',
      href: base,
    },
    {
      id: 'setup',
      label: t(lang, 'control.cc.school.stat.setup'),
      value: progress ? t(lang, 'control.cc.school.stat.setup.value', { done: progress.done, total: progress.total }) : '–',
      note: progress ? t(lang, 'control.cc.school.stat.setup.note') : t(lang, 'control.cc.school.stat.setup.failed'),
      tone: progress ? (progress.complete ? 'ok' : 'watch') : 'off',
      href: base,
    },
    {
      id: 'mode',
      label: t(lang, 'control.cc.school.stat.mode'),
      value: t(lang, school.is_pilot ? 'onb.pilot.pilot' : 'onb.pilot.live'),
      note: t(lang, school.pilot_allow_outbound ? 'onb.pilot.outboundOn' : 'onb.pilot.outboundOff'),
      tone: school.is_pilot ? 'watch' : 'ok',
      href: base,
    },
    ...(count('students') !== null ? [{ id: 'students', label: t(lang, 'control.cc.school.stat.students'), value: String(count('students')), tone: 'info' as const, href: `${base}?tab=people` }] : []),
    ...(count('staff') !== null ? [{ id: 'staff', label: t(lang, 'control.cc.school.stat.staff'), value: String(count('staff')), tone: 'info' as const, href: `${base}?tab=people&sub=staff` }] : []),
  ];

  const waiting = progress ? progress.total - progress.done : 0;
  const tabs: ConsoleTab[] = TABS.map((id) => ({ id, label: t(lang, `control.cc.school.tab.${id}`), ...(id === 'overview' && waiting > 0 ? { count: waiting, tone: 'watch' as const } : {}) }));
  const subTabs: ConsoleTab[] = subs.map((id) => ({ id, label: tOr(lang, `control.cc.school.sub.${tab}.${id}`, id) }));

  const id = school.school_id as string;
  const onboarding = (section: OnboardingSection) => <SchoolOnboardingPanel schoolId={id} initialStage={school.onboarding_stage} isPilot={school.is_pilot} pilotAllowOutbound={school.pilot_allow_outbound} section={section} />;
  const later = schoolDetailTabs.filter((x) => !BUILT.has(x.id));

  let body: ReactNode = null;
  if (tab === 'overview') {
    body = (
      <>
        <SchoolChecklistPanel items={checklist} lang={lang} />
        {onboarding('stage')}
      </>
    );
  } else if (tab === 'people') {
    body = sub === 'students' ? <SchoolStudentsPanel schoolId={id} /> : sub === 'staff' ? <SchoolStaffPanel schoolId={id} /> : sub === 'logins' ? <SchoolPeoplePanel schoolId={id} /> : onboarding('invite');
  } else if (tab === 'attendance') {
    body = <SchoolAttendancePanel schoolId={id} />;
  } else if (tab === 'fees') {
    body = sub === 'payments' ? <PaymentRailsPanel scope="control" schoolId={id} /> : <SchoolFeesPanel schoolId={id} />;
  } else if (tab === 'academics') {
    body = sub === 'books' ? <SchoolBooksPanel schoolId={id} /> : <BoardSchoolPanel schoolId={id} />;
  } else if (sub === 'branding') {
    body = <SchoolBrandingCard scope="control" schoolId={id} />;
  } else if (sub === 'flags') {
    body = onboarding('flags');
  } else if (sub === 'later') {
    body = (
      <Panel id="later" title={t(lang, 'control.cc.school.later.title')} meta={t(lang, 'control.cc.school.later.meta', { n: later.length })} flush>
        <ul className="grid divide-slate/10 sm:grid-cols-2 lg:grid-cols-3">
          {later.map((x) => (
            <li key={x.id} data-later={x.id} className="border-b border-r border-slate/10 px-4 py-3 text-sm font-semibold text-slate">
              {x.label}
            </li>
          ))}
        </ul>
      </Panel>
    );
  } else {
    body = <SchoolEntitlements schoolId={id} />;
  }

  return (
    <ModulePage
      title={school.name}
      purpose={`School id: ${params.schoolId}`}
      {...controlHeader('/control/schools', lang)}
      eyebrow="School"
    >
      <WordsProvider words={pageWords(lang, '/control/schools/[schoolId]')}>
        <StatStrip stats={stats} label={t(lang, 'control.cc.school.stat.aria')} min={150} />
        <ConsoleTabs tabs={tabs} active={tab} base={base} label={t(lang, 'control.cc.school.tabs.aria')} />
        <SubTabLinks subs={subTabs} active={sub} base={base} tab={tab === 'overview' ? '' : tab} label={t(lang, 'control.cc.school.subtabs.aria')} />
        {body}
      </WordsProvider>
    </ModulePage>
  );
}
