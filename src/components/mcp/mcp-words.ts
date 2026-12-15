import { t, type Lang } from '@/lib/i18n';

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
  'mcp.assist.connectTitle',
  'mcp.assist.connectLead',
  'mcp.assist.connectClaude',
  'mcp.assist.connectChatgpt',
  'mcp.assist.address',
  'mcp.assist.copy',
  'mcp.assist.copied',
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
export type AssistWords = Record<(typeof ASSIST_KEYS)[number], string> & { lang: Lang };

export const consentWords = (lang: Lang): ConsentWords => ({ lang, ...(Object.fromEntries(CONSENT_KEYS.map((k) => [k, t(lang, k)])) as Record<(typeof CONSENT_KEYS)[number], string>) });
export const assistWords = (lang: Lang): AssistWords => ({ lang, ...(Object.fromEntries(ASSIST_KEYS.map((k) => [k, t(lang, k)])) as Record<(typeof ASSIST_KEYS)[number], string>) });

// {name} in a word, filled with its value.
export const fill = (word: string, values: Record<string, string | number>) => word.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m));
