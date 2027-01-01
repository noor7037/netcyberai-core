import Link from 'next/link';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/visual/Icons';
import type { PaidPlan } from '@/content/catalog';
import type { PageLink } from '@/content/page-links';
import { commercialClaims, plans } from '@/content/pricing';
import { studentAppName } from '@/lib/site-config';

// The pieces the product, solution and feature pages share: the first screen, the honest "today / later" lists, the
// numbered facts, the price line, the quiet links and the closing band for families.

export function PageTop({ label, title, lead, actions, note, picture, badge }: { label: string; title: string; lead: string; actions: ReactNode; note?: ReactNode; picture?: ReactNode; badge?: ReactNode }) {
  return (
    <section aria-labelledby="page-title" className="bg-off-white">
      <Container className={`py-12 lg:py-20 ${picture ? 'grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16' : ''}`}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-bold text-royal">{label}</span>
            {badge}
          </div>
          <h1 id="page-title" className="mt-3 max-w-2xl text-4xl font-extrabold leading-tight tracking-tight text-slate sm:text-5xl">
            {title}
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate">{lead}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">{actions}</div>
          {note ? <div className="mt-5 text-sm text-slate/70">{note}</div> : null}
        </div>
        {picture}
      </Container>
    </section>
  );
}

// A quiet second link beside the one main button.
export function QuietLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-[44px] items-center gap-1.5 font-bold text-royal underline-offset-4 hover:underline">
      {children} <Icon name="arrow" className="h-4 w-4" />
    </Link>
  );
}

function List({ items, mark }: { items: readonly string[]; mark: 'check' | 'dash' }) {
  return (
    <ul className="mt-4 space-y-3">
      {items.map((i) => (
        <li key={i} className="flex gap-3 text-slate">
          {mark === 'check' ? <Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-emerald" /> : <span aria-hidden="true" className="mt-3 h-px w-4 shrink-0 bg-slate/50" />}
          <span className="min-w-0">{i}</span>
        </li>
      ))}
    </ul>
  );
}

export function TodayAndLater({ title = 'What works today', today, whatsapp = [], notYet = [] }: { title?: string; today: readonly string[]; whatsapp?: readonly string[]; notYet?: readonly string[] }) {
  return (
    <section aria-labelledby="today-title" className="bg-white">
      <Container className="grid grid-cols-1 gap-12 py-16 lg:grid-cols-5 lg:gap-16">
        <div className="lg:col-span-3">
          <h2 id="today-title" className="text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
            {title}
          </h2>
          <List items={today} mark="check" />
        </div>
        {whatsapp.length + notYet.length > 0 ? (
          <div className="space-y-8 lg:col-span-2 lg:border-l lg:border-slate/10 lg:pl-12">
            {whatsapp.length > 0 ? (
              <div>
                <h3 className="text-lg font-bold text-slate">Ready, and waits for your WhatsApp number</h3>
                <List items={whatsapp} mark="dash" />
                <p className="mt-3 text-sm text-slate/70">It starts when Meta approves your school’s own number. We set that up with you.</p>
              </div>
            ) : null}
            {notYet.length > 0 ? (
              <div>
                <h3 className="text-lg font-bold text-slate">Not built yet</h3>
                <List items={notYet} mark="dash" />
              </div>
            ) : null}
          </div>
        ) : null}
      </Container>
    </section>
  );
}

export function Facts({ title, items }: { title: string; items: readonly { title: string; detail: string }[] }) {
  return (
    <section aria-labelledby="facts-title" className="bg-off-white">
      <Container className="py-16">
        <h2 id="facts-title" className="max-w-2xl text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
          {title}
        </h2>
        <ul className="mt-8 grid grid-cols-1 gap-x-12 gap-y-8 md:grid-cols-2">
          {items.map((f) => (
            <li key={f.title} className="border-t border-slate/15 pt-5">
              <h3 className="text-lg font-bold text-slate">{f.title}</h3>
              <p className="mt-2 max-w-prose text-slate">{f.detail}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

// "Starter, ₹15 a student a month": the plan's own name and price, never typed on a page.
const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const firstMonthFree = commercialClaims.some((c) => c.id === 'first-month-free' && c.status === 'confirmed');

export const lowestPrice = (price: readonly { plan: PaidPlan }[]): string | null => {
  const monthly = price.map((p) => plans.find((x) => x.id === p.plan)?.price?.monthly).filter((n): n is number => n !== undefined);
  return monthly.length ? inr(Math.min(...monthly)) : null;
};

export function PriceLine({ price }: { price: readonly { plan: PaidPlan; covers: string }[] }) {
  return (
    <section aria-labelledby="price-title" className="bg-white">
      <Container className="py-16">
        <div className="rounded-3xl border border-slate/10 p-6 sm:p-8">
          <h2 id="price-title" className="text-2xl font-extrabold tracking-tight text-slate">
            What it costs
          </h2>
          <dl className="mt-5 divide-y divide-slate/10">
            {price.map((p) => {
              const plan = plans.find((x) => x.id === p.plan)!;
              return (
                <div key={p.plan} className="grid grid-cols-1 gap-1 py-4 sm:grid-cols-3 sm:items-baseline sm:gap-6">
                  <dt className="font-bold text-slate">{plan.name}</dt>
                  <dd className="text-slate">
                    <span className="font-bold tabular-nums">{inr(plan.price!.monthly)}</span> a student a month
                  </dd>
                  <dd className="text-slate/70">{p.covers}</dd>
                </div>
              );
            })}
          </dl>
          <p className="mt-4 text-sm text-slate/70">
            {firstMonthFree ? 'The first month is free. ' : ''}
            <Link href="/pricing" className="font-semibold text-royal underline">
              See every plan and work out your school’s price
            </Link>
          </p>
        </div>
      </Container>
    </section>
  );
}

export function GoesWith({ links }: { links: readonly PageLink[] }) {
  if (links.length === 0) return null;
  return (
    <nav aria-labelledby="with-title" className="bg-white">
      <Container className="pb-16">
        <h2 id="with-title" className="text-lg font-bold text-slate">
          Goes with this
        </h2>
        <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="flex h-full min-h-[44px] flex-col rounded-2xl border border-slate/10 p-5 hover:border-royal focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal">
                <span className="flex items-center justify-between gap-3 font-bold text-slate">
                  {l.name} <Icon name="arrow" className="h-4 w-4 shrink-0 text-royal" />
                </span>
                <span className="mt-1 text-sm text-slate/70">{l.blurb}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </nav>
  );
}

// The end of a page written for a parent: TopperRoot, never the school's enquiry form.
export function FamilyClosing({ title, line }: { title: string; line: string }) {
  return (
    <section aria-labelledby="family-next" className="bg-sapphire text-white">
      <Container className="py-16">
        <h2 id="family-next" className="text-3xl font-extrabold tracking-tight">
          {title}
        </h2>
        <p className="mt-3 max-w-2xl text-lg">{line}</p>
        <div className="mt-6">
          <Button href="/topperroot" variant="secondary">
            See {studentAppName}
          </Button>
        </div>
      </Container>
    </section>
  );
}
