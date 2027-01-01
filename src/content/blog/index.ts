import type { BlogPost } from '../contract';
import { blogTopics } from './topics';

// Every post on the blog, newest first. Nothing is listed by hand here: a post joins by one line in its topic's file
// (src/content/blog/topics/<topic>.ts). Posts of the same day keep their topic's order.
export const blogPosts: BlogPost[] = blogTopics
  .flatMap((t) => t.posts)
  .sort((a, b) => (a.publishedOn < b.publishedOn ? 1 : a.publishedOn > b.publishedOn ? -1 : 0));

export function getBlogPost(slug: string): BlogPost | undefined {
  return blogPosts.find((post) => post.slug === slug);
}
