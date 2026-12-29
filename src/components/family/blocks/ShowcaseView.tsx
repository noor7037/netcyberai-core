'use client';

import { useEffect, useMemo, useState } from 'react';
import type { Showcase } from '@/lib/family/blocks';
import type { Words } from '@/lib/family/fill';
import { asPicture, deviceMeasure, fitLabels } from '@/lib/family/visuals/fit-labels';
import { Card } from './BlockViews';
import { useReducedMotion } from './motion';

// Tutor overhaul: the open chapter's own animated diagram. Drawn as an <img> with a data URL: a browser runs no script in
// an image, and the diagram's own CSS animation still plays. Under prefers-reduced-motion the animation is switched off
// by the browser's image rules only when the SVG asks for it, so the picture is drawn once as a still (see `still`).
const STILL = '<style>*{animation:none!important;transition:none!important}</style>';

// The picture's source: our own SVG as a data URL; under reduced motion a still.
export const showcaseSrc = (svg: string, reduced: boolean): string => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(asPicture(reduced ? svg.replace(/(<svg[^>]*>)/, (open) => `${open}${STILL}`) : svg))}`;

// The same, with every label fitted inside the picture (C675). The widths come from this device, so the first paint, which
// the server may have drawn, is the picture as authored.
export function usePictureSrc(svg: string, reduced: boolean): string {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return useMemo(() => {
    const measure = ready ? deviceMeasure() : null;
    return showcaseSrc(measure ? fitLabels(svg, measure) : svg, reduced);
  }, [svg, reduced, ready]);
}

export function ShowcaseView({ b, w, tone }: { b: Showcase; w: Words; tone: string }) {
  const reduced = useReducedMotion();
  const src = usePictureSrc(b.svg, reduced);
  return (
    <Card title={b.title} tone={tone} tag="showcase">
      <figure data-showcase className="flex flex-col gap-2">
        <div className="relative w-full overflow-hidden rounded-2xl bg-white ring-1 ring-slate/10">
          {/* eslint-disable-next-line @next/next/no-img-element -- our own authored SVG as a data URL */}
          <img src={src} alt={b.caption} className="mx-auto block h-auto max-h-[42vh] md:max-h-[60vh] w-full object-contain" />
        </div>
        <figcaption className="text-base text-slate">{b.caption}</figcaption>
      </figure>
    </Card>
  );
}
