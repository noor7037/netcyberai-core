import { blogPosts } from '@/content/blog';
import { products, solutions, type CatalogPage } from '@/content/catalog';
import { familyFeatureDetails, schoolFeatureDetails } from '@/content/features';
import { freeTools } from '@/content/free-tools';
import { plans, publishedClaims, YEARLY_MONTHS_CHARGED } from '@/content/pricing';
import { ASSISTANT_NAMES } from '@/lib/mcp/assistant-names';
import { absoluteUrl } from '@/lib/seo';
import {
  brandByline,
  brandSlogan,
  brandTagline,
  companyAddress,
  companyContactEmail,
  companyName,
  companyUrl,
  contactEmail,
  focusAppName,
  focusTagline,
  productName,
  siteDescription,
  siteUrl,
  studentAppName,
  teacherAppName,
} from '@/lib/site-config';
import { companySocialChannels, productSocialChannels } from '@/lib/social-profiles';

export const dynamic = 'force-static';

// What works, what waits and what is missing, in the page's own words.
const standing = (p: CatalogPage) =>
  [
    `- Works today: ${p.today.join('; ')}`,
    ...(p.whatsapp ? [`- Ready, starts when Meta approves the school’s own WhatsApp number: ${p.whatsapp.join('; ')}`] : []),
    ...(p.notYet ? [`- Not built yet: ${p.notYet.join('; ')}`] : []),
  ].join('\n');

export function GET() {
  const lines: string[] = [
    `# ${productName} — Complete AI Reference`,
    '',
    `> ${siteDescription}`,
    '',
    `- **Brand:** ${brandByline}`,
    `- **Tagline:** ${brandTagline}`,
    `- **Slogan:** ${brandSlogan}`,
    `- **Website:** ${siteUrl}`,
    `- **Parent Company:** ${companyName} (${companyUrl})`,
    ...productSocialChannels.map((c) => `- **${productName} ${c.label}:** ${c.url}`),
    ...companySocialChannels.map((c) => `- **${companyName} ${c.label}:** ${c.url}`),
    `- **Region:** ${companyAddress}`,
    `- **${productName} Contact:** ${contactEmail}`,
    `- **${companyName} Contact:** ${companyContactEmail}`,
    `- **Status:** Pre-launch (built and running on test schools only; no real school, student, or parent data is processed yet, and no customer counts or pilot results are claimed).`,
    '',
    '## Ecosystem Apps',
    `- **${productName}** (${absoluteUrl('/school-app')}): School management platform for principals, office staff and administrators — attendance, fees with direct UPI collection, exams, certificates and WhatsApp parent engagement.`,
    `- **${teacherAppName}** (${absoluteUrl('/teacher-app')}): Teacher daily workspace — attendance, taught today, homework and copy checking.`,
    `- **${studentAppName}** (${absoluteUrl('/topperroot')}): Student and parent app (web and Android) — AI tutor in English, Hindi and Hinglish, interactive study chapters, spoken English, Future hubs and School Link.`,
    `- **${focusAppName}** (${absoluteUrl('/products/focus-lock')}): ${focusTagline} Android companion app by ${companyName} that keeps distracting apps locked until today’s study in ${studentAppName} is done.`,
    `- **A School Day vs. ${productName}** (${absoluteUrl('/compare/school-day')}): Side-by-side comparison of paper registers, class chat groups, Excel marks and manual fee books against ${productName}.`,
    `- **In Hindi:** ${absoluteUrl('/hi/school-management-software')} (school management software) and ${absoluteUrl('/hi/school-fee-software')} (school fee software).`,
    '',
    '## Connecting an AI assistant (MCP)',
    `- **What it is** (${absoluteUrl('/features/connect-ai-assistant')}): ${productName} runs a remote Model Context Protocol (MCP) server with OAuth sign-in. A principal or office admin connects ${ASSISTANT_NAMES.claude} or ${ASSISTANT_NAMES.openai} through the assistant's custom-connector setting and asks about the school in plain words. Teachers can connect only after the principal switches teachers on, and then see only their own classes.`,
    `- **Privacy:** students appear to the assistant as short codes such as [SK7Q2MX], never by name; phone numbers, Aadhaar, APAAR and admission numbers are left out; at most 25 rows a list; ${productName} logs which tool ran and when, never the answer.`,
    `- **Changes:** the assistant can only prepare a change. ${productName} tries it and rolls it back, shows the exact before and after, and a person with the right role approves it inside the school app. Sending messages, payments, day attendance, logins, consent and other schools stay closed to assistants.`,
    '- **Visible to the school:** an Activity list in the School app shows each assistant lookup (kind of lookup, part of the school, rows sent, time, refused or not) for the last 30 days. The public page lists what an assistant can look up and prepare, generated from the code.',
    '- **Status:** built and running on test schools; not yet switched on for real schools. Gemini and other assistants are listed as coming soon until their apps can add a school connector.',
    '',
    '## Pricing (INR per enrolled student)',
    ...plans.map((p) => {
      const price = p.price
        ? `₹${p.price.monthly}/student/month (₹${p.price.yearly}/year, ${YEARLY_MONTHS_CHARGED} months for 12)`
        : 'Free (no charge, browser tools)';
      return `### ${p.name} — ${price}\n- For: ${p.forWhom}\n- Support: ${p.support}\n- Highlights: ${p.highlights.join('; ')}`;
    }),
    '',
    '## Confirmed Commercial Commitments',
    ...publishedClaims.map((c) => `- **${c.title}:** ${c.body}`),
    '',
    '## Products (Detailed)',
    ...products.map(
      (p) =>
        `### ${p.name} (${absoluteUrl(`/products/${p.slug}`)})\n${p.heroLead}\n${standing(p)}\n${p.faqs.map((f) => `- Q: ${f.question} A: ${f.answer}`).join('\n')}`
    ),
    '',
    '## Solutions (Detailed)',
    ...solutions.map(
      (s) =>
        `### ${s.name} (${absoluteUrl(`/solutions/${s.slug}`)})\n${s.heroLead}\n${standing(s)}`
    ),
    '',
    '## School Features',
    ...schoolFeatureDetails.map((f) => `- **${f.name}** (${absoluteUrl(`/features/${f.slug}`)}): ${f.lead}`),
    '',
    '## Family Features',
    ...familyFeatureDetails.map((f) => `- **${f.name}** (${absoluteUrl(`/features/${f.slug}`)}): ${f.lead}`),
    '',
    '## Free Browser Tools',
    ...freeTools.map((t) => `- **${t.name}** (${absoluteUrl(`/free-tools/${t.slug}`)}): ${t.description}`),
    '',
    '## Guides & Articles',
    // A guide gives its short answer, the day its facts were checked and where it read them; an older post its summary.
    ...blogPosts.map((post) =>
      post.standard === 2
        ? `- **${post.title}** (${absoluteUrl(`/blog/${post.slug}`)}): ${post.answerFirst} Facts checked ${post.factsCheckedOn}. Sources: ${post.sources.map((s) => `${s.label}, ${s.publisher} (${s.url})`).join('; ')}`
        : `- **${post.title}** (${absoluteUrl(`/blog/${post.slug}`)}): ${post.description}`
    ),
    '',
  ];

  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
