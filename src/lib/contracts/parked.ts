import type { SchoolEntitlements } from './entitlements';
import { PARKED_MODULES, type ModuleId } from './modules';

// Its own file: the apps' first screens read entitlements.ts, and the whole module list must not come with it.
// A parked module (C690) is left out of a school's menu and lists unless the founder switched it on by hand for that
// school. A plan, a free month or a complimentary term does not bring it back.
export function isParkedFor(entitlements: SchoolEntitlements, moduleId: ModuleId): boolean {
  if (!PARKED_MODULES.includes(moduleId)) return false;
  const own = entitlements.modules[moduleId];
  return !(own?.enabled === true && own.source === 'founder_override');
}
