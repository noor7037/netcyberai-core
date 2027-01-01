# Writing a guide for the blog

For anyone adding a guide to schoolingroot.com/blog. You write one file and add one line. The page, the cover, the share
picture, the list, the search data and the sitemap follow by themselves.

## The five steps

1. **Pick one search.** One guide answers one question a principal, teacher or parent types. No two guides share a `keyword`.
2. **Read the sources.** Open the official page first. Cite only pages you opened, with the day you read them.
3. **Write one file:** `src/content/blog/<slug>.ts`. Copy the example below. The file name and `slug` are the same.
4. **Add one line** at the end of your topic's file, `src/content/blog/topics/<topic>.ts`:
   `export { post as anyUniqueName } from '../<slug>';`
5. **Check it:** `npx vitest run test/content/blog-standard.test.ts test/content/blog-clusters.test.ts test/content/blog-render.test.ts`,
   then `python3 scripts/check_claims.py`. Look at `/blog/<slug>` at 390 and 1440 pixels wide.

Topics: `fees`, `records` (admissions and certificates), `exams` (attendance too), `ai`, `parents`, `rules` (CBSE, UDISE+,
data), `operations` (timetable, staff, choosing software). Writers never edit `index.ts`, and two writers on one topic do
not clash: git keeps both lines. Whoever merges the batch runs `python3 scripts/page_dates.py --write` once.

## The rules the test holds you to

- Title 60 characters or fewer. Description 150 to 160. List line 90 or fewer.
- Short answer 40 to 60 words. It must make sense alone, because assistants quote it. First sentence answers; say who it is for.
- At a glance: 3 to 6 facts. At least 3 sections, most of them asked as questions.
- At least one thing to use: a table, steps, a worked example, a message, a notice, a checklist or a drawing.
- Two or more `https` sources when you state a rule, law, date or number. Mark each fact `[^1]`, `[^2]`: the number is the
  source's place in `sources`. Every source is used at least once. `ourView: true` only for a guide with no facts in it.
- An amount in ₹ or a percentage needs a mark inside the same block (a table `note`, a timeline `detail`, an example `note`).
  A number on the cover must also stand in the answer or the guide.
- Questions: none, or 2 to 6, and not ones the guide already answered.
- An English guide has 3 or more Hindi points in `hindiSummary`. A Hindi guide sets `language: 'hi'`, and every word is Hindi.
- If both languages exist, each names the other in `counterpart`.
- Links go to pages that exist. No dash as punctuation. Never "ERP" about ourselves.

The test cannot see these, so you must: short, warm words. No invented number, name or quote; made-up figures say
"example". Say "we could not find the date" when that is true. Say what works today and what is planned. Hold anything
that needs a lawyer. No other company by name, apart from sources and ChatGPT, Gemini and Claude.

## Marks inside text

`**bold**`, `*italic*`, `[words](/free-tools/student-data-check)`, `[^1]`. They work in paragraphs, lists, tables, steps,
checklists, comparisons, callouts, details and notes. They do not work in the title, answer, questions, Hindi points,
messages, notices, or `tool` and `product` text.

## The blocks

| `type` | Use it for | Fields |
|---|---|---|
| `heading`, `subheading` | A section, a part of one | `text` |
| `paragraph`, `list` | Words | `text` or `items` |
| `table` | Facts in columns. Turns into cards on a phone; `wide: true` scrolls instead | `caption`, `columns`, `rows`, `note` |
| `steps` | Work done in order | `title`, `items: [{ title, text }]` |
| `example` | A sum with numbers | `title`, `given: [{ label, value }]`, `lines: [{ text, sum }]`, `result`, `note` |
| `message` | Words to copy into WhatsApp | `title`, `when`, `en`, `hi`. Blanks go in `[brackets]` |
| `notice` | A letter or notice, as a page | `title`, `to`, `subject`, `body`, `signoff`, `language` |
| `checklist` | Things to tick | `title`, `items` |
| `comparison` | Two to four choices | `title`, `options: [{ name, bestFor, good, watch }]` |
| `callout` | One warning or limit | `kind: 'legal' \| 'limits' \| 'date' \| 'tip'`, `title`, `text` |
| `bars` | Comparing amounts | `title`, `points: [{ label, value, display, highlight }]`, `note` |
| `timeline` | Dates in order | `title`, `points: [{ date, label, detail, highlight }]`, `note` |
| `flow` | What leads to what, up to 4 side by side | `title`, `steps: [{ title, text }]`, `note` |
| `tool` | One of our free tools, once, where it helps | `slug` from `src/content/free-tools.ts`, `text` |
| `product` | How SchoolingRoot helps, two lines | `status: 'works today' \| 'planned'`, `text`, `href`, `label` |

Use four or five kinds in a guide, not all of them. Put the thing the reader came for above the halfway point.

## A short guide, complete

```ts
import type { GuidePost } from '../contract';

export const post: GuidePost = {
  standard: 2,
  slug: 'when-to-send-fee-reminder',
  title: 'When Should a School Send a Fee Reminder?',
  description: '150 to 160 characters that say what the reader will get.',
  line: 'Three dates, one short message each.',
  keyword: 'when to send school fee reminder',
  topic: 'fees',
  audience: 'school accountants',
  language: 'en',
  publishedOn: '2027-01-15',
  factsCheckedOn: '2027-01-15',
  cover: { figure: '3', label: 'reminders, then a call' }, // up to 8 and 32 characters
  answerFirst: '40 to 60 words that answer the title and make sense alone.',
  atAGlance: [
    { label: 'First reminder', value: 'Three days before the due date' },
    { label: 'Second', value: 'On the due date' },
    { label: 'Third', value: 'Seven days after' },
  ],
  body: [
    { type: 'heading', text: 'What should the first message say?' },
    { type: 'paragraph', text: 'Name the child, the amount and the date.[^1]' },
    { type: 'message', title: 'First reminder', en: 'Dear parent, [amount] is due on [date].', hi: 'प्रिय अभिभावक, [रकम] [तारीख] तक देनी है।' },
    { type: 'heading', text: 'When should you stop?' },
    { type: 'paragraph', text: 'After the third message, call.[^2]' },
    { type: 'heading', text: 'What if a family cannot pay?' },
    { type: 'tool', slug: 'fee-promise-tracker', text: 'Keeps the date each family promised.' },
  ],
  hindiSummary: ['पहला रिमाइंडर तीन दिन पहले।', 'दूसरा उसी दिन।', 'तीसरा सात दिन बाद, फिर फ़ोन।'],
  faqs: [],
  sources: [
    { label: 'The page’s own title', publisher: 'Who published it', url: 'https://official.example/page', checkedOn: '2027-01-15' },
    { label: 'A second page', publisher: 'Who published it', url: 'https://second.example/page', checkedOn: '2027-01-15' },
  ],
  nextStep: { title: 'Plan this term’s dues', text: 'One line on what happens next.', href: '/free-tools/school-fee-planner', label: 'Open the fee planner' },
};
```

A full one to read: `src/content/blog/cbse-class-9-11-registration-what-to-check.ts`.

## Later changes

- Facts read again: change `factsCheckedOn` and each `checkedOn`. Text changed too: set `updatedOn`. Never move `publishedOn`.
- Refreshing an old post: rewrite its file as a `GuidePost`, keep the slug and `publishedOn`, and delete its entry in
  `src/content/blog-legacy.ts`.
- Signing with a real person: add them once in `src/content/blog-authors.ts`, then `author: '<id>'` in the guide.
