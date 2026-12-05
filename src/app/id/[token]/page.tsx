import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/auth/server-session';
import { parseQrPayload } from '@/lib/capture/qr-payload';
import { SCHOOL_ROLES } from '@/lib/contracts/modules';
import { t, type Lang } from '@/lib/i18n';

// The address printed in a student ID card's QR code (C565): https://www.netcyberai.com/id/<token>. A phone's own
// camera or Google Lens opens it. Signed-in school staff go on to the school app, which checks the card under the
// scan rules (src/lib/capture/scan.ts: same school, the teacher's own classes, every look-up logged). Anyone else
// sees one fixed sentence, the same for every token, real or not: no name, no school, nothing about the child, and
// no database read at all, so the page cannot be used to test which tokens exist. Not indexed, and the address is
// not passed on to other sites.
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Student ID card', robots: { index: false, follow: false, nocache: true }, referrer: 'no-referrer' };

const LANGS: readonly Lang[] = ['en', 'hi'];

export default async function StudentCardAddressPage({ params }: { params: { token: string } }) {
  const token = parseQrPayload(params.token);
  const inApp = token ? `/app/students/card/${token}` : null;
  const session = await getServerSession().catch(() => null);
  if (inApp && session?.schoolId && (SCHOOL_ROLES as readonly string[]).includes(session.role)) redirect(inApp);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-10 text-slate" data-id-public>
      <h1 className="text-xl font-bold">
        {t('en', 'idc.public.title')} · <span lang="hi">{t('hi', 'idc.public.title')}</span>
      </h1>
      <div className="flex flex-col gap-2 rounded-lg border border-slate/10 bg-white p-4 text-sm text-slate">
        {LANGS.map((lang) => (
          <p key={lang} lang={lang}>
            {t(lang, 'idc.public.valid')}
          </p>
        ))}
      </div>
      {inApp && (
        <a href={inApp} className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-sapphire px-4 text-center text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal">
          {t('en', 'idc.public.staff')} · <span lang="hi">{t('hi', 'idc.public.staff')}</span>
        </a>
      )}
    </div>
  );
}
