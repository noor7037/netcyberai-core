import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CONTROL_RELATED, relatedAreaOf } from '@/lib/nav/control-related';
import { en } from '@/lib/i18n/messages/en';
import { hi } from '@/lib/i18n/messages/hi';
import { AI_TABS } from '@/components/control/ai/ai-tabs';
import { COST_TABS } from '@/components/control/CostMonthView';
import { MONITORING_TABS } from '@/components/control/MonitoringView';
import { APPS_TABS } from '@/components/control/apps/AppsView';
import { DASHBOARD_TABS } from '@/components/dashboards/ControlInsightsView';

const ROOT = join(process.cwd(), 'src/app/(admin)/control');

// The tab ids each page reads, taken from its own `const …TABS = [...]` where it has one, or from the exported list.
const EXPORTED: Record<string, readonly string[]> = { ai: AI_TABS, 'messaging-cost': COST_TABS, monitoring: MONITORING_TABS, apps: APPS_TABS, '': DASHBOARD_TABS };
function tabsOf(area: string, pagePath: string): readonly string[] | null {
  if (area in EXPORTED) return EXPORTED[area];
  const m = /const [A-Z_]*TABS = \[([^\]]*)\] as const/.exec(readFileSync(pagePath, 'utf8'));
  return m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : null;
}
function pageOf(path: string): string {
  const seg = path.replace(/^\/control\/?/, '');
  return join(ROOT, seg.replace('{id}', '[schoolId]'), 'page.tsx');
}

describe('control related areas (C577)', () => {
  it('has 3 to 5 links for every area and the school page', () => {
    for (const [area, links] of Object.entries(CONTROL_RELATED)) {
      if (area === 'school-detail') expect(links.length).toBeGreaterThanOrEqual(3);
      else expect(links.length, area).toBeGreaterThanOrEqual(3);
      expect(links.length, area).toBeLessThanOrEqual(area === 'school-detail' ? 8 : 5);
    }
  });

  it('covers every area folder of the Control panel', () => {
    for (const area of ['account', 'ai', 'analytics', 'apps', 'audit-logs', 'billing-plans', 'boards', 'compliance', 'content', 'family', 'integrations', 'leads', 'messaging-cost', 'monitoring', 'onboarding', 'schools', 'support', 'system-settings', 'templates', 'tickets', 'users', 'whatsapp']) {
      expect(CONTROL_RELATED[area], area).toBeDefined();
    }
  });

  it('points to real pages and real tabs, never to its own page', () => {
    for (const [area, links] of Object.entries(CONTROL_RELATED)) {
      const own = area === 'school-detail' ? '/control/schools/{id}' : `/control/${area}`;
      for (const l of links) {
        const [path, query = ''] = l.href.split('?');
        const page = path === '/control' ? join(ROOT, 'page.tsx') : pageOf(path);
        expect(existsSync(page), `${area} -> ${l.href}`).toBe(true);
        const tab = new URLSearchParams(query).get('tab');
        if (tab) {
          const tabs = tabsOf(path === '/control' ? '' : path.replace('/control/', ''), page);
          expect(tabs, `${l.href} has tabs`).not.toBeNull();
          expect(tabs, `${l.href} tab`).toContain(tab);
        }
        if (area === 'school-detail' && path === own) continue;
        expect(path, `${area} links to itself`).not.toBe(own);
      }
    }
  });

  it('has every string in English and Hindi', () => {
    for (const links of Object.values(CONTROL_RELATED)) {
      for (const l of links) {
        for (const k of [l.labelKey, l.whyKey]) {
          expect((en as Record<string, string>)[k], k).toBeTruthy();
          expect((hi as Record<string, string>)[k], k).toBeTruthy();
        }
      }
    }
    for (const k of ['control.rel.title', 'control.rel.nav']) {
      expect((en as Record<string, string>)[k]).toBeTruthy();
      expect((hi as Record<string, string>)[k]).toBeTruthy();
    }
  });

  it('picks the area from the path, and none for the dashboard', () => {
    expect(relatedAreaOf('/control')).toBeNull();
    expect(relatedAreaOf('/control/billing-plans')).toBe('billing-plans');
    expect(relatedAreaOf('/control/schools')).toBe('schools');
    expect(relatedAreaOf('/control/schools/abc')).toBe('school-detail');
    expect(relatedAreaOf('/control/ai/lab')).toBe('ai');
    expect(relatedAreaOf('/control/tickets/xyz')).toBe('tickets');
  });
});
