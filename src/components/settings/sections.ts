import { isModuleEnabled, type SchoolEntitlements } from '@/lib/contracts/entitlements';
import { isParkedFor } from '@/lib/contracts/parked';
import { MODULE_REGISTRY, type ModuleId } from '@/lib/contracts/modules';
import type { MessageKey } from '@/lib/i18n';

// The six sections of the school's Settings (C578): the home is six cards, each opening one tab (?tab=). Plain
// TypeScript, so both the server page and the client search may read it.
export const SECTION_IDS = ['school', 'modules', 'calendar', 'payments', 'whatsapp', 'rules'] as const;
export type SectionId = (typeof SECTION_IDS)[number];
export const isSectionId = (v: unknown): v is SectionId => typeof v === 'string' && (SECTION_IDS as readonly string[]).includes(v);
export const sectionHref = (id: SectionId, module?: string) => `/app/settings?tab=${id}${module ? `&module=${module}` : ''}`;
export const sectionName = (id: SectionId) => `sethome.s.${id}` as MessageKey;
export const sectionAbout = (id: SectionId) => `sethome.s.${id}.d` as MessageKey;

export type SectionState = 'ok' | 'attn' | 'off';
export type Detail = { key: MessageKey; params?: Record<string, string | number> };
export type SectionStatus = { id: SectionId; state: SectionState; detail: Detail; gap?: MessageKey };

// What the page knows. `null` is "could not be read": the card then says nothing about it and no gap is listed.
export type HomeInput = {
  canManage: boolean;
  logoVersion: string | null | undefined; // undefined: the school profile is not loaded for this person
  entitlements: SchoolEntitlements | null;
  ruleModules: ModuleId[];
  hasSetupModule: boolean;
  showPayments: boolean;
  holidays: number | null;
  paymentWays: number | null; // ways of taking fees switched on beyond the counter
  whatsapp: 'none' | 'pending' | 'active' | 'trouble' | null;
};

// Which sections this person has at all (a section with nothing in it is not shown, as before).
export function availableSections(i: HomeInput): SectionId[] {
  const has: Record<SectionId, boolean> = { school: i.canManage && i.logoVersion !== undefined, modules: i.entitlements !== null, calendar: i.hasSetupModule, payments: i.showPayments, whatsapp: true, rules: i.ruleModules.length > 0 };
  return SECTION_IDS.filter((id) => has[id]);
}

export function sectionStatuses(i: HomeInput): SectionStatus[] {
  return availableSections(i).map((id): SectionStatus => {
    switch (id) {
      case 'school':
        return i.logoVersion ? { id, state: 'ok', detail: { key: 'sethome.d.school.ok' } } : { id, state: 'attn', detail: { key: 'sethome.d.school.nologo' }, gap: 'sethome.gap.logo' };
      case 'modules': {
        const e = i.entitlements as SchoolEntitlements;
        if (e.accessMode === 'suspended') return { id, state: 'off', detail: { key: 'sethome.d.modules.paused' }, gap: 'sethome.gap.paused' };
        const listed = MODULE_REGISTRY.filter((m) => !isParkedFor(e, m.id));
        const on = listed.filter((m) => isModuleEnabled(e, m.id)).length;
        return { id, state: 'ok', detail: { key: 'sethome.d.modules.on', params: { on, all: listed.length } } };
      }
      case 'calendar':
        if (i.holidays === null) return { id, state: 'ok', detail: { key: 'sethome.d.calendar.unknown' } };
        return i.holidays > 0 ? { id, state: 'ok', detail: { key: 'sethome.d.calendar.some', params: { count: i.holidays } } } : { id, state: 'attn', detail: { key: 'sethome.d.calendar.none' }, gap: 'sethome.gap.holidays' };
      case 'payments':
        if (i.paymentWays === null) return { id, state: 'ok', detail: { key: 'sethome.d.payments.unknown' } };
        return i.paymentWays > 0 ? { id, state: 'ok', detail: { key: 'sethome.d.payments.some', params: { count: i.paymentWays } } } : { id, state: 'attn', detail: { key: 'sethome.d.payments.none' }, gap: 'sethome.gap.payments' };
      case 'whatsapp':
        if (i.whatsapp === 'active') return { id, state: 'ok', detail: { key: 'sethome.d.whatsapp.active' } };
        if (i.whatsapp === 'pending') return { id, state: 'attn', detail: { key: 'sethome.d.whatsapp.pending' } };
        if (i.whatsapp === 'trouble') return { id, state: 'attn', detail: { key: 'sethome.d.whatsapp.trouble' } };
        if (i.whatsapp === null) return { id, state: 'ok', detail: { key: 'sethome.d.whatsapp.unknown' } };
        return { id, state: 'attn', detail: { key: 'sethome.d.whatsapp.none' }, gap: 'sethome.gap.whatsapp' };
      default:
        return { id, state: 'ok', detail: { key: 'sethome.d.rules', params: { count: i.ruleModules.length } } };
    }
  });
}
