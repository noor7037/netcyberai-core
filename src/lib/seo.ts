import type { Metadata } from 'next';
import { ASSISTANT_NAMES } from '@/lib/mcp/assistant-names';
import {
  brandByline,
  companyContactEmail,
  companyName,
  companyTagline,
  companyUrl,
  contactEmail,
  focusAppName,
  ogLocale,
  productName,
  serviceRegion,
  siteDescription,
  siteLanguage,
  siteTagline,
  siteUrl,
  studentAppName,
  teacherAppName,
} from './site-config';
import { companySocialUrls, productSocialUrls } from './social-profiles';
import { products } from '@/content/catalog';
import { plans } from '@/content/pricing';
import pageDates from '@/content/page-dates.json';

export const ogImageSize = { width: 1200, height: 630 } as const;

// One card per page type. Blog posts are excluded: each post's own
// segment renders a per-title card via blog/[slug]/opengraph-image.tsx.
export const ogCards = {
  site: {
    route: '/opengraph-image',
    eyebrow: 'A truly AI-powered schooling ecosystem',
    title: siteTagline,
    alt: `${productName}: ${siteTagline}`,
  },
  feature: {
    route: '/features/opengraph-image',
    eyebrow: 'Product feature',
    title: `How ${productName} works for schools`,
    alt: `${productName} product feature`,
  },
} as const;

export interface PageMetaInput {
  path: string;
  title: string;
  description: string;
  // Skip the " | NetCyberAI" title template (home page, long blog headlines).
  absoluteTitle?: boolean;
  // The page's own language when it is not the site's English (the Hindi pages under /hi, C663).
  language?: 'hi';
}

