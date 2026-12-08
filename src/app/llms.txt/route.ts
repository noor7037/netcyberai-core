import { blogPosts } from '@/content/blog';
import { familyFeatureDetails, schoolFeatureDetails } from '@/content/features';
import { freeTools } from '@/content/free-tools';
import { absoluteUrl, pageMeta } from '@/lib/seo';
import { productName, contactEmail, siteDescription } from '@/lib/site-config';

export const dynamic = 'force-static';

type MetaKey = keyof typeof pageMeta;

function link(key: MetaKey): string {
  const page = pageMeta[key];
  return `- [${page.title}](${absoluteUrl(page.path)}): ${page.description}`;
}

// Generated from the same page registry and blog data the site renders,
// so this summary cannot drift from what the pages actually say.
export function GET() {
  const body = [
    `# ${productName}`,
    '',
    `> ${siteDescription}`,
    '',
    'Current status: pre-launch. The school app is built and running on test schools only. No real school, student, or parent data is processed yet, and no pilot results, customer numbers, or case studies exist or are claimed anywhere on this site.',
    '',
    'Standing product positions:',
    '- Parent messages are sent 1-on-1 on WhatsApp. WhatsApp Groups are never used, because they expose every parent’s number to others.',
    '- Student records stay in a pending state until a parent or guardian’s consent is recorded, per purpose.',
    '- The Haryana Form 6 fee check is advisory only: never blocking, never legal advice.',
    '- Parents pay school fees by UPI straight into the school’s own bank account; the school confirms each payment against its bank before a receipt is issued. SchoolingRoot never holds fee money.',
    '- Plans are priced per enrolled student, monthly or yearly; the pricing page states the current prices.',
    '- There is no public teacher leaderboard; the Teacher Impact Card is visible only to the teacher and their principal.',
    `- The interactive dashboard, phone and product tour screens on this site use example data and example student names. Nothing in them should be cited as real ${productName} customer data or results.`,
    '',
    '## Apps',
    `- [SchoolingRoot Family app](${absoluteUrl('/products/family-app')}): an AI tutor, study chapters, spoken English and a parent area for any family, on the web and on Android.`,
    '',
    '## Features',
    link('feeRecovery'),
    link('dailyPulse'),
    link('weeklyBrief'),
    link('certificates'),
    link('teacherImpact'),
    link('form6'),
    '',
    '## Features for schools',
    ...schoolFeatureDetails.map((f) => `- [${f.name}](${absoluteUrl(`/features/${f.slug}`)}): ${f.metaDescription}`),
    '',
    '## Features for families',
    ...familyFeatureDetails.map((f) => `- [${f.name}](${absoluteUrl(`/features/${f.slug}`)}): ${f.metaDescription}`),
    '',
    '## Trust and pricing',
    link('dataOwnership'),
    link('privacy'),
    link('terms'),
    link('pricing'),
    '',
    '## Free tools (run in the browser; nothing typed is sent to SchoolingRoot)',
    link('freeTools'),
    ...freeTools.map((t) => `- [${t.name}](${absoluteUrl(`/free-tools/${t.slug}`)}): ${t.description}`),
    '',
    '## Guides',
    ...blogPosts.map((post) => `- [${post.title}](${absoluteUrl(`/blog/${post.slug}`)}): ${post.description}`),
    '',
    '## Contact',
    `- Email: ${contactEmail}`,
    '',
  ].join('\n');

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
