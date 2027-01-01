'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { BrandWordmark } from '@/components/brand/BrandWordmark';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/visual/Icons';
import { NAV_APPS, NAV_JOBS, NAV_PLAIN, NAV_TOOLS, type NavLink } from '@/content/nav';
import { useFinePointer } from '@/lib/hooks';
import { productName, studentAppName } from '@/lib/site-config';
import { hidesSiteChrome } from './chrome';

// The public header (Noor, 1 Jan 2027, website audit): five items, two of them with a panel, one orange button that
// stays on a phone, and a menu a thumb can read in one look.

type MenuKey = 'products' | 'tools';
const MENUS: { key: MenuKey; label: string }[] = [
  { key: 'products', label: 'Products' },
  { key: 'tools', label: 'Free tools' },
];

const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal';
const barItem = `inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap rounded-md px-3 text-base font-semibold text-slate hover:text-royal ${focus}`;
const allLink = `inline-flex min-h-[44px] w-fit items-center gap-2 whitespace-nowrap font-bold text-royal underline-offset-4 hover:underline ${focus}`;

function PanelLink({ link, onNavigate }: { link: NavLink; onNavigate: () => void }) {
  return (
    <Link href={link.href} onClick={onNavigate} className={`flex min-h-[44px] items-center gap-3 rounded-xl p-3 hover:bg-off-white ${focus}`}>
      {link.mark ? (
        // eslint-disable-next-line @next/next/no-img-element -- a fixed vector mark
        <img src={link.mark} alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-xl" />
      ) : null}
      <span className="block">
        <span className="block text-base font-bold text-slate">{link.label}</span>
        {link.note ? <span className="block text-sm text-slate/70">{link.note}</span> : null}
      </span>
    </Link>
  );
}

