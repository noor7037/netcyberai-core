import { describe, expect, it } from 'vitest';
import { notSetUp, SETTING_GROUPS, settingGroup } from '@/components/control/console/folds';

// What the long Control screens show first (C692).

describe('system settings', () => {
  it('shows the switches and closes the numbers by what they limit', () => {
    const at = (key: string, kind: 'switch' | 'number') => settingGroup({ key, edit: { kind } });
    expect(at('ai.testing_mode', 'switch')).toBe('switches');
    expect(at('family.plus_open', 'switch')).toBe('switches');
    expect(at('ai.spend_alert_usd_per_day', 'number')).toBe('ai');
    expect(at('control.alert.queue_days', 'number')).toBe('ai');
    expect(at('family.video_min_views', 'number')).toBe('family');
    expect(at('something.new', 'number')).toBe('other');
    expect(SETTING_GROUPS).toContain(at('something.new', 'number'));
  });
});

describe('integrations', () => {
  const row = (state: string, testOk: boolean | null = null) => ({ state, testOk, testedAt: testOk === null ? null : '2027-01-01T00:00:00Z' });
  it('closes only what is not set up, and never a failed test', () => {
    expect(notSetUp(row('not_set'))).toBe(true);
    expect(notSetUp(row('not_started'))).toBe(true);
    expect(notSetUp(row('not_set', false))).toBe(false);
    expect(notSetUp(row('failed', false))).toBe(false);
    expect(notSetUp(row('on'))).toBe(false);
    expect(notSetUp(row('saved', true))).toBe(false);
  });
});
