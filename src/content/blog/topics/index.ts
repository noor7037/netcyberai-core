import type { BlogPost, BlogTopicId } from '../../contract';
import * as ai from './ai';
import * as exams from './exams';
import * as fees from './fees';
import * as operations from './operations';
import * as parents from './parents';
import * as records from './records';
import * as rules from './rules';

// The blog's topics. Each has one file beside this one that lists its posts, so writers on different topics never touch
// the same file, and a pillar: the product page the topic's posts explain. A post links to its pillar and to the other
// posts of its topic, so every post is a click from its neighbours (C471) and the topic reads as one subject.
// .gitattributes merges the topic files line by line, so two writers on one topic do not collide either.

export interface BlogTopic {
  id: BlogTopicId;
  title: string;
  titleHi: string;
  lead: string;
  pillar: string;
  posts: readonly BlogPost[];
}

const list = (file: Record<string, BlogPost>): readonly BlogPost[] => Object.values(file);

export const blogTopics: readonly BlogTopic[] = [
  {
    id: 'fees',
    title: 'Fees',
    titleHi: 'फीस',
    lead: 'Collecting on time, planning instalments and the rules on raising fees.',
    pillar: '/products/fees-billing',
    posts: list(fees),
  },
  {
    id: 'records',
    title: 'Admissions and records',
    titleHi: 'एडमिशन और रिकॉर्ड',
    lead: 'From the first enquiry to the transfer certificate.',
    pillar: '/products/school-management',
    posts: list(records),
  },
  {
    id: 'exams',
    title: 'Attendance and exams',
    titleHi: 'हाज़िरी और परीक्षा',
    lead: 'The attendance rule, results, report cards and recognition.',
    pillar: '/products/academics',
    posts: list(exams),
  },
  {
    id: 'ai',
    title: 'AI for teachers',
    titleHi: 'शिक्षकों के लिए AI',
    lead: 'What AI can do in a school, and what stays with a person.',
    pillar: '/products/ai-insights',
    posts: list(ai),
  },
  {
    id: 'parents',
    title: 'Parents and children',
    titleHi: 'अभिभावक और बच्चे',
    lead: 'Messages parents read, and learning at home.',
    pillar: '/products/parent-engagement',
    posts: list(parents),
  },
  {
    id: 'rules',
    title: 'CBSE and rules',
    titleHi: 'CBSE और नियम',
    lead: 'Registration, UDISE+, student data and what an office must file.',
    pillar: '/products/compliance-security',
    posts: list(rules),
  },
  {
    id: 'operations',
    title: 'Running the school',
    titleHi: 'स्कूल चलाना',
    lead: 'Timetables, staff, budgets and choosing software.',
    pillar: '/products/school-management',
    posts: list(operations),
  },
];

export function topicOf(slug: string): BlogTopic | undefined {
  return blogTopics.find((t) => t.posts.some((p) => p.slug === slug));
}
