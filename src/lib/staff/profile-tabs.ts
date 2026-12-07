// A member of staff's page, in five tabs (C578): Profile, Presence, Leave, Classes and subjects, ID card. The header's
// Documents and Biodata buttons open two more views of the same page (?tab=documents | biodata). The nine tab names of
// C238 still open the right place, so a saved link or a dashboard drill-down keeps working.
export const PROFILE_TABS = ['profile', 'presence', 'leave', 'classes', 'id-card'] as const;
export const PROFILE_VIEWS = [...PROFILE_TABS, 'documents', 'biodata'] as const;
export type ProfileView = (typeof PROFILE_VIEWS)[number];

const LEGACY: Record<string, ProfileView> = { overview: 'profile', contact: 'profile', employment: 'profile', qualifications: 'profile', attendance: 'presence', teaching: 'classes' };

export function profileViewOf(raw: string | undefined): ProfileView {
  if (!raw) return 'profile';
  if ((PROFILE_VIEWS as readonly string[]).includes(raw)) return raw as ProfileView;
  return LEGACY[raw] ?? 'profile';
}
