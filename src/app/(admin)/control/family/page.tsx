import Link from 'next/link';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { ConsoleTabs, StatStrip, pickTab, type ConsoleTab, type Stat } from '@/components/control/console/Console';
import { FamilyCountsView } from '@/components/control/apps/FamilyCountsView';
import { InviteFamiliesCard } from '@/components/control/apps/InviteFamiliesCard';
import { listInvitations, readInviteOnly } from '@/lib/control/family-invitations';
import { siteUrl } from '@/lib/site-config';
import { PlusOpenForm } from '@/components/control/apps/PlusOpenForm';
import { VoiceAllowanceForm } from '@/components/control/apps/VoiceAllowanceForm';
import { DrawDailyForm } from '@/components/control/apps/DrawDailyForm';
import { SubjectListForm } from '@/components/control/apps/SubjectListForm';
import { readDrawDaily, readPlatformTutors, readPlusOpen, readSubjectList, readTutorCaps, readVoiceAllowance } from '@/lib/control/family-settings';
import { TutorCapsForm } from '@/components/control/apps/TutorCapsForm';
import { TutorsPanel } from '@/components/control/apps/TutorsPanel';
import { SUBJECT_IDS } from '@/lib/contracts/subjects';
import { withTenantContext } from '@/lib/auth/db';
import { getServerSession } from '@/lib/auth/server-session';
import { loadFamilyCounts } from '@/lib/control/family-counts';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { pageWords } from '@/components/app-shell/page-words';
import { WordsProvider } from '@/components/app-shell/Words';
import { controlHeader } from '@/lib/nav/control-sections';

// Control → Family (docs/family-app/10 §9, M1-7): counts of the Family app, read only. They come from
// family.control_counts(), the only door Control has to family data; no name, child, answer or email is read. Below
// them, the two lists of subjects Control holds: open to every child (C298), and checked explanations only (C300);
// whether Family Plus is open to every family for a pilot (C337); the daily voice allowance per family (C388); and the
// Draw tab's new drawings per child per day (C513).
// "Who can join" (C694): the switch and the invited emails; the emails are read only after the authenticator (aal2). A
// link leads to the people who use the app (C230-V, /control/family/people).

export const dynamic = 'force-dynamic';

const FAMILY_TABS = ['overview', 'join', 'tutors', 'subjects', 'limits'] as const;
const count = (n: number) => n.toLocaleString('en-IN');

