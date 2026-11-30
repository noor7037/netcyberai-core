'use client';

import { useEffect, useRef, useState } from 'react';
import type { Words } from '@/lib/family/fill';
import { simMode, type ElabSim } from '@/lib/family/sim-hosts';
import { LabLinkCard } from './LabLinkCard';
import { MediaFrame } from '../MediaFrame';
import { SIM_SOURCE_NAMES } from '@/lib/family/sim-names';

// "Try it yourself" (Noor, 16 Nov 2026): a curated simulation in step 4 of an answer, beside the photos and never instead of them.
// The card is drawn here first (a small picture of our own, or a drawn card); nothing from the simulation's site loads, not even a
// picture, until the child taps. Then the site's own page runs in a sandboxed frame. The frame's host is one the Family app's
// Content-Security-Policy allows (next.config.js, from src/lib/family/sim-hosts.ts).
const NAMES = SIM_SOURCE_NAMES;

export function SimCard({ sim, w }: { sim: ElabSim; w: Words }) {
  const [open, setOpen] = useState(false);
  // C560: the simulation can fill the whole screen, where the phone or browser allows it.
  const box = useRef<HTMLDivElement>(null);
  const [canFull, setCanFull] = useState(false);
  useEffect(() => setCanFull(typeof document !== 'undefined' && !!document.fullscreenEnabled), []);
  const full = () => {
    box.current?.requestFullscreen?.().catch(() => undefined);
  };
  const from = NAMES[sim.source] ?? sim.source;
  if (simMode(sim) === 'link') return <LabLinkCard sim={sim} from={from} w={w} />;
  return (
    <section data-elab-sim={sim.source} aria-label={w['fam.elab.trySim']} className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-extrabold text-slate">{w['fam.elab.trySim']}</h4>
        {open && canFull && (
          <button type="button" data-elab-sim-full onClick={full} className="fam-press min-h-[44px] rounded-full bg-white px-4 text-sm font-bold text-ink ring-1 ring-ink/20">
            {w['fam.elab.simFull']}
          </button>
        )}
      </div>
      {/* 18 Nov 2026: a wide 16:9 lab, never a tall box. */}
      <div ref={box} className="bg-paper [&:fullscreen_[data-media-frame]]:aspect-auto [&:fullscreen_[data-media-frame]]:h-full">
      <MediaFrame>
        {open ? (
            <iframe
              data-elab-sim-frame
              title={sim.title}
              src={sim.embed}
              loading="lazy"
              sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
              referrerPolicy="no-referrer"
              allow="fullscreen"
              className="absolute inset-0 h-full w-full border-0 bg-paper"
            />
          ) : (
            <button
              type="button"
              data-elab-sim-open
              onClick={() => setOpen(true)}
              className="fam-press absolute inset-0 flex w-full flex-col items-center justify-center gap-2 overflow-hidden bg-gradient-to-br from-grape-deep to-ink p-3 text-center text-white"
            >
              {sim.preview && (
                // eslint-disable-next-line @next/next/no-img-element -- our own small picture, kept in /public/sims
                <img src={sim.preview} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-70" />
              )}
              <span className="relative rounded-full bg-white px-4 py-2 text-base font-extrabold text-ink">{w['fam.elab.simOpen']}</span>
              <span className="relative text-sm font-bold [text-shadow:0_1px_3px_rgba(0,0,0,0.7)]">{sim.title}</span>
            </button>
          )}
      </MediaFrame>
      </div>
      <p className="text-xs text-slate/80">
        {w['fam.elab.simFrom']}{' '}
        <a href={sim.page} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center px-1 underline">
          {from}
        </a>
        {sim.licence ? ` · ${sim.licence}` : ''}
      </p>
    </section>
  );
}
