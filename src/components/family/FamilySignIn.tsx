'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/family/ui/Button';
import { Input } from '@/components/ui/Input';
import type { Lang } from '@/lib/i18n';
import { fill, type Words } from '@/lib/family/fill';
import { errorWords, familyApi } from './client';
import { LanguageSwitch } from './LanguageSwitch';

// Sign in by a code sent to the email (M1-2, C248): two steps on one screen, no password. The email travels to step 2
// in a signed cookie, so it is never in the address. F1-1 (C257): "Keep me signed in" (on by default; the Android app
// always keeps) and "Remember my email on this phone" (only the email, in this phone's storage; unticking clears it).
const EMAIL_KEY = 'ncf.signin.email';
function readEmail(): string {
  try {
    return window.localStorage.getItem(EMAIL_KEY) ?? '';
  } catch {
    return '';
  }
}
function saveEmail(email: string | null) {
  try {
    if (email && email.trim()) window.localStorage.setItem(EMAIL_KEY, email.trim());
    else window.localStorage.removeItem(EMAIL_KEY);
  } catch {
    // Storage unavailable: nothing to remember or clear.
  }
}
// `next`: the one page a sign-in may return to (connecting an assistant, docs/51); anything else goes home.
export function FamilySignIn({ w, lang, next }: { w: Words; lang: Lang; next?: string }) {
  const router = useRouter();
  const [step, setStep] = useState<'email' | 'code' | 'not_invited'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [keep, setKeep] = useState(true);
  const [rememberEmail, setRememberEmail] = useState(false);

  useEffect(() => {
    const saved = readEmail();
    if (saved) {
      setEmail((e) => e || saved);
      setRememberEmail(true);
    }
  }, []);

  const send = async () => {
    setBusy(true);
    setError('');
    saveEmail(rememberEmail ? email : null);
    const r = await familyApi('/api/family/auth/code', 'POST', { email, lang });
    setBusy(false);
    if (!r.ok) return setError(r.error === 'email_unavailable' ? w['fam.signIn.codeNotSent'] : errorWords(w, r.error));
    setCode('');
    setStep('code');
  };
  const verify = async () => {
    setBusy(true);
    setError('');
    const r = await familyApi('/api/family/auth/verify', 'POST', { code, keepSignedIn: keep });
    if (!r.ok) {
      setBusy(false);
      // Not a mistake of the parent's (C694): a calm panel in place of the code, never a red error.
      if (r.error === 'not_invited') return setStep('not_invited');
      if (r.error === 'start_again') setStep('email');
      return setError(errorWords(w, r.error));
    }
    router.replace(next && next.startsWith('/family/connect-assistant?') ? next : '/family');
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-end">
        <LanguageSwitch lang={lang} w={w} />
      </div>
      {step !== 'not_invited' && (
        <div>
          <h1 className="text-3xl font-extrabold text-slate">{w['fam.signIn.title']}</h1>
          <p className="mt-2 text-base text-slate/80">{step === 'email' ? w['fam.signIn.lead'] : fill(w['fam.signIn.codeSent'], { email })}</p>
        </div>
      )}
      {step === 'not_invited' ? (
        <section role="status" data-not-invited className="flex flex-col gap-4 rounded-2xl border border-slate/15 bg-white p-5">
          <h1 className="text-2xl font-extrabold text-slate">{w['fam.signIn.invite.title']}</h1>
          <p className="text-base text-slate/80">{w['fam.signIn.invite.line']}</p>
          <a href="/contact" className="inline-flex min-h-[44px] items-center self-start font-semibold text-ink underline underline-offset-4">
            {w['fam.signIn.invite.contact']}
          </a>
          <Button
            type="button"
            className="w-full"
            onClick={() => {
              setEmail('');
              saveEmail(null);
              setStep('email');
            }}
          >
            {w['fam.signIn.otherEmail']}
          </Button>
        </section>
      ) : step === 'email' ? (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <Input id="fam-email" label={w['fam.signIn.email']} type="email" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} error={error || undefined} />
          <label htmlFor="fam-remember-email" className="flex min-h-[44px] items-center gap-3 text-base text-slate">
            <input
              id="fam-remember-email"
              type="checkbox"
              className="h-5 w-5 shrink-0"
              checked={rememberEmail}
              onChange={(e) => {
                setRememberEmail(e.target.checked);
                if (!e.target.checked) saveEmail(null);
              }}
            />
            {w['fam.signIn.rememberEmail']}
          </label>
          <Button type="submit" disabled={busy || !email.trim()} className="w-full">
            {busy ? w['fam.signIn.sending'] : w['fam.signIn.send']}
          </Button>
        </form>
      ) : (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void verify();
          }}
        >
          <Input
            id="fam-code"
            label={w['fam.signIn.code']}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={6}
            required
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            error={error || undefined}
          />
          <label htmlFor="fam-keep" className="flex min-h-[44px] items-center gap-3 text-base text-slate">
            <input id="fam-keep" type="checkbox" className="h-5 w-5 shrink-0" checked={keep} onChange={(e) => setKeep(e.target.checked)} />
            {w['fam.signIn.keep']}
          </label>
          <Button type="submit" disabled={busy || code.length !== 6} className="w-full">
            {w['fam.signIn.verify']}
          </Button>
          <div className="flex flex-wrap justify-between gap-2">
            <button type="button" className="min-h-[44px] px-1 text-sm font-semibold text-ink underline-offset-4 hover:underline" onClick={() => void send()} disabled={busy}>
              {w['fam.signIn.resend']}
            </button>
            <button type="button" className="min-h-[44px] px-1 text-sm font-semibold text-ink underline-offset-4 hover:underline" onClick={() => setStep('email')}>
              {w['fam.signIn.otherEmail']}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
