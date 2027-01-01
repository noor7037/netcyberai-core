'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

type Side = 'portrait' | 'landscape';

// Prints only the given content. While printing, the content is rendered
// into a direct child of <body> and every other body child is hidden by
// the `body.nca-printing` rule in globals.css. `bleed` removes the page
// margin for documents that carry their own (certificates).
export function usePrint() {
  const [job, setJob] = useState<{ node: ReactNode; bleed: boolean; side: Side } | null>(null);

  useEffect(() => {
    if (!job) return;
    const style = document.createElement('style');
    style.textContent = `@page { size: A4 ${job.side}; margin: ${job.bleed ? 0 : '12mm'}; }`;
    document.head.appendChild(style);
    document.body.classList.add('nca-printing');
    const done = () => {
      document.body.classList.remove('nca-printing');
      style.remove();
      setJob(null);
    };
    // Let the portal paint (and images decode) before the print dialog.
    const t = window.setTimeout(() => {
      window.addEventListener('afterprint', done, { once: true });
      window.print();
      // Browsers whose print() returns at once without an afterprint event (some phones): the page waits until the
      // visitor is back on it, so it is never taken away while the print window still reads it.
      window.setTimeout(() => document.body.classList.contains('nca-printing') && window.addEventListener('pointerdown', done, { once: true }), 1000);
    }, 150);
    return () => window.clearTimeout(t);
  }, [job]);

  const portal = job ? createPortal(<div id="nca-print-root">{job.node}</div>, document.body) : null;
  return { print: (node: ReactNode, bleed = false, side: Side = 'portrait') => setJob({ node, bleed, side }), portal };
}
