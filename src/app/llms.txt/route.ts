import { blogPosts } from '@/content/blog';
import { products, solutions } from '@/content/catalog';
import { familyFeatureDetails, schoolFeatureDetails } from '@/content/features';
import { publicHelp } from '@/content/help/public';
import { freeTools } from '@/content/free-tools';
import { plans, YEARLY_MONTHS_CHARGED } from '@/content/pricing';
import { ASSISTANT_NAMES } from '@/lib/mcp/assistant-names';
import { absoluteUrl, pageMeta } from '@/lib/seo';
import {
  brandByline,
  brandSlogan,
  brandTagline,
  companyContactEmail,
  companyName,
  companyUrl,
  contactEmail,
  focusAppName,
  focusTagline,
  productName,
  siteDescription,
  studentAppName,
  teacherAppName,
} from '@/lib/site-config';
import { companySocialChannels, productSocialChannels } from '@/lib/social-profiles';

export const dynamic = 'force-static';

type MetaKey = keyof typeof pageMeta;

function link(key: MetaKey): string {
  const page = pageMeta[key];
  return `- [${page.title}](${absoluteUrl(page.path)}): ${page.description}`;
}

function formatPlanLine(p: (typeof plans)[number]): string {
  if (!p.price) return `- **${p.name}**: Free (no charge) — ${p.forWhom}.`;
  return `- **${p.name}**: ₹${p.price.monthly} per enrolled student per month (₹${p.price.yearly}/year — ${YEARLY_MONTHS_CHARGED} months for 12). ${p.forWhom}.`;
}

// Generated from the same page registry, catalogue, pricing and blog data the
// site renders, so this summary cannot drift from what the pages actually say.
export function GET() {
  const body = [
    `# ${productName}`,
    '',
    `> ${siteDescription} ${brandTagline} — ${brandSlogan} (${brandByline}).`,
    '',
    'Current status: pre-launch. The school app is built and running on test schools only. No real school, student, or parent data is processed yet, and no pilot results, customer numbers, or case studies exist or are claimed anywhere on this site.',
    '',
    'Standing product positions:',
    '- Parent messages are sent 1-on-1 on WhatsApp. WhatsApp Groups are never used, because they expose every parent’s number to others.',
    '- Student records stay in a pending state until a parent or guardian’s consent is recorded, per purpose.',
    '- The Haryana Form 6 fee check is advisory only: never blocking, never legal advice.',
    '- Parents pay school fees by UPI straight into the school’s own bank account; the school confirms each payment against its bank before a receipt is issued. SchoolingRoot never holds fee money.',
    '- Plans are priced per enrolled student, monthly or yearly (two months free on yearly billing; first month free); see the pricing section below.',
    '- There is no teacher leaderboard and no teacher score.',
    `- Connecting an AI assistant (MCP): a principal or office admin, and teachers once the principal allows it, can connect ${ASSISTANT_NAMES.claude} or ${ASSISTANT_NAMES.openai} with their own sign-in. Students appear to the assistant as codes, never by name; an assistant can only prepare a change, which a person approves inside ${productName}. Built and running on test schools; not yet switched on for real schools.`,
    `- The interactive dashboard, phone and product tour screens on this site use example data and example student names. Nothing in them should be cited as real ${productName} customer data or results.`,
    '',
    '## Apps and ecosystem',
    `- [${productName} (School & Principal Platform)](${absoluteUrl('/school-app')}): one validated school record for principals and office staff — admissions, attendance, fees with UPI collection, exams, certificates and WhatsApp parent engagement.`,
    `- [${teacherAppName} (Teacher App)](${absoluteUrl('/teacher-app')}): mobile-first daily workspace for teachers — attendance, taught today, homework and copy checking.`,
    `- [${studentAppName} (Student & Parent App)](${absoluteUrl('/topperroot')}): AI tutor in English, Hindi and Hinglish, interactive study chapters, spoken English, Future hubs and School Link on the web and Android.`,
    `- [One open chapter for each class](${absoluteUrl('/topperroot/chapters')}): a full ${studentAppName} chapter for Classes 1 to 10 and Class 12, with its labs and questions, in English and Hindi, without signing in.`,
    `- [${focusAppName} (by ${companyName})](${absoluteUrl('/products/focus-lock')}): ${focusTagline} Android app that keeps games and distracting apps locked until today’s study in ${studentAppName} is done.`,
    `- [Product Tour](${absoluteUrl('/product-tour')}): interactive walkthrough of the school platform, ${teacherAppName}, ${studentAppName} and parent WhatsApp flows.`,
    link('hiSchoolManagement'),
    link('hiSchoolFees'),
    '',
    '## Products',
    `- [All Products](${absoluteUrl('/products')}): the products for schools, teachers and families.`,
    ...products.map((p) => `- [${p.name}](${absoluteUrl(`/products/${p.slug}`)}): ${p.description}`),
    '',
    '## Solutions by role and school type',
    `- [All Solutions](${absoluteUrl('/solutions')}): pages written for a principal, a school office, a teacher, an admissions desk, a CBSE school, a small school and a school group.`,
    ...solutions.map((s) => `- [${s.name}](${absoluteUrl(`/solutions/${s.slug}`)}): ${s.description}`),
    '',
    '## Features',
    link('aiAssistants'),
    link('compareSchoolDay'),
    '',
    '## Features for schools',
    ...schoolFeatureDetails.map((f) => `- [${f.name}](${absoluteUrl(`/features/${f.slug}`)}): ${f.metaDescription}`),
    '',
    '## Features for families',
    ...familyFeatureDetails.map((f) => `- [${f.name}](${absoluteUrl(`/features/${f.slug}`)}): ${f.metaDescription}`),
    '',
    '## Pricing (INR, per enrolled student)',
    link('pricing'),
    ...plans.map(formatPlanLine),
    '',
    '## Trust and compliance',
    link('dataOwnership'),
    link('privacy'),
    link('terms'),
    '',
    '## Help guides (public; step by step, English with Hindi)',
    link('help'),
    ...publicHelp.map((a) => `- [${a.title.en}](${absoluteUrl(`/help/${a.slug}`)}): ${a.summary.en}`),
    '',
    '## Free tools (run in the browser; nothing typed is sent to SchoolingRoot)',
    link('freeTools'),
    ...freeTools.map((t) => `- [${t.name}](${absoluteUrl(`/free-tools/${t.slug}`)}): ${t.description}`),
    '',
    '## Guides',
    ...blogPosts.map((post) => `- [${post.title}](${absoluteUrl(`/blog/${post.slug}`)}): ${post.description}`),
    '',
    '## Full AI reference',
    `- [llms-full.txt](${absoluteUrl('/llms-full.txt')}): complete structured product, solution, pricing and standing-fact reference for AI search engines.`,
    '',
    `## Official ${productName} channels`,
    ...productSocialChannels.map((c) => `- ${productName} ${c.label}: ${c.url}`),
    '',
    '## Parent company & contact',
    `- [${companyName}](${companyUrl}): engineering and AI studio behind ${productName} and ${focusAppName}.`,
    ...companySocialChannels.map((c) => `- ${companyName} ${c.label}: ${c.url}`),
    `- ${companyName} Contact: ${companyContactEmail}`,
    `- ${productName} Contact: ${contactEmail}`,
    '',
  ].join('\n');

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
