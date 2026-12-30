// Template: Unit point. A point on the circle of radius 1; its height is sin and its sideways distance is cos.
//   find:   a line is drawn at a given value; turn the ray, pin every angle from 0° to 360° that gives it. The wave below
//           is the same circle unrolled, so the pins also stand on the wave.
//   mirror: turn x and compare its point with the point of −x, 90° − x, 90° + x, 180° − x or 180° + x.
//   sum:    turn by x and then by y; the height of the end point splits into sin x cos y and cos x sin y.
// Everything is computed from the angles. Config:
//   { mode: 'find', asks: [{ fn: 'sin'|'cos'|'tan', v } ×1–5] }  v: 0, 1/2, 1/√2, √3/2, 1, 1/√3 or √3, with − in front if negative
//   { mode: 'mirror', ops: ['neg'|'90-'|'90+'|'180-'|'180+' ×1–5], angle? } | { mode: 'sum', asks?: [[x, y] ×1–4] } (multiples of 15, 0–90)
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const VAL = { 0: 0, '1/2': 0.5, '1/√2': Math.SQRT1_2, '√3/2': Math.sqrt(3) / 2, 1: 1, '1/√3': 1 / Math.sqrt(3), '√3': Math.sqrt(3) };
  const vOf = (s) => { const n = String(s).startsWith('−'), k = n ? String(s).slice(1) : String(s); return Object.prototype.hasOwnProperty.call(VAL, k) ? (n ? -VAL[k] : VAL[k]) : NaN; };
  const rad = (d) => (d * Math.PI) / 180, F = { sin: (d) => Math.sin(rad(d)), cos: (d) => Math.cos(rad(d)), tan: (d) => (d % 180 === 90 || d % 180 === -90 ? NaN : Math.tan(rad(d))) };
  const mi = (v, d = 2) => { const r = Math.round(v * 10 ** d) / 10 ** d; return String(r === 0 ? 0 : r).replace('-', '−'); };
  const sols = (q) => Array.from({ length: 24 }, (_, i) => i * 15).filter((d) => Math.abs(F[q.fn](d) - vOf(q.v)) < 1e-9);
  const OPS = { neg: [(d) => -d, '−x'], '90-': [(d) => 90 - d, '90° − x'], '90+': [(d) => 90 + d, '90° + x'], '180-': [(d) => 180 - d, '180° − x'], '180+': [(d) => 180 + d, '180° + x'] };
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [], ok = { find: ['asks'], mirror: ['ops', 'angle'], sum: ['asks'] }[c.mode];
    if (!ok) return ['mode must be find, mirror or sum'];
    Object.keys(c).forEach((k) => { if (!['mode', ...ok].includes(k)) e.push('unknown key: ' + k); });
    if (c.mode === 'find') { if (!Array.isArray(c.asks) || !c.asks.length || c.asks.length > 5) e.push('asks: 1 to 5'); else c.asks.forEach((q, i) => { if (!q || !F[q.fn] || !Number.isFinite(vOf(q.v)) || !sols(q).length) e.push(`asks ${i}: no angle in steps of 15° gives this value`); }); }
    if (c.mode === 'mirror') { if (!Array.isArray(c.ops) || !c.ops.length || c.ops.length > 5 || c.ops.some((o) => !OPS[o])) e.push('ops: 1 to 5 of neg, 90-, 90+, 180-, 180+'); if (c.angle !== undefined && !(Number.isInteger(c.angle) && c.angle % 5 === 0 && c.angle >= 0 && c.angle <= 360)) e.push('angle: a multiple of 5 from 0 to 360'); }
    if (c.mode === 'sum' && c.asks && !(Array.isArray(c.asks) && c.asks.length && c.asks.length < 5 && c.asks.every((q) => Array.isArray(q) && q.length === 2 && q.every((v) => Number.isInteger(v) && v % 15 === 0 && v >= 0 && v <= 90)))) e.push('asks: 1 to 4 pairs [x, y], multiples of 15 from 0 to 90');
    return e;
  }
  const keys = (c) => { const n = (c.asks || []).map((_, i) => i); return { targets: c.mode === 'find' ? ['bench', 'slider:x', 'pin', ...n.map((i) => 'ask:' + i)] : c.mode === 'mirror' ? ['slider:x', 'op:*', ...c.ops.map((_, i) => 'op:' + i)] : ['bench', 'slider:x', 'slider:y', ...n.map((i) => 'ask:' + i)], events: c.mode === 'find' ? ['changed', 'found', 'miss', ...n.flatMap((i) => ['picked:' + i, 'all:' + i])] : c.mode === 'mirror' ? ['changed', ...c.ops.map((_, i) => 'did:' + i)] : ['changed', ...n.flatMap((i) => ['picked:' + i, 'hit:' + i])] }; };
  const css = `
.upt > * { flex: 0 0 auto; }
.upt { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.upt-row { display: flex; flex-wrap: wrap; gap: 8px; }
.upt button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 14px; font: inherit; font-weight: 700; font-size: 16px; cursor: pointer; }
.upt button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; } .upt button.go { background: #E8702A; border-color: #E8702A; color: #1C1B1A; }
.upt-box { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 6px; } .upt-box svg { display: block; width: 100%; max-width: 480px; margin: 0 auto; }
.upt label { display: grid; gap: 2px; font-weight: 700; } .upt input[type="range"] { width: 100%; height: 44px; margin: 0; accent-color: #E8702A; }
.upt-h { margin: 0; font-weight: 700; font-size: 18px; text-align: center; } .upt-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 700; font-size: 16px; line-height: 1.5; min-height: 44px; } .upt-note.ok { background: #E4F3EA; color: #1C1B1A; } .upt-note.no { background: #FBE6E3; color: #1C1B1A; }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), S = { i: 0, x: c.mode === 'mirror' ? c.angle || 30 : c.mode === 'sum' ? 30 : 0, y: 45, op: null, pins: new Set(), msg: null }; let dead = false;
    const T = (x, y, s, f = '#1C1B1A', a = 'middle', z = 14) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a}" font-size="${z}" font-weight="800" fill="${f}" stroke="#FFFDF9" stroke-width="4" paint-order="stroke">${s}</text>`;
    const ln = (a, b, col, w = 3, d = '') => `<path d="M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"${d ? ` stroke-dasharray="${d}"` : ''}/>`;
    const dt = (p, col, r = 7) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r}" fill="${col}" stroke="#FFFDF9" stroke-width="2"/>`;
    const base = (cx, cy, R) => `<path d="M${cx - R - 14} ${cy}H${cx + R + 14}M${cx} ${cy - R - 12}V${cy + R + 12}" stroke="#8A8172" stroke-width="1.5"/><circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#1C1B1A" stroke-width="2"/>`;
    const q = () => c.asks && c.asks[S.i];
    function find() {
      const Q = q(), v = vOf(Q.v), cx = 180, cy = 98, R = 78, at = (d, k = R) => [cx + k * Math.cos(rad(d)), cy - k * Math.sin(rad(d))], P = at(S.x), W = (d) => 24 + (d * 312) / 360, k = Q.fn === 'tan' ? 22 : 40, oy = 262, H = (u) => oy - Math.max(-2.2, Math.min(2.2, u)) * k;
      let wave = '', pen = false; for (let d = 0; d <= 360; d += 5) { const u = F[Q.fn](d); if (!Number.isFinite(u) || Math.abs(u) > 2.2) { pen = false; continue; } wave += `${pen ? 'L' : 'M'}${W(d).toFixed(1)} ${H(u).toFixed(1)}`; pen = true; }
      const mark = Q.fn === 'sin' ? ln([cx - R - 14, cy - v * R], [cx + R + 14, cy - v * R], '#C2410C', 2.5, '7 5') : Q.fn === 'cos' ? ln([cx + v * R, cy - R - 12], [cx + v * R, cy + R + 12], '#C2410C', 2.5, '7 5') : ln([cx - 92 / Math.hypot(1, v), cy + (92 * v) / Math.hypot(1, v)], [cx + 92 / Math.hypot(1, v), cy - (92 * v) / Math.hypot(1, v)], '#C2410C', 2.5, '7 5');
      const u = F[Q.fn](S.x);
      return `<svg viewBox="0 0 360 330" role="img" aria-label="${t('Unit circle and wave', 'इकाई वृत्त और लहर')}">${base(cx, cy, R)}${mark}${[...S.pins].map((d) => ln([cx, cy], at(d), '#0F766E', 2.5) + dt(at(d), '#0F766E') + T(at(d, R + 19)[0], at(d, R + 19)[1] + 5, d + '°', '#0F766E', 'middle', 13)).join('')}${ln([cx, cy], P, '#1C1B1A', 3)}${Q.fn === 'cos' ? ln([cx, cy], [P[0], cy], '#0369A1', 5) + ln([P[0], cy], P, '#0369A1', 1.5, '4 4') : Q.fn === 'sin' ? ln([P[0], cy], P, '#0369A1', 5) : ''}${dt(P, '#E8702A', 8)}
        <path d="M20 ${oy}H344M24 ${oy - 52}V${oy + 50}" stroke="#8A8172" stroke-width="1.5"/>${[90, 180, 270, 360].map((d) => `<path d="M${W(d)} ${oy - 4}v8" stroke="#8A8172" stroke-width="1.5"/>` + T(W(d) - (d === 360 ? 8 : 0), 326, d + '°', '#5B5546', 'middle', 13)).join('')}${ln([24, H(v)], [336, H(v)], '#C2410C', 2, '7 5')}<path d="${wave}" fill="none" stroke="#0369A1" stroke-width="3"/>${[...S.pins].map((d) => dt([W(d), H(v)], '#0F766E')).join('')}${Number.isFinite(u) && Math.abs(u) <= 2.2 ? dt([W(S.x), H(u)], '#E8702A', 7) : ''}</svg>`;
    }
    const pq = (d) => `(${mi(F.cos(d))}, ${mi(F.sin(d))})`;
    function mirror() {
      const cx = 180, cy = 128, R = 92, at = (d) => [cx + R * Math.cos(rad(d)), cy - R * Math.sin(rad(d))], A = at(S.x), o = S.op === null ? null : OPS[c.ops[S.op]], B = o && at(o[0](S.x)), lab = (p, s, col) => T(Math.max(40, Math.min(320, p[0] + (p[0] >= cx ? 12 : -12))), Math.max(16, Math.min(248, p[1] + (p[1] > cy ? 20 : -12))), s, col, p[0] >= cx ? 'start' : 'end');
      const leg = (p, col) => ln([p[0], cy], p, col, 4) + ln([cx, cy], [p[0], cy], col, 2, '5 5');
      return `<svg viewBox="0 0 360 256" role="img" aria-label="${t('Two points on the unit circle', 'इकाई वृत्त पर दो बिंदु')}">${base(cx, cy, R)}${leg(A, '#0369A1')}${ln([cx, cy], A, '#0369A1')}${B ? leg(B, '#C2410C') + ln([cx, cy], B, '#C2410C') + dt(B, '#C2410C') + lab(B, o[1], '#C2410C') : ''}${dt(A, '#0369A1')}${B && Math.hypot(A[0] - B[0], A[1] - B[1]) < 8 ? '' : lab(A, 'x', '#0369A1')}</svg>`;
    }
    function sum() {
      const cx = 118, cy = 206, R = 176, X = S.x, Y = S.y, cy1 = Math.cos(rad(Y)), O = [cx, cy], Q1 = [cx + R * cy1 * Math.cos(rad(X)), cy - R * cy1 * Math.sin(rad(X))], P = [cx + R * Math.cos(rad(X + Y)), cy - R * Math.sin(rad(X + Y))], K = [P[0], Q1[1]], ar = (r, a, b, col) => { const n = 14; return b === a ? '' : `<path d="${Array.from({ length: n + 1 }, (_, i) => { const w = rad(a + ((b - a) * i) / n); return `${i ? 'L' : 'M'}${(cx + r * Math.cos(w)).toFixed(1)} ${(cy - r * Math.sin(w)).toFixed(1)}`; }).join('')}" fill="none" stroke="${col}" stroke-width="3"/>`; };
      return `<svg viewBox="0 0 360 226" role="img" aria-label="sin (x + y)"><path d="M6 ${cy}H350M${cx} 14V218" stroke="#8A8172" stroke-width="1.5"/>${ar(R, 0, 180, '#D9D2C5')}${ln(O, Q1, '#1C1B1A', 3)}${ln(Q1, P, '#6D28D9', 3)}${ln(O, P, '#1C1B1A', 2.5)}${ln([Q1[0], cy], Q1, '#0369A1', 6)}${ln(K, P, '#C2410C', 6)}${ln(K, Q1, '#8A8172', 1.5, '4 4')}${ln([P[0], cy], K, '#0369A1', 6, '2 9')}${ar(32, 0, X, '#0369A1')}${ar(46, X, X + Y, '#6D28D9')}${dt(P, '#E8702A', 8)}${X > 14 ? T(cx + 46 * Math.cos(rad(X / 2)), cy - 46 * Math.sin(rad(X / 2)) + 5, 'x', '#0369A1') : ''}${Y > 14 ? T(cx + 62 * Math.cos(rad(X + Y / 2)), cy - 62 * Math.sin(rad(X + Y / 2)) + 5, 'y', '#6D28D9') : ''}</svg>`;
    }
    function words() {
      if (c.mode === 'find') { const Q = q(), n = sols(Q).length, u = F[Q.fn](S.x); if (S.pins.size === n) return [`${[...S.pins].sort((a, b) => a - b).join('°, ')}°. ${t('Add or take away 360° for all the others.', 'बाक़ी सब के लिए 360° जोड़ो या घटाओ।')}`, 'ok']; return S.msg || [`${Q.fn} ${S.x}° = ${Number.isFinite(u) ? mi(u) : t('not defined', 'परिभाषित नहीं')}. ${t('Pinned', 'लगाई पिन')}: ${S.pins.size}`, '']; }
      if (c.mode === 'mirror') { const o = S.op === null ? null : OPS[c.ops[S.op]], y = o && o[0](S.x); return [`x = ${S.x}°: (cos, sin) = ${pq(S.x)}${o ? `<br>${o[1]} = ${mi(y)}°: (cos, sin) = ${pq(y)}` : ''}`, '']; }
      const a = F.sin(S.x) * F.cos(S.y), b = F.cos(S.x) * F.sin(S.y); return [`<span style="color:#0369A1">sin x cos y = ${mi(a, 3)}</span><br><span style="color:#C2410C">cos x sin y = ${mi(b, 3)}</span><br>sin (x + y) = sin ${S.x + S.y}° = ${mi(F.sin(S.x + S.y), 3)}`, q() && S.x === q()[0] && S.y === q()[1] ? 'ok' : ''];
    }
    function paint() { root.querySelector('.upt-box').innerHTML = { find, mirror, sum }[c.mode](); const [h, k] = words(), v = root.querySelector('.upt-note'); v.innerHTML = h; v.className = 'upt-note ' + k; root.querySelectorAll('[data-v]').forEach((b) => { b.textContent = S[b.dataset.v] + '°'; }); }
    function draw() {
      const Q = q(), sl = (k, max, st) => `<label><span>${k} = <b data-v="${k}"></b></span><input type="range" data-key="slider:${k}" min="0" max="${max}" step="${st}" value="${S[k]}"></label>`;
      root.innerHTML = `<div class="upt" data-key="bench">${c.asks && c.asks.length > 1 ? `<div class="upt-row" role="group">${c.asks.map((_, i) => `<button type="button" data-key="ask:${i}" aria-pressed="${i === S.i}">${i + 1}</button>`).join('')}</div>` : ''}${Q ? `<p class="upt-h">${c.mode === 'find' ? `${Q.fn} x = ${esc(Q.v)}` : `${t('Make', 'बनाओ:')} x = ${Q[0]}°, y = ${Q[1]}°`}</p>` : ''}<div class="upt-box"></div><p class="upt-note" aria-live="polite"></p>
        ${c.mode === 'find' ? sl('x', 345, 15) + `<div class="upt-row"><button type="button" class="go" data-key="pin">${t('Pin this angle', 'इस कोण पर पिन लगाओ')}</button></div>` : c.mode === 'mirror' ? sl('x', 360, 5) + `<div class="upt-row" data-key="op:*">${c.ops.map((o, i) => `<button type="button" data-key="op:${i}" aria-pressed="${i === S.op}">${OPS[o][1]}</button>`).join('')}</div>` : sl('x', 90, 15) + sl('y', 90, 15)}</div>`;
      paint();
    }
    const may = (k) => api.allowed(k) || api.allowed('bench');
    const input = (ev) => { const el = ev.target.closest('input[data-key]'); if (!el || dead) return; const k = el.dataset.key, p = k.slice(7); if (!may(k)) { el.value = S[p]; api.nudge(k); return; } S[p] = +el.value; S.msg = null; paint(); const Q = q(), hit = c.mode === 'sum' && Q && S.x === Q[0] && S.y === Q[1]; api.emit('changed'); if (hit) { api.record(`${S.x}° + ${S.y}°`); api.emit('hit:' + S.i); } };
    const click = (ev) => {
      const b = ev.target.closest('button[data-key]'); if (!b || dead) return; const k = b.dataset.key, out = []; if (!may(k) && !(k.startsWith('op:') && api.allowed('op:*'))) { api.nudge(k); return; }
      if (k === 'pin') { const Q = q(), s = sols(Q); if (s.includes(S.x)) { if (!S.pins.has(S.x)) { S.pins.add(S.x); out.push('found'); S.msg = [`${S.x}° ✓. ${s.length > S.pins.size ? t('There is another one.', 'एक और भी है।') : ''}`, 'ok']; if (S.pins.size === s.length) { out.push('all:' + S.i); api.record(`${Q.fn} x = ${Q.v}: ${s.join('°, ')}°`); } } } else { const u = F[Q.fn](S.x); S.msg = [`${Q.fn} ${S.x}° = ${Number.isFinite(u) ? mi(u) : t('not defined', 'परिभाषित नहीं')}. ${t('The point is not on the red line.', 'बिंदु लाल रेखा पर नहीं है।')}`, 'no']; out.push('miss'); } paint(); }
      else if (k.startsWith('ask:')) { S.i = +k.slice(4); S.pins.clear(); S.msg = null; if (c.mode === 'find') S.x = 0; out.push('picked:' + S.i); draw(); } else if (k.startsWith('op:')) { S.op = +k.slice(3); out.push('did:' + S.op); draw(); }
      out.forEach((e) => api.emit(e)); const f = [...root.querySelectorAll('button')].find((z) => z.dataset.key === k); if (f) f.focus({ preventScroll: true });
    };
    root.addEventListener('input', input); root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('input', input); root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'unitpoint', css, validate, keys, mount, demo: { mode: 'find', asks: [{ fn: 'sin', v: '1/2' }, { fn: 'cos', v: '−1/2' }, { fn: 'tan', v: '1' }] },
    meta: {
      id: 'unitpoint', colour: '#0369A1', tier: 'mid', name: t2('Unit point', 'इकाई वृत्त का बिंदु'),
      about: t2('Turn a point round the unit circle: pin every angle with a given sine, cosine or tangent, compare related angles, and see sin (x + y) built from two pieces.', 'बिंदु को इकाई वृत्त पर घुमाओ: दिए गए sin, cos या tan वाला हर कोण पिन करो, जुड़े हुए कोणों की तुलना करो, और sin (x + y) को दो टुकड़ों से बनते देखो।'),
      subjects: 'maths 11 (trigonometric functions, general solutions, sum formulas), maths 12 (inverse functions)',
      config: "{ mode: 'find', asks: [{ fn: 'sin'|'cos'|'tan', v: '1/2' }] } | { mode: 'mirror', ops: ['neg','90-','90+','180-','180+'], angle? } | { mode: 'sum', asks?: [[x, y]] }; angles are multiples of 15°",
      targets: ['bench', 'slider:x', 'slider:y', 'pin', 'ask:<n>', 'op:<n>', 'op:*'], events: ['changed', 'found', 'miss', 'all:<n>', 'picked:<n>', 'did:<n>', 'hit:<n>'],
      notes: 'bench allows every control, for steps that need the slider and the pin together. all:<n> fires when every angle from 0° up to 360° is pinned.',
    },
  });
})();
