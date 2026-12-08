import Link from 'next/link';
import { ModuleComingPage } from '@/components/app-shell/ModuleComingPage';
import { StaffAccounts } from '@/components/account/StaffAccounts';
import { StaffCreateLogin } from '@/components/account/StaffCreateLogin';
import { StaffInvitations } from '@/components/account/StaffInvitations';
import { schoolLoginRoles } from '@/lib/auth/school-logins';
import { ModulePage, PRIMARY_ACTION } from '@/components/app-ui/ModulePage';
import { ListExport } from '@/components/export/ListExport';
import { PresenceRegister, type CoverSummary } from '@/components/presence/PresenceRegister';
import { StaffLeaveOffice } from '@/components/staff/StaffLeaveOffice';
import { StaffLeaveShown } from '@/components/staff/StaffLeaveShown';
import { StaffPeopleList, type TodayChip } from '@/components/staff/StaffPeopleList';
import { StaffSummary, type SummaryTile } from '@/components/staff/StaffSummary';
import { StaffTabs, type StaffTabItem } from '@/components/staff/StaffTabs';
import { TeacherSubjects } from '@/components/staff/TeacherSubjects';
import { withTenantContext } from '@/lib/auth/db';
import { getServerSession } from '@/lib/auth/server-session';
import { featureOff, moduleOffReason } from '@/lib/frameworks/page-access';
import { t, type MessageKey } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { isStaffShow } from '@/lib/insights/screens';
import { needsCover, periodsToCover } from '@/lib/proxy/proxy';
import { leaveWaiting, onLeave } from '@/lib/staff/leave';
import { loadLeaveTaken, loadStaffPeople, type LeaveTaken, type StaffPerson } from '@/lib/staff/people';
import { isMonth, localParts, registerOn, schoolTimezone, type RegisterPerson, type TodayCounts } from '@/lib/staff/presence';
import { WordsProvider } from '@/components/app-shell/Words';
import { pageWords } from '@/components/app-shell/page-words';

// Staff, for the principal and the school admin: one hub with five tabs (C578), the people first.
//   People             the staff list: search, role filter, each person opens their page
//   Today              who is in, late, not in yet, on leave; the month in squares; insights; presence settings (C572)
//   Leave              the requests waiting, leave ahead and past, recording leave, leave taken this year (C201)
//   Logins and invites Invite staff (C98), Create a login (C564), reset codes and the school's accounts (C89)
//   Who teaches what   the teachers' subjects and classes with their proposals (Setup, C231)
// A strip of counts on top says how the day stands; a count the data cannot honestly give says so in words.
//
// Leave and Today are the Staff module's own parts: left out when the school has Staff switched off or its account is
// paused (leave also when it is not in the plan, C212), and their APIs refuse in the same way. Inviting colleagues and
// sending a reset code is running the account itself (the access guard, C137), so those parts are always here.
// ?show=leave-waiting | on-leave-today comes from a dashboard number and lists the leave behind it first (C203).
// /app/staff/presence?show=today | month comes from the dashboard and a profile: it lands on the Today tab.
// (The page takes its props as every page does, with no default for the whole object: Next.js checks a page's
// first argument when it builds, and one that may be left out does not pass that check.)
const TABS = ['people', 'today', 'leave', 'logins', 'teaching'] as const;
type Tab = (typeof TABS)[number];
const TAB_LABEL: Record<Tab, MessageKey> = { people: 'c578d.tab.people', today: 'c578d.tab.today', leave: 'c578d.tab.leave', logins: 'c578d.tab.logins', teaching: 'c578d.tab.teaching' };

type Data = {
  people: StaffPerson[];
  day: { counts: TodayCounts; active: boolean; working: boolean; states: Map<string, RegisterPerson['state']> } | null;
  waiting: number | null;
  awayToday: number | null;
  taken: LeaveTaken | null;
  cover: CoverSummary;
};

