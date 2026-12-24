// Template: Venn board. A rectangle U with one, two or three circles; every part of it is a region the child can tap.
//   place:  put each member of U in the right region, then read any set off the board.
//   shade:  shade exactly the regions of an expression such as A − B or (A ∪ B)′.
//   law:    shade the left side, then the right side; the board says whether the two pictures are the same set.
//   count:  fill in how many members each region holds until every given fact is true.
// A region is known by the circles it lies in, and every expression is worked out region by region, so the board can
// only call a law true when it is true. Mixed operations need brackets, as they do on paper. Config:
//   { mode: 'place', sets: 1-3, members: [..], A: [..], B: [..], C: [..], asks: [expression] }
//   { mode: 'shade', sets: 1-3, asks: [expression], members?, A?, B?, C? }
//   { mode: 'law', sets: 1-3, laws: [[left, right]] }
//   { mode: 'count', sets: 1-3, names: { A: {en,hi}, … }, givens: [{ expr, n }] }
// Expressions use A B C U φ ∪ ∩ − ′ and brackets.
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const LET = ['A', 'B', 'C'], COL = ['#0369A1', '#C2410C', '#6D28D9'];
  const CIR = { 1: [[180, 128, 76]], 2: [[140, 128, 76], [220, 128, 76]], 3: [[142, 100, 68], [218, 100, 68], [180, 164, 68]] };
  const TAG = { 1: [[104, 52]], 2: [[80, 50], [280, 50]], 3: [[68, 50], [292, 50], [106, 230]] };
  const EDGE = [[28, 70], [332, 70], [28, 110], [332, 110], [28, 150], [332, 150], [28, 190], [332, 190], [28, 226], [332, 226]];
  const SLOT = {
    1: [EDGE, [[180, 90], [150, 120], [210, 120], [180, 128], [150, 156], [210, 156], [180, 170]]],
    2: [EDGE, [[92, 112], [92, 144], [116, 84], [116, 174], [120, 129]], [[268, 112], [268, 144], [244, 84], [244, 174], [240, 129]], [[180, 90], [180, 116], [180, 142], [180, 168]]],
    3: [EDGE, [[104, 82], [98, 110], [126, 58]], [[256, 82], [262, 110], [234, 58]], [[180, 66], [180, 88]], [[180, 208], [150, 200], [210, 200]], [[132, 138], [146, 158]], [[228, 138], [214, 158]], [[180, 116], [180, 138]]],
  };
  // Reads an expression into a list of true/false, one for each region. Throws a plain message when it cannot.
  function evaluate(src, n) {
    const s = [...String(src).replace(/\s+/g, '')]; let i = 0;
    const R = Array.from({ length: 1 << n }, (_, r) => r);
    function atom() {
      const c = s[i++]; let v;
      if (c === '(') { v = expr(); if (s[i++] !== ')') throw new Error('a bracket is not closed'); }
      else if (c === 'U') v = R.map(() => true);
      else if (c === 'φ') v = R.map(() => false);
      else if (LET.slice(0, n).includes(c)) v = R.map((r) => !!(r >> LET.indexOf(c) & 1));
      else throw new Error(`"${c || 'end'}" is not expected`);
      while (s[i] === '′') { i++; v = v.map((x) => !x); }
      return v;
    }
    function expr() {
      let v = atom(), op = null;
      while (['∪', '∩', '−'].includes(s[i])) {
        const o = s[i++]; if (op && (op !== o || o === '−')) throw new Error('use brackets when operations are mixed');
        op = o; const w = atom();
        v = v.map((x, k) => (o === '∪' ? x || w[k] : o === '∩' ? x && w[k] : x && !w[k]));
      }
      return v;
    }
    const v = expr(); if (i < s.length) throw new Error(`"${s[i]}" is not expected`);
    return v;
  }
  const same = (a, b) => a.every((x, i) => !!x === !!b[i]);
  const home = (c, x) => LET.slice(0, c.sets).reduce((r, l, i) => r + ((c[l] || []).includes(x) ? 1 << i : 0), 0);
  // The one solution of the counting facts, or null when there is none, more than one, or a count is not 0, 1, 2, …
  function solve(c) {
    const m = 1 << c.sets, M = c.givens.map((g) => [...evaluate(g.expr, c.sets).map(Number), g.n]);
    let row = 0;
    for (let col = 0; col < m; col++) {
      const p = M.findIndex((r, i) => i >= row && Math.abs(r[col]) > 1e-9); if (p < 0) return null;
      [M[row], M[p]] = [M[p], M[row]]; const d = M[row][col]; M[row] = M[row].map((x) => x / d);
      M.forEach((r, i) => { if (i !== row && r[col]) { const f = r[col]; M[i] = r.map((x, k) => x - f * M[row][k]); } });
      row++;
    }
    if (M.slice(row).some((r) => Math.abs(r[m]) > 1e-9)) return null;
    const x = M.slice(0, m).map((r) => Math.round(r[m] * 1e6) / 1e6);
    return x.every((v) => Number.isInteger(v) && v >= 0) ? x : null;
  }
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [], ok = { place: ['members', 'A', 'B', 'C', 'asks'], shade: ['asks', 'members', 'A', 'B', 'C'], law: ['laws'], count: ['names', 'givens'] }[c.mode];
    if (!ok) return ['mode must be place, shade, law or count'];
    Object.keys(c).forEach((k) => { if (!['mode', 'sets', ...ok].includes(k)) e.push('unknown key: ' + k); });
    if (![1, 2, 3].includes(c.sets)) return [...e, 'sets must be 1, 2 or 3'];
    const tryX = (x, at) => { try { evaluate(x, c.sets); } catch (er) { e.push(`${at} "${x}": ${er.message}`); } };
    const list = (k, lo, hi) => { if (!Array.isArray(c[k]) || c[k].length < lo || c[k].length > hi) { e.push(`${k}: ${lo} to ${hi} entries`); return []; } return c[k]; };
    if (c.mode === 'place' || c.members) {
      const M = list('members', 1, 12); if (new Set(M).size !== M.length) e.push('members must all be different');
      LET.forEach((l, i) => { if (i >= c.sets) { if (c[l]) e.push(`${l} is given but sets is ${c.sets}`); } else if (!Array.isArray(c[l])) e.push(`${l} must be a list`); else c[l].forEach((x) => { if (!M.includes(x)) e.push(`${l}: ${x} is not in members`); }); });
      if (!e.length) for (let r = 0; r < 1 << c.sets; r++) { const k = M.filter((x) => home(c, x) === r).length; if (k > SLOT[c.sets][r].length) e.push(`region ${r} would hold ${k} members; it has room for ${SLOT[c.sets][r].length}`); }
    }
    if (c.mode === 'place' || c.mode === 'shade') list('asks', 1, 8).forEach((x) => tryX(x, 'asks'));
    if (c.mode === 'law') list('laws', 1, 8).forEach((p) => { if (!Array.isArray(p) || p.length !== 2) e.push('each law is [left, right]'); else { p.forEach((x) => tryX(x, 'laws')); try { if (!evaluate(p[0], c.sets).some(Boolean)) e.push(`laws "${p[0]}": the left side must not be empty; put φ on the right`); } catch (er) { /* reported above */ } } });
    if (c.mode === 'count') {
      LET.slice(0, c.sets).forEach((l) => { if (!c.names || !c.names[l] || !c.names[l].en || !c.names[l].hi) e.push(`names.${l} needs en and hi`); });
      list('givens', 1 << c.sets, 10).forEach((g) => { if (!g || !Number.isInteger(g.n) || g.n < 0) e.push('each given needs expr and a whole number n'); else tryX(g.expr, 'givens'); });
      if (!e.length && !solve(c)) e.push('the givens must fix every region at one whole number that is not negative');
    }
    return e;
  }
  function keys(c) {
    const reg = Array.from({ length: 1 << c.sets }, (_, r) => r);
    if (c.mode === 'count') return { targets: ['count:*', 'clear'], events: ['changed', 'solved'] };
    const T = ['region:*', ...reg.map((r) => 'region:' + r), 'clear'];
    if (c.mode === 'place') return { targets: ['region:*', ...reg.map((r) => 'region:' + r), 'member:*', 'clear', ...c.asks.map((_, i) => 'show:' + i), 'show:*'], events: ['placed', 'misplaced', 'placed:all', ...c.asks.map((_, i) => 'shown:' + i)] };
    if (c.mode === 'shade') return { targets: [...T, ...c.asks.map((_, i) => 'ask:' + i), 'ask:*'], events: ['shaded', ...c.asks.flatMap((_, i) => ['picked:' + i, 'right:' + i])] };
    return { targets: [...T, ...c.laws.map((_, i) => 'law:' + i), 'law:*'], events: ['shaded', ...c.laws.flatMap((p, i) => ['picked:' + i, 'left:' + i, (same(evaluate(p[0], c.sets), evaluate(p[1], c.sets)) ? 'same:' : 'differ:') + i])] };
  }
  const css = `
.vnb > * { flex: 0 0 auto; }
.vnb { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.vnb-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.vnb button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 12px; font: inherit; font-weight: 700; font-size: 16px; cursor: pointer; }
.vnb button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.vnb button.used { opacity: .45; }
.vnb-h { margin: 0; font-weight: 700; font-size: 18px; }
.vnb-board { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 6px; color: #1C1B1A; }
.vnb-board svg { display: block; width: 100%; max-width: 520px; margin: 0 auto; }
.vnb-reg { cursor: pointer; fill: #FFFDF9; transition: fill .25s; } .vnb-reg.on { fill: #F8C9A9; } .vnb-reg:hover { fill: #FBF1D3; } .vnb-reg.on:hover { fill: #F5B78D; } .vnb-reg:focus { outline: none; fill: #FBF1D3; } .vnb-reg.on:focus { fill: #F5B78D; }
.vnb-new { animation: vnb-pop .35s ease-out; transform-box: fill-box; transform-origin: center; }
@keyframes vnb-pop { from { transform: scale(2); opacity: .1; } }
.vnb-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.vnb-note.ok { background: #E4F3EA; color: #1C1B1A; } .vnb-note.no { background: #FBE6E3; color: #1C1B1A; }
.vnb-two { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; } .vnb-two > div { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 12px; padding: 4px; text-align: center; font-weight: 700; color: #1C1B1A; } .vnb-two > .now { border-color: #C2410C; }
.vnb-cnt { display: grid; grid-template-columns: 1fr auto; gap: 6px 8px; align-items: center; } .vnb-cnt > span { font-weight: 700; font-size: 15px; } .vnb-st { display: flex; gap: 4px; align-items: center; } .vnb-st button { padding: 0 4px; font-size: 14px; } .vnb-st b { min-width: 30px; text-align: center; font-size: 18px; }
.vnb-fact { display: flex; gap: 8px; justify-content: space-between; padding: 6px 10px; border-radius: 10px; background: #F4EFE7; color: #1C1B1A; font-weight: 700; } .vnb-fact.ok { background: #E4F3EA; }
@media (prefers-reduced-motion: reduce) { .vnb * { animation: none !important; transition: none !important; } }`;
  let uid = 0;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), id = 'vnb' + ++uid, n = c.sets, RG = Array.from({ length: 1 << n }, (_, r) => r);
    const S = { i: 0, on: RG.map(() => false), side: 0, L: null, put: {}, cur: (c.members || [])[0], show: -1, msg: null, last: null, num: RG.map(() => 0) };
    let dead = false;
    const where = (r) => { // the region in words
      const inn = LET.slice(0, n).filter((_, i) => r >> i & 1), out = LET.slice(0, n).filter((_, i) => !(r >> i & 1));
      if (!inn.length) return n === 1 ? t2('outside A', 'A के बाहर') : t2('outside ' + out.join(', '), out.join(', ') + ' सबके बाहर');
      if (!out.length) return n === 1 ? t2('inside A', 'A के अंदर') : t2('in ' + inn.join(' and '), inn.join(' और ') + ' सबमें');
      return t2(`in ${inn.join(' and ')}, not in ${out.join(' or ')}`, `${inn.join(' और ')} में, ${out.join(' या ')} में नहीं`);
    };
    const W = (r) => esc(api.t(where(r)));
    function svg(on, o = {}) {
      const k = id + (o.k || 'm'), C = CIR[n];
      const defs = C.map(([x, y, r], i) => `<clipPath id="${k}i${i}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath><clipPath id="${k}o${i}"><path clip-rule="evenodd" d="M0 0H360V250H0ZM${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z"/></clipPath>`).join('');
      const reg = RG.map((r) => C.reduce((h, _, i) => `<g clip-path="url(#${k}${r >> i & 1 ? 'i' : 'o'}${i})">${h}</g>`, `<rect x="7" y="7" width="346" height="236" rx="12" class="vnb-reg${on[r] ? ' on' : ''}"${o.tap ? ` data-key="region:${r}" role="button" tabindex="0" aria-pressed="${!!on[r]}" aria-label="${W(r)}"` : ''}/>`)).join('');
      const used = {}, mem = (o.members || []).map((x) => { const r = home(c, x), [px, py] = SLOT[n][r][used[r] = (used[r] ?? -1) + 1]; return `<text x="${px}" y="${py + 6}" text-anchor="middle" font-size="17" font-weight="700" fill="#1C1B1A" pointer-events="none"${x === S.last ? ' class="vnb-new"' : ''}>${esc(x)}</text>`; }).join('');
      const nums = o.nums ? RG.map((r) => { const [px, py] = r ? n === 2 ? [[96, 134], [264, 134], [180, 134]][r - 1] : SLOT[n][r][0] : [334, 226]; return `<text x="${px}" y="${py}" text-anchor="middle" font-size="20" font-weight="800" fill="#1C1B1A" pointer-events="none">${o.nums[r]}</text>`; }).join('') : '';
      return `<svg viewBox="0 0 360 250"${o.tap ? '' : ` role="img" aria-label="${t('Venn diagram', 'वेन आरेख')}"`}><defs>${defs}</defs>${reg}<rect x="7" y="7" width="346" height="236" rx="12" fill="none" stroke="#1C1B1A" stroke-width="2" pointer-events="none"/>${C.map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${COL[i]}" stroke-width="3" pointer-events="none"/><text x="${TAG[n][i][0]}" y="${TAG[n][i][1]}" text-anchor="middle" font-size="20" font-weight="800" fill="${COL[i]}" pointer-events="none">${LET[i]}</text>`).join('')}<text x="24" y="32" text-anchor="middle" font-size="18" font-weight="800" fill="#1C1B1A" pointer-events="none">U</text>${mem}${nums}</svg>`;
    }
    const btn = (key, html, on, cls) => `<button type="button" data-key="${esc(key)}"${on == null ? '' : ` aria-pressed="${!!on}"`}${cls ? ` class="${cls}"` : ''}>${html}</button>`;
    const note = (html, cls) => `<p class="vnb-note ${cls || ''}" aria-live="polite">${html}</p>`;
    const roster = (v) => { const m = (c.members || []).filter((x) => v[home(c, x)]); return m.length ? `{${m.map(esc).join(', ')}}` : 'φ'; };
    const goal = () => evaluate(c.mode === 'law' ? c.laws[S.i][S.side > 1 ? 1 : S.side] : c.asks[S.i], n);
    function place() {
      const left = c.members.filter((x) => !(x in S.put)), all = !left.length, v = S.show >= 0 ? evaluate(c.asks[S.show], n) : RG.map(() => false);
      return `<p class="vnb-h">${LET.slice(0, n).map((l) => `${l} = {${c[l].map(esc).join(', ')}}`).join('<br>')}</p>
        <div class="vnb-row" role="group" aria-label="${t('Members of U', 'U के अवयव')}">${c.members.map((x) => btn('member:' + x, esc(x), x === S.cur && !all, x in S.put ? 'used' : '')).join('')}</div>
        <div class="vnb-board">${svg(v, { tap: true, members: c.members.filter((x) => x in S.put) })}</div>
        ${all ? `<div class="vnb-row">${c.asks.map((x, i) => btn('show:' + i, esc(x), i === S.show)).join('')}</div>` : ''}
        ${note(S.show >= 0 ? `${esc(c.asks[S.show])} = ${roster(v)}` : S.msg ? S.msg[0] : all ? t('Every member is in its place. Now tap a set to read it.', 'हर अवयव अपनी जगह पर है। अब किसी समुच्चय पर टैप करके उसे पढ़ो।') : t('Where does this go:', 'यह कहाँ जाएगा:') + ` <b>${esc(S.cur)}</b>?`, S.show >= 0 ? 'ok' : S.msg ? S.msg[1] : '')}`;
    }
    function shade() {
      const ok = same(S.on, goal());
      return `<div class="vnb-row" role="group">${c.asks.map((x, i) => btn('ask:' + i, esc(x), i === S.i)).join('')}</div><p class="vnb-h">${t('Shade', 'रंग भरो')}: ${esc(c.asks[S.i])}</p>
        <div class="vnb-board">${svg(S.on, { tap: true, members: c.members })}</div><div class="vnb-row">${btn('clear', t('Clear', 'साफ़ करो'))}</div>
        ${note(ok ? t('That is exactly', 'यही है') + ` ${esc(c.asks[S.i])}` + (c.members ? ` = ${roster(S.on)}` : '') : S.msg ? S.msg[0] : t('Tap a part to shade it. Tap again to remove it.', 'किसी हिस्से पर टैप करके रंग भरो। दोबारा टैप करने से रंग हट जाएगा।'), ok ? 'ok' : S.msg ? S.msg[1] : '')}`;
    }
    function law() {
      const [l, r] = c.laws[S.i], fin = S.side > 1, eq = fin && same(S.L, S.on);
      const mini = (x, v, now, k) => `<div class="${now ? 'now' : ''}">${esc(x)}${svg(v, { k })}</div>`;
      return `<div class="vnb-row" role="group">${c.laws.map((x, i) => btn('law:' + i, t('Pair', 'जोड़ी') + ' ' + (i + 1), i === S.i)).join('')}</div>
        ${fin ? '' : `<p class="vnb-h">${S.side ? t('Right side', 'दायाँ पक्ष') : t('Left side', 'बायाँ पक्ष')}: ${esc(S.side ? r : l)}</p><div class="vnb-board">${svg(S.on, { tap: true })}</div><div class="vnb-row">${btn('clear', t('Clear', 'साफ़ करो'))}</div>`}
        ${S.L ? `<div class="vnb-two">${mini(l, S.L, false, 'l')}${mini(r, S.on, !fin, 'r')}</div>` : ''}
        ${note(fin ? eq ? t('The same regions, so the two sets are equal:', 'वही हिस्से, इसलिए दोनों समुच्चय बराबर हैं:') + `<br><b>${esc(l)} = ${esc(r)}</b>` : t('Different regions, so in general', 'हिस्से अलग हैं, इसलिए आम तौर पर') + `<br><b>${esc(l)} ≠ ${esc(r)}</b>` : S.msg ? S.msg[0] : t('Shade this side.', 'इस पक्ष में रंग भरो।'), fin ? 'ok' : S.msg ? S.msg[1] : '')}`;
    }
    const total = (x) => evaluate(x, n).reduce((a, on, r) => a + (on ? S.num[r] : 0), 0);
    function count() {
      const done = c.givens.every((g) => total(g.expr) === g.n);
      return `<p class="vnb-h">${LET.slice(0, n).map((l) => `<span style="color:${COL[LET.indexOf(l)]}">${l}</span>: ${esc(api.t(c.names[l]))}`).join('<br>')}</p><div class="vnb-board">${svg(RG.map(() => false), { nums: S.num })}</div>
        ${c.givens.map((g) => { const v = total(g.expr), ok = v === g.n; return `<div class="vnb-fact${ok ? ' ok' : ''}"><span>n(${esc(g.expr)}) = ${g.n}</span><span>${t('now', 'अभी')} ${v} ${ok ? '✓' : ''}</span></div>`; }).join('')}
        <div class="vnb-cnt" data-key="count:*">${[...RG.slice(1).reverse(), 0].map((r) => `<span>${W(r)}</span><div class="vnb-st">${[-10, -1].map((d) => `<button type="button" data-key="count:${r}:${d}" aria-label="${W(r)} ${d}">−${-d}</button>`).join('')}<b>${S.num[r]}</b>${[1, 10].map((d) => `<button type="button" data-key="count:${r}:${d}" aria-label="${W(r)} +${d}">+${d}</button>`).join('')}</div>`).join('')}</div>
        <div class="vnb-row">${btn('clear', t('Clear', 'साफ़ करो'))}</div>${note(done ? t('Every fact is true. The regions tell the whole story.', 'हर बात सही बैठ गई। अब हर हिस्से की गिनती पता है।') : t('Start with the part common to all the circles.', 'सारे वृत्तों के साझे हिस्से से शुरू करो।'), done ? 'ok' : '')}`;
    }
    const draw = () => { root.innerHTML = `<div class="vnb">${{ place, shade, law, count }[c.mode]()}</div>`; };
    function act(k) {
      const [a, v, d] = k.split(':'), out = [];
      if (a === 'member') { S.cur = c.members.find((x) => String(x) === v); S.msg = null; S.show = -1; }
      else if (a === 'show') { S.show = +v; out.push('shown:' + v); api.record(`${c.asks[+v]} = ${roster(evaluate(c.asks[+v], n))}`); }
      else if (a === 'ask' || a === 'law') { S.i = +v; S.on = RG.map(() => false); S.side = 0; S.L = null; S.msg = null; out.push('picked:' + v); }
      else if (a === 'clear') { S.on = RG.map(() => false); S.num = RG.map(() => 0); S.msg = null; if (c.mode === 'law' && S.side > 1) { S.side = 0; S.L = null; } }
      else if (a === 'count') { const x = S.num[+v] + +d; if (x < 0 || x > 999) return; S.num[+v] = x; out.push('changed'); if (c.givens.every((g) => total(g.expr) === g.n)) { out.push('solved'); api.celebrate(); api.record(RG.map((r) => api.t(where(r)) + ': ' + S.num[r]).join('; ')); } }
      else if (a === 'region' && c.mode === 'place') {
        if (S.cur === undefined || S.cur in S.put) return;
        const r = home(c, S.cur); S.show = -1;
        if (+v === r) { S.put[S.cur] = r; S.last = S.cur; S.msg = [`${esc(S.cur)}: ${W(r)}. ✓`, 'ok']; out.push('placed'); S.cur = c.members.find((x) => !(x in S.put)); if (S.cur === undefined) { S.msg = null; out.push('placed:all'); } }
        else { S.msg = [`${esc(S.cur)}: ${LET.slice(0, n).map((l, i) => `${esc(S.cur)} ${r >> i & 1 ? '∈' : '∉'} ${l}`).join(', ')}. ${t('Find that part.', 'वह हिस्सा ढूँढो।')}`, 'no']; out.push('misplaced'); }
      } else if (a === 'region') {
        if (c.mode === 'law' && S.side > 1) return;
        const G = goal();
        S.on[+v] = !S.on[+v]; const x = c.mode === 'law' ? c.laws[S.i][S.side] : c.asks[S.i];
        S.msg = S.on[+v] ? G[+v] ? [`${W(+v)} ✓`, ''] : [`${W(+v)}: ${t('members here are not in', 'यहाँ के अवयव इसमें नहीं हैं:')} ${esc(x)}`, 'no'] : null;
        out.push('shaded');
        if (same(S.on, G)) {
          S.msg = null;
          if (c.mode === 'shade') { out.push('right:' + S.i); api.record(x + ' ✓'); }
          else if (S.side === 0) { S.L = S.on; S.on = RG.map(() => false); S.side = 1; out.push('left:' + S.i); if (same(S.on, goal())) finish(out); }
          else finish(out);
        }
      } else return;
      draw(); out.forEach((e) => api.emit(e));
      const f = [...root.querySelectorAll('[data-key]')].find((x) => x.dataset.key === k); if (f && f.focus) f.focus({ preventScroll: true });
    }
    function finish(out) { S.side = 2; const eq = same(S.L, S.on); out.push((eq ? 'same:' : 'differ:') + S.i); api.record(c.laws[S.i].join(eq ? ' = ' : ' ≠ ')); if (eq) api.celebrate(); }
    const go = (ev) => {
      const b = ev.target.closest('button[data-key], [role="button"][data-key]'); if (!b || dead) return;
      if (ev.type === 'keydown') { if (b.tagName === 'BUTTON' || (ev.key !== 'Enter' && ev.key !== ' ')) return; ev.preventDefault(); }
      if (!api.allowed(b.dataset.key)) { api.nudge(b.dataset.key); return; }
      act(b.dataset.key);
    };
    root.addEventListener('click', go); root.addEventListener('keydown', go);
    draw();
    return { destroy() { dead = true; root.removeEventListener('click', go); root.removeEventListener('keydown', go); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'venn', css, validate, keys, mount,
    demo: { mode: 'shade', sets: 2, asks: ['A ∪ B', 'A ∩ B', 'A − B', '(A ∪ B)′'], members: [1, 2, 3, 4, 5, 6], A: [2, 3], B: [3, 4, 5] },
    meta: {
      id: 'venn', colour: '#C2410C', tier: 'medium', name: t2('Venn board', 'वेन बोर्ड'),
      about: t2('Place members, shade any set expression, test a law of sets on two pictures, and solve counting problems region by region.', 'अवयवों को सही जगह रखो, किसी भी समुच्चय में रंग भरो, दो चित्रों से नियम जाँचो, और हर हिस्से की गिनती निकालो।'),
      subjects: 'maths 8–12 (sets, relations, probability of events, surveys), computer science (Boolean search)',
      config: "{ mode: 'place', sets: 1–3, members: [≤12], A: [], B: [], C: [], asks: [expr ×1–8] } | { mode: 'shade', sets, asks: [expr ×1–8], members?, A?, B?, C? } | { mode: 'law', sets, laws: [[left, right] ×1–8] } | { mode: 'count', sets, names: { A: {en,hi} … }, givens: [{ expr, n }] (enough to fix every region) }. Expressions: A B C U φ ∪ ∩ − ′ ( ), with brackets when operations are mixed.",
      targets: ['region:*', 'member:*', 'show:<n>', 'ask:<n>', 'law:<n>', 'count:*', 'clear'],
      events: ['placed', 'misplaced', 'placed:all', 'shown:<n>', 'shaded', 'picked:<n>', 'right:<n>', 'left:<n>', 'same:<n>', 'differ:<n>', 'changed', 'solved'],
      notes: 'Regions are numbered by the circles they lie in: A adds 1, B adds 2, C adds 4, outside is 0. The next member is chosen by itself in place mode. In law mode a pair that is not equal ends with differ:<n>.',
    },
  });
})();
