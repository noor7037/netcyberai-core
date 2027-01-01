import { redirect } from 'next/navigation';
import { ChildSwitcher } from '@/components/family/ChildSwitcher';
import { GateFrame } from '@/components/family/GateFrame';
import { SchoolOpen } from '@/components/family/SchoolOpen';
import { SubPageHeader } from '@/components/family/SubPageHeader';
import { LinkRow } from '@/components/family/ui/LinkRow';
import { familyClaims } from '@/lib/family/db';
import { activeLinks, NEWS_KINDS, notifyOff, readSeen, schoolNewsFor, schoolWithoutPin } from '@/lib/family/school';
import { OPEN_SCHOOL_KEYS } from '@/lib/family/school-open-words';
import { familyPageRead, firstStepsNext, requireFamilyPage } from '@/lib/family/server';
import { familyWords } from '@/lib/family/words';
import { t, type MessageKey } from '@/lib/i18n';
import { indiaDate } from '@/lib/time/india';

// "Your school" without the parent PIN (C685): the founder asked for the PIN only where it matters. What a parent opens
// every day is here, in the parent's language, for the child using the app now: today's mark, the daily message,
// homework, notices, fees, booking a meeting, dates. The PIN still guards what a child must not do or see: connecting
// or disconnecting a school, matching children, cancelling a meeting, certificates, and results a school keeps from
// children. A child's own phone never opens this (C342).
export const dynamic = 'force-dynamic';

export default async function FamilySchoolPage() {
  const page = await requireFamilyPage();
  if (!page) redirect('/family/sign-in');
  const lang = page.parentLang;
  if (page.session.device) {
    return (
      <div lang={lang} data-parent-on-parent-phone>
        <GateFrame app={t(lang, 'fam.app.name')} title={t(lang, 'fam.school.title')}>
          <p className="text-base text-slate">{t(lang, 'fam.phone.parentHere')}</p>
        </GateFrame>
      </div>
    );
  }
  const next = firstStepsNext(page);
  if (next) redirect(next);
  const w = familyWords(lang, OPEN_SCHOOL_KEYS);
  // Two or more children and none chosen on this phone: ask whose school, never show the first child's.
  const child = page.childChosen ? page.child : null;
  const claims = familyClaims(page.session);
  const { links, seen, off } = await familyPageRead(page, async (db) => ({
    links: await activeLinks(db, page.session.accountId),
    seen: await readSeen(db, page.session.accountId),
    off: await notifyOff(db, page.session.accountId),
  }));
  const schools = child ? await schoolWithoutPin(claims, links, child.childId) : [];
  // Matched, but the school cannot show the child yet: its consent for their records is not on its ledger.
  const matched = child !== null && links.some((l) => l.children.some((c) => c.childId === child.childId));
  // What is new for the other children, said on their names: one school's news is marked seen for all of them at once.
  const news: Record<string, string> = {};
  for (const c of page.children) {
    if (c.childId === child?.childId) continue;
    const theirs = links.map((l) => ({ ...l, children: l.children.filter((x) => x.childId === c.childId) })).filter((l) => l.children.length > 0);
    const n = theirs.length ? await schoolNewsFor(claims, theirs, seen, off) : null;
    if (n && n.total > 0) news[c.childId] = NEWS_KINDS.filter((k) => n[k] > 0).map((k) => t(lang, `fam.news.${k}` as MessageKey, { n: n[k] })).join(' · ');
  }
  return (
    <div lang={lang} className="flex min-h-screen flex-col">
      <SubPageHeader back="/family" backLabel={w['fam.tab.home']} kicker={child?.firstName} title={w['fam.school.title']} tone="ink" />
      <main className="fam-page" data-family-school>
        <ChildSwitcher w={w} children={page.children.map((c) => ({ childId: c.childId, firstName: c.firstName }))} activeId={child?.childId ?? null} big={!child} news={news} />
        {child && schools.map((s) => <SchoolOpen key={`${s.linkId}:${child.childId}`} w={w} lang={lang} childId={child.childId} school={s} today={indiaDate()} />)}
        {child && schools.length === 0 && (
          <p data-school-none className="fam-card bg-white p-4 text-base font-semibold text-slate">
            {links.length === 0 ? w['fam.school.openNone'] : w[matched ? 'fam.school.openWaiting' : 'fam.school.openNotMatched'].replace('{name}', child.firstName)}
          </p>
        )}
        <LinkRow href="/family/parent#school" icon="lock" card data-school-parent-row="">
          {schools.length > 0 || matched ? w['fam.school.openRest'] : w['fam.school.openConnect']}
        </LinkRow>
      </main>
    </div>
  );
}
