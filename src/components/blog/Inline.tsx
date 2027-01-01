import Link from 'next/link';
import { parseInline } from '@/lib/blog/text';

// One run of a post's text with its marks drawn (src/lib/blog/text.ts).
export function Inline({ text, sourceWord = 'Source' }: { text: string; sourceWord?: string }) {
  return (
    <>
      {parseInline(text).map((p, i) => {
        if (p.kind === 'text') return p.text;
        if (p.kind === 'strong') return <strong key={i} className="font-semibold text-slate">{p.text}</strong>;
        if (p.kind === 'em') return <em key={i}>{p.text}</em>;
        if (p.kind === 'ref')
          return (
            <sup key={i} className="text-xs leading-none">
              <a href={`#source-${p.n}`} aria-label={`${sourceWord} ${p.n}`} className="rounded px-0.5 py-2 font-semibold text-royal underline-offset-2 hover:underline">
                {p.n}
              </a>
            </sup>
          );
        return (
          <Link key={i} href={p.href} className="font-medium text-royal underline decoration-royal/40 underline-offset-4 hover:decoration-royal">
            {p.text}
          </Link>
        );
      })}
    </>
  );
}
