import Link from 'next/link';
import type { BlogLanguage, BlogTopicId } from '@/content/contract';
import { PostCover } from './PostCover';

// What one card shows, as plain data, so the list can filter it in the browser without loading any post.
export interface PostCardData {
  slug: string;
  title: string;
  line: string;
  topic: BlogTopicId;
  topicTitle: string;
  language: BlogLanguage;
  date: string;
  minutes: string;
  figure: string;
  label: string;
  // Lower-case words the search box looks in.
  words: string;
}

export function PostCard({ card, level = 3 }: { card: PostCardData; level?: 2 | 3 }) {
  const Heading = level === 2 ? 'h2' : 'h3';
  return (
    <article lang={card.language === 'hi' ? 'hi' : undefined} className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate/10 bg-white transition-shadow focus-within:ring-2 focus-within:ring-royal hover:shadow-md motion-reduce:transition-none">
      <PostCover topic={card.topic} figure={card.figure} label={card.label} size="card" />
      <div className="flex flex-1 flex-col gap-2 p-5">
        <Heading className={`text-lg font-bold text-sapphire ${card.language === 'hi' ? 'leading-relaxed' : 'leading-snug'}`}>
          <Link href={`/blog/${card.slug}`} className="after:absolute after:inset-0 focus:outline-none">
            {card.title}
          </Link>
        </Heading>
        <p className="text-base leading-relaxed text-slate/80">{card.line}</p>
        <p className="mt-auto flex flex-wrap gap-x-2 pt-2 text-sm text-slate/70">
          <span>{card.topicTitle} ·</span>
          <span>{card.date} ·</span>
          <span>{card.minutes}</span>
        </p>
      </div>
    </article>
  );
}
