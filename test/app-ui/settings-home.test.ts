import { describe, expect, it } from 'vitest';
import { availableSections, sectionStatuses, type HomeInput } from '@/components/settings/sections';
import { en } from '@/lib/i18n/messages/en';
import { hi } from '@/lib/i18n/messages/hi';

const base: HomeInput = { canManage: true, logoVersion: null, entitlements: null, ruleModules: ['setup', 'fees'], hasSetupModule: true, showPayments: true, holidays: 0, paymentWays: 0, whatsapp: 'none' };

describe('the settings home (C578)', () => {
  it('lists each real gap, and only the sections this person has', () => {
    const s = sectionStatuses(base);
    expect(s.map((x) => x.id)).toEqual(['school', 'calendar', 'payments', 'whatsapp', 'rules']);
    expect(s.filter((x) => x.gap).map((x) => x.gap)).toEqual(['sethome.gap.logo', 'sethome.gap.holidays', 'sethome.gap.payments', 'sethome.gap.whatsapp']);
  });
  it('a set-up part has no gap; a part that could not be read has none either', () => {
    const s = sectionStatuses({ ...base, logoVersion: 'v1', holidays: 3, paymentWays: 1, whatsapp: 'active' });
    expect(s.filter((x) => x.gap)).toEqual([]);
    expect(s.every((x) => x.state === 'ok')).toBe(true);
    expect(sectionStatuses({ ...base, holidays: null, paymentWays: null, whatsapp: null }).filter((x) => x.gap).map((x) => x.id)).toEqual(['school']);
  });
  it('a teacher-like person (not managing, no payments) sees the rest', () => {
    expect(availableSections({ ...base, canManage: false, logoVersion: undefined, showPayments: false, hasSetupModule: false })).toEqual(['whatsapp', 'rules']);
  });
  it('every word it shows exists in English and Hindi', () => {
    const keys = Object.keys(en).filter((k) => k.startsWith('sethome.'));
    expect(keys.length).toBeGreaterThan(30);
    for (const k of keys) expect(/[ऀ-ॿ]/.test((hi as Record<string, string>)[k] ?? ''), k).toBe(true);
  });
});