export const pageMeta = {
  home: {
    path: '/',
    title: 'SchoolingRoot: AI-Powered Schooling Ecosystem for India',
    description:
      'SchoolingRoot is an AI-powered schooling ecosystem: one record for a school’s office and teachers, and TopperRoot, an AI tutor for children and parents at home.',
    absoluteTitle: true,
  },
  topperRoot: {
    path: '/topperroot',
    title: 'TopperRoot: AI Tutor in Hindi and English for Your Child',
    description:
      'TopperRoot is an AI tutor and study app for children: homework explained in English, Hindi or Hinglish, chapters for most classes, and a parent area with a PIN.',
    absoluteTitle: true,
  },
  feeRecovery: {
    path: '/features/whatsapp-fee-recovery-upi',
    title: 'WhatsApp Fee Reminders with UPI for Schools',
    description:
      'Three private fee reminders for each family, with a UPI link that pays the school’s own bank account. See how it works, what runs today and what it does not do.',
  },
  dailyPulse: {
    path: '/features/daily-learning-pulse-hinglish',
    title: 'Daily Learning Pulse in Hinglish on WhatsApp',
    description:
      'See how the Daily Learning Pulse sends a short Hinglish WhatsApp update to parents every school day, including honest delayed, partial, or not-taught flags.',
  },
  certificates: {
    path: '/features/digital-tc-character-bonafide-pipeline',
    title: 'Digital TC & Character Certificate Pipeline',
    description:
      'Track transfer certificate, character, and bonafide requests through a clear five-stage pipeline, from application to signed WhatsApp delivery, for schools.',
  },
  aiAssistants: {
    path: '/features/connect-ai-assistant',
    title: `Connect ${ASSISTANT_NAMES.claude} or ${ASSISTANT_NAMES.openai} to Your School`,
    description: `Principals ask ${ASSISTANT_NAMES.claude} or ${ASSISTANT_NAMES.openai} about attendance, fees and children who need help. No child’s name leaves the school, and every change waits for approval.`,
  },
  teacherImpact: {
    path: '/features/teacher-impact-card-principal-only',
    title: 'Teacher Impact Card: Principal-and-Self View',
    description:
      'Why public teacher leaderboards backfire, and the private Teacher Impact Card we are building instead: seen only by the teacher and the principal, never ranked.',
  },
  weeklyBrief: {
    path: '/features/parent-weekly-confidence-brief',
    title: 'Weekly Confidence Brief for Parents',
    description:
      'We are building a weekly WhatsApp brief: three dinner-table questions for parents, based on what their child learned that week, in plain Hinglish, no jargon.',
  },
  form6: {
    path: '/features/haryana-form-6-fee-advisory',
    // Source: https://exam.buddy4study.com/haryana-government-sets-mandatory-cap-on-school-fee-hike -- same figure cited inline on the page itself, src/app/features/haryana-form-6-fee-advisory/page.tsx.
    title: 'Haryana Form 6 Fee Advisory (CPI + 5% Cap)',
    description:
      'Haryana caps private school fee hikes near CPI plus 5% and requires an annual Form 6 filing. See the rule, the filing requirement, and an advisory-only check.',
  },
  dataOwnership: {
    path: '/security/data-ownership',
    title: 'Data Ownership & Security',
    description:
      'How SchoolingRoot handles school data: consent gating, WhatsApp privacy, data residency, and export rights, explained plainly for a principal, not a lawyer.',
  },
  privacy: {
    path: '/privacy',
    title: 'Privacy Policy',
    description:
      'SchoolingRoot’s privacy policy: what data this website collects today, what a future school deployment will process, and your rights under India’s DPDP Act.',
  },
  terms: {
    path: '/terms',
    title: 'Terms of Use',
    description:
      'Terms of use for the SchoolingRoot website and demos, covering acceptable use, intellectual property, limitation of liability, and governing law in India.',
  },
  pricing: {
    path: '/pricing',
    title: 'Pricing',
    description:
      'SchoolingRoot pricing per student: Free tools, then Starter, Growth and Compass plans, monthly or yearly with two months free, compared module by module here.',
  },
  blog: {
    path: '/blog',
    title: 'Guides for Indian schools',
    description:
      'Short, sourced guides for Indian schools and parents: fees, admissions, certificates, CBSE attendance and registration, UDISE+, AI for teachers and learning.',
  },
  registerSchool: {
    path: '/register-school',
    title: 'Register Your School',
    description:
      'Register your school on SchoolingRoot: tell us about it, confirm the principal’s email with a code; our team reviews it and invites the principal to sign in.',
  },
  bookDemo: {
    path: '/book-demo',
    title: 'Book a Free Demo',
    description:
      'Book a free SchoolingRoot demo: your name, WhatsApp number and school are all we need. A person calls you back, and you can start with just a few classes.',
  },
  products: {
    path: '/products',
    title: 'Products',
    description:
      'Everything SchoolingRoot covers for every school: School Management, AI Insights, Parent Engagement, Fees, Attendance, Academics, Communication, Reports.',
  },
  solutions: {
    path: '/solutions',
    title: 'Solutions',
    description:
      'SchoolingRoot by role and school type: Principal, School Admin, Teacher, Finance, Admissions, Multi-school groups, CBSE schools, budget private schools.',
  },
  resources: {
    path: '/resources',
    title: 'Resources',
    description:
      'Guides, FAQs, architecture notes, and compliance resources for school leaders evaluating SchoolingRoot across school operations, teaching, and families.',
  },
  about: {
    path: '/about',
    title: 'About',
    description: `${productName} is a truly AI-powered schooling ecosystem: one school record, ${teacherAppName} for teachers, ${studentAppName} with ${focusAppName} for students and parents.`,
  },
  contact: {
    path: '/contact',
    title: 'Contact',
    description: `Talk to ${productName} about your school’s records and fees, ${teacherAppName}, ${studentAppName} with ${focusAppName}, and updates for parents on WhatsApp, or book a live demo.`,
  },
  features: {
    path: '/features',
    title: 'Features',
    description:
      'SchoolingRoot features for schools: the Daily Learning Pulse, fee reminders with a UPI link, Personal Best, certificates from the record, an AI link and more.',
  },
  freeTools: {
    path: '/free-tools',
    title: 'Free Tools for Schools',
    description:
      'Free school tools: fee and attendance planners, bulk TC and certificate maker, APAAR data check, RTE claim sheet, admission and fee trackers and remarks.',
  },
  productTour: {
    path: '/product-tour',
    title: 'Product Tour',
    description:
      'Explore SchoolingRoot hands-on: every principal dashboard module, the teacher staff app and the parent WhatsApp menu, and see which modules are live today.',
  },
  brochure: {
    path: '/brochure',
    title: 'Brochure',
    description:
      'The SchoolingRoot brochure: what the connected school platform does for principals, teachers, parents and finance, in one printable page you can save as a PDF.',
  },
  support: {
    path: '/support',
    title: 'Support',
    description:
      'SchoolingRoot support: reach a real person by email or WhatsApp, see how onboarding works, and find answers for schools already on a pilot or on a full rollout.',
  },
  schoolInstall: {
    path: '/school-app',
    title: 'Install the School App',
    description:
      'Install SchoolingRoot, the school app, on your phone: the principal’s dashboard, every module and the Ask assistant, on your home screen like any other app.',
  },
  teacherInstall: {
    path: '/teacher-app',
    title: 'Install TeacherRoot',
    description:
      'Install TeacherRoot on your phone from this page: your day, attendance and classes open from your home screen after you sign in with your own school login once.',
  },
  familyInstall: {
    path: '/family/install',
    title: 'Install TopperRoot',
    description:
      'Install TopperRoot on your phone from this page: an AI tutor, study chapters and practice for your child, and a parent area, on your home screen.',
  },
  compareSchoolDay: {
    path: '/compare/school-day',
    title: 'A school day vs. SchoolingRoot',
    description:
      'Compare how an Indian school handles attendance, homework, marks, report cards, fees and parent updates on paper and chat groups versus SchoolingRoot.',
  },
  hiSchoolManagement: {
    path: '/hi/school-management-software',
    title: 'स्कूल मैनेजमेंट सॉफ्टवेयर',
    description:
      'भारतीय स्कूलों के लिए स्कूल मैनेजमेंट सॉफ्टवेयर: हाज़िरी, होमवर्क, फीस, UPI, परीक्षा, रिपोर्ट कार्ड, अभिभावकों से बात, एक रिकॉर्ड पर। पहला महीना मुफ़्त।',
    language: 'hi',
  },
  hiSchoolFees: {
    path: '/hi/school-fee-software',
    title: 'स्कूल फीस सॉफ्टवेयर',
    description:
      'स्कूल फीस सॉफ्टवेयर: फीस ढांचे से बकाया, छूट और RTE, समय पर रिमाइंडर, UPI से सीधे स्कूल के अपने बैंक खाते में भुगतान, और बैंक से मिलान के बाद ही रसीद।',
    language: 'hi',
  },
} satisfies Record<string, PageMetaInput>;

