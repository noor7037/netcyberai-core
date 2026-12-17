// The product is SchoolingRoot; the company that makes and operates it stays NetCyberAI (C600).
export const productName = 'SchoolingRoot';
export const companyName = 'NetCyberAI';
export const brandByline = 'SchoolingRoot by NetCyberAI';
// The founder's tagline (C600): the descriptor line and the slogan line, shown together under the logo.
export const brandTagline = 'A Truly AI-Powered Schooling Ecosystem';
export const brandSlogan = 'Smarter Schooling. Brighter Futures.';
// The three apps, one name each (C600): the school's own app, the teachers' app, and the app students and parents
// install themselves (also standalone, with no school).
export const teacherAppName = 'TeacherRoot';
export const studentAppName = 'TopperRoot';
// NetCyberAI's second product (C603): the Android app that keeps a child's distracting apps locked until the day's
// learning in TopperRoot is done.
export const focusAppName = 'Focus Lock';
export const focusTagline = 'Learn First. Unlock Next.';
// The company's own line under its logo (C603).
export const companyTagline = 'Intelligence. Engineered.';
export const contactEmail = 'contact@schoolingroot.com';
export const adminEmail = 'admin@schoolingroot.com';
export const noReplyEmail = 'noreply@schoolingroot.com';
export const companyContactEmail = 'contact@netcyberai.com';
export const companyAddress = 'Gurugram / Palwal, Haryana, India';

// Public pages (canonical tags, sitemap, OG, robots, llms.txt, JSON-LD) name the public home (C600). Both hosts serve
// the same deployment.
export const siteUrl = 'https://www.schoolingroot.com';
// Every link that must keep working for people already signed up (sign-in, invites, email and WhatsApp links, jobs,
// push, QR, Android) stays on the app host until the cutover (C600).
export const appUrl = 'https://www.netcyberai.com';
// The company's own site (C602): netcyberai.com's front page is NetCyberAI's page; SchoolingRoot links back to it.
export const companyUrl = 'https://www.netcyberai.com/company';
// Verified owned social channels (never add uncreated or unverified URLs here).
export const companyYoutubeUrl = 'https://www.youtube.com/@netcyberai';
export const companySocialChannels = [
  { label: 'YouTube', handle: '@netcyberai', url: companyYoutubeUrl },
  { label: 'X', handle: '@NetCyberAI', url: 'https://x.com/NetCyberAI' },
  { label: 'LinkedIn', handle: 'NetCyberAI', url: 'https://www.linkedin.com/company/netcyberai/' },
  { label: 'Facebook', handle: 'NetCyber AI', url: 'https://www.facebook.com/profile.php?id=61597917831254' },
  { label: 'Reddit', handle: 'r/NetCyberAI', url: 'https://www.reddit.com/r/NetCyberAI/' },
] as const;
export const companySocialUrls = companySocialChannels.map((c) => c.url);

export const productSocialChannels = [
  { label: 'YouTube', handle: '@schoolingroot', url: 'https://www.youtube.com/@schoolingroot' },
  { label: 'LinkedIn', handle: 'SchoolingRoot', url: 'https://www.linkedin.com/company/schoolingroot/' },
  { label: 'Facebook', handle: 'SchoolingRoot', url: 'https://www.facebook.com/profile.php?id=61597426782662' },
  { label: 'Reddit', handle: 'r/SchoolingRoot', url: 'https://www.reddit.com/r/SchoolingRoot/' },
] as const;
export const productSocialUrls = productSocialChannels.map((c) => c.url);
export const siteLanguage = 'en-IN';
export const ogLocale = 'en_IN';
export const siteTagline = 'One connected system for schools, teachers, students and parents';
export const siteDescription =
  'SchoolingRoot is a truly AI-powered schooling ecosystem: one record for the school, WhatsApp updates for parents and an AI tutor for every child.';
export const serviceRegion = { addressRegion: 'Haryana', addressCountry: 'IN' } as const;

// Dev fallback is fine. Production without this set is a silent
// failure — every demo CTA routes to a placeholder number, and the
// only symptom is inquiries going nowhere (Constitution §9 bans this
// class of silent failure).
if (process.env.NODE_ENV === 'production' && !process.env.NEXT_PUBLIC_WHATSAPP_NUMBER) {
  throw new Error(
    'NEXT_PUBLIC_WHATSAPP_NUMBER is required in production. ' +
      'Set it in Vercel environment variables before deploying.'
  );
}

export const whatsappNumber =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '919817707037';

// "+91 98177 07037" for display; the raw number stays in whatsappNumber.
export function displayPhone(n: string = whatsappNumber): string {
  const d = n.replace(/\D/g, '');
  return d.length === 12 && d.startsWith('91') ? `+91 ${d.slice(2, 7)} ${d.slice(7)}` : `+${d}`;
}

export function whatsappLink(message?: string): string {
  const base = `https://wa.me/${whatsappNumber}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
