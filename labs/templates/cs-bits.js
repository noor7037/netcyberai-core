// Template: Bits as bulbs. Press a drawn key to see its code light a row of bulbs, or switch bulbs on and group them in 3 or 4.
// Config: { mode: "key", keys: ["A","a"] } or { mode: "bulbs", bits: 4|8|12, group?: 1|3|4 }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const CSS = `
.csbit { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.csbit > * { flex: 0 0 auto; }
.csbit svg { width: 100%; max-width: 460px; height: auto; margin: 0 auto; display: block; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 16px; }
.csbit svg text { font-weight: 700; fill: #1C1B1A; font-family: var(--font-body, sans-serif); }
.csbit g[data-key] { cursor: pointer; }
.csbit g[data-key]:focus-visible > rect, .csbit g[data-key]:focus-visible > circle { stroke: #C2410C; stroke-width: 4; }
.csbit-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.csbit-pop { animation: csbit-pop .35s ease-out; }
@keyframes csbit-pop { from { transform: translateY(-14px); opacity: .2; } }
@media (prefers-reduced-motion: reduce) { .csbit * { animation: none !important; } }`;

  function validate(c) {
    if (c.mode === 'key') return Array.isArray(c.keys) && c.keys.length >= 2 && c.keys.length <= 6 && c.keys.every((k) => typeof k === 'string' && [...k].length === 1) ? [] : ['keys: 2 to 6 single characters'];
    if (c.mode === 'bulbs') return [4, 8, 12].includes(c.bits) ? [] : ['bits: 4, 8 or 12'];
    return ['mode: key or bulbs'];
  }
  function keys(c) {
    if (c.mode === 'key') return { targets: c.keys.map((_, i) => 'press:' + i), events: c.keys.map((_, i) => 'pressed:' + i) };
    const bits = [...Array(c.bits)].map((_, i) => 'bit:' + i);
    return { targets: [...bits, 'group:1', 'group:3', 'group:4', 'clear'], events: ['toggled', 'group:1', 'group:3', 'group:4', ...[...Array(2 ** c.bits)].map((_, i) => 'value:' + i)] };
  }
  function view(c, api, t, D) {
    const { tx, box, tap } = D;
    const bulb = (x, y, on, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${on ? '#FBF1D3' : '#FFFDF9'}" stroke="${on ? '#E8702A' : '#1C1B1A'}" stroke-width="${on ? 3 : 1.5}"/><path d="M${x - r / 2} ${y}q${r / 4} ${-r / 2} ${r / 2} 0t${r / 2} 0" fill="none" stroke="${on ? '#C2410C' : '#E7E1D6'}" stroke-width="2"/><rect x="${x - r / 2}" y="${y + r}" width="${r}" height="${r / 2}" fill="#E7E1D6" stroke="#1C1B1A"/>`;
    let val = 0, group = c.group || 1, at = -1;
    if (c.mode === 'key') {
      const name = (k) => (k === ' ' ? t('space', 'space') : esc(k));
      return {
        act(k) { const i = +k.split(':')[1]; at = i; return ['pressed:' + i]; },
        html() {
          const n = c.keys.length, w = 340 / n;
          const ch = at < 0 ? null : c.keys[at], code = ch == null ? null : ch.codePointAt(0);
          const wide = c.keys.some((k) => k.codePointAt(0) > 127), len = wide ? 16 : 7, bin = code == null ? '' : code.toString(2).padStart(len, '0');
          const cols = wide ? 8 : 7, step = 340 / cols;
          let s = c.keys.map((k, i) => tap('press:' + i, api.t({ en: 'Key ', hi: 'बटन ' }) + (k === ' ' ? 'space' : k), box(12 + i * w, 14, w - 8, 56, '#E7E1D6', '#1C1B1A') + box(16 + i * w, 16, w - 16, 46, at === i ? '#FBF1D3' : '#FFFDF9', '#1C1B1A') + tx(12 + i * w + (w - 8) / 2, 46, name(k), k === ' ' ? 13 : 22), at === i)).join('');
          s += `<path d="M180 76v22" stroke="#E8702A" stroke-width="3" stroke-dasharray="5 4"/>`;
          s += box(70, 100, 220, 44, '#E3EEF9', '#0369A1') + tx(180, 128, code == null ? t('Press a key', 'कोई बटन दबाओ') : `${t('code', 'code')} ${code} = hex ${code.toString(16).toUpperCase().padStart(wide ? 4 : 2, '0')}`, 16);
          s += `<path d="M180 146v18" stroke="#0369A1" stroke-width="3" stroke-dasharray="5 4"/>`;
          for (let i = 0; i < len; i++) { const x = 10 + step * (i % cols) + step / 2, y = 188 + Math.floor(i / cols) * 70, on = bin[i] === '1'; s += `<g class="${at >= 0 ? 'csbit-pop' : ''}">${bulb(x, y, on, 15)}${tx(x, y + 42, bin ? bin[i] : '–', 15)}</g>`; }
          const h = wide ? 310 : 244;
          return `<svg viewBox="0 0 360 ${h}">${s}</svg><p class="csbit-note" aria-live="polite">${ch == null ? t('Each key has its own code. Press one and watch the bulbs.', 'हर बटन का अपना code है। एक दबाओ और बल्ब देखो।') : `${name(ch)} → ${code} → ${bin} (${len} ${t('bits', 'bit')})`}</p>`;
        },
      };
    }
    return {
      act(k) {
        const [a, x] = k.split(':');
        if (a === 'clear') { val = 0; return []; }
        if (a === 'group') { group = +x; return ['group:' + group]; }
        val ^= 1 << +x; return ['toggled', 'value:' + val];
      },
      html() {
        const n = c.bits, cols = Math.min(n, 4) === n ? 4 : 4, rows = Math.ceil(n / 4), step = 85;
        let s = '';
        // most significant first, four to a row
        for (let j = 0; j < n; j++) {
          const i = n - 1 - j, x = 52 + (j % 4) * step, y = 36 + Math.floor(j / 4) * 108, on = (val >> i) & 1;
          s += tap('bit:' + i, api.t({ en: 'Bulb worth ', hi: 'बल्ब, मान ' }) + 2 ** i, `<rect x="${x - 32}" y="${y - 28}" width="64" height="88" rx="10" fill="${group > 1 ? (Math.floor(i / group) % 2 ? '#EFE9FB' : '#E4F3EA') : '#FFFDF9'}" stroke="#E7E1D6"/>` + bulb(x, y, on, 17) + tx(x, y + 42, on, 18) + tx(x, y + 56, '×' + 2 ** i, 13), !!on);
        }
        let y = rows * 108 + 14;
        const bin = val.toString(2).padStart(n, '0');
        const sum = [...Array(n)].map((_, j) => n - 1 - j).filter((i) => (val >> i) & 1).map((i) => 2 ** i);
        s += box(12, y, 336, 62, '#E3EEF9', '#0369A1') + tx(180, y + 25, `${t('decimal', 'decimal')} ${val}`, 18) + tx(180, y + 48, sum.length ? sum.join(' + ') : '0', sum.length > 8 ? 12 : 14);
        y += 74;
        s += [1, 3, 4].map((g, i) => tap('group:' + g, api.t({ en: 'Groups of ', hi: 'समूह ' }) + g, box(12 + i * 114, y, 108, 46, group === g ? '#FBF1D3' : '#FFFDF9', group === g ? '#C2410C' : '#1C1B1A') + tx(66 + i * 114, y + 29, g === 1 ? t('binary', 'binary') : g === 3 ? t('groups of 3', '3 के समूह') : t('groups of 4', '4 के समूह'), 14), group === g)).join('');
        y += 56;
        if (group > 1) {
          const need = Math.ceil(n / group) * group, full = val.toString(2).padStart(need, '0'), parts = full.match(new RegExp('.{' + group + '}', 'g'));
          const w = 336 / parts.length;
          s += parts.map((p, i) => box(12 + i * w, y, w - 6, 54, '#FFFDF9', '#0F766E') + tx(12 + i * w + (w - 6) / 2, y + 22, p, 14) + tx(12 + i * w + (w - 6) / 2, y + 46, parseInt(p, 2).toString(16).toUpperCase(), 20)).join('');
          y += 64;
        }
        const out = group === 3 ? `${t('octal', 'octal')} ${val.toString(8)}` : group === 4 ? `${t('hexadecimal', 'hexadecimal')} ${val.toString(16).toUpperCase()}` : `${t('binary', 'binary')} ${bin}`;
        return `<svg viewBox="0 0 360 ${y + 56}">${s}${tap('clear', api.t({ en: 'All bulbs off', hi: 'सब बल्ब बंद' }), box(110, y + 4, 140, 44, '#FFFDF9', '#1C1B1A') + tx(180, y + 32, t('All off', 'सब बंद'), 14))}</svg><p class="csbit-note" aria-live="polite">${out} = ${t('decimal', 'decimal')} ${val}</p>`;
      },
    };
  }
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi }));
    const tx = (x, y, s, size, extra) => `<text x="${x}" y="${y}" font-size="${size || 15}" text-anchor="middle"${extra || ''}>${s}</text>`;
    const box = (x, y, w, h, f, st) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="${f}" stroke="${st || '#E7E1D6'}" stroke-width="1.5"/>`;
    const tap = (key, label, body, on) => `<g data-key="${esc(key)}" role="button" tabindex="0" aria-label="${esc(label)}"${on == null ? '' : ` aria-pressed="${!!on}"`}>${body}</g>`;
    const V = view(c, api, t, { tx, box, tap });
    let dead = false;
    const draw = () => { root.innerHTML = `<div class="csbit">${V.html()}</div>`; };
    const press = (ev) => {
      const b = ev.target.closest('[data-key]'); if (!b || dead || !root.contains(b)) return;
      const k = b.getAttribute('data-key');
      if (!api.allowed(k)) { api.nudge(k); return; }
      const out = V.act(k); if (!out) return;
      draw(); out.forEach((e) => api.emit(e));
      const f = [...root.querySelectorAll('[data-key]')].find((x) => x.getAttribute('data-key') === k); if (f) f.focus({ preventScroll: true });
    };
    const keyd = (ev) => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.closest('[data-key]')) { ev.preventDefault(); press(ev); } };
    root.addEventListener('click', press); root.addEventListener('keydown', keyd); draw();
    return { destroy() { dead = true; root.removeEventListener('click', press); root.removeEventListener('keydown', keyd); root.innerHTML = ''; } };
  }
  NCA_T.register({ id: 'cs-bits', css: CSS, validate, keys, mount, demo: { mode: 'bulbs', bits: 8 }, meta: { id: 'cs-bits', colour: '#0369A1', tier: 'medium', name: t2('Bits as bulbs', 'बल्ब वाले bit'), about: t2('Press a key or switch bulbs on to see how text and numbers are held as bits, octal and hexadecimal.', 'बटन दबाओ या बल्ब जलाओ और देखो कि टेक्स्ट और संख्या bit, octal और hexadecimal में कैसे रहते हैं।'), subjects: 'computer science and informatics practices 11–12 (encoding, number systems)', config: '{ mode: key|bulbs, keys?, bits?, group? }', targets: ['press:<i>', 'bit:<i>', 'group:1|3|4', 'clear'], events: ['pressed:<i>', 'toggled', 'value:<n>', 'group:<g>'], notes: 'Codes are the real Unicode code points; ASCII is the same for the first 128.' } });
})();
