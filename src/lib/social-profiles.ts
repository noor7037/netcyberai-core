// Verified owned social profiles (never add uncreated or unverified URLs here).
// Kept separate from site-config.ts so the Family app bundle stays under its JS budget.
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
