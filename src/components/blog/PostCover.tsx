import type { BlogTopicId } from '@/content/contract';
import { MOTIFS, MOTIF_STYLE } from '@/lib/blog/motifs';

export function Motif({ topic, className }: { topic: BlogTopicId; className?: string }) {
  return (
    <svg viewBox="0 0 200 200" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={className}>
      {MOTIFS[topic].map(({ d, role }, i) => (
        <path key={i} d={d} fill={MOTIF_STYLE[role].fill} stroke={MOTIF_STYLE[role].stroke} opacity={MOTIF_STYLE[role].opacity} />
      ))}
    </svg>
  );
}

// A post's cover: its own key figure and words beside its topic's motif. Decorative beside a title, so hidden from a
// screen reader, which reads the same words in the answer. `size` is where it stands: the post's page or the list.
export function PostCover({ topic, figure, label, size }: { topic: BlogTopicId; figure: string; label: string; size: 'page' | 'card' }) {
  const page = size === 'page';
  return (
    <div aria-hidden="true" className={`flex items-center justify-between overflow-hidden bg-royal/5 ${page ? 'min-h-[13rem] gap-4 rounded-3xl p-7' : 'h-24 gap-3 px-5 sm:h-28'}`}>
      <div className="flex min-w-0 flex-col gap-1">
        <span className={`block whitespace-nowrap font-extrabold leading-none tracking-tight text-sapphire ${page ? 'text-4xl sm:text-5xl' : 'text-3xl'}`}>{figure}</span>
        <span className={`block font-medium leading-snug text-slate/80 ${page ? 'text-lg' : 'text-sm'}`}>{label}</span>
      </div>
      <Motif topic={topic} className={page ? 'h-28 w-28 shrink-0 sm:h-36 sm:w-36' : 'h-16 w-16 shrink-0 sm:h-20 sm:w-20'} />
    </div>
  );
}
