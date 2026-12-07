import { cookies } from 'next/headers';
import { AuthenticatorPanel } from '@/components/account/AuthenticatorPanel';
import { ChangePasswordForm } from '@/components/account/ChangePasswordForm';
import { deviceWords } from '@/components/account/device-words';
import { SecurityPanel } from '@/components/account/SecurityPanel';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { ConsoleTabs, pickTab, StatStrip, type Stat } from '@/components/control/console/Console';
import { getServerSession } from '@/lib/auth/server-session';
import { hasConfirmedAuthenticator } from '@/lib/auth/admin-actions';
import { authenticatorRequired, canManageOwnAuthenticator } from '@/lib/auth/authenticator-rules';
import { DEVICE_COOKIE } from '@/lib/auth/cookies';
import { listDevices } from '@/lib/auth/devices';
import { getLang } from '@/lib/i18n/server';
import { WordsProvider } from '@/components/app-shell/Words';
import { pageWords } from '@/components/app-shell/page-words';
import { controlHeader } from '@/lib/nav/control-sections';
import { t } from '@/lib/i18n';

// The platform admin changes their own password, authenticator, mobile
// number and devices here (C89, C90, C95).
// The console (C576): where the person's own sign-in stands on top (the authenticator, the trusted devices), then two
// tabs: the password and authenticator, and the devices and mobile number. The numbers come from the same two reads
// the account's own routes make (/api/auth/authenticator, /api/auth/devices); a read that fails shows "–".
const TABS = ['signin', 'devices'] as const;

export default async function AccountPage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const tab = pickTab(searchParams?.tab, TABS);
  // A support (viewing-as) session acts as someone else: nothing is read for it.
  const own = session && !session.impersonation ? session : null;
  const enrolled = own && canManageOwnAuthenticator(own.role) ? await hasConfirmedAuthenticator(own.sub).catch(() => null) : null;
  const devices = own ? await listDevices(own.sub, cookies().get(DEVICE_COOKIE)?.value).catch(() => null) : null;
  const required = own ? authenticatorRequired(own.role) : false;
  const stats: Stat[] = [
    { id: 'authenticator', label: t(lang, 'control.cc.account.stat.authenticator'), value: enrolled === null ? '–' : t(lang, enrolled ? 'control.cc.account.on' : 'control.cc.account.off'), tone: enrolled === null ? 'off' : enrolled ? 'ok' : required ? 'fault' : 'watch', note: required ? t(lang, 'control.cc.account.stat.authenticator.required') : t(lang, 'control.cc.account.stat.authenticator.optional'), href: '/control/account' },
    { id: 'devices', label: t(lang, 'control.cc.account.stat.devices'), value: devices === null ? '–' : String(devices.length), tone: 'info', note: t(lang, 'control.cc.account.stat.devices.note'), href: '/control/account?tab=devices' },
  ];
  const tabs = [
    { id: 'signin', label: t(lang, 'control.cc.account.tab.signin'), ...(enrolled === false && required ? { count: 1, tone: 'fault' as const } : {}) },
    { id: 'devices', label: t(lang, 'control.cc.account.tab.devices') },
  ];
  return (
    <ModulePage title={t(lang, 'control.account.title')} purpose={t(lang, 'control.account.purpose')} {...controlHeader('/control/account', lang)} icon="lock" eyebrow={t(lang, 'control.account.eyebrow')}>
      <WordsProvider words={pageWords(lang, '/control/account')}>
        <StatStrip stats={stats} label={t(lang, 'control.cc.account.stat.aria')} />
        <ConsoleTabs tabs={tabs} active={tab} base="/control/account" label={t(lang, 'control.cc.account.tabs.aria')} />
        {tab === 'signin' ? (
          <>
            <AuthenticatorPanel />
            <ChangePasswordForm />
          </>
        ) : (
          <SecurityPanel w={deviceWords(lang)} />
        )}
      </WordsProvider>
    </ModulePage>
  );
}
