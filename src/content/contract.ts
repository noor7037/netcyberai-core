export interface BlogFaqItem {
  question: string;
  answer: string;
}

export interface BlogSource {
  // The page's own title, as a reader would see it there.
  label: string;
  url: string;
  // The day a person opened the page and read the fact on it.
  checkedOn: string;
  // Who published it ("CBSE", "Amar Ujala"). Every new guide names one.
  publisher?: string;
}

export type BlogBodyBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; text: string }
  | { type: 'list'; items: string[] };

export interface BlogCaseStudy {
  schoolName: string;
  summary: string;
  consentedOn: string;
}

export interface BlogHowToStep {
  name: string;
  text: string;
}

// Optional: only for a post that is a genuine step-by-step procedure
// (the reader mechanically does these steps in order). Do not add this
// to a post that is explaining a topic rather than walking through a
// procedure — that would be schema-stuffing, not honest markup.
export interface BlogHowTo {
  name: string;
  description: string;
  steps: BlogHowToStep[];
}

// A post in the first format (September to December 2026): three block kinds, no topic or keyword of its own. Drawn by
// the same page as a guide (src/lib/blog/view.ts turns it into one); refresh it by rewriting it as a GuidePost.
export interface LegacyPost {
  standard?: undefined;
  slug: string;
  title: string;
  description: string;
  publishedOn: string;
  answerFirst: string;
  body: BlogBodyBlock[];
  faqs: BlogFaqItem[];
  sources: BlogSource[];
  howTo?: BlogHowTo;
  // Stays null until a real, consented pilot exists (Constitution §9).
  caseStudy: null | BlogCaseStudy;
}

// ---- The guide format (standard 2) --------------------------------------------------------------------------------------
// docs/website/BLOG_WRITING.md explains every field and block to a writer; test/content/blog-standard.test.ts holds every
// guide to the rules. Text fields take four marks: **bold**, *italic*, [words](/address) and [^1], which points at the
// first source in `sources`.

export type BlogTopicId = 'fees' | 'records' | 'exams' | 'ai' | 'parents' | 'rules' | 'operations';
export type BlogLanguage = 'en' | 'hi';

// One fact with its label, for the "At a glance" box and the cover.
export interface GuideFact {
  label: string;
  value: string;
}

export interface GuideBarPoint {
  label: string;
  value: number;
  // How the number is written beside the bar (with its rupee sign and commas). The bar's length comes from `value`.
  display: string;
  highlight?: boolean;
}

export interface GuideTimelinePoint {
  date: string;
  label: string;
  detail?: string;
  highlight?: boolean;
}

export type GuideBlock =
  // A section: write the heading as the question a reader would ask. It also fills the contents list.
  | { type: 'heading'; text: string }
  | { type: 'subheading'; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; items: string[] }
  // Columns become labelled rows on a phone. `wide: true` keeps the grid and scrolls inside its own box instead.
  | { type: 'table'; caption: string; columns: string[]; rows: string[][]; note?: string; wide?: boolean }
  | { type: 'steps'; title?: string; items: { title: string; text: string }[] }
  // A sum worked through with numbers: what we start from, each line of the sum, the answer.
  | { type: 'example'; title: string; given: GuideFact[]; lines: { text: string; sum: string }[]; result: string; note?: string }
  // A message to copy, in English, Hindi or both. Put blanks in [square brackets].
  | { type: 'message'; title: string; when?: string; en?: string; hi?: string }
  // A printed notice or letter, drawn as a page, with a Copy button.
  | { type: 'notice'; title: string; language?: BlogLanguage; to?: string; subject: string; body: string[]; signoff: string[] }
  | { type: 'checklist'; title: string; items: string[] }
  | { type: 'comparison'; title: string; options: { name: string; bestFor: string; good: string[]; watch: string[] }[] }
  | { type: 'callout'; kind: 'legal' | 'limits' | 'date' | 'tip'; title: string; text: string }
  | { type: 'bars'; title: string; points: GuideBarPoint[]; note?: string }
  | { type: 'timeline'; title: string; points: GuideTimelinePoint[]; note?: string }
  | { type: 'flow'; title: string; steps: { title: string; text?: string }[]; note?: string }
  // One of our own free tools, by its slug in src/content/free-tools.ts. `text` says what it does for this reader.
  | { type: 'tool'; slug: string; text: string }
  // How SchoolingRoot helps, in two lines at most, and whether that works today.
  | { type: 'product'; status: 'works today' | 'planned'; text: string; href: string; label: string };

export interface GuidePost {
  standard: 2;
  slug: string;
  // 60 characters or fewer.
  title: string;
  // 150 to 160 characters, for search results.
  description: string;
  // One short line for the blog list.
  line: string;
  // The one search this post answers. No two guides share one.
  keyword: string;
  topic: BlogTopicId;
  audience: string;
  language: BlogLanguage;
  // The slug of the same guide in the other language, when there is one. Both guides name each other.
  counterpart?: string;
  publishedOn: string;
  // Only after the facts were really checked again.
  updatedOn?: string;
  factsCheckedOn: string;
  // An id in src/content/blog-authors.ts. Left out, it is the team.
  author?: string;
  // A few characters and a few words: what the cover says in large type, such as a date and what it is the last day for.
  cover: { figure: string; label: string };
  // The short answer, 40 to 60 words, that stands on its own when it is quoted.
  answerFirst: string;
  atAGlance: GuideFact[];
  body: GuideBlock[];
  // The main points in Hindi, for an English guide.
  hindiSummary?: string[];
  faqs: BlogFaqItem[];
  sources: BlogSource[];
  // A guide that states no rule, date or number may say it is our own view instead of citing two sources.
  ourView?: true;
  nextStep: { title: string; text: string; href: string; label: string };
}

export type BlogPost = LegacyPost | GuidePost;
