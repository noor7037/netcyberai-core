'use client';

import { useState } from 'react';

export interface VideoEmbedProps {
  youtubeId: string;
  title: string;
  caption?: string;
}

// Click-to-load embed for future public walkthroughs ([GAP: first YouTube video URL]).
// Loads youtube-nocookie.com only after user interaction and never autoplays.
export function VideoEmbed({ youtubeId, title, caption }: VideoEmbedProps) {
  const [loaded, setLoaded] = useState(false);
  const embedSrc = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeId)}?rel=0`;
  const thumbSrc = `https://i.ytimg.com/vi/${encodeURIComponent(youtubeId)}/hqdefault.jpg`;

  return (
    <figure className="flex flex-col gap-2">
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-slate/15 bg-midnight">
        {loaded ? (
          <iframe
            src={embedSrc}
            title={title}
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        ) : (
          <button
            type="button"
            onClick={() => setLoaded(true)}
            aria-label={`Play video: ${title}`}
            className="group relative flex h-full w-full items-center justify-center bg-midnight text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- external YouTube poster preview loaded only on click-to-play card */}
            <img
              src={thumbSrc}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover opacity-70 transition-opacity group-hover:opacity-85"
            />
            <span className="absolute inline-flex min-h-[48px] items-center gap-2 rounded-full bg-royal px-6 py-3 text-sm font-bold text-white shadow-lg">
              Load video
            </span>
          </button>
        )}
      </div>
      {caption ? <figcaption className="text-sm text-slate/75">{caption}</figcaption> : null}
    </figure>
  );
}
