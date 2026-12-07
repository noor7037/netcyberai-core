import { StatStrip, type Stat } from '@/components/control/console/Console';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { PrepareExplanationsView, type PreparableVersion } from '@/components/control/content/PrepareExplanationsView';
import { ResponseQueueView } from '@/components/control/content/ResponseQueueView';
import { withTenantContext } from '@/lib/auth/db';
import { getServerSession } from '@/lib/auth/server-session';
import { listResponses, oldestQueueAgeDays } from '@/lib/content/response-queue';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { WordsProvider } from '@/components/app-shell/Words';
import { pageWords } from '@/components/app-shell/page-words';
import { controlHeader } from '@/lib/nav/control-sections';

// Control → Content → Responses to review (M2-12, C286; docs/family-app/11 L1): the explanations made by AI that
// families asked for, most asked first; mark checked or withdraw. Above it (C300): prepare a syllabus version's
// explanations before children ask, so they can be checked first.

export const dynamic = 'force-dynamic';

export default async function ResponsesPage() {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  // The layout has already refused anyone but NetCyberAI staff; this runs as the platform role.
  const data = session
    ? await withTenantContext(session, async (db) => ({
        responses: await listResponses(db, { userId: session.sub }, 'ai_made'),
        age: await oldestQueueAgeDays(db),
        versions: (
          await db.query(
            `select version_id, board_id, class_level, subject, academic_year, version_no, status from content.syllabus_versions
              where status in ('in_review', 'published') order by board_id, class_level, subject, version_no desc`
          )
        ).rows.map((r): PreparableVersion => ({ versionId: String(r.version_id), boardId: String(r.board_id), classLevel: Number(r.class_level), subject: String(r.subject), year: String(r.academic_year), versionNo: Number(r.version_no), status: String(r.status) })),
      }))
    : null;
  const stats: Stat[] = data
    ? [
        { id: 'waiting', label: t(lang, 'control.queue.stat.waiting'), value: String(data.responses.length), tone: data.age.overdue ? 'fault' : data.responses.length > 0 ? 'watch' : 'ok', note: t(lang, 'control.queue.stat.waiting.note') },
        { id: 'oldest', label: t(lang, 'control.queue.stat.oldest'), value: data.age.oldestDays === null ? '0' : String(data.age.oldestDays), tone: data.age.overdue ? 'fault' : undefined, note: t(lang, 'control.queue.stat.oldest.note', { target: data.age.targetDays }) },
        { id: 'asks', label: t(lang, 'control.queue.stat.asks'), value: data.responses.reduce((a, r) => a + r.asks, 0).toLocaleString('en-IN'), note: t(lang, 'control.queue.stat.asks.note') },
        { id: 'versions', label: t(lang, 'control.queue.stat.versions'), value: String(data.versions.length), note: t(lang, 'control.queue.stat.versions.note') },
      ]
    : [];
  return (
    <ModulePage title={t(lang, 'control.queue.title')} purpose={t(lang, 'control.queue.purpose')} about={t(lang, 'control.queue.about')} {...controlHeader('/control/content', lang)} headerLang={lang}>
      <WordsProvider words={pageWords(lang, '/control/content/responses')}>
      {data && (
        <div className="flex flex-col gap-4">
          <StatStrip stats={stats} label={t(lang, 'control.queue.stat.aria')} />
          <PrepareExplanationsView versions={data.versions} />
          <ResponseQueueView initial={data.responses} age={data.age} />
        </div>
      )}
      </WordsProvider>
    </ModulePage>
  );
}
