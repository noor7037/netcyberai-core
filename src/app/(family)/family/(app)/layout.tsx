import { createHash } from 'crypto';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { FamilyNavStatus } from '@/components/family/FamilyNavStatus';
import { FamilySessionKeeper } from '@/components/family/FamilySessionKeeper';
import { FamilyTabs } from '@/components/family/FamilyTabs';
import { TutorSwitches } from '@/components/family/tutor/switches';
import { NoVoiceNotice } from '@/components/family/english/NoVoiceNotice';
import { OfflineSync } from '@/components/family/offline/OfflineSync';
import { familyBanner, offMessage, readFamilySwitches, shellTooOld, shellVersion, switchOn } from '@/lib/family/flags';
import { tutorParts } from '@/lib/family/tutor-parts';
import { isPrePrimary } from '@/lib/family/children';
import { visibleTabs } from '@/lib/family/modules';
import { familyPageRead, requireFamilyPage } from '@/lib/family/server';
import { loadChildSettings } from '@/lib/family/child-settings';
import { SettingsPrime } from '@/components/family/settings/SettingsPrime';
import { t } from '@/lib/i18n';

// Every Family app page that needs a session renders through this layout (M1-2, C248): no family session, no page.
// The middleware checks the cookie's signature first; this reads the account, so a deleted or signed-out-everywhere
// session ends here too. A staff session is never read.
// M1-6 (C252): Control's switches apply here: the whole app's kill switch shows its message in place of every page,
// a live banner shows above them, and the tabs show only what is switched on.
export const dynamic = 'force-dynamic';

export default async function FamilyAppLayout({ children }: { children: React.ReactNode }) {
  const page = await requireFamilyPage();
  if (!page) redirect('/family/sign-in');
  const lang = page.childLang;
  const { switches, settings } = await familyPageRead(page, async (db) => ({
    switches: await readFamilySwitches(db, page.session.accountId),
    // W19-C: the child's own settings, read once here for every screen (motion off marks the wrapper; the client cache
    // is primed so no screen fetches them again).
    settings: page.child ? await loadChildSettings(db, page.session.accountId, page.child.childId) : null,
  }));
  if (!switchOn(switches, '*')) {
    return (
      <main lang={lang} data-family-off className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center gap-3 px-4">
        <h1 className="text-2xl font-extrabold text-slate">{t(lang, 'fam.app.name')}</h1>
        <p className="text-base text-slate">{offMessage(switches, '*', lang) ?? t(lang, 'fam.off.app')}</p>
      </main>
    );
  }
  // The Android shell reports its version in the user agent ("NetCyberAIFamily/<n>", M1-8). One older than Control's
  // oldest accepted version is asked to update before anything else.
  if (shellTooOld(switches, headers().get('user-agent'))) {
    return (
      <main lang={lang} data-family-update className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center gap-3 px-4">
        <h1 className="text-2xl font-extrabold text-slate">{t(lang, 'fam.app.name')}</h1>
        <p className="text-base text-slate">{t(lang, 'fam.shell.update')}</p>
      </main>
    );
  }
  const banner = familyBanner(switches);
  const tabs = visibleTabs((flag) => switchOn(switches, flag), { prePrimary: page.child ? isPrePrimary(page.child.classLevel) : false });
  return (
    <>
      {banner && (
        <div role="status" lang={lang} className={`px-4 py-2 text-center text-sm font-semibold ${banner.tone === 'warning' ? 'bg-amber text-slate' : 'bg-ink text-white'}`}>
          {lang === 'hi' ? banner.textHi : banner.textEn}
        </div>
      )}
      <FamilySessionKeeper />
      {/* M2-9 (C283): offline packs. The phone store's owner is a one-way tag of the account, never its id. */}
      <OfflineSync owner={createHash('sha256').update(`ncf-offline:${page.session.accountId}`).digest('hex').slice(0, 24)} childId={page.child?.childId ?? null} on={switchOn(switches, 'offline')} />
      <SettingsPrime settings={settings} />
      <div className="pb-28" data-family-settings data-fam-motion={settings && !settings.motion ? 'off' : undefined}>
        {/* C539: a tap on a link shows at once; with no internet, a line says what still opens. */}
        <FamilyNavStatus offlineText={t(lang, 'fam.offline.net')} />
        {/* W16-B5: the drawing board and the simulations follow Control → Apps (tutor_board) on every screen that draws an answer. */}
        <TutorSwitches board={tutorParts(switches).board} childName={page.child?.firstName ?? null} phoneHear={switchOn(switches, 'phone_hear')}>{children}</TutorSwitches>
      </div>
      <NoVoiceNotice inApp={shellVersion(headers().get('user-agent')) !== null} words={{ app: t(lang, 'fam.voice.needsApp'), browser: t(lang, 'fam.voice.noBrowserVoice'), close: t(lang, 'fam.voice.close') }} />
      <FamilyTabs tabs={tabs} navLabel={t(lang, 'fam.tab.nav')} labels={{ home: t(lang, 'fam.tab.home'), study: t(lang, 'fam.tab.study'), ask: t(lang, 'fam.tab.ask') }} />
    </>
  );
}
