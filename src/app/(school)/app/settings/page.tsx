import { schoolNameKey } from '@/components/children-help/school-name';
import { getServerSession } from '@/lib/auth/server-session';
import { canAccessApp } from '@/lib/auth/guards';
import { withTenantContext } from '@/lib/auth/db';
import { WhatsAppConfigPanel } from '@/components/settings/WhatsAppConfigPanel';
import { HolidaysCard } from '@/components/settings/HolidaysCard';
import { ModuleSwitchList } from '@/components/settings/ModuleSwitchList';
import { PaymentRailsPanel } from '@/components/payments/PaymentRailsPanel';
import { SchoolSettingsPanel } from '@/components/settings/SchoolSettingsPanel';
import { SchoolBrandingCard } from '@/components/settings/SchoolBrandingCard';
import { SchoolThemeCard } from '@/components/theme/SchoolThemeCard';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import type { SchoolEntitlements } from '@/lib/contracts/entitlements';
import { loadEntitlements } from '@/lib/frameworks/entitlements';
import { readAllSettings, type ModuleSettingsForScreen } from '@/lib/frameworks/settings-store';
import { loadSchoolBrand, type SchoolBrand } from '@/lib/school/branding';
import { getLang } from '@/lib/i18n/server';
import { WordsProvider } from '@/components/app-shell/Words';
import { pageWords } from '@/components/app-shell/page-words';
import Link from 'next/link';
import { SettingsHome } from '@/components/settings/SettingsHome';
import { SettingsLinks, type SettingsLink } from '@/components/settings/SettingsLinks';
import type { SearchItem } from '@/components/settings/SettingsSearch';
import { availableSections, isSectionId, sectionHref, sectionName, sectionStatuses, type HomeInput, type SectionId } from '@/components/settings/sections';
import { listMethods } from '@/lib/payments/methods';
import { t as tr, type MessageKey } from '@/lib/i18n';
import { type ModuleId } from '@/lib/contracts/modules';

