// Template: Base ladder. Repeated division (or multiplication for a fraction) drawn step by step, with remainders dropping out.
// Config: { mode: "divide", number, bases: [2,8,16] } or { mode: "multiply", fraction, bases }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const CSS = `
.csdiv { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.csdiv > * { flex: 0 0 auto; }
.csdiv svg { width: 100%; max-width: 460px; height: auto; margin: 0 auto; display: block; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 16px; }
.csdiv svg text { font-weight: 700; fill: #1C1B1A; font-family: var(--font-body, sans-serif); }
.csdiv g[data-key] { cursor: pointer; }
.csdiv g[data-key]:focus-visible > rect, .csdiv g[data-key]:focus-visible > circle { stroke: #C2410C; stroke-width: 4; }
.csdiv-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.csdiv-pop { animation: csdiv-pop .35s ease-out; }
@keyframes csdiv-pop { from { transform: translateY(-14px); opacity: .2; } }
@media (prefers-reduced-motion: reduce) { .csdiv * { animation: none !important; } }`;

  const D16 = '0123456789ABCDEF';
  function validate(c) {
    const ok = Array.isArray(c.bases) && c.bases.length && c.bases.every((b) => [2, 8, 16].includes(b));
    if (!ok) return ['bases: list from 2, 8, 16'];
    if (c.mode === 'divide') return Number.isInteger(c.number) && c.number > 0 && c.number < 1000 ? [] : ['number: 1 to 999'];
    if (c.mode === 'multiply') return c.fraction > 0 && c.fraction < 1 ? [] : ['fraction: between 0 and 1'];
    return ['mode: divide or multiply'];
  }
  function work(c, b) {
    const rows = [];
    if (c.mode === 'divide') { let n = c.number; while (n > 0) { rows.push({ from: n, to: Math.floor(n / b), digit: D16[n % b] }); n = Math.floor(n / b); } return { rows, result: [...rows].reverse().map((r) => r.digit).join('') }; }
    let f = c.fraction; while (f > 1e-9 && rows.length < 7) { const p = Math.round(f * b * 1e6) / 1e6, d = Math.floor(p); rows.push({ from: f, to: p, digit: D16[d] }); f = Math.round((p - d) * 1e6) / 1e6; }
    return { rows, result: '0.' + rows.map((r) => r.digit).join('') };
  }
  function keys(c) { return { targets: ['step', 'reset', ...c.bases.map((b) => 'base:' + b)], events: ['stepped', ...c.bases.map((b) => 'base:' + b), ...c.bases.map((b) => 'done:' + work(c, b).result)] }; }
  function view(c, api, t, D) {
    const { tx, box, tap } = D;
    let base = c.bases[0], n = 0;
    return {
      act(k) {
        const [a, x] = k.split(':');
        if (a === 'reset') { n = 0; return []; }
        if (a === 'base') { base = +x; n = 0; return ['base:' + base]; }
        const W = work(c, base); if (n >= W.rows.length) return null;
        n++; return n === W.rows.length ? ['stepped', 'done:' + W.result] : ['stepped'];
      },
      html() {
        const W = work(c, base), mul = c.mode === 'multiply', w = 336 / c.bases.length;
        let s = c.bases.map((b, i) => tap('base:' + b, api.t({ en: 'Base ', hi: 'आधार ' }) + b, box(12 + i * w, 10, w - 6, 44, b === base ? '#FBF1D3' : '#FFFDF9', b === base ? '#C2410C' : '#1C1B1A') + tx(12 + i * w + (w - 6) / 2, 38, `${t('base', 'base')} ${b}`, 14), b === base)).join('');
        s += tx(110, 78, mul ? t('multiply', 'गुणा') : t('divide', 'भाग'), 14) + tx(292, 78, mul ? t('whole part', 'पूरा भाग') : t('remainder', 'शेष'), 14);
        const top = 88;
        W.rows.forEach((r, i) => {
          if (i >= n) return;
          const y = top + i * 40;
          s += `<g class="${i === n - 1 ? 'csdiv-pop' : ''}">${box(12, y, 196, 34, '#E3EEF9', '#0369A1')}${tx(110, y + 23, mul ? `${r.from} × ${base} = ${r.to}` : `${r.from} ÷ ${base} = ${r.to}`, 15)}<path d="M212 ${y + 17}h44" stroke="#E8702A" stroke-width="3" stroke-dasharray="5 4"/><circle cx="292" cy="${y + 17}" r="17" fill="#FBF1D3" stroke="#C2410C" stroke-width="2"/>${tx(292, y + 23, r.digit, 17)}</g>`;
        });
        let y = top + n * 40 + 6;
        const done = n === W.rows.length;
        if (!done) { s += tap('step', api.t({ en: 'Do the next step', hi: 'अगला क़दम करो' }), box(12, y, 196, 46, '#E4F3EA', '#0F766E') + tx(110, y + 29, mul ? `× ${base}` : `÷ ${base}`, 20)); y += 58; }
        else {
          const x = 336;
          s += mul ? `<path d="M${x} ${top + 6}V${top + n * 40 - 8}m-7 -10l7 10l7 -10" fill="none" stroke="#6D28D9" stroke-width="3"/>` : `<path d="M${x} ${top + n * 40 - 8}V${top + 6}m-7 10l7 -10l7 10" fill="none" stroke="#6D28D9" stroke-width="3"/>`;
          s += `<g class="csdiv-pop">${box(12, y, 336, 50, '#EFE9FB', '#6D28D9')}${tx(180, y + 32, `${mul ? c.fraction : c.number} = ( ${W.result} ) ${t('base', 'base')} ${base}`, 17)}</g>`; y += 62;
        }
        s += tap('reset', api.t({ en: 'Start again', hi: 'फिर से शुरू' }), box(110, y, 140, 44, '#FFFDF9', '#1C1B1A') + tx(180, y + 28, t('Start again', 'फिर से शुरू'), 14));
        const note = done ? (mul ? t('Read the whole parts from top to bottom.', 'पूरे भाग ऊपर से नीचे पढ़ो।') : t('The quotient is 0. Read the remainders from bottom to top.', 'भागफल 0 है। शेष नीचे से ऊपर पढ़ो।')) : mul ? t('Multiply by the base and keep the whole part.', 'आधार से गुणा करो और पूरा भाग अलग रखो।') : t('Divide by the base and keep the remainder.', 'आधार से भाग दो और शेष अलग रखो।');
        return `<svg viewBox="0 0 360 ${y + 54}">${s}</svg><p class="csdiv-note" aria-live="polite">${note}</p>`;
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
    const draw = () => { root.innerHTML = `<div class="csdiv">${V.html()}</div>`; };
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
  NCA_T.register({ id: 'cs-divide', css: CSS, validate, keys, mount, demo: { mode: 'divide', number: 45, bases: [2, 8, 16] }, meta: { id: 'cs-divide', colour: '#6D28D9', tier: 'medium', name: t2('Base ladder', 'Base की सीढ़ी'), about: t2('Turn a decimal number or fraction into binary, octal or hexadecimal one step at a time.', 'decimal संख्या या भिन्न को एक-एक क़दम में binary, octal या hexadecimal में बदलो।'), subjects: 'computer science and informatics practices 11–12, mathematics (number bases)', config: '{ mode: divide|multiply, number?, fraction?, bases }', targets: ['step', 'base:<b>', 'reset'], events: ['stepped', 'base:<b>', 'done:<result>'], notes: 'A fraction stops after 7 steps if it does not end.' } });
})();
