import { AuthenticatorPanel } from '@/components/account/AuthenticatorPanel';
import { ChangePasswordForm } from '@/components/account/ChangePasswordForm';
import { deviceWords } from '@/components/account/device-words';
import { SecurityPanel } from '@/components/account/SecurityPanel';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { getServerSession } from '@/lib/auth/server-session';
import { getLang } from '@/lib/i18n/server';
import { WordsProvider } from '@/components/app-shell/Words';
import { pageWords } from '@/components/app-shell/page-words';
import { controlHeader } from '@/lib/nav/control-sections';
import { t } from '@/lib/i18n';

// The platform admin changes their own password, authenticator, mobile
// number and devices here (C89, C90, C95).
export default async function AccountPage() {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  return (
    <ModulePage title={t(lang, 'control.account.title')} purpose={t(lang, 'control.account.purpose')} {...controlHeader('/control/account', lang)} icon="lock" eyebrow={t(lang, 'control.account.eyebrow')}>
      <WordsProvider words={pageWords(lang, '/control/account')}>
      <AuthenticatorPanel />
      <ChangePasswordForm />
      <SecurityPanel w={deviceWords(lang)} />
      </WordsProvider>
    </ModulePage>
  );
}
