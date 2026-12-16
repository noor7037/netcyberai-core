import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Choice } from '@/components/family/settings/Choice';
import { Layer, LayerStack } from '@/components/family/settings/Layer';
import { Switch } from '@/components/family/settings/Switch';
import { TONES, layerShade } from '@/components/family/settings/tones';

describe('settings layers (2026-12-16 redesign)', () => {
  it('a switch says its state in words and keeps role, name and data hook', () => {
    const on = renderToStaticMarkup(createElement(Switch, { checked: true, onToggle: () => {}, labelledBy: 'x', onWord: 'On', offWord: 'Off', tone: 'sky', data: { 'data-setting': 'readAloud' } }));
    expect(on).toContain('role="switch"');
    expect(on).toContain('aria-checked="true"');
    expect(on).toContain('data-setting="readAloud"');
    expect(on).toContain('>On<');
    const off = renderToStaticMarkup(createElement(Switch, { checked: false, onToggle: () => {}, ariaLabel: 'Voice', onWord: 'On', offWord: 'Off', tone: 'sky' }));
    expect(off).toContain('aria-checked="false"');
    expect(off).toContain('>Off<');
    expect(off).toContain('aria-label="Voice"');
  });

  it('a choice is a radio group; the chosen tile carries a tick and is the only one checked', () => {
    const html = renderToStaticMarkup(createElement(Choice, { labelledBy: 'g', tone: 'mint', value: 'b', onChange: () => {}, options: [{ value: 'a', label: 'A', data: { 'data-speed': 'a' } }, { value: 'b', label: 'B' }] }));
    expect(html).toContain('role="radiogroup"');
    expect(html.match(/aria-checked="true"/g)).toHaveLength(1);
    expect(html.match(/<svg/g)).toHaveLength(1);
    expect(html).toContain('data-speed="a"');
  });

  it('layers alternate their background and every tone has a tile, a solid and a wash', () => {
    expect(layerShade('sky', 0)).toBe('bg-white');
    expect(layerShade('sky', 1)).toBe(TONES.sky.wash);
    for (const t of Object.values(TONES)) expect(Object.values(t).every((c) => c.length > 0)).toBe(true);
    const html = renderToStaticMarkup(createElement(LayerStack, { children: createElement(Layer, { id: 'l', title: 'Voice', icon: 'chat', tone: 'sky', index: 0, children: createElement('p', null, 'row') }) }));
    expect(html).toContain('aria-labelledby="l"');
    expect(html).toContain('Voice');
  });
});