export function absoluteUrl(path: string): string {
  return path === '/' ? siteUrl : `${siteUrl}${path}`;
}

export function buildMetadata(
  input: PageMetaInput & {
    type?: 'website' | 'article';
    publishedTime?: string;
    modifiedTime?: string;
    // The same page in the other language (a Hindi guide and its English one name each other).
    counterpart?: { path: string; language: 'en' | 'hi' };
  }
): Metadata {
  const { path, title, description, absoluteTitle = false, type = 'website', publishedTime, modifiedTime, language, counterpart } = input;
  const url = absoluteUrl(path);
  const locale = language === 'hi' ? 'hi_IN' : ogLocale;
  const pageLanguage = language === 'hi' ? 'hi-IN' : siteLanguage;
  const shared = { title, description, url, siteName: productName, locale };
  // The page's own card (C471): /og plus the page's path, drawn at build by src/app/og/[[...path]]/route.tsx.
  const ogImage = { url: path === '/' ? '/og' : `/og${path}`, ...ogImageSize, alt: `${productName}: ${title}` };

  // Every page gets the full openGraph/twitter objects: Next.js replaces
  // (not merges) these per segment, so partial objects would silently
  // drop siteName and locale inherited from the root layout.
  //
  // Article pages (blog posts) never set `images` here at all — even
  // `images: undefined` makes Next.js treat the key as an explicit
  // override and skip its automatic per-segment opengraph-image.tsx
  // file resolution, which is how each blog post gets its own card.
  // Every other page names its own card under /og.
  const openGraph =
    type === 'article'
      ? { ...shared, type: 'article' as const, publishedTime, ...(modifiedTime ? { modifiedTime } : {}) }
      : {
          ...shared,
          type: 'website' as const,
          images: [ogImage],
        };

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical: url,
      languages: {
        [pageLanguage]: url,
        ...(counterpart ? { [counterpart.language === 'hi' ? 'hi-IN' : siteLanguage]: absoluteUrl(counterpart.path) } : {}),
      },
    },
    openGraph,
    twitter: { card: 'summary_large_image' },
  };
}