function ProductsPanel({ onNavigate }: { onNavigate: () => void }) {
  return (
    <div className="grid grid-cols-[1.4fr_1fr] gap-10">
      <div>
        <p className="px-3 text-sm font-semibold text-slate/70">The apps</p>
        <ul className="mt-1 grid grid-cols-2 gap-1">
          {NAV_APPS.map((l) => (
            <li key={l.href}>
              <PanelLink link={l} onNavigate={onNavigate} />
            </li>
          ))}
        </ul>
        <div className="mt-2 flex gap-8 px-3">
          <Link href="/products" onClick={onNavigate} className={allLink}>
            All products <Icon name="arrow" className="h-4 w-4" />
          </Link>
          <Link href="/product-tour" onClick={onNavigate} className={allLink}>
            Product tour <Icon name="arrow" className="h-4 w-4" />
          </Link>
        </div>
      </div>
      <div className="border-l border-slate/10 pl-8">
        <p className="px-3 text-sm font-semibold text-slate/70">What schools use it for</p>
        <ul className="mt-1 flex flex-col">
          {NAV_JOBS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} onClick={onNavigate} className={`flex min-h-[44px] items-center rounded-xl px-3 font-bold text-slate hover:bg-off-white ${focus}`}>
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function ToolsPanel({ onNavigate }: { onNavigate: () => void }) {
  return (
    <div>
      <p className="px-3 text-sm font-semibold text-slate/70">Free, with no login. What you type stays in your browser.</p>
      <ul className="mt-1 grid grid-cols-3 gap-1">
        {NAV_TOOLS.map((l) => (
          <li key={l.href}>
            <PanelLink link={l} onNavigate={onNavigate} />
          </li>
        ))}
      </ul>
      <Link href="/free-tools" onClick={onNavigate} className={`${allLink} ml-3 mt-2`}>
        All free tools <Icon name="arrow" className="h-4 w-4" />
      </Link>
    </div>
  );
}

// The phone menu: three groups that open one at a time, then the plain links.
const MOBILE_GROUPS = [
  { key: 'apps', label: 'Products', links: NAV_APPS, all: { href: '/products', label: 'All products' } },
  { key: 'jobs', label: 'For your school', links: NAV_JOBS, all: { href: '/features', label: 'All features' } },
  { key: 'tools', label: 'Free tools', links: NAV_TOOLS, all: { href: '/free-tools', label: 'All free tools' } },
] as const;
type MobileKey = (typeof MOBILE_GROUPS)[number]['key'];

function MobileMenu({ open, onToggle, onNavigate }: { open: MobileKey | null; onToggle: (key: MobileKey) => void; onNavigate: () => void }) {
  const row = `flex min-h-[56px] w-full items-center justify-between px-5 text-left text-lg font-bold text-slate ${focus}`;
  return (
    <nav aria-label="Menu" className="flex flex-col divide-y divide-slate/10">
      {MOBILE_GROUPS.map((g) => (
        <div key={g.key}>
          <button type="button" aria-expanded={open === g.key} onClick={() => onToggle(g.key)} className={row}>
            {g.label}
            <Icon name="chevronDown" className={`h-5 w-5 transition-transform ${open === g.key ? 'rotate-180' : ''}`} />
          </button>
          {open === g.key ? (
            <ul className="flex flex-col px-2 pb-4">
              {g.links.map((l: NavLink) => (
                <li key={l.href}>
                  <PanelLink link={l} onNavigate={onNavigate} />
                </li>
              ))}
              <li>
                <Link href={g.all.href} onClick={onNavigate} className={`${allLink} ml-3`}>
                  {g.all.label} <Icon name="arrow" className="h-4 w-4" />
                </Link>
              </li>
            </ul>
          ) : null}
        </div>
      ))}
      {[...NAV_PLAIN, { href: '/login', label: 'Log in' }].map((l) => (
        <Link key={l.href} href={l.href} onClick={onNavigate} className={row}>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}

export function Header() {
  const pathname = usePathname();
  const [menu, setMenu] = useState<MenuKey | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileGroup, setMobileGroup] = useState<MobileKey | null>(null);
  const fine = useFinePointer();
  const openTimer = useRef<number | null>(null);
  const closeTimer = useRef<number | null>(null);
  const triggerRefs = useRef<Record<MenuKey, HTMLButtonElement | null>>({ products: null, tools: null });
  const mobileButton = useRef<HTMLButtonElement>(null);
  // Set when a menu is opened from the keyboard. The panels come after the whole bar in the page, so without moving
  // focus a keyboard user would have to tab past every other link to reach the menu they just opened.
  const focusPanelOnOpen = useRef(false);
  const panelId = useId();
  const mobileId = useId();

  useEffect(() => {
    setMenu(null);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menu || !focusPanelOnOpen.current) return;
    focusPanelOnOpen.current = false;
    document.getElementById(`${panelId}-${menu}`)?.querySelector<HTMLElement>('a[href]')?.focus();
  }, [menu, panelId]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Escape') return;
      if (menu) {
        triggerRefs.current[menu]?.focus();
        setMenu(null);
      }
      if (mobileOpen) {
        mobileButton.current?.focus();
        setMobileOpen(false);
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menu, mobileOpen]);

  if (hidesSiteChrome(pathname)) return null;

  // A parent's page offers the app, never the school's form.
  const main = pathname === '/topperroot' ? { href: '/family', label: `Open ${studentAppName}`, short: 'Open app' } : { href: '/book-demo', label: 'Book a demo', short: 'Book a demo' };

  function clearTimers() {
    if (openTimer.current) window.clearTimeout(openTimer.current);
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
  }
  function hoverOpen(key: MenuKey) {
    if (!fine) return;
    clearTimers();
    openTimer.current = window.setTimeout(() => setMenu(key), 80);
  }
  function hoverClose() {
    if (!fine) return;
    clearTimers();
    closeTimer.current = window.setTimeout(() => setMenu(null), 180);
  }
  const close = () => {
    clearTimers();
    setMenu(null);
  };

  return (
    <header className="nca-site-header sticky top-0 z-50 border-b border-slate/10 bg-white print:hidden" onMouseLeave={hoverClose}>
      <Container className="flex h-16 items-center justify-between gap-2 sm:gap-4">
        <Link href="/" className={`flex min-h-[44px] shrink-0 items-center ${focus}`} aria-label={`${productName} home`}>
          <BrandWordmark compact className="h-7 sm:h-11" />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {MENUS.map((m) => (
            <button
              key={m.key}
              ref={(el) => {
                triggerRefs.current[m.key] = el;
              }}
              type="button"
              aria-expanded={menu === m.key}
              aria-controls={`${panelId}-${m.key}`}
              onMouseEnter={() => hoverOpen(m.key)}
              onClick={(e) => {
                // detail === 0: activated by Enter/Space rather than a pointer.
                if (e.detail === 0 && menu !== m.key) focusPanelOnOpen.current = true;
                setMenu((cur) => (cur === m.key ? null : m.key));
              }}
              onKeyDown={(e) => {
                if (e.key !== 'ArrowDown') return;
                e.preventDefault();
                if (menu === m.key) {
                  document.getElementById(`${panelId}-${m.key}`)?.querySelector<HTMLElement>('a[href]')?.focus();
                } else {
                  focusPanelOnOpen.current = true;
                  setMenu(m.key);
                }
              }}
              className={barItem}
            >
              {m.label}
              <Icon name="chevronDown" className={`h-3.5 w-3.5 transition-transform ${menu === m.key ? 'rotate-180' : ''}`} />
            </button>
          ))}
          {NAV_PLAIN.map((l) => (
            <Link key={l.href} href={l.href} onMouseEnter={hoverClose} aria-current={pathname === l.href ? 'page' : undefined} className={barItem}>
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <Link href="/login" className={`hidden lg:inline-flex ${barItem.replace('inline-flex ', '')}`}>
            Log in
          </Link>
          <Button href={main.href} variant="secondary" className="whitespace-nowrap !px-3 !py-2 !text-sm !shadow-none sm:!px-5 sm:!text-base">
            <span className="sm:hidden">{main.short}</span>
            <span className="hidden sm:inline">{main.label}</span>
          </Button>
          <button
            ref={mobileButton}
            type="button"
            className={`flex h-11 w-11 items-center justify-center rounded-md text-slate hover:bg-slate/10 lg:hidden ${focus}`}
            aria-expanded={mobileOpen}
            aria-controls={mobileId}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMobileOpen((v) => !v)}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d={mobileOpen ? 'M6 6l12 12M18 6L6 18' : 'M4 8h16M4 16h16'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </Container>

      {MENUS.map((m) =>
        menu === m.key ? (
          <div
            key={m.key}
            id={`${panelId}-${m.key}`}
            onMouseEnter={clearTimers}
            className="nca-pop absolute inset-x-0 top-full hidden border-b border-slate/10 bg-white shadow-[0_24px_40px_-24px_rgba(0,35,87,0.3)] lg:block"
          >
            <Container className="py-6">{m.key === 'products' ? <ProductsPanel onNavigate={close} /> : <ToolsPanel onNavigate={close} />}</Container>
          </div>
        ) : null
      )}

      {mobileOpen && (
        <div id={mobileId} className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-slate/10 bg-white shadow-2xl lg:hidden">
          <MobileMenu open={mobileGroup} onToggle={(k) => setMobileGroup((cur) => (cur === k ? null : k))} onNavigate={() => setMobileOpen(false)} />
        </div>
      )}
    </header>
  );
}
