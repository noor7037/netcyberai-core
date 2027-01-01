import type { PostCardData } from '@/components/blog/PostCard';
import { blogLabels } from './labels';
import { plain } from './text';
import { formatDay, type PostView } from './view';

export function cardOf(v: PostView): PostCardData {
  const hi = v.language === 'hi';
  return {
    slug: v.post.slug,
    title: v.post.title,
    line: v.line,
    topic: v.topic.id,
    topicTitle: hi ? v.topic.titleHi : v.topic.title,
    language: v.language,
    date: formatDay(v.updatedOn ?? v.post.publishedOn, v.language, 'short'),
    minutes: blogLabels(v.language).minutes(v.minutes),
    figure: v.cover.figure,
    label: v.cover.label,
    words: plain([v.post.title, v.line, v.post.description, v.guide?.keyword ?? '', v.guide?.audience ?? '', v.topic.title, v.topic.titleHi].join(' ')).toLowerCase(),
  };
}