type JsonLd = Record<string, unknown>;

// Escapes "<" so structured data can never terminate its <script> tag.
export function serializeJsonLd(data: JsonLd): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

const organizationRef = { '@type': 'Organization', name: productName, url: siteUrl };
const companyRef = { '@type': 'Organization', name: companyName, url: companyUrl };

export function organizationJsonLd(): JsonLd {
  return {
    '@context': 'https://schema.org',
    ...organizationRef,
    alternateName: brandByline,
    logo: absoluteUrl('/icons/512'),
    email: contactEmail,
    address: { '@type': 'PostalAddress', ...serviceRegion },
    areaServed: serviceRegion.addressCountry,
    parentOrganization: companyRef,
    // Verified, owned profile URLs only; add others only after creation & verification.
    sameAs: [...productSocialUrls],
  };
}

export function netcyberaiOrganizationJsonLd(): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: companyName,
    url: companyUrl,
    slogan: companyTagline,
    description: `${companyName} builds AI products, custom solutions and automation for businesses, schools and institutions. You pay after it works.`,
    logo: new URL('/brand/netcyberai-mark.svg', companyUrl).toString(),
    email: companyContactEmail,
    address: { '@type': 'PostalAddress', ...serviceRegion },
    areaServed: serviceRegion.addressCountry,
    knowsAbout: [
      'AI products',
      'Business automation',
      'Network consulting',
      'Cybersecurity',
      'IT staffing',
      'Educational technology',
    ],
    brand: { '@type': 'Brand', name: productName, url: siteUrl },
    subOrganization: organizationRef,
    // Verified, owned profile URLs only; add others only after creation & verification.
    sameAs: [...companySocialUrls],
  };
}

export function websiteJsonLd(): JsonLd {
  // Deliberately no `potentialAction: SearchAction` — that property,
  // not the WebSite type alone, is what grants sitelinks search box
  // eligibility, and it requires a real search results endpoint to
  // point at. This site has no working site search, so adding one
  // would be a fabricated capability, not an optimisation.
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: productName,
    url: siteUrl,
    inLanguage: siteLanguage,
  };
}

export function breadcrumbListJsonLd(page: { path: string; title: string }): JsonLd {
  const sectionLabel: Record<string, string> = {
    features: 'Features',
    blog: 'Blog',
    security: 'Security',
    products: 'Products',
    solutions: 'Solutions',
    resources: 'Resources',
    compare: 'Compare',
    'free-tools': 'Free tools',
  };
  const segments = page.path.split('/').filter(Boolean);
  const items = [{ name: 'Home', path: '/' }];
  let acc = '';
  segments.forEach((seg, i) => {
    acc += `/${seg}`;
    const isLast = i === segments.length - 1;
    items.push({ name: isLast ? page.title : (sectionLabel[seg] ?? seg), path: acc });
  });
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export type AppKey = 'school' | 'teacher' | 'family' | 'focus';

const APP_SPECS: Record<AppKey, { name: string; path: string; operatingSystem: string; description: () => string }> = {
  school: {
    name: productName,
    path: '/school-app',
    operatingSystem: 'Web',
    description: () => pageMeta.schoolInstall.description,
  },
  teacher: {
    name: teacherAppName,
    path: '/teacher-app',
    operatingSystem: 'Web',
    description: () => pageMeta.teacherInstall.description,
  },
  family: {
    name: studentAppName,
    path: '/topperroot',
    operatingSystem: 'Web, Android',
    description: () => pageMeta.topperRoot.description,
  },
  focus: {
    name: focusAppName,
    path: '/products/focus-lock',
    operatingSystem: 'Android',
    description: () => products.find((p) => p.slug === 'focus-lock')?.description ?? siteDescription,
  },
};

export function appJsonLd(app: AppKey): JsonLd {
  const spec = APP_SPECS[app];
  const related = (Object.keys(APP_SPECS) as AppKey[])
    .filter((k) => k !== app)
    .map((k) => ({
      '@type': 'SoftwareApplication',
      name: APP_SPECS[k].name,
      url: absoluteUrl(APP_SPECS[k].path),
    }));
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: spec.name,
    description: spec.description(),
    applicationCategory: 'EducationalApplication',
    operatingSystem: spec.operatingSystem,
    url: absoluteUrl(spec.path),
    publisher: organizationRef,
    creator: companyRef,
    isPartOf: { '@type': 'SoftwareApplication', name: productName, url: siteUrl },
    isRelatedTo: related,
  };
}

