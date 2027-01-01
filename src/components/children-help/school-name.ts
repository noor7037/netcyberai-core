import { CHILD_HELP_MODULES, type ModuleId } from '@/lib/contracts/modules';

// The message key a school's own screens name a module by: the four behind "Children who need help" (C690) are called
// what their tabs say. Its own small file, so that only the pages which use it have to carry the `c690.` words.
export const schoolNameKey = (id: ModuleId): string => (CHILD_HELP_MODULES.includes(id) ? `c690.tab.${id}` : `module.${id}`);