const CHIP_OF: Partial<Record<RegisterPerson['state'], TodayChip>> = {
  present: { label: 'c578d.chip.present', tone: 'success' },
  late: { label: 'c578d.chip.late', tone: 'warning' },
  absent: { label: 'c578d.chip.absent', tone: 'danger' },
  not_marked: { label: 'c578d.chip.notIn', tone: 'neutral' },
  on_leave: { label: 'c578d.chip.leave', tone: 'neutral' },
};

export default async function StaffPage({ searchParams = {} }: { searchParams?: { show?: string; tab?: string; view?: string; month?: string } }) {
  const session = await getServerSession();
  if (session?.role !== 'principal' && session?.role !== 'school_admin') {
    return <ModuleComingPage moduleId="staff" />;
  }
  const schoolId = session.schoolId;
  if (!schoolId) return <ModuleComingPage moduleId="staff" />;
  const staffOff = await moduleOffReason('staff');
  // Leave is also a part of the plan (C212: 'staff-leave', Growth and Compass).
  const leaveOff = staffOff ?? ((await featureOff('staff-leave')) ? 'not_in_plan' : null);
  const { lang } = getLang(session.sub);
  const shown = isStaffShow(searchParams.show) ? searchParams.show : null;
  const available: Tab[] = TABS.filter((id) => (id === 'today' ? !staffOff : id === 'leave' ? !leaveOff : true));
  const asked = (TABS as readonly string[]).includes(searchParams.tab ?? '') ? (searchParams.tab as Tab) : shown ? 'leave' : 'people';
  const tab: Tab = available.includes(asked) ? asked : 'people';

  const data: Data = { people: [], day: null, waiting: null, awayToday: null, taken: null, cover: null };
  const actor = { schoolId, userId: session.sub, role: session.role };
  await withTenantContext(session, async (db) => {
    const today = localParts(new Date(), await schoolTimezone(db, schoolId)).date;
    data.people = await loadStaffPeople(db, schoolId).catch(() => []);
    if (!staffOff) {
      const reg = await registerOn(db, schoolId, today).catch(() => null);
      if (reg) data.day = { counts: reg.counts, active: reg.active, working: reg.working, states: new Map(reg.people.map((p) => [p.userId, p.state])) };
    }
    if (!leaveOff) {
      data.waiting = await leaveWaiting(db, actor, today).then((r) => r.length).catch(() => null);
      data.awayToday = await onLeave(db, schoolId, today).then((r) => r.length).catch(() => null);
      if (tab === 'leave') data.taken = await loadLeaveTaken(db, schoolId, today).catch(() => null);
    }
    // Periods of teachers on leave today, and how many still have nobody to take them (Proxy Auto's own reading).
    if (tab === 'today' && !staffOff) {
      data.cover = await periodsToCover(db, schoolId, today).then((p) => ({ open: p.filter(needsCover).length, total: p.length })).catch(() => null);
    }
  });

  const people = data.people.filter((p) => p.active);
  const day = data.day;
  const live = Boolean(day?.active && day.working);
  const tiles: SummaryTile[] = [{ id: 'staff', label: t(lang, 'c578d.sum.staff'), value: people.length, href: '/app/staff?tab=people', edge: 'border-l-royal' }];
  if (day) {
    if (live) {
      tiles.push(
        { id: 'in', label: t(lang, 'c578d.sum.in'), value: day.counts.present, href: '/app/staff?tab=today', edge: 'border-l-emerald' },
        { id: 'late', label: t(lang, 'c578d.sum.late'), value: day.counts.late, href: '/app/staff?tab=today', edge: 'border-l-amber' },
        { id: 'notin', label: t(lang, 'c578d.sum.notIn'), value: day.counts.notMarked + day.counts.absent, href: '/app/staff?tab=today', edge: 'border-l-coral' }
      );
    } else {
      tiles.push({ id: 'presence', label: t(lang, 'c578d.sum.presence'), value: null, note: t(lang, day.active ? 'c578d.sum.closed' : 'c578d.sum.off'), href: '/app/staff?tab=today', edge: 'border-l-slate' });
    }
  }
  if (data.awayToday !== null) tiles.push({ id: 'leave-today', label: t(lang, 'c578d.sum.onLeave'), value: data.awayToday, href: '/app/staff?tab=leave', edge: 'border-l-azure' });
  if (data.waiting !== null) tiles.push({ id: 'leave-waiting', label: t(lang, 'c578d.sum.waiting'), value: data.waiting, href: '/app/staff?tab=leave', edge: 'border-l-amber' });

  const chips: Record<string, TodayChip> = {};
  if (live && day) for (const [id, state] of day.states) if (CHIP_OF[state]) chips[id] = CHIP_OF[state] as TodayChip;
  const tabs: StaffTabItem[] = available.map((id) => ({ id, label: t(lang, TAB_LABEL[id]), href: id === 'people' ? '/app/staff' : `/app/staff?tab=${id}`, count: id === 'leave' ? data.waiting : null }));
  const month = isMonth(searchParams.month) ? searchParams.month : null;

  const body = (
      <WordsProvider words={pageWords(lang, '/app/staff')}>
        <StaffSummary label={t(lang, 'c578d.sum.label')} tiles={tiles} />
        <StaffTabs label={t(lang, 'c578d.tabs')} items={tabs} current={tab} />
        {tab === 'people' && <StaffPeopleList people={data.people} today={chips} />}
        {tab === 'today' && <PresenceRegister initialShow={searchParams.view === 'month' || searchParams.show === 'month' ? 'month' : 'today'} initialMonth={month} cover={data.cover} />}
        {tab === 'leave' && !leaveOff && (
          <div className="flex flex-col gap-4">
            {shown && <StaffLeaveShown show={shown} />}
            <StaffLeaveOffice shownAbove={shown !== null} taken={data.taken} />
          </div>
        )}
        {tab === 'logins' && (
          <div className="flex flex-col gap-6">
            <section className="flex flex-col gap-3" aria-labelledby="staff-give-access">
              <div>
                <h2 id="staff-give-access" className="text-lg font-bold text-slate">{t(lang, 'c578d.logins.title')}</h2>
                <p className="text-sm text-slate/70">{t(lang, 'c578d.logins.help')}</p>
              </div>
              {/* C564: "Create a login" beside "Invite staff": side by side on a wide screen, one under the other on a phone. */}
              <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
                <StaffInvitations />
                <StaffCreateLogin roles={schoolLoginRoles(session.role)} />
              </div>
            </section>
            <section className="flex flex-col gap-3" aria-labelledby="staff-accounts-h">
              <div>
                <h2 id="staff-accounts-h" className="text-lg font-bold text-slate">{t(lang, 'c578d.accounts.title')}</h2>
                <p className="text-sm text-slate/70">{t(lang, 'c578d.accounts.help')}</p>
              </div>
              <StaffAccounts endpoint="/api/app/users" profileBase="/app/staff" manage={{ currentUserId: session.sub, actorRole: session.role }} />
            </section>
          </div>
        )}
        {tab === 'teaching' && <TeacherSubjects />}
      </WordsProvider>
  );
  // The Today tab has the presence tour and guide (C572); the other tabs the hub's.
  if (tab === 'today') {
    return (
      <ModulePage
        moduleId="staff"
        help="staff-check-in"
        tour="staff-presence"
        title={t(lang, 'staff.page.title')}
        purpose={t(lang, 'c578d.purpose')}
        about={t(lang, 'staff.page.about')}
        primary={<Link href="/app/staff?tab=logins" data-staff-invite-link className={PRIMARY_ACTION}>{t(lang, 'c578d.invite')}</Link>}
        more={<ListExport lists={['staff']} />}
      >
        {body}
      </ModulePage>
    );
  }
  return (
    <ModulePage
      moduleId="staff"
      help="send-staff-reset-code"
      tour="staff"
      title={t(lang, 'staff.page.title')}
      purpose={t(lang, 'c578d.purpose')}
      about={t(lang, 'staff.page.about')}
      primary={<Link href="/app/staff?tab=logins" data-staff-invite-link className={PRIMARY_ACTION}>{t(lang, 'c578d.invite')}</Link>}
      more={<ListExport lists={['staff']} />}
    >
      {body}
    </ModulePage>
  );
}