export interface VideoJsonLdInput {
  youtubeId: string;
  name: string;
  description: string;
  uploadDate: string;
  duration: string;
}

// Ready for when public product videos exist. Keep unused until a verified URL is provided: [GAP: first YouTube video URL].
export function videoJsonLd(input: VideoJsonLdInput): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: input.name,
    description: input.description,
    thumbnailUrl: `https://i.ytimg.com/vi/${input.youtubeId}/hqdefault.jpg`,
    uploadDate: input.uploadDate,
    duration: input.duration,
    embedUrl: `https://www.youtube-nocookie.com/embed/${input.youtubeId}`,
    publisher: organizationRef,
  };
}

// Single source for pricing-tier copy in structured data. Prices are read
// from src/content/pricing.ts (rupees per enrolled student per month), so
// the visible cards and this data can never drift apart.
export const pricingTiers = [
  {
    name: 'Free',
    description: 'Free browser tools for any school: student import checker, attendance calculator, certificate studio, and fee reminder and parent update builders.',
  },
  {
    name: 'Starter',
    description: 'Student records, attendance, homework, fees with UPI collection to the school’s own account, receipts, exams, report cards, reports, notices and the Daily Learning Pulse.',
  },
  {
    name: 'Growth',
    description: 'Starter, plus the principal dashboard, staff leave with automatic cover, admissions, certificates, meetings, events and complaints.',
  },
  {
    name: 'Compass',
    description: 'Growth, plus Early Warning, the School Health Auditor, Personal Best recognition and learning insights.',
  },
] satisfies { name: string; description: string }[];

export function softwareApplicationJsonLd(): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: productName,
    description: siteDescription,
    applicationCategory: 'EducationalApplication',
    // [GAP: Play Store URL for TopperRoot] — SchoolingRoot itself runs on the web; add MobileApplication once TopperRoot's Play Store URL exists.
    operatingSystem: 'Web',
    url: siteUrl,
    publisher: organizationRef,
    creator: companyRef,
    offers: pricingTiers.map((tier) => {
      const monthly = plans.find((p) => p.name === tier.name)?.price?.monthly;
      return {
        '@type': 'Offer',
        name: tier.name,
        description: tier.description,
        ...(monthly === undefined
          ? { price: '0', priceCurrency: 'INR' }
          : {
              priceCurrency: 'INR',
              priceSpecification: { '@type': 'UnitPriceSpecification', price: String(monthly), priceCurrency: 'INR', unitText: 'per student per month' },
            }),
      };
    }),
  };
}

export interface HowToStepInput {
  name: string;
  text: string;
}

export function howToJsonLd(input: { name: string; description: string; steps: HowToStepInput[] }): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: input.name,
    description: input.description,
    step: input.steps.map((s, i) => ({
      '@type': 'HowToStep',
      position: i + 1,
      name: s.name,
      text: s.text,
    })),
  };
}

export function faqPageJsonLd(items: { question: string; answer: string }[], language?: 'hi'): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: language === 'hi' ? 'hi-IN' : siteLanguage,
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  };
}

