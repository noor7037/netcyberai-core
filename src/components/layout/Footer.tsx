'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BrandWordmark } from '@/components/brand/BrandWordmark';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/visual/Icons';
import { FOOTER_GROUPS } from '@/content/nav';
import { companyAddress, companyName, companyUrl, contactEmail, displayPhone, productName, telLink, whatsappLink } from '@/lib/site-config';
import { hidesSiteChrome } from './chrome';

const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan';
const line = `inline-flex min-h-[44px] items-center gap-2.5 underline-offset-4 hover:underline ${focus}`;

export function Footer() {
  const pathname = usePathname();
  if (hidesSiteChrome(pathname)) return null;
  return (
    <footer className="bg-midnight text-white print:hidden">
      <Container className="flex flex-col gap-12 py-14 lg:py-16">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[20rem_1fr] lg:gap-16">
          <div className="flex flex-col gap-5">
            <BrandWordmark onDark />
            <ul className="flex flex-col">
              <li>
                <a href={telLink()} className={line}>
                  <Icon name="phone" className="h-5 w-5 shrink-0" /> {displayPhone()}
                </a>
              </li>
              <li>
                <a href={whatsappLink(`Hi, I would like to know more about ${productName}.`)} target="_blank" rel="noopener noreferrer" className={line}>
                  <Icon name="chat" className="h-5 w-5 shrink-0" /> WhatsApp
                </a>
              </li>
              <li>
                <a href={`mailto:${contactEmail}`} className={line}>
                  <Icon name="mail" className="h-5 w-5 shrink-0" /> {contactEmail}
                </a>
              </li>
              <li className="flex min-h-[44px] items-center gap-2.5">
                <Icon name="school" className="h-5 w-5 shrink-0" /> {companyAddress}
              </li>
            </ul>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
            {FOOTER_GROUPS.map((g) => (
              <div key={g.title}>
                <h2 className="text-base font-extrabold">{g.title}</h2>
                <ul className="mt-2 flex flex-col">
                  {g.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} lang={l.hi ? 'hi' : undefined} className={`${line} opacity-90 hover:opacity-100`}>
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="flex flex-col gap-2 border-t border-white/15 pt-6 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p className="opacity-90">
            {`© ${new Date().getFullYear()} `}
            <a href={companyUrl} className={`underline-offset-4 hover:underline ${focus}`}>
              {companyName}
            </a>
          </p>
          <div className="flex gap-6">
            <Link href="/privacy" className={line}>
              Privacy
            </Link>
            <Link href="/terms" className={line}>
              Terms
            </Link>
          </div>
        </div>
      </Container>
    </footer>
  );
}
