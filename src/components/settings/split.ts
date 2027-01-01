import type { SettingDefinition } from '@/lib/contracts/settings';

// Which of a module's settings are on the screen and which sit under "More settings" (C690). The everyday ones come
// first; one the school has changed from the default is never folded away.
export function splitSettings<F extends { def: SettingDefinition; isDefault: boolean }>(fields: readonly F[]): { shown: F[]; more: F[] } {
  const everyday = fields.filter((f) => f.def.everyday);
  const changed = fields.filter((f) => !f.def.everyday && !f.isDefault);
  return { shown: [...everyday, ...changed], more: fields.filter((f) => !f.def.everyday && f.isDefault) };
}