// The real-world things a page names (C471), each tied to its Wikipedia article and Wikidata item, so a search
// engine or an answer engine reads "UPI" or "Form 6" as the entity it is, not as a string. Only entities with an
// article that exists (checked when added); a page lists the ones its own text names.
const ENTITIES: readonly { name: string; match: RegExp; wikipedia: string; wikidata: string }[] = [
  { name: 'WhatsApp', match: /\bWhatsApp\b/, wikipedia: 'WhatsApp', wikidata: 'Q1049511' },
  { name: 'Unified Payments Interface', match: /\bUPI\b/, wikipedia: 'Unified_Payments_Interface', wikidata: 'Q24949969' },
  { name: 'Central Board of Secondary Education', match: /\bCBSE\b/, wikipedia: 'Central_Board_of_Secondary_Education', wikidata: 'Q3347350' },
  { name: 'Council for the Indian School Certificate Examinations', match: /\b(ICSE|CISCE)\b/, wikipedia: 'Council_for_the_Indian_School_Certificate_Examinations', wikidata: 'Q5176336' },
  { name: 'Unified District Information System for Education', match: /\bUDISE\b/, wikipedia: 'Unified_District_Information_System_for_Education', wikidata: 'Q18355614' },
  { name: 'Digital Personal Data Protection Act, 2023', match: /\bDPDP\b/, wikipedia: 'Digital_Personal_Data_Protection_Act,_2023', wikidata: 'Q121754994' },
  { name: 'Haryana', match: /\bHaryana\b/, wikipedia: 'Haryana', wikidata: 'Q1174' },
  { name: 'Goods and Services Tax (India)', match: /\bGST\b/, wikipedia: 'Goods_and_Services_Tax_(India)', wikidata: 'Q27679782' },
  { name: 'Consumer price index', match: /\bCPI\b|consumer price index/i, wikipedia: 'Consumer_price_index', wikidata: 'Q180687' },
  { name: 'Right of Children to Free and Compulsory Education Act, 2009', match: /\bRTE\b|Right to Education/, wikipedia: 'Right_of_Children_to_Free_and_Compulsory_Education_Act,_2009', wikidata: 'Q3180893' },
  { name: 'National Education Policy 2020', match: /\bNEP\b|National Education Policy/, wikipedia: 'National_Education_Policy_2020', wikidata: 'Q97888031' },
  { name: 'Board examination', match: /\bboard exams?\b/i, wikipedia: 'Board_examination', wikidata: 'Q4931292' },
];

export function entityMentions(text: string): JsonLd[] {
  return ENTITIES.filter((e) => e.match.test(text)).map((e) => ({
    '@type': 'Thing',
    name: e.name,
    sameAs: [`https://en.wikipedia.org/wiki/${e.wikipedia}`, `https://www.wikidata.org/wiki/${e.wikidata}`],
  }));
}

const DATES: Readonly<Record<string, string>> = pageDates;

// A blog post (the BlogPosting type is an Article). Its dates are the post's own: published, and the day it was really
// updated when it says one; a post of the first format falls back to the day its file changed.
export function blogPostingJsonLd(article: {
  path: string;
  title: string;
  description: string;
  publishedOn: string;
  modifiedOn?: string;
  language: 'en' | 'hi';
  section: string;
  keyword?: string;
  author: { kind: 'team' | 'person'; name: string; role: string; url?: string };
  // The pages it cites, as the Sources list shows them.
  sources: { label: string; url: string; publisher?: string }[];
  translation?: string;
  words: number;
  // The article's words, for the entities it names.
  text: string;
}): JsonLd {
  const url = absoluteUrl(article.path);
  const mentions = entityMentions(article.text);
  const { author } = article;
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: article.title,
    description: article.description,
    datePublished: article.publishedOn,
    dateModified: article.modifiedOn ?? [DATES[article.path], article.publishedOn].filter(Boolean).sort().pop(),
    inLanguage: article.language === 'hi' ? 'hi-IN' : siteLanguage,
    mainEntityOfPage: url,
    url,
    image: absoluteUrl(`${article.path}/opengraph-image`),
    articleSection: article.section,
    wordCount: article.words,
    ...(article.keyword ? { keywords: article.keyword } : {}),
    author:
      author.kind === 'person'
        ? { '@type': 'Person', name: author.name, jobTitle: author.role, ...(author.url ? { url: author.url } : {}), worksFor: organizationRef }
        : { '@type': 'Organization', name: author.name, url: siteUrl, parentOrganization: organizationRef },
    publisher: { ...organizationRef, logo: { '@type': 'ImageObject', url: absoluteUrl('/icons/512') } },
    isPartOf: { '@type': 'Blog', name: `${productName} blog`, url: absoluteUrl('/blog') },
    ...(article.sources.length
      ? { citation: article.sources.map((s) => ({ '@type': 'CreativeWork', name: s.label, url: s.url, ...(s.publisher ? { publisher: { '@type': 'Organization', name: s.publisher } } : {}) })) }
      : {}),
    ...(article.translation ? { workTranslation: { '@type': 'BlogPosting', url: absoluteUrl(article.translation) } } : {}),
    ...(mentions.length ? { mentions } : {}),
  };
}
