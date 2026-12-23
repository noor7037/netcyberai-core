import { slideSrc, type DeckSlide } from '@/content/deck-slides';

// One slide of the founder's masterclass deck, live in a 16:9 frame (C606): its own motion keeps running, its
// controls are hidden. Loaded only when it scrolls near (loading="lazy"); the deck file is cached after the first.
export function DeckSlideFrame({ slide }: { slide: DeckSlide }) {
  return (
    <figure className="flex min-w-0 flex-col gap-2">
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-midnight shadow-xl shadow-slate/20 ring-1 ring-slate/10">
        <iframe src={slideSrc(slide.id)} title={slide.caption} loading="lazy" className="absolute inset-0 h-full w-full border-0" />
      </div>
      <figcaption className="text-sm font-semibold text-slate/80">{slide.caption}</figcaption>
    </figure>
  );
}
