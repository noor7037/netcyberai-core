import { OfficeDashboardView, type OfficeDashboardData } from '@/components/dashboards/OfficeDashboardView';
import { redirect } from 'next/navigation';
import { SessionRevokedError, withTenantContext } from '@/lib/auth/db';
import type { SessionClaims } from '@/lib/auth/types';
import type { SchoolRole } from '@/lib/contracts/modules';
import type { TodayCardType } from '@/lib/contracts/today-cards';
import { loadEntitlements } from '@/lib/frameworks/entitlements';
import type { Lang } from '@/lib/i18n';
import { FACTS } from '@/lib/insights/facts';
import { loadFacts } from '@/lib/insights/load';
import { loadOfficeInsights } from '@/lib/insights/office';
import { DEFAULT_TAB, previousRange, type ChosenRangeId, type DashboardTab, type RangeProblem } from '@/lib/insights/range';
import { rangeFor } from '@/lib/insights/screens';
import type { FactId, FactRange } from '@/lib/insights/types';
import { indiaDate } from '@/lib/time/india';

// The facts that are about a span of days and have one number to set against the days before (the daily series
// are drawn, not compared).
const COMPARED: readonly FactId[] = FACTS.filter((f) => f.period === 'range' && f.id !== 'fees.collected_daily').map((f) => f.id);

// The school's numbers on the office's My Day (docs/26 slice 8d, C203; C688): the school facts for the chosen days, loaded in ONE transaction that is the signed-in person's own
// (withTenantContext: their school, role and user are set, so row level security decides every number). Nothing here reads as the platform, and
// nothing reads illustrative data. If the facts cannot be loaded at all the page still opens and says so; it never shows a made-up number.
// C578 school b: the days may be any range (`range`), the same number of days before them are loaded for the
// change beside each number, and the insights of the chosen tab are read in the same transaction.
export async function OfficeDashboard({ session, rangeId, range: given, problem = null, tab = DEFAULT_TAB, saidAbove, lang }: { session: SessionClaims; rangeId: ChosenRangeId; range?: FactRange; problem?: RangeProblem | null; tab?: DashboardTab; saidAbove?: readonly TodayCardType[]; lang: Lang }) {
  const schoolId = session.schoolId as string;
  const today = indiaDate();
  const range = given ?? rangeFor(today, rangeId as never);
  const previous = previousRange(range);
  let data: OfficeDashboardData = { schoolName: '', rangeId, range, facts: [], failed: 1, tab, today, problem, previous };
  try {
    data = await withTenantContext(session, async (db) => {
      const school = (await db.query(`select name from schools where school_id = $1`, [schoolId])).rows[0];
      const who = { schoolId, userId: session.sub, role: session.role as SchoolRole };
      const entitlements = await loadEntitlements(db, schoolId);
      const loaded = await loadFacts(db, who, entitlements, { range, today });
      // The days before: only the numbers that are about days. If they cannot be read there is no change to say, and the screen still draws.
      const before = await loadFacts(db, who, entitlements, { range: previous, today, ids: COMPARED }).then((l) => l.facts, () => []);
      const insights = await loadOfficeInsights(db, { schoolId, role: who.role, today, range, previous, tab, entitlements });
      return { schoolName: (school?.name as string | undefined) ?? '', rangeId, range: loaded.range, facts: loaded.facts, failed: loaded.failed.length + insights.failed, tab, today, problem, previous, before, insights };
    });
  } catch (err) {
    if (err instanceof SessionRevokedError) redirect('/login');
    console.error('[dashboard] could not load', err instanceof Error ? err.name : 'error');
  }
  return <OfficeDashboardView data={data} lang={lang} help="read-the-dashboard" saidAbove={saidAbove} />;
}
