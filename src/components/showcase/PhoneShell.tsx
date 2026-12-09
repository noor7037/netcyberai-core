'use client';

import { useRef, type ReactNode } from 'react';
import { useScrollHandoff } from '@/lib/scroll-handoff';

// One phone frame for every phone preview on the site (the teacher app,
// the parent's WhatsApp and the homepage feed), so they read as one
// product family. The screen scrolls inside the frame; the page never
// scrolls sideways, and at the screen's top or bottom the wheel carries
// straight on to the page (useScrollHandoff).
const BAR = { slate: 'bg-slate text-white', emerald: 'bg-emerald text-white', royal: 'bg-royal text-white' };

export function PhoneShell({
  header,
  footer,
  children,
  label,
  bar = 'slate',
  screen = 'bg-off-white',
  height = 'h-[36rem]',
  className = '',
}: {
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  label: string;
  bar?: 'slate' | 'emerald' | 'royal';
  screen?: string;
  height?: string;
  className?: string;
}) {
  const screenRef = useRef<HTMLDivElement>(null);
  useScrollHandoff(screenRef);
  return (
    // The same iPhone as the homepage WhatsApp (wa-phone.css, founder C604): a 9px black body with a soft highlight
    // on its edge, a 33px screen corner and the Dynamic Island over the status bar.
    <div
      className={`relative mx-auto w-full max-w-[20rem] rounded-[42px] bg-[#0c1015] p-[9px] shadow-[0_32px_70px_rgba(0,35,87,0.25),0_8px_22px_rgba(0,0,0,0.18)] ${className}`}
    >
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[42px] border border-white/30" />
      <span aria-hidden="true" className="absolute left-1/2 top-[13px] z-10 h-[25px] w-[102px] -translate-x-1/2 rounded-full bg-black" />
      <div className={`flex flex-col overflow-hidden rounded-[33px] bg-white ${height}`}>
        <div className={`flex h-8 items-end justify-between px-[18px] pb-1 text-[10px] font-semibold ${BAR[bar]}`}>
          <span>9:41</span>
          <span aria-hidden="true">▮▮▮ ᯤ ▰</span>
        </div>
        {header}
        <div ref={screenRef} role="region" aria-label={label} tabIndex={0} className={`nca-scroll relative min-h-0 flex-1 overflow-y-auto ${screen} focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-royal`}>
          {children}
        </div>
        {footer}
      </div>
    </div>
  );
}