// The school's settings: what is switched on for the school, with one plain
// sentence on what each module being off changes (docs/19 rule 7, C139),
// each module's own settings generated from its schema (17 §1a, C166), and
// the WhatsApp settings. The module list is for the office; if a part
// cannot be loaded the rest of the page still works. First, for the
// principal and the school admin only: the school's official name and logo
// (C235-B), shown at the top of every screen.
export default async function SettingsPage({ searchParams }: { searchParams?: { tab?: string; module?: string; setting?: string } }) {
  // Not a teacher's page (W14-A): the office's, with the accountant's payment rails and the coordinator's settings.
  // Only the role is asked here: the page stays open while Setup is off or the account is paused, as before.
  if ((await moduleOffReason('setup', { roles: ['principal', 'school_admin', 'accountant', 'academic_coordinator'] })) === 'role_not_allowed') {
    return <ModuleOffPage moduleId="setup" reason="role_not_allowed" />;
  }
  const session = await getServerSession();
  const canManage = session?.role === 'school_admin' || session?.role === 'principal';
  const { lang } = getLang(session?.sub ?? '');

  let entitlements: SchoolEntitlements | null = null;
  let brand: SchoolBrand | null = null;
  if (session?.schoolId && canManage) {
    const schoolId = session.schoolId;
    entitlements = await withTenantContext(session, (db) => loadEntitlements(db, schoolId)).catch((err) => {
      console.error('[settings] the module list could not be loaded', err instanceof Error ? err.name : 'error');
      return null;
    });
    brand = await withTenantContext(session, (db) => loadSchoolBrand(db, schoolId)).catch((err) => {
      console.error('[settings] the school profile could not be loaded', err instanceof Error ? err.name : 'error');
      return null;
    });
  }

  // Every module's settings this person may open; who may change a field is decided per field, and again by the API.
  let settings: ModuleSettingsForScreen[] = [];
  if (canAccessApp(session)) {
    const claims = { schoolId: session.schoolId, role: session.role };
    settings = await withTenantContext(session, (db) => readAllSettings(db, claims)).catch((err) => {
      console.error('[settings] the module settings could not be loaded', err instanceof Error ? err.name : 'error');
      return [];
    });
  }

  const showPayments = (canManage || session?.role === 'accountant') && settings.some((m) => m.moduleId === 'fees');
  const hasSetupModule = settings.some((m) => m.moduleId === 'setup');
  const requested = isSectionId(searchParams?.tab) ? searchParams.tab : null;

  // What the home says about each part, from what is stored. Read only on the home; a part that cannot be read says nothing.
  let holidays: number | null = null;
  let paymentWays: number | null = null;
  let whatsapp: HomeInput['whatsapp'] = null;
  if (!requested && session?.schoolId && canAccessApp(session)) {
    const schoolId = session.schoolId;
    const quiet = <T,>(label: string) => (err: unknown): T | null => {
      console.error(`[settings] ${label} could not be read`, err instanceof Error ? err.name : 'error');
      return null;
    };
    if (hasSetupModule) holidays = await withTenantContext(session, async (db) => Number((await db.query('select count(*)::int as n from school_holidays where school_id = $1 and holiday_date > current_date - 60', [schoolId])).rows[0]?.n ?? 0)).catch(quiet<number>('holidays'));
    if (showPayments) paymentWays = await withTenantContext(session, async (db) => (await listMethods(db, schoolId)).filter((m) => m.method !== 'counter' && m.enabled).length).catch(quiet<number>('payment-ways'));
    // `[]` is "no row": nothing is connected. `null` is "could not be read".
    const rows = await withTenantContext(session, async (db) => (await db.query('select status from school_whatsapp_configs where school_id = $1', [schoolId])).rows as { status: string }[]).catch(quiet<{ status: string }[]>('whatsapp-config'));
    const status = rows === null ? undefined : rows[0]?.status ?? null;
    whatsapp = status === undefined ? null : status === null || status === 'not_configured' ? 'none' : status === 'active' ? 'active' : status === 'pending_verification' ? 'pending' : 'trouble';
  }
  const input: HomeInput = { canManage, logoVersion: canManage && brand ? brand.logoVersion : undefined, entitlements, ruleModules: settings.map((m) => m.moduleId), hasSetupModule, showPayments, holidays, paymentWays, whatsapp };
  const available = availableSections(input);
  const tab: SectionId | null = requested && available.includes(requested) ? requested : null;

  const name = (id: ModuleId) => tr(lang, schoolNameKey(id) as MessageKey);
  const pickedModule = settings.find((m) => m.moduleId === searchParams?.module) ?? settings[0];

  let body: React.ReactNode;
  if (!tab) {
    const items: SearchItem[] = [
      ...available.map((id) => ({ label: tr(lang, sectionName(id)), where: tr(lang, 'sethome.search.section'), href: sectionHref(id) })),
      ...settings.flatMap((m) => m.fields.map(({ def }) => ({ label: tr(lang, `set.${m.moduleId}.${def.key}.label` as MessageKey), where: `${tr(lang, sectionName('rules'))} · ${name(m.moduleId)}`, href: `${sectionHref('rules', m.moduleId)}&setting=${def.key}` }))),
    ];
    body = <SettingsHome lang={lang} statuses={sectionStatuses(input)} items={items} />;
  } else {
    const links: SettingsLink[] = available.map((id) => ({ href: sectionHref(id), label: tr(lang, sectionName(id)), current: id === tab }));
    const section =
      tab === 'school' ? (
        <>
          {session?.schoolId && brand && <SchoolBrandingCard scope="school" schoolId={session.schoolId} initial={brand} />}
          {brand && <SchoolThemeCard initial={brand.theme} lang={lang} />}
        </>
      ) : tab === 'modules' ? (
        entitlements && <ModuleSwitchList entitlements={entitlements} lang={lang} />
      ) : tab === 'calendar' ? (
        <>
          <HolidaysCard />
          <p className="text-sm text-slate">
            <Link href={sectionHref('rules', 'setup')} className="inline-flex min-h-[44px] items-center font-semibold text-sapphire underline">
              {tr(lang, 'sethome.calendar.workingDays')}
            </Link>
          </p>
        </>
      ) : tab === 'payments' ? (
        <PaymentRailsPanel scope="school" />
      ) : tab === 'whatsapp' ? (
        <WhatsAppConfigPanel canManage={canManage} />
      ) : (
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:items-start">
          <SettingsLinks label={tr(lang, 'sethome.rules.pick')} items={settings.map((m) => ({ href: sectionHref('rules', m.moduleId), label: name(m.moduleId), current: m.moduleId === pickedModule.moduleId }))} />
          <SchoolSettingsPanel modules={[pickedModule]} focus={searchParams?.setting} />
        </div>
      );
    body = (
      <div lang={lang} className="flex flex-col gap-4 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:items-start">
        <SettingsLinks label={tr(lang, 'sethome.nav')} items={links} />
        <div className="flex min-w-0 flex-col gap-4">
          <Link href="/app/settings" data-settings-back className="inline-flex min-h-[44px] items-center self-start text-sm font-semibold text-sapphire underline">
            {tr(lang, 'sethome.back')}
          </Link>
          {section}
        </div>
      </div>
    );
  }

  return (
    <ModulePage moduleId="setup" help="whatsapp-settings" tour="settings" title="Settings" purpose="What is on for your school, how each part is set up, and WhatsApp.">
      <WordsProvider words={pageWords(lang, '/app/settings')}>{body}</WordsProvider>
    </ModulePage>
  );
}
