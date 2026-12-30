// Template: Complex plane. Complex numbers are arrows and points on the plane, and the operations are movements of them.
//   place:  put a number a + ib at its point.
//   add:    find z + w or z − w; the parallelogram is drawn when the point is right.
//   move:   act on z with i, −1, a real number, the conjugate or another complex number, and watch it turn, stretch or flip.
//   circle: collect every whole-number point with a given modulus.
// All arithmetic is exact on whole numbers. Config: { mode: 'place', asks: [[a, b] ×1–6] } |
//   { mode: 'add', asks: [{ z: [a, b], w: [a, b], op: '+'|'−' } ×1–6] } | { mode: 'move', z: [a, b], ops: ['i'|'-i'|'-1'|'conj'|'2'|[a, b] ×1–5] } |
//   { mode: 'circle', n } (points with a² + b² = n)
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const M = 6, mi = (n) => String(n).replace('-', '−'), isInt = Number.isInteger;
  const pt = (p) => Array.isArray(p) && p.length === 2 && p.every(isInt), inn = (p) => pt(p) && p.every((v) => Math.abs(v) <= M);
  const nm = ([a, b]) => (!b ? mi(a) : `${a ? mi(a) + (b < 0 ? ' − ' : ' + ') : b < 0 ? '−' : ''}${Math.abs(b) === 1 ? '' : Math.abs(b)}i`);
  const mul = ([a, b], [c, d]) => [a * c - b * d, a * d + b * c];
  const NAMED = { i: [0, 1], '-i': [0, -1], '-1': [-1, 0], 2: [2, 0] };
  const doOp = (z, o) => (o === 'conj' ? [z[0], -z[1]] : mul(z, Array.isArray(o) ? o : NAMED[o]));
  const res = (q) => (q.op === '+' ? [q.z[0] + q.w[0], q.z[1] + q.w[1]] : [q.z[0] - q.w[0], q.z[1] - q.w[1]]);
  const ring = (n) => { const r = []; for (let a = -M; a <= M; a++) for (let b = -M; b <= M; b++) if (a * a + b * b === n) r.push(a + ',' + b); return r; };
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [], ok = { place: ['asks'], add: ['asks'], move: ['z', 'ops'], circle: ['n'] }[c.mode];
    if (!ok) return ['mode must be place, add, move or circle'];
    Object.keys(c).forEach((k) => { if (!['mode', ...ok].includes(k)) e.push('unknown key: ' + k); });
    if (ok[0] === 'asks') { if (!Array.isArray(c.asks) || !c.asks.length || c.asks.length > 6) return [...e, 'asks: 1 to 6']; c.asks.forEach((q, i) => { if (c.mode === 'place' ? !inn(q) : !q || !['+', '−'].includes(q.op) || !inn(q.z) || !inn(q.w) || !inn(res(q))) e.push(`asks ${i}: every point must lie from −6 to 6`); }); }
    if (c.mode === 'move') { if (!inn(c.z) || (!c.z[0] && !c.z[1])) e.push('z must be a point from −6 to 6, not 0'); if (!Array.isArray(c.ops) || !c.ops.length || c.ops.length > 5 || c.ops.some((o) => !(o === 'conj' || (typeof o === 'string' && NAMED[o]) || (pt(o) && (o[0] || o[1]))))) e.push('ops: 1 to 5 of i, -i, -1, 2, conj or [a, b]'); }
    if (c.mode === 'circle' && (!isInt(c.n) || c.n < 1 || c.n > 36 || !ring(c.n).length)) e.push('n must be a sum of two squares up to 36');
    return e;
  }
  const keys = (c) => ({ targets: c.mode === 'move' ? [...c.ops.map((_, i) => 'op:' + i), 'op:*', 'clear'] : ['point:*', ...(c.asks || []).map((_, i) => 'ask:' + i)], events: c.mode === 'move' ? ['moved', 'home', 'off', ...c.ops.map((_, i) => 'did:' + i)] : c.mode === 'circle' ? ['found', 'miss', 'all'] : ['miss', ...c.asks.flatMap((_, i) => ['picked:' + i, 'right:' + i])] });
  const css = `
.agd > * { flex: 0 0 auto; }
.agd { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.agd-row { display: flex; flex-wrap: wrap; gap: 8px; }
.agd button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 14px; font: inherit; font-weight: 700; font-size: 16px; cursor: pointer; }
.agd button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.agd-box { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 4px; } .agd-box svg { display: block; width: 100%; max-width: 480px; margin: 0 auto; cursor: crosshair; touch-action: manipulation; } .agd-box svg:focus-visible { outline: 3px solid #0369A1; }
.agd-z { transition: transform .7s ease-in-out; } @media (prefers-reduced-motion: reduce) { .agd-z { transition: none; } }
.agd-h { margin: 0; font-weight: 700; font-size: 18px; text-align: center; } .agd-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 700; font-size: 16px; min-height: 44px; } .agd-note.ok { background: #E4F3EA; color: #1C1B1A; } .agd-note.no { background: #FBE6E3; color: #1C1B1A; }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), S = { i: 0, at: null, cur: [0, 0], z: c.z, path: c.z ? [c.z] : [], got: new Set(), msg: null }; let dead = false;
    const X = (a) => 180 + a * 27, Y = (b) => 180 - b * 27;
    const arrow = (p, col, w = 3.5, from = [0, 0], dash = '') => `<path d="M${X(from[0])} ${Y(from[1])}L${X(p[0])} ${Y(p[1])}" stroke="${col}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
    const dot = (p, col, s) => { const r = p[0] > 3, up = p[1] >= 0; return `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="7" fill="${col}" stroke="#FFFDF9" stroke-width="2"/>${s ? `<text x="${X(p[0]) + (r ? -4 : 4)}" y="${Y(p[1]) + (up ? -12 : 24)}" text-anchor="${r ? 'end' : 'start'}" font-size="15" font-weight="800" fill="${col}" stroke="#FFFDF9" stroke-width="4" paint-order="stroke">${s}</text>` : ''}`; };
    const goal = () => (c.mode === 'place' ? c.asks[S.i] : res(c.asks[S.i])), ok = () => S.at && goal() && S.at[0] === goal()[0] && S.at[1] === goal()[1];
    function plane() {
      let g = '', s = '';
      for (let v = -M; v <= M; v++) g += `<path d="M${X(v)} 12V348M12 ${Y(v)}H348" stroke="#EFE9DD" stroke-width="1"/>${v && v % 2 === 0 ? `<text x="${X(v)}" y="${Y(0) + 17}" text-anchor="middle" font-size="13" font-weight="700" fill="#5B5546">${mi(v)}</text><text x="${X(0) - 6}" y="${Y(v) + 5}" text-anchor="end" font-size="13" font-weight="700" fill="#5B5546">${nm([0, v])}</text>` : ''}`;
      if (c.mode === 'circle') { const all = S.got.size === ring(c.n).length; s = `${all ? `<circle cx="180" cy="180" r="${27 * Math.sqrt(c.n)}" fill="none" stroke="#0F766E" stroke-width="3"/>` : ''}${[...S.got].map((k) => { const p = k.split(',').map(Number); return arrow(p, '#E8702A', 1.5) + dot(p, '#C2410C'); }).join('')}`; }
      else if (c.mode === 'move') { const p = S.path; s = p.slice(0, -1).slice(-6).map((q) => arrow(q, '#B9B09E', 2, [0, 0], '5 5') + dot(q, '#8A8172')).join('') + arrow(S.z, '#C2410C', 4) + dot(S.z, '#C2410C', nm(S.z)); }
      else { const q = c.asks[S.i], good = ok(); if (c.mode === 'add') { const w = q.op === '+' ? q.w : q.w.map((v) => -v); s = (good ? arrow(S.at, '#0369A1', 2, w, '5 5') + arrow(S.at, '#6D28D9', 2, q.z, '5 5') : '') + arrow(q.z, '#0369A1') + arrow(w, '#6D28D9') + dot(q.z, '#0369A1', 'z') + dot(w, '#6D28D9', q.op === '+' ? 'w' : '−w'); } if (S.at) s += good ? arrow(S.at, '#C2410C', 4) + dot(S.at, '#C2410C', nm(S.at)) : dot(S.at, '#B42318', nm(S.at)); }
      const cur = c.mode === 'move' ? '' : `<path class="agd-cur" d="M${X(S.cur[0]) - 9} ${Y(S.cur[1])}h18M${X(S.cur[0])} ${Y(S.cur[1]) - 9}v18" stroke="#1C1B1A" stroke-width="1.5" opacity=".55"/>`;
      return `<svg viewBox="0 0 360 360" ${c.mode === 'move' ? 'role="img"' : 'tabindex="0" role="application" data-key="point:*"'} aria-label="${t('Complex plane. Arrow keys move, Enter places.', 'सम्मिश्र तल। तीर वाली कुंजियों से चलो, Enter से रखो।')}">${g}<path d="M12 180H348M180 12V348" stroke="#1C1B1A" stroke-width="2"/><text x="346" y="172" text-anchor="end" font-size="13" font-weight="800" fill="#1C1B1A">${t('Real', 'वास्तविक')}</text><text x="188" y="24" font-size="13" font-weight="800" fill="#1C1B1A">${t('Imaginary', 'काल्पनिक')}</text>${s}${cur}</svg>`;
    }
    const opn = (o) => (o === 'conj' ? t('conjugate', 'संयुग्मी') : '× ' + (Array.isArray(o) ? `(${nm(o)})` : { i: 'i', '-i': '(−i)', '-1': '(−1)', 2: '2' }[o]));
    const m2 = (z) => z[0] * z[0] + z[1] * z[1], rt = (n) => { const r = Math.sqrt(n); return isInt(r) ? String(r) : '√' + n; };
    function draw() {
      const q = c.asks && c.asks[S.i], good = c.asks && ok();
      const head = c.mode === 'place' ? `${t('Put this number on the plane:', 'इस संख्या को तल पर रखो:')} ${nm(q)}` : c.mode === 'add' ? `z = ${nm(q.z)}, w = ${nm(q.w)}. ${t('Tap', 'टैप करो:')} z ${q.op} w` : c.mode === 'circle' ? `${t('Find every point with', 'वे सारे बिंदु ढूँढो जिनके लिए')} |z| = ${rt(c.n)}` : `z = ${nm(S.z)}`;
      const note = c.mode === 'move' ? [S.msg || `|z| = ${rt(m2(S.z))}`, S.msg ? 'ok' : ''] : c.mode === 'circle' ? (S.got.size === ring(c.n).length ? [`${t('All', 'सारे')} ${S.got.size}. ${t('They lie on one circle round 0.', 'ये 0 के चारों ओर एक ही वृत्त पर हैं।')}`, 'ok'] : S.msg || [`${S.got.size} ${t('found', 'मिले')}`, '']) : good ? [c.mode === 'place' ? `Re z = ${mi(S.at[0])}, Im z = ${mi(S.at[1])}` : `(${mi(q.z[0])} ${q.op} ${q.w[0] < 0 ? `(${mi(q.w[0])})` : q.w[0]}) + (${mi(q.z[1])} ${q.op} ${q.w[1] < 0 ? `(${mi(q.w[1])})` : q.w[1]})i = ${nm(S.at)}`, 'ok'] : S.msg || [t('Real part along, imaginary part up or down.', 'वास्तविक भाग दाएँ-बाएँ, काल्पनिक भाग ऊपर-नीचे।'), ''];
      root.innerHTML = `<div class="agd">${c.asks && c.asks.length > 1 ? `<div class="agd-row" role="group">${c.asks.map((_, i) => `<button type="button" data-key="ask:${i}" aria-pressed="${i === S.i}">${i + 1}</button>`).join('')}</div>` : ''}<p class="agd-h">${head}</p><div class="agd-box">${plane()}</div>
        <p class="agd-note ${note[1]}" aria-live="polite">${note[0]}</p>${c.mode === 'move' ? `<div class="agd-row" data-key="op:*">${c.ops.map((o, i) => `<button type="button" data-key="op:${i}">${opn(o)}</button>`).join('')}<button type="button" data-key="clear">${t('Back to start', 'शुरू पर लौटो')}</button></div>` : ''}</div>`;
    }
    function tap(p) {
      if (!api.allowed('point:*')) { api.nudge('point:*'); return; }
      const out = []; S.cur = p; S.msg = null;
      if (c.mode === 'circle') { const k = p.join(','), n = m2(p); if (n !== c.n) { S.msg = [`|${nm(p)}|² = ${p[0] * p[0]} + ${p[1] * p[1]} = ${n}, ${t('not', 'जो यह नहीं है:')} ${c.n}`, 'no']; out.push('miss'); } else if (!S.got.has(k)) { S.got.add(k); S.msg = [`|${nm(p)}|² = ${p[0] * p[0]} + ${p[1] * p[1]} = ${n} ✓ (${S.got.size})`, 'ok']; out.push('found'); if (S.got.size === ring(c.n).length) { out.push('all'); api.celebrate(); api.record(`${S.got.size} ✓`); } } }
      else { S.at = p; if (ok()) { out.push('right:' + S.i); api.record(nm(p) + ' ✓'); } else { S.msg = [`${t('This point is', 'यह बिंदु है')} ${nm(p)}.`, 'no']; out.push('miss'); } }
      draw(); out.forEach((e) => api.emit(e)); const f = root.querySelector('svg[tabindex]'); if (f) f.focus({ preventScroll: true });
    }
    const click = (ev) => {
      if (dead) return; const svg = ev.target.closest('svg[tabindex]');
      if (svg) { const r = svg.getBoundingClientRect(), k = 360 / r.width, a = Math.round(((ev.clientX - r.left) * k - 180) / 27), b = Math.round((180 - (ev.clientY - r.top) * k) / 27); if (Math.abs(a) <= M && Math.abs(b) <= M) tap([a + 0, b + 0]); return; }
      const e = ev.target.closest('button[data-key]'); if (!e) return; const k = e.dataset.key, out = []; if (!api.allowed(k) && !(k.startsWith('op:') && api.allowed('op:*'))) { api.nudge(k); return; }
      if (k === 'clear') { S.z = c.z; S.path = [c.z]; S.msg = null; } else if (k.startsWith('ask:')) { S.i = +k.slice(4); S.at = null; S.msg = null; S.cur = [0, 0]; out.push('picked:' + S.i); }
      else {
        const j = +k.slice(3), o = c.ops[j], z = doOp(S.z, o);
        if (!inn(z)) { S.msg = `${nm(z)}: ${t('off this picture. Go back to the start.', 'इस चित्र से बाहर। शुरू पर लौटो।')}`; out.push('off'); }
        else { S.msg = `${o === 'conj' ? `z̄ = ${nm(z)}` : `(${nm(S.z)}) ${opn(o)} = ${nm(z)}`}. |z| = ${rt(m2(z))}`; S.z = z; S.path.push(z); out.push('moved', 'did:' + j); if (z[0] === c.z[0] && z[1] === c.z[1]) out.push('home'); api.record(S.msg.replace(/<[^>]+>/g, '')); }
      }
      draw(); out.forEach((x) => api.emit(x)); const f = [...root.querySelectorAll('button')].find((z) => z.dataset.key === k); if (f) f.focus({ preventScroll: true });
    };
    const key = (ev) => {
      if (dead || !ev.target.closest('svg[tabindex]')) return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key];
      if (d) { ev.preventDefault(); const p = [S.cur[0] + d[0], S.cur[1] + d[1]]; if (!inn(p)) return; S.cur = p; root.querySelector('.agd-cur').setAttribute('d', `M${X(p[0]) - 9} ${Y(p[1])}h18M${X(p[0])} ${Y(p[1]) - 9}v18`); } else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tap(S.cur); }
    };
    root.addEventListener('click', click); root.addEventListener('keydown', key); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.removeEventListener('keydown', key); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'argand', css, validate, keys, mount, demo: { mode: 'move', z: [3, 2], ops: ['i', '-1', 'conj'] },
    meta: {
      id: 'argand', colour: '#6D28D9', tier: 'mid', name: t2('Complex plane', 'सम्मिश्र तल'),
      about: t2('Place complex numbers, add them as arrows, turn them with i, flip them with the conjugate, and find all with one modulus.', 'सम्मिश्र संख्याओं को तल पर रखो, तीर की तरह जोड़ो, i से घुमाओ, संयुग्मी से पलटो, और एक ही मापांक वाली सारी ढूँढो।'),
      subjects: 'maths 11–12 (complex numbers, vectors in a plane)',
      config: "{ mode: 'place', asks: [[a, b]] } | { mode: 'add', asks: [{ z: [a, b], w: [a, b], op: '+'|'−' }] } | { mode: 'move', z: [a, b], ops: ['i','-i','-1','2','conj',[a, b]] } | { mode: 'circle', n: a² + b² }; points from −6 to 6",
      targets: ['point:*', 'ask:<n>', 'op:<n>', 'op:*', 'clear'], events: ['miss', 'right:<n>', 'picked:<n>', 'moved', 'did:<n>', 'home', 'off', 'found', 'all'],
      notes: 'home fires when z is back at its first place, for example after four turns by i. The plane is tapped at whole-number points; arrow keys and Enter do the same.',
    },
  });
})();
