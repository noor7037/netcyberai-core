// Which rows of a long Control list are shown first and which wait in a closed part (C692). Nothing is left out: every
// row is in exactly one of them.

// System Settings, "Change here": the on and off switches are shown; the numbers are closed by what they limit.
export const SETTING_GROUPS = ['switches', 'ai', 'family', 'other'] as const;
export type SettingGroup = (typeof SETTING_GROUPS)[number];
export function settingGroup(row: { key: string; edit: { kind: 'switch' | 'number' } | null }): SettingGroup {
  if (row.edit?.kind === 'switch') return 'switches';
  if (row.key.startsWith('ai.') || row.key.startsWith('control.alert.')) return 'ai';
  return row.key.startsWith('family.') ? 'family' : 'other';
}

// Integrations: a service with no key, or not started, waits closed. One whose test failed is always shown.
export const notSetUp = (r: { state: string; testOk: boolean | null; testedAt: string | null }): boolean =>
  (r.state === 'not_set' || r.state === 'not_started') && !(r.testedAt !== null && r.testOk === false);
