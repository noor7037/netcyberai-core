// Assistant activity (C622): what the school's connected assistants looked up, read back from mcp_calls. A row is
// the tool, the areas of the school it touched, how many rows went out and whether it was refused. Never the
// question or the answer: mcp_calls does not hold them (docs/45 §5).

import { CATALOG } from '@/lib/agent/catalog.generated';
import { AREA_IDS, type AreaId } from './activity-words';
export { AREA_IDS, TOOL_WORD, toolWord, type AreaId } from './activity-words';

// Catalogue modules that are not a school-app module of their own, and the module a principal knows them by.
const ALIAS: Record<string, AreaId> = {
  syllabus: 'academics',
  'today-class': 'academics',
  subjects: 'setup',
  classes: 'setup',
  school: 'setup',
  settings: 'setup',
  'custom-fields': 'setup',
  views: 'setup',
  guardians: 'parents',
  families: 'parents',
  followups: 'students', // the "needs help" queue (D6)
  search: 'students',
  'qr-tokens': 'documents',
  tickets: 'raise-ticket',
  'pulse-drafts': 'pulse',
};
const MODULE_OF = new Map(CATALOG.map((e) => [e.id, e.module]));
const AREAS = new Set<string>(AREA_IDS);

// "GET fees/overdue" (a read) or "POST fees/…" (a draft step) → the area, or null when nothing fits.
export function areaOf(route: string): AreaId | null {
  const module = MODULE_OF.get(route) ?? route.replace(/^[A-Z]+\s+/, '').replace(/^\/?(api\/)?/, '').split('/')[0];
  if (AREAS.has(module)) return module as AreaId;
  return ALIAS[module] ?? null;
}

// The areas of one call, each once, in the order first touched; at most four.
export function callAreas(routes: readonly string[]): AreaId[] {
  const out: AreaId[] = [];
  for (const r of routes) {
    const a = areaOf(r);
    if (a && !out.includes(a)) out.push(a);
  }
  return out.slice(0, 4);
}

export type ActivityRow = { at: string; userId: string; clientName: string; tool: string; areas: AreaId[]; rows: number; outcome: 'ok' | 'refused' | 'failed' };
