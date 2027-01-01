import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { ModulePage, PRIMARY_ACTION } from '@/components/app-ui/ModulePage';
import { MyDayView } from '@/components/dashboards/MyDayView';
import { OfficeDashboard } from '@/components/shell/OfficeDashboard';
import { SessionRevokedError, withTenantContext } from '@/lib/auth/db';
import { canAccessApp, shellForRole } from '@/lib/auth/guards';
import { getServerSession } from '@/lib/auth/server-session';
import { isModuleEnabled } from '@/lib/contracts/entitlements';
import type { SchoolRole } from '@/lib/contracts/modules';
import { arrangeMyDay, type MyDay } from '@/lib/contracts/today-cards';
import { myDayTour } from '@/lib/contracts/tours';
import { loadEntitlements } from '@/lib/frameworks/entitlements';
import { planHasFeature } from '@/lib/frameworks/plans';
import { readRefusal } from '@/lib/frameworks/write-guard';
import { t, type Lang } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { chooseRange, DEFAULT_TAB, isDashboardTab, NUMBERS_ID } from '@/lib/insights/range';
import { LEAVE_OFFICE, LEAVE_ROLES } from '@/lib/staff/leave-rules';
import { indiaDate } from '@/lib/time/india';
import { loadMyDay } from '@/lib/today/cards';

// My Day (docs/19 rule 2, C136): the home every role lands on. The cards
// come from the modules through one contract (src/lib/contracts/today-cards.ts)
// and are computed inside this person's own tenant context, so a teacher's
// day is about their classes and a school never counts another's.
//
// For the principal and the school admin it is the one home page (C688): the
// day's work first, then the school's numbers (what was the Dashboard), which
// are counted after it so the work never waits for them. The numbers are a
// part of the plan (C212, 'principal-dashboard') and of the Dashboard module;
// without either the page is the day's work alone.
//   ?range=today|7d|30d chooses the numbers' days (anything else is today);
//   ?from=&to= chooses any days up to a year; ?tab= the part of the numbers.

export const dynamic = 'force-dynamic';

function greeting(lang: Lang, now: Date): string {
  const hour = Number(new Intl.DateTimeFormat('en-IN', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(now));
  const date = now.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' });
  return `${t(lang, hour < 12 ? 'myDay.morning' : hour < 17 ? 'myDay.afternoon' : 'myDay.evening')} · ${date}`;
}

export default async function MyDayPage({ searchParams = {} }: { searchParams?: { range?: string; from?: string; to?: string; tab?: string } }) {
  const session = await getServerSession();
  if (!canAccessApp(session)) redirect('/login');
  const role = session!.role as SchoolRole;
  const { lang } = getLang(session!.sub);

  let day: MyDay & { failed: number } = { ...arrangeMyDay([]), failed: 1 };
  // C684: a teacher's own class test starts here, in one tap.
  let checksCopies = false;
  // C686: and so does asking for leave, for everyone whose leave the office decides, where the school has leave.
  let asksLeave = false;
  const office = shellForRole(role) === 'office';
  let numbers = false;
  try {
    day = await withTenantContext(session!, async (db) => {
      const entitlements = await loadEntitlements(db, session!.schoolId!);
      checksCopies = role === 'teacher' && isModuleEnabled(entitlements, 'exams');
      asksLeave = LEAVE_ROLES.includes(role) && !LEAVE_OFFICE.includes(role) && isModuleEnabled(entitlements, 'staff') && (await planHasFeature(db, session!.schoolId!, 'staff-leave'));
      numbers = office && readRefusal(entitlements, 'dashboard') === null && (await planHasFeature(db, session!.schoolId!, 'principal-dashboard'));
      return loadMyDay(db, { schoolId: session!.schoolId!, userId: session!.sub, role }, entitlements);
    });
  } catch (err) {
    if (err instanceof SessionRevokedError) redirect('/login');
    console.error('[my-day] could not load', err instanceof Error ? err.name : 'error');
  }

  const chosen = chooseRange(searchParams, indiaDate());
  return (
    <ModulePage
      primary={checksCopies ? <Link href="/app/exams/check" data-check-copies-open className={PRIMARY_ACTION}>{t(lang, 'chk.title')}</Link> : undefined}
      moduleId="dashboard" help="use-my-day" tour={myDayTour(role)} title={t(lang, 'myDay.title')} purpose={t(lang, 'myDay.purpose')} eyebrow={greeting(lang, new Date())} phoneLine={greeting(lang, new Date())} headerLang={lang}>
      <MyDayView day={day} lang={lang} failed={day.failed} summaryHref={office ? '/app/summary' : undefined} leaveHref={asksLeave ? '/app/account?tab=leave' : undefined} />
      {numbers && (
        <Suspense fallback={<p id={NUMBERS_ID} role="status" className="scroll-mt-20 text-sm text-slate/70">{t(lang, 'c688.numbers.loading')}</p>}>
          <OfficeDashboard session={session!} rangeId={chosen.id} range={chosen.range} problem={chosen.problem} tab={isDashboardTab(searchParams.tab) ? searchParams.tab : DEFAULT_TAB} saidAbove={day.cards.filter((c) => c.state === 'todo').map((c) => c.type)} lang={lang} />
        </Suspense>
      )}
    </ModulePage>
  );
}
