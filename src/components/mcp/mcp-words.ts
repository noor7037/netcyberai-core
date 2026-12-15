import { t, type Lang, type MessageKey } from '@/lib/i18n';

// The staff MCP's words (docs/45), picked on the server in the page's language and handed to the client parts. They
// live here, outside the 'use client' files, so a server page can read the lists.
export const CONSENT_KEYS = [
  'mcp.consent.title',
  'mcp.consent.lead',
  'mcp.consent.can',
  'mcp.consent.cannot',
  'mcp.consent.names',
  'mcp.consent.stop',
  'mcp.consent.check',
  'mcp.consent.allow',
  'mcp.consent.drafts',
  'mcp.consent.cannotDraft',
  'mcp.consent.allowDrafts',
  'mcp.consent.local',
  'mcp.consent.deny',
  'mcp.consent.working',
  'mcp.consent.failed',
] as const;
export const ASSIST_KEYS = [
  'mcp.assist.title',
  'mcp.assist.lead',
  'mcp.assist.none',
  'mcp.assist.mine',
  'mcp.assist.school',
  'mcp.assist.connected',
  'mcp.assist.lastUsed',
  'mcp.assist.never',
  'mcp.assist.by',
  'mcp.assist.calls',
  'mcp.assist.disconnect',
  'mcp.assist.disconnected',
  'mcp.assist.failed',
  'mcp.assist.switchOn',
  'mcp.assist.switchOff',
  'mcp.assist.turnOff',
  'mcp.assist.turnOn',
  'mcp.assist.teachersOn',
  'mcp.assist.teachersOff',
  'mcp.assist.teachersHint',
  'mcp.assist.teachersTurnOn',
  'mcp.assist.teachersTurnOff',
  'mcp.assist.platformOff',
] as const;

export type ConsentWords = Record<(typeof CONSENT_KEYS)[number], string> & { lang: Lang };
export const CONNECT_KEYS = [
  'mcp.connect.tab',
  'mcp.connect.which',
  'mcp.connect.whichLead',
  'mcp.connect.paid',
  'mcp.connect.free',
  'mcp.connect.other',
  'mcp.connect.stepsTitle',
  'mcp.connect.freeNote',
  'mcp.connect.step1',
  'mcp.connect.step1Other',
  'mcp.connect.step2',
  'mcp.connect.step3',
  'mcp.connect.open',
  'mcp.connect.copy',
  'mcp.connect.copied',
  'mcp.connect.back',
  'mcp.connect.waiting',
  'mcp.connect.useAsk',
  'mcp.connect.connected',
  'mcp.connect.connectedLead',
  'mcp.connect.continue',
  'mcp.connect.addAnother',
  'mcp.connect.tryTitle',
  'mcp.connect.q.brief',
  'mcp.connect.q.fees',
  'mcp.connect.q.risk',
  'mcp.connect.q.week',
  'mcp.connect.trustTitle',
  'mcp.connect.trust1',
  'mcp.connect.trust2',
  'mcp.connect.trust3',
  'mcp.connect.trust4',
] as const satisfies readonly MessageKey[];
export type ConnectWords = Record<(typeof CONNECT_KEYS)[number], string> & { lang: Lang };
export const connectWords = (lang: Lang): ConnectWords => ({ lang, ...(Object.fromEntries(CONNECT_KEYS.map((k) => [k, t(lang, k)])) as Record<(typeof CONNECT_KEYS)[number], string>) });

export type AssistWords = Record<(typeof ASSIST_KEYS)[number], string> & { lang: Lang };

export const consentWords = (lang: Lang): ConsentWords => ({ lang, ...(Object.fromEntries(CONSENT_KEYS.map((k) => [k, t(lang, k)])) as Record<(typeof CONSENT_KEYS)[number], string>) });
export const assistWords = (lang: Lang): AssistWords => ({ lang, ...(Object.fromEntries(ASSIST_KEYS.map((k) => [k, t(lang, k)])) as Record<(typeof ASSIST_KEYS)[number], string>) });

// {name} in a word, filled with its value.
export const fill = (word: string, values: Record<string, string | number>) => word.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m));
