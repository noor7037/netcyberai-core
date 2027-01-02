import { cookies } from 'next/headers';
import { FamilySignIn } from '@/components/family/FamilySignIn';
import { familyLangBeforeSignIn } from '@/lib/family/server';
import { familyWords } from '@/lib/family/words';
import { t, type MessageKey } from '@/lib/i18n';

// Sign in to the Family app by a code sent to the email (M1-2, C248).
const KEYS: MessageKey[] = [
  'fam.signIn.title', 'fam.signIn.lead', 'fam.signIn.email', 'fam.signIn.send', 'fam.signIn.sending', 'fam.signIn.codeSent', 'fam.signIn.code',
  'fam.signIn.verify', 'fam.signIn.keep', 'fam.signIn.rememberEmail', 'fam.signIn.otherEmail', 'fam.signIn.resend', 'fam.lang.label', 'fam.lang.en', 'fam.lang.hi',
  'fam.err.email', 'fam.err.rate_limited', 'fam.err.email_unavailable', 'fam.err.wrong', 'fam.err.locked', 'fam.err.expired', 'fam.err.none',
  'fam.err.start_again', 'fam.err.network', 'fam.signIn.codeNotSent', 'fam.signIn.invite.title', 'fam.signIn.invite.line', 'fam.signIn.invite.contact',
];

export default function FamilySignInPage() {
  const lang = familyLangBeforeSignIn();
  // A parent who started connecting an assistant returns to that request after signing in (middleware, docs/51).
  const connect = cookies().get('ncf_connect')?.value;
  const next = connect && connect.length < 4000 ? `/family/connect-assistant?${connect}` : undefined;
  return (
    <div lang={lang} className="mx-auto flex min-h-screen w-full max-w-md flex-col">
      <header className="bg-paper px-4 pb-10 pt-8 text-ink">
        <p className="text-sm font-bold uppercase tracking-wide text-saffron-deep">{t(lang, 'fam.app.name')}</p>
        <p className="mt-2 text-2xl font-extrabold">{t(lang, 'fam.signIn.tagline')}</p>
      </header>
      <main className="-mt-6 flex-1 rounded-t-3xl bg-off-white px-4 pb-10 pt-6">
        <FamilySignIn w={familyWords(lang, KEYS)} lang={lang} next={next} />
        <p className="mt-8 text-center text-sm">
          <a href="/family/link" data-link-child-phone className="inline-flex min-h-[44px] items-center font-semibold text-ink underline">
            {t(lang, 'fam.link.signInLink')}
          </a>
        </p>
      </main>
    </div>
  );
}