export default async function ControlFamilyPage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  // One transaction as the signed-in founder (the layout has already refused anyone else).
  const data = session
    ? await withTenantContext(session, async (db) => ({ counts: await loadFamilyCounts(db), lists: { open: await readSubjectList(db, 'open'), reviewed: await readSubjectList(db, 'reviewed_only'), plusOpen: await readPlusOpen(db), voiceChars: await readVoiceAllowance(db), tutorCaps: await readTutorCaps(db), drawDaily: await readDrawDaily(db) }, tutors: await readPlatformTutors(db) }))
    : null;
  const counts = data?.counts ?? null;
  const lists = data?.lists ?? null;
  const tutors = data?.tutors ?? null;
  const tab = pickTab(searchParams?.tab, FAMILY_TABS);
  const strong = session?.aal === 'aal2';
  const join = session && strong && tab === 'join' ? await withTenantContext(session, async (db) => ({ inviteOnly: await readInviteOnly(db), list: await listInvitations(db) })) : null;
  // The ready message carries both languages, whatever the screen's own: the founder sends it to any parent.
  const address = `${siteUrl}/family`;
  const message = `${t('en', 'control.family.join.message', { url: address })}\n\n${t('hi', 'control.family.join.message', { url: address })}`;
  const href = (id: (typeof FAMILY_TABS)[number]) => (id === 'overview' ? '/control/family' : `/control/family?tab=${id}`);
  // The numbers on top are the counts the page already reads (family.control_counts): numbers only, no name.
  const stats: Stat[] = counts
    ? [
        { id: 'accounts', label: t(lang, 'control.family.accounts'), value: count(counts.accounts), note: t(lang, 'control.family.stat.pin', { n: count(counts.accountsWithPin) }), tone: 'info', href: '/control/family/people' },
        { id: 'children', label: t(lang, 'control.family.children'), value: count(counts.children), href: href('overview') },
        { id: 'studyCore', label: t(lang, 'control.family.studyCore'), value: count(counts.studyCoreGranted), href: '/control/family/people' },
        { id: 'answers', label: t(lang, 'control.family.answers7d'), value: count(counts.answers7d), note: t(lang, 'control.family.stat.answering', { n: count(counts.childrenAnswering7d) }), tone: 'ai', href: '/control/analytics?tab=people' },
        { id: 'mastered', label: t(lang, 'control.family.topicsMastered'), value: count(counts.topicsMastered), tone: 'ok', href: '/control?tab=learning' },
        { id: 'ai', label: t(lang, 'control.family.aiToday'), value: count(counts.aiRequestsToday), href: '/control/ai?tab=usage' },
      ]
    : [];
  const tutorsOff = tutors ? tutors.filter((x) => !x.enabled).length : 0;
  const tabs: ConsoleTab[] = [
    { id: 'overview', label: t(lang, 'control.family.tab.overview') },
    { id: 'join', label: t(lang, 'control.family.tab.join') },
    { id: 'tutors', label: t(lang, 'control.family.tab.tutors'), count: tutorsOff, tone: 'watch' },
    { id: 'subjects', label: t(lang, 'control.family.tab.subjects') },
    { id: 'limits', label: t(lang, 'control.family.tab.limits') },
  ];
  return (
    <ModulePage
      title={t(lang, 'control.family.title')}
      purpose={t(lang, 'control.family.purpose')}
      about={t(lang, 'control.family.about')}
      {...controlHeader('/control/family', lang)}
      headerLang={lang}
      more={
        <Link href="/control/family/people" data-people-link className="inline-flex min-h-[44px] items-center text-sm font-semibold text-royal underline">
          {t(lang, 'control.family.peopleLink')}
        </Link>
      }
    >
      <div className="flex flex-col gap-4">
        {counts && <StatStrip stats={stats} label={t(lang, 'control.family.stat.aria')} />}
        <ConsoleTabs tabs={tabs} active={tab} base="/control/family" label={t(lang, 'control.family.tab.aria')} />
        {tab === 'overview' && counts && <FamilyCountsView counts={counts} lang={lang} part="byClass" />}
        {lists && (
          // The forms' words, picked here (C401): the page never carries the whole message table.
          <WordsProvider words={pageWords(lang, '/control/family')}>
            {tab === 'join' &&
              (join ? (
                <InviteFamiliesCard inviteOnly={join.inviteOnly} initial={join.list} message={message} />
              ) : (
                <p data-join-need-aal2 className="rounded-md border border-slate/20 bg-off-white px-3 py-2 text-sm font-semibold text-slate">
                  {t(lang, 'control.family.join.needAal2')}
                </p>
              ))}
            {tab === 'tutors' && tutors && <TutorsPanel initial={tutors} lang={lang} />}
            {tab === 'subjects' && (
              <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
                <SubjectListForm list="open_subjects" subjects={SUBJECT_IDS} initial={lists.open} />
                <SubjectListForm list="reviewed_only" subjects={SUBJECT_IDS} initial={lists.reviewed} />
              </div>
            )}
            {tab === 'limits' && (
              <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
                <PlusOpenForm initial={lists.plusOpen} />
                <VoiceAllowanceForm initial={lists.voiceChars} />
                <TutorCapsForm initial={lists.tutorCaps} />
                <DrawDailyForm initial={lists.drawDaily} />
              </div>
            )}
          </WordsProvider>
        )}
      </div>
    </ModulePage>
  );
}
