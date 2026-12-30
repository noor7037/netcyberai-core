// Template: Significant figures desk.
//   count: tap the digits of a measured value that are significant; the desk gives the reason for every digit.
//   round: a calculation gives a long answer; move the cut until it keeps only what the data can support.
//   error: a sheet measured with ± in length and breadth; stretch both and watch the area spread.
// Arithmetic is exact (whole numbers, scaled), and a lone 5 rounds to the even digit, as NCERT Class 11 does.
// A whole number's trailing zeros are counted as not significant, also as NCERT does. Config:
//   { mode: 'count', numbers: ['0.002308', '4.700', …] (1-8, digits with at most one point) }
//   { mode: 'round', a: '4.237', op: '×'|'÷'|'+'|'−', b: '2.51', ua?, ub?, unit? (short unit strings) }
//   { mode: 'error', l, dl, b, db (numbers; each ± is at most a tenth of its length), unit?: 'cm' }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const NUM = /^(0|[1-9]\d{0,7})(\.\d{1,8})?$/, OPS = ['×', '÷', '+', '−'];
  // For each character of a number: is it significant, and why.
  function read(s) {
    const pt = s.indexOf('.'), first = s.search(/[1-9]/); let last = s.length - 1;
    if (pt < 0) while (last > 0 && s[last] === '0') last--;
    return [...s].map((ch, i) => (ch === '.' ? null : ch !== '0' ? { sig: true, why: 'non' } : i < first ? { sig: false, why: 'lead' } : i > last ? { sig: false, why: 'whole' } : /[1-9]/.test(s.slice(i)) ? { sig: true, why: 'mid' } : { sig: true, why: 'trail' }));
  }
  const sf = (s) => read(s).filter((x) => x && x.sig).length;
  const dp = (s) => (s.includes('.') ? s.length - s.indexOf('.') - 1 : 0);
  const P = (n) => 10n ** BigInt(n);
  function calc(a, op, b) {
    let x = BigInt(a.replace('.', '')), y = BigInt(b.replace('.', '')), sx = dp(a), sy = dp(b);
    if (op === '×') return { n: x * y, s: sx + sy, more: false };
    if (op === '÷') { const top = x * P(14 + sy), bot = y * P(sx); return { n: top / bot, s: 14, more: top % bot !== 0n }; }
    const s = Math.max(sx, sy); x *= P(s - sx); y *= P(s - sy);
    return { n: op === '+' ? x + y : x - y, s, more: false };
  }
  const show = (n, d) => { if (d <= 0) return String(n * P(-d)); const s = String(n).padStart(d + 1, '0'); return s.slice(0, -d) + '.' + s.slice(-d); };
  const lead = (r) => String(r.n).length - 1 - r.s; // power of ten of the first digit
  function round(r, d) { // to d decimal places; a lone 5 goes to the even digit
    if (d >= r.s) return { n: r.n * P(d - r.s), d };
    const c = P(r.s - d); let q = r.n / c; const two = (r.n % c) * 2n;
    if (two > c || (two === c && (r.more || q % 2n === 1n))) q += 1n;
    return { n: q, d };
  }
  // The decimal places the data supports: fewest significant figures for × and ÷, fewest decimal places for + and −.
  const want = (c) => { const r = calc(c.a, c.op, c.b); return c.op === '+' || c.op === '−' ? Math.min(dp(c.a), dp(c.b)) : Math.min(sf(c.a), sf(c.b)) - 1 - lead(r); };
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [], ok = { count: ['mode', 'numbers'], round: ['mode', 'a', 'op', 'b', 'ua', 'ub', 'unit'], error: ['mode', 'l', 'dl', 'b', 'db', 'unit'] }[c.mode];
    if (!ok) return ['mode must be count, round or error'];
    Object.keys(c).forEach((k) => { if (!ok.includes(k)) e.push('unknown key: ' + k); });
    if (c.mode === 'count') { if (!Array.isArray(c.numbers) || !c.numbers.length || c.numbers.length > 8) e.push('numbers: 1 to 8'); else c.numbers.forEach((n) => { if (typeof n !== 'string' || !NUM.test(n) || !/[1-9]/.test(n)) e.push(`numbers: "${n}" must be a plain positive number written as text`); }); }
    if (c.mode === 'round') {
      ['a', 'b'].forEach((k) => { if (typeof c[k] !== 'string' || !NUM.test(c[k]) || !/[1-9]/.test(c[k])) e.push(k + ' must be a plain positive number written as text'); });
      if (!OPS.includes(c.op)) e.push('op must be × ÷ + or −');
      if (!e.length && c.op === '−' && Number(c.a) <= Number(c.b)) e.push('a − b must be more than 0');
      if (!e.length && want(c) < 0) e.push('the rounded answer would need scientific notation; choose smaller numbers');
    }
    if (c.mode === 'error') { ['l', 'dl', 'b', 'db'].forEach((k) => { if (!(Number.isFinite(c[k]) && c[k] > 0)) e.push(k + ' must be a positive number'); }); if (!e.length && (c.dl > c.l / 10 || c.db > c.b / 10)) e.push('each ± must be at most a tenth of its length'); }
    ['ua', 'ub', 'unit'].forEach((k) => { if (c[k] != null && (typeof c[k] !== 'string' || c[k].length > 10)) e.push(k + ' must be a short unit'); });
    return e;
  }
  function keys(c) {
    if (c.mode === 'count') return { targets: ['digit:*', 'number:*', 'check'], events: ['marked', 'marked:right', 'count:right', 'count:wrong', 'number:*'] };
    if (c.mode === 'round') return { targets: ['keep:less', 'keep:more', 'keep:*', 'check'], events: ['cut', 'cut:right', 'round:right', 'round:wrong'] };
    return { targets: ['slider:l', 'slider:b', 'slider:*', 'largest', 'smallest'], events: ['moved', 'largest', 'smallest'] };
  }
  const css = `
.sfg { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); } .sfg > * { flex: 0 0 auto; }
.sfg-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: center; }
.sfg button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 14px; font: inherit; font-weight: 700; cursor: pointer; }
.sfg button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.sfg-pad { background: #FFFDF9; color: #1C1B1A; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 16px 8px; }
.sfg .sfg-d { min-width: 34px; padding: 0 4px; font-size: 26px; font-weight: 800; min-height: 52px; background: #fff; color: #1C1B1A; }
.sfg .sfg-d.no { border-color: #B42318; border-style: dashed; } .sfg .sfg-d.yes { border-color: #0F766E; border-width: 3px; }
.sfg-pt { font-size: 32px; font-weight: 800; }
.sfg-raw { display: flex; flex-wrap: wrap; justify-content: center; font-size: 24px; font-weight: 800; font-variant-numeric: tabular-nums; margin: 10px 0; }
.sfg-raw span { transition: opacity .2s; } .sfg-raw .off { opacity: .35; } .sfg-raw .cut { width: 3px; background: #E8702A; margin: 0 2px; border-radius: 2px; }
.sfg-big { text-align: center; font-size: 26px; font-weight: 800; margin: 4px 0; }
.sfg-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.sfg-note.ok { background: #E4F3EA; color: #1C1B1A; } .sfg-note.bad { background: #FBE6E3; color: #1C1B1A; }
.sfg ul { margin: 0; padding: 0 0 0 18px; font-size: 15px; } .sfg label { display: grid; gap: 4px; font-weight: 700; }
.sfg input[type=range] { width: 100%; min-height: 44px; accent-color: #E8702A; }
.sfg svg { width: 100%; max-width: 420px; display: block; margin: 0 auto; }
@media (prefers-reduced-motion: reduce) { .sfg * { animation: none !important; transition: none !important; } }`;
  const WHY = {
    non: t2('not zero, so it was measured', 'शून्य नहीं है, यानी नापा गया है'), mid: t2('a zero between significant digits counts', 'सार्थक अंकों के बीच का शून्य गिना जाता है'),
    lead: t2('a zero in front only places the point', 'आगे का शून्य सिर्फ़ दशमलव की जगह बताता है'), trail: t2('a zero at the end after a point was measured', 'दशमलव वाली संख्या के आख़िर का शून्य नापा गया है'),
    whole: t2('a zero at the end of a whole number does not count', 'पूर्ण संख्या के आख़िर का शून्य नहीं गिना जाता'),
  };
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi }));
    const btn = (k, h, on, cls, label) => `<button type="button" data-key="${k}"${cls ? ` class="${cls}"` : ''}${on == null ? '' : ` aria-pressed="${!!on}"`}${label ? ` aria-label="${esc(label)}"` : ''}>${h}</button>`;
    const S = { i: 0, on: new Set(), done: false, d: c.mode === 'round' ? want(c) + 3 : 0, l: c.l, b: c.b };
    let dead = false;
    if (c.mode === 'round') { const r = calc(c.a, c.op, c.b); if (S.d > r.s && !r.more) S.d = Math.max(r.s, want(c) + 1); }
    const right = () => { const r = read(c.numbers[S.i]); return r.every((x, i) => !x || x.sig === S.on.has(i)); };
    function count() {
      const s = c.numbers[S.i], r = read(s), ok = right();
      return `<div class="sfg-row">${c.numbers.map((n, i) => btn('number:' + i, esc(n), i === S.i)).join('')}</div>
        <div class="sfg-pad"><div class="sfg-row" style="gap:4px;flex-wrap:nowrap">${[...s].map((ch, i) => (ch === '.' ? '<span class="sfg-pt">.</span>' : btn('digit:' + i, ch, S.on.has(i), 'sfg-d' + (S.done ? (r[i].sig ? ' yes' : ' no') : ''), ch))).join('')}</div>
        <p class="sfg-big">${S.on.size} ${t('marked', 'चुने')}</p></div>
        <div class="sfg-row">${btn('check', t('Check my digits', 'मेरे अंक जाँचो'))}</div>
        ${S.done ? `<ul>${r.map((x, i) => (x ? `<li><b>${s[i]}</b> ${x.sig ? '✓' : '✗'} ${esc(api.t(WHY[x.why]))}</li>` : '')).join('')}</ul>` : ''}
        <p class="sfg-note ${S.done ? (ok ? 'ok' : 'bad') : ''}" aria-live="polite">${S.done ? (ok ? t('Right. Significant figures:', 'सही। सार्थक अंक:') : t('Compare with the reasons above. Significant figures:', 'ऊपर लिखी वजहों से मिलाओ। सार्थक अंक:')) + ' ' + sf(s) : t('Tap every digit that is significant.', 'जो अंक सार्थक हैं, उन सब पर टैप करो।')}</p>`;
    }
    function rnd() {
      const r = calc(c.a, c.op, c.b), v = round(r, S.d), w = want(c), add = c.op === '+' || c.op === '−', ok = S.d === w;
      const shown = Math.min(r.s, Math.max(10, S.d)), raw = show(r.n / P(r.s - shown), shown), pt = raw.indexOf('.') < 0 ? raw.length : raw.indexOf('.');
      const cut = S.d > 0 ? pt + 1 + S.d : pt;
      const row = (n, u) => `<b>${esc(n)}</b> ${esc(u || '')} <small>(${add ? dp(n) + ' ' + t('decimal places', 'दशमलव स्थान') : sf(n) + ' ' + t('sig. figures', 'सार्थक अंक')})</small>`;
      return `<div class="sfg-pad"><div class="sfg-row" style="gap:6px 12px">${row(c.a, c.ua)} <b style="font-size:24px">${c.op}</b> ${row(c.b, c.ub)}</div>
        <div class="sfg-raw" aria-label="${esc(raw)}">${[...raw].map((ch, i) => (i === cut ? '<i class="cut"></i>' : '') + `<span class="${i >= cut ? 'off' : ''}">${ch}</span>`).join('')}${r.more ? '<span class="off">…</span>' : ''}</div>
        <p class="sfg-big">${show(v.n, v.d)} ${esc(c.unit || '')}</p></div>
        <div class="sfg-row">${btn('keep:less', '← ' + t('Keep fewer', 'कम अंक रखो'))}${btn('keep:more', t('Keep more', 'ज़्यादा अंक रखो') + ' →')}${btn('check', t('Check', 'जाँचो'))}</div>
        <p class="sfg-note ${S.done ? (ok ? 'ok' : 'bad') : ''}" aria-live="polite">${S.done ? (ok ? t('Yes. The answer is now only as exact as the data.', 'हाँ। अब जवाब उतना ही सटीक है जितना डेटा।') : S.d > w ? t('Too many digits: the data was not measured that finely.', 'अंक ज़्यादा हैं: डेटा इतनी बारीकी से नापा ही नहीं गया।') : t('Too few digits: you have thrown away something measured.', 'अंक कम हैं: नापी हुई जानकारी फेंक दी।')) : t('Move the orange cut. Everything after it is dropped and rounded.', 'नारंगी लाइन खिसकाओ। उसके बाद के अंक हटकर राउंड हो जाते हैं।')}</p>`;
    }
    const f = (x, d = 2) => x.toFixed(d);
    function errDraw(first) {
      const u = esc(c.unit || 'cm'), A = c.l * c.b, a = S.l * S.b, pl = (c.dl / c.l) * 100, pb = (c.db / c.b) * 100, W = 250, H = Math.min(170, (W * c.b) / c.l), z = 12;
      const x = W + ((S.l - c.l) / c.dl) * z, y = H + ((S.b - c.b) / c.db) * z;
      const pic = `<svg viewBox="0 0 360 ${H + 70}" role="img" aria-label="${t('A sheet whose edges can be a little longer or shorter', 'एक शीट जिसके किनारे थोड़े बड़े या छोटे हो सकते हैं')}"><rect x="40" y="20" width="${W + z}" height="${H + z}" fill="#FBF1D3" stroke="#C2410C" stroke-dasharray="4 4"/><rect x="40" y="20" width="${x}" height="${y}" fill="#0F766E" fill-opacity=".28" stroke="#0F766E" stroke-width="2"/><rect x="40" y="20" width="${W - z}" height="${H - z}" fill="none" stroke="#C2410C" stroke-dasharray="4 4"/><text x="${40 + W / 2}" y="${H + 54}" text-anchor="middle" font-size="16" font-weight="700" fill="#1C1B1A">${f(S.l)} ${u}</text><text x="32" y="${20 + H / 2}" text-anchor="middle" font-size="16" font-weight="700" fill="#1C1B1A" transform="rotate(-90 32 ${20 + H / 2})">${f(S.b)} ${u}</text></svg>`;
      const info = `<p class="sfg-big">${f(a)} ${u}²</p><ul><li>${t('Middle values:', 'बीच के मान:')} ${c.l} × ${c.b} = ${f(A)}</li><li>${t('Smallest and largest:', 'सबसे छोटा और सबसे बड़ा:')} ${f((c.l - c.dl) * (c.b - c.db))}, ${f((c.l + c.dl) * (c.b + c.db))}</li><li>${f(pl, 1)}% + ${f(pb, 1)}% ≈ ${f(pl + pb, 1)}%, ± ${f((A * (pl + pb)) / 100, 1)} ${u}²</li></ul>`;
      if (!first) { root.querySelector('.sfg-pic').innerHTML = pic; root.querySelector('.sfg-info').innerHTML = info; root.querySelectorAll('input').forEach((i) => { i.value = S[i.dataset.v]; }); return ''; }
      const sl = (v, dv, n) => `<label>${n}: ${c[v]} ± ${c[dv]} ${u}<input type="range" data-key="slider:${v}" data-v="${v}" min="${c[v] - c[dv]}" max="${c[v] + c[dv]}" step="${c[dv] / 10}" value="${S[v]}"></label>`;
      return `<div class="sfg-pad"><div class="sfg-pic">${pic}</div><div class="sfg-info" aria-live="polite">${info}</div></div>${sl('l', 'dl', t('Length', 'लंबाई'))}${sl('b', 'db', t('Breadth', 'चौड़ाई'))}
        <div class="sfg-row">${btn('smallest', t('Smallest area', 'सबसे छोटा क्षेत्रफल'))}${btn('largest', t('Largest area', 'सबसे बड़ा क्षेत्रफल'))}</div><p class="sfg-note">${t('The edge bands are drawn wider than real so that you can see them.', 'किनारे की पट्टियाँ असली से चौड़ी बनाई हैं ताकि दिखें।')}</p>`;
    }
    const draw = () => { root.innerHTML = `<div class="sfg">${c.mode === 'count' ? count() : c.mode === 'round' ? rnd() : errDraw(true)}</div>`; };
    const click = (ev) => {
      const b = ev.target.closest('button[data-key]'); if (!b || dead) return;
      const k = b.dataset.key, [a, v] = k.split(':'), out = [];
      if (!api.allowed(k)) { api.nudge(k); return; }
      if (a === 'number') { S.i = +v; S.on.clear(); S.done = false; out.push(k); }
      if (a === 'digit') { const i = +v; if (S.on.has(i)) S.on.delete(i); else S.on.add(i); S.done = false; out.push('marked'); if (right()) out.push('marked:right'); }
      if (a === 'keep') { const r = calc(c.a, c.op, c.b), n = S.d + (v === 'more' ? 1 : -1); if (n < 0 || n > Math.min(8, r.more ? 8 : Math.max(r.s, want(c)))) return; if (n < S.d && n < -lead(r)) return; S.d = n; S.done = false; out.push('cut'); if (n === want(c)) out.push('cut:right'); }
      if (a === 'check') { S.done = true; const ok = c.mode === 'count' ? right() : S.d === want(c); out.push((c.mode === 'count' ? 'count:' : 'round:') + (ok ? 'right' : 'wrong')); api.record((c.mode === 'count' ? c.numbers[S.i] : `${c.a} ${c.op} ${c.b}`) + (ok ? ' ✓' : ' ✗')); }
      if (a === 'largest' || a === 'smallest') { const s = a === 'largest' ? 1 : -1; S.l = c.l + s * c.dl; S.b = c.b + s * c.db; errDraw(); api.emit(a); return; }
      draw(); out.forEach((e) => api.emit(e));
      const n = [...root.querySelectorAll('button')].find((x) => x.dataset.key === k); if (n) n.focus({ preventScroll: true });
    };
    const input = (ev) => { const i = ev.target.closest('input[data-v]'); if (!i || dead) return; if (!api.allowed(i.dataset.key)) { i.value = S[i.dataset.v]; api.nudge(i.dataset.key); return; } S[i.dataset.v] = +i.value; errDraw(); api.emit('moved'); };
    root.addEventListener('click', click); root.addEventListener('input', input); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.removeEventListener('input', input); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'sigfig', css, validate, keys, mount, demo: { mode: 'round', a: '4.237', op: '÷', b: '2.51', ua: 'g', ub: 'cm³', unit: 'g/cm³' },
    meta: {
      id: 'sigfig', colour: '#C2410C', tier: 'medium', name: t2('Significant figures desk', 'सार्थक अंक डेस्क'),
      about: t2('Mark the significant digits of a reading, cut a long answer to what the data supports, and see how small errors spread.', 'नाप के सार्थक अंक चुनो, लंबे जवाब को डेटा के हिसाब से काटो, और देखो छोटी ग़लती कैसे फैलती है।'),
      subjects: 'physics 9–12, chemistry 9–12 (measurement), maths 6–9 (rounding)',
      config: "{ mode: 'count', numbers: ['0.002308' ×1–8] } | { mode: 'round', a: '4.237', op: '×'|'÷'|'+'|'−', b: '2.51', ua?, ub?, unit? } | { mode: 'error', l, dl, b, db, unit? }",
      targets: ['digit:*', 'number:<i>', 'check', 'keep:less', 'keep:more', 'slider:<l|b>', 'largest', 'smallest'],
      events: ['marked', 'marked:right', 'count:right', 'count:wrong', 'number:<i>', 'cut', 'cut:right', 'round:right', 'round:wrong', 'moved', 'largest', 'smallest'],
      notes: 'Exact whole-number arithmetic; a lone 5 rounds to the even digit; trailing zeros of a whole number are not significant (NCERT Class 11). marked:right fires when exactly the right digits are chosen.',
    },
  });
})();
