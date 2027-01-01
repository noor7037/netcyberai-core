import type { Metadata } from 'next';
import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/visual/Icons';
import { productName, studentAppName } from '@/lib/site-config';

export const metadata: Metadata = { title: 'Page not found', robots: { index: false } };

const WAYS = [
  { href: '/', label: 'Home', note: `What ${productName} is` },
  { href: '/free-tools', label: 'Free tools', note: 'Certificates, report cards, receipts' },
  { href: '/pricing', label: 'Pricing', note: 'For schools, per student' },
  { href: '/topperroot', label: studentAppName, note: 'For parents and children' },
];

export default function NotFound() {
  return (
    <section aria-labelledby="lost-title" className="bg-white">
      <Container className="flex min-h-[60vh] flex-col justify-center gap-10 py-16">
        <div className="flex max-w-2xl flex-col gap-4">
          <h1 id="lost-title" className="text-4xl font-extrabold tracking-tight text-sapphire sm:text-5xl">
            This page is not here
          </h1>
          <p className="text-lg text-slate/80">The address may have changed, or a letter may be missing. These four pages lead to everything else.</p>
        </div>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {WAYS.map((w) => (
            <li key={w.href}>
              <Link
                href={w.href}
                className="group flex h-full min-h-[88px] items-center justify-between gap-4 rounded-2xl border border-slate/15 p-5 hover:border-royal focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal"
              >
                <span className="block">
                  <span className="block text-lg font-extrabold text-slate">{w.label}</span>
                  <span className="block text-slate/80">{w.note}</span>
                </span>
                <Icon name="arrow" className="h-5 w-5 shrink-0 text-royal" />
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
