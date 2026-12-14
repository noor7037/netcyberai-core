import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { WordsProvider } from '@/components/app-shell/Words';
import { STEP_UP_KEYS } from '@/components/auth/step-up-keys';
import { ConsentCard } from '@/components/mcp/ConsentCard';
import { consentWords } from '@/components/mcp/mcp-words';
import { Card } from '@/components/ui/Card';
import { withTenantContext } from '@/lib/auth/db';
import { canAccessApp } from '@/lib/auth/guards';
import { getServerSession } from '@/lib/auth/server-session';
import { t, type MessageKey } from '@/lib/i18n';
import { pickWords } from '@/lib/i18n/pick';
import { getLang } from '@/lib/i18n/server';
import { assistantsOpen, checkAuthorize, mayConnect, publicOrigin } from '@/lib/mcp/oauth';

// The staff MCP's sign-in page (docs/45 §2). The middleware has already required the School app's own sign-in here
// (and renewed it). An assistant's request is checked before anything is shown: an unknown assistant or a return
// address it did not register is shown as an error and never followed; any other fault goes back to the assistant.
// Then only the principal or the office admin, with the authenticator on, may answer.
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { robots: { index: false, follow: false } };

const Page = ({ children }: { children: ReactNode }) => <main className="flex min-h-screen items-start justify-center bg-slate/5 px-4 py-10 sm:items-center">{children}</main>;

export default async function AuthorizePage({ searchParams = {} }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const session = await getServerSession();
  if (!session || !canAccessApp(session)) redirect('/login');
  const { lang } = getLang(session.sub);
  const q = new URLSearchParams(Object.entries(searchParams).filter((e): e is [string, string] => typeof e[1] === 'string'));
  const origin = publicOrigin(headers()); // the same address the consent API and the metadata use
  const check = await checkAuthorize(q, origin);
  if (!check.ok && 'redirect' in check) redirect(check.redirect);

  const note = (key: MessageKey, link?: { href: string; key: MessageKey }) => (
    <Page>
      <Card data-mcp-consent-note className="flex w-full max-w-lg flex-col gap-3 p-6 text-slate">
        <h1 className="text-xl font-bold">{t(lang, 'mcp.consent.title')}</h1>
        <p>{t(lang, key)}</p>
        {link && (
          <a href={link.href} className="inline-flex min-h-[44px] items-center font-semibold text-sapphire underline">
            {t(lang, link.key)}
          </a>
        )}
      </Card>
    </Page>
  );
  if (!check.ok) return note(check.show === 'unknown_client' ? 'mcp.consent.unknownClient' : 'mcp.consent.badRedirect');
  const open = await assistantsOpen(session.schoolId);
  if (!mayConnect(session.role, open) || session.impersonation) return note(session.role === 'teacher' ? 'mcp.consent.teachersOff' : 'mcp.consent.role');
  if (session.aal !== 'aal2') return note('mcp.consent.mfa', { href: '/app/account?tab=security', key: 'mcp.consent.mfaLink' });
  if (!open.platform) return note('mcp.assist.platformOff');
  if (!open.school) return note('mcp.assist.switchOff');
  const school = await withTenantContext(session, async (db) => String((await db.query(`select name from schools where school_id = $1`, [session.schoolId])).rows[0]?.name ?? ''));

  return (
    <Page>
      <WordsProvider words={pickWords(lang, STEP_UP_KEYS)}>
        <ConsentCard w={consentWords(lang)} client={check.request.client.clientName} school={school} role={t(lang, `role.${session.role}` as MessageKey)} query={q.toString()} drafts={check.request.scope === 'read draft'} local={check.request.local} />
      </WordsProvider>
    </Page>
  );
}
