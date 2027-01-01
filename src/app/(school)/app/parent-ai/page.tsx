import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { childHelpStrip } from '@/components/children-help/ChildHelpTabs';
import { ParentAiShown } from '@/components/parent-ai/ParentAiShown';
import { ParentAiTutor } from '@/components/parent-ai/ParentAiTutor';
import { ParentAiView } from '@/components/parent-ai/ParentAiView';
import { getServerSession } from '@/lib/auth/server-session';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { ANSWERS_SHOW } from '@/lib/insights/screens';

// Parent AI v1 (docs/25 slice 7n, C196).
// ?show=drafts comes from the dashboard's "Answers waiting for approval" and lists those drafts first (C203). The
// screen below is told that a list is drawn above it, so a change made there has that list read again (C210).
export default async function ParentAiPage({ searchParams = {} }: { searchParams?: { show?: string } }) {
  const off = await moduleOffReason('parent-ai');
  if (off) return <ModuleOffPage moduleId="parent-ai" reason={off} />;
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const shown = searchParams.show === ANSWERS_SHOW;
  return (
    <ModulePage moduleId="parent-ai" notice={await childHelpStrip('parent-ai')} help="what-to-do-at-home" tour="parent-ai" title={t(lang, 'c690.tab.parent-ai')} purpose={t(lang, 'pai.page.purpose')}>
      {shown && <ParentAiShown />}
      {/* W16-B3: the Family app's tutor as counts: recent doubts, and the week's class summaries (its own tab). */}
      <ParentAiView shownAbove={shown} tutor={<ParentAiTutor />} />
    </ModulePage>
  );
}
