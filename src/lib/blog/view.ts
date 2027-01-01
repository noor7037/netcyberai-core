import { blogPosts, getBlogPost } from '@/content/blog';
import { authorOf, type BlogAuthor } from '@/content/blog-authors';
import { legacyCards } from '@/content/blog-legacy';
import { topicOf, type BlogTopic } from '@/content/blog/topics';
import type { BlogBodyBlock, BlogFaqItem, BlogLanguage, BlogPost, BlogSource, GuideBlock, GuideFact, GuidePost } from '@/content/contract';
import { blockTexts, countWords, headingId, plain } from './text';

// One shape for the page, the list and the cover, whichever format the post's file is in. A post of the first format
// loses nothing: its blocks are a subset of a guide's, and what it never had (a topic card, a cover) comes from
// src/content/blog-legacy.ts.
export interface PostView {
  post: BlogPost;
  guide: GuidePost | null;
  topic: BlogTopic;
  language: BlogLanguage;
  counterpart: BlogPost | undefined;
  line: string;
  cover: { figure: string; label: string };
  glance: GuideFact[];
  blocks: (GuideBlock | BlogBodyBlock)[];
  hindiSummary: string[];
  faqs: BlogFaqItem[];
  sources: BlogSource[];
  author: BlogAuthor;
  updatedOn: string | undefined;
  factsCheckedOn: string | undefined;
  minutes: number;
  contents: { id: string; text: string }[];
}

const WORDS_A_MINUTE = 200;

export const postText = (post: BlogPost): string =>
  [
    post.title,
    post.answerFirst,
    ...(post.standard === 2 ? [...post.atAGlance.flatMap((f) => [f.label, f.value]), ...(post.hindiSummary ?? []), post.nextStep.title, post.nextStep.text] : []),
    ...post.body.flatMap((b) => blockTexts(b)),
    ...post.faqs.flatMap((f) => [f.question, f.answer]),
  ]
    .map(plain)
    .join(' ');

export function viewOf(post: BlogPost): PostView {
  const guide = post.standard === 2 ? post : null;
  const topic = topicOf(post.slug);
  if (!topic) throw new Error(`${post.slug} is in no topic file (src/content/blog/topics)`);
  const card = guide ? { ...guide.cover, line: guide.line } : legacyCards[post.slug];
  if (!card) throw new Error(`${post.slug} has no card words (src/content/blog-legacy.ts)`);
  const headings = (post.body as GuideBlock[]).flatMap((b) => (b.type === 'heading' ? [b] : []));
  return {
    post,
    guide,
    topic,
    language: guide?.language ?? 'en',
    counterpart: guide?.counterpart ? getBlogPost(guide.counterpart) : undefined,
    line: card.line,
    cover: { figure: card.figure, label: card.label },
    glance: guide?.atAGlance ?? [],
    blocks: post.body,
    hindiSummary: guide?.hindiSummary ?? [],
    faqs: post.faqs,
    sources: post.sources,
    author: authorOf(guide?.author),
    updatedOn: guide?.updatedOn,
    factsCheckedOn: guide?.factsCheckedOn,
    minutes: Math.max(1, Math.round(countWords(postText(post)) / WORDS_A_MINUTE)),
    contents: headings.map((h, i) => ({ id: headingId(h.text, i), text: plain(h.text) })),
  };
}

// Three guides to read next: the same topic first, the reader's language first, then the newest.
export function relatedTo(view: PostView, count = 3): PostView[] {
  const score = (v: PostView) => (v.topic.id === view.topic.id ? 2 : 0) + (v.language === view.language ? 1 : 0);
  return blogPosts
    .filter((p) => p.slug !== view.post.slug && p.slug !== view.counterpart?.slug)
    .map(viewOf)
    .sort((a, b) => score(b) - score(a))
    .slice(0, count);
}

export function formatDay(day: string, language: BlogLanguage = 'en', month: 'long' | 'short' = 'long'): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month, year: 'numeric', timeZone: 'UTC' });
}
