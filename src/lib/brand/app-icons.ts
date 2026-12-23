// Which artwork each app's home-screen icon comes from (C600). The icon route draws them; tests check the names.

export const APPS = {
  school: { file: 'schoolingroot-icon.svg', fill: '#0F1D3A' },
  teacher: { file: 'teacherroot-icon.svg', fill: '#0B544D' },
  topper: { file: 'topperroot-icon.svg', fill: '#3B0FB0' },
} as const;
export type App = keyof typeof APPS;

export const ICON_SIZES = { '192': { px: 192, mask: false }, '512': { px: 512, mask: false }, maskable: { px: 512, mask: true } } as const;
export type Size = keyof typeof ICON_SIZES;

export function iconParams(): { size: string }[] {
  const out: { size: string }[] = [];
  for (const app of Object.keys(APPS) as App[]) {
    for (const size of Object.keys(ICON_SIZES)) out.push({ size: app === 'school' ? size : `${app}-${size}` });
  }
  return out;
}

export function parseIcon(param: string): { app: App; size: Size } | null {
  const dash = param.indexOf('-');
  const app = (dash === -1 ? 'school' : param.slice(0, dash)) as App;
  const size = (dash === -1 ? param : param.slice(dash + 1)) as Size;
  if (!(app in APPS) || !(size in ICON_SIZES) || (dash !== -1 && app === 'school')) return null;
  return { app, size };
}

// The tile's own rounded square and rim are its first two <rect> elements; a maskable icon draws without them.
export function withoutTile(svg: string): string {
  return svg.replace(/<rect[^>]*rx="124"[^>]*\/>\s*/g, '');
}

// The school app is one installed app (id /school-app, scope /app). A teacher's phone shows it as TeacherRoot, everyone
// else's as SchoolingRoot (C600): the same app described twice, so the two never fight over /app links.
export function schoolManifestFor(role: string | null | undefined): '/teacher.webmanifest' | '/school.webmanifest' {
  return role === 'teacher' ? '/teacher.webmanifest' : '/school.webmanifest';
}
