// Template: Test the claim. A claim says that when one quantity goes up, another goes up (or down). The child compares
// each pair of neighbouring observations, then decides whether this data supports the claim every time. Config:
//   { x: {en,hi}, y: {en,hi}, claim: 'rises'|'falls', claimText: {en,hi}, rows: [[x, y] × 3–7, x strictly rising] }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const isBi = (v) => !!v && typeof v.en === 'string' && typeof v.hi === 'string' && !!v.en.trim() && !!v.hi.trim();
  const WAY = { up: t2('went up', 'बढ़ा'), down: t2('went down', 'घटा'), same: t2('stayed the same', 'वही रहा') };
  const move = (rows, i) => (rows[i + 1][1] > rows[i][1] ? 'up' : rows[i + 1][1] < rows[i][1] ? 'down' : 'same');
  const holds = (c) => c.rows.slice(1).every((_, i) => move(c.rows, i) === (c.claim === 'rises' ? 'up' : 'down'));
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [];
    Object.keys(c).forEach((k) => { if (!['x', 'y', 'claim', 'claimText', 'rows'].includes(k)) e.push('unknown key: ' + k); });
    if (!isBi(c.x) || !isBi(c.y) || !isBi(c.claimText)) e.push('x, y and claimText: {en, hi}');
    if (!['rises', 'falls'].includes(c.claim)) e.push('claim: rises or falls');
    const r = c.rows;
    if (!Array.isArray(r) || r.length < 3 || r.length > 7 || r.some((p) => !Array.isArray(p) || p.length !== 2 || p.some((v) => typeof v !== 'number' || !isFinite(v) || v < 0))) e.push('rows: 3 to 7 pairs of numbers');
    else if (r.some((p, i) => i && p[0] <= r[i - 1][0])) e.push('rows: x must rise from row to row');
    return e;
  }
  function keys(c) {
    const n = Math.max(0, (c.rows || []).length - 1);
    return { targets: [...Array.from({ length: n }, (_, i) => 'pair:' + i), 'pair:*', 'say:up', 'say:down', 'say:same', 'say:*', 'verdict:holds', 'verdict:fails'], events: ['picked', 'judged:right', 'judged:wrong', 'judged:all', 'verdict:right', 'verdict:wrong'] };
  }
  const css = `
.clmx { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.clmx > * { flex: 0 0 auto; }
.clmx button { min-height: 46px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 12px; font: inherit; font-weight: 700; cursor: pointer; }
.clmx button[aria-pressed="true"] { border-color: #0369A1; background: #E3EEF9; color: #1C1B1A; }
.clmx-h { margin: 0; font-weight: 800; font-size: 17px; }
.clmx svg { flex: none; width: 100%; height: 210px; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 16px; }
.clmx-seg { stroke-width: 4; stroke-linecap: round; fill: none; animation: clmx-in .5s ease-out; }
@keyframes clmx-in { from { opacity: 0; } }
.clmx-pairs { display: grid; gap: 6px; } .clmx-pairs button { text-align: left; padding: 6px 12px; }
.clmx-row { display: flex; flex-wrap: wrap; gap: 8px; } .clmx-row button { flex: 1 1 90px; }
.clmx-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 48px; }
.clmx-note.ok { background: #E4F3EA; color: #1C1B1A; } .clmx-note.no { background: #FBE6E3; color: #1C1B1A; }
@media (prefers-reduced-motion: reduce) { .clmx * { animation: none !important; } }`;
  function mount(root, c, api) {
    const t = (en, hi) => api.t({ en, hi }), T = (v) => api.t(v);
    const n = c.rows.length - 1;
    const S = { cur: null, done: {}, note: null, cls: '', verdict: null };
    let dead = false;
    const all = () => Object.keys(S.done).length === n;
    function graph() {
      const xs = c.rows.map((r) => r[0]), ys = c.rows.map((r) => r[1]);
      const X = (v) => 40 + ((v - xs[0]) / (xs[n] - xs[0])) * 290, Y = (v) => 170 - (v / (Math.max(...ys) || 1)) * 118;
      let s = '<line x1="30" y1="170" x2="345" y2="170" stroke="#1C1B1A" stroke-width="2"/><line x1="30" y1="170" x2="30" y2="14" stroke="#1C1B1A" stroke-width="2"/>';
      for (let i = 0; i < n; i++) {
        const d = S.done[i], on = S.cur === i;
        const col = d ? (d === (c.claim === 'rises' ? 'up' : 'down') ? '#0F766E' : '#B42318') : on ? '#E8702A' : '#E7E1D6';
        s += `<line class="clmx-seg" x1="${X(xs[i])}" y1="${Y(ys[i])}" x2="${X(xs[i + 1])}" y2="${Y(ys[i + 1])}" stroke="${col}"/>`;
      }
      c.rows.forEach((r) => { s += `<circle cx="${X(r[0])}" cy="${Y(r[1])}" r="5" fill="#1C1B1A"/><text x="${X(r[0])}" y="${Y(r[1]) - 10}" font-size="12" text-anchor="middle" fill="#1C1B1A">${r[1]}</text><text x="${X(r[0])}" y="186" font-size="12" text-anchor="middle" fill="#1C1B1A">${r[0]}</text>`; });
      return `<svg viewBox="0 0 360 212" role="img" aria-label="${esc(T(c.y))} / ${esc(T(c.x))}">${s}<text x="345" y="206" font-size="12" text-anchor="end" fill="#1C1B1A">${esc(T(c.x))} →</text><text x="36" y="14" font-size="12" fill="#1C1B1A">↑ ${esc(T(c.y))}</text></svg>`;
    }
    function draw() {
      root.innerHTML = `<div class="clmx"><p class="clmx-h">${esc(t('Claim:', 'दावा:'))} ${esc(T(c.claimText))}</p>${graph()}
        <div class="clmx-pairs">${Array.from({ length: n }, (_, i) => `<button type="button" data-key="pair:${i}" aria-pressed="${S.cur === i}">${esc(T(c.x))} ${c.rows[i][0]} → ${c.rows[i + 1][0]}; ${esc(T(c.y))} ${c.rows[i][1]} → ${c.rows[i + 1][1]}${S.done[i] ? ' · ' + esc(T(WAY[S.done[i]])) + ' ✓' : ''}</button>`).join('')}</div>
        ${S.cur != null && !S.done[S.cur] ? `<div class="clmx-row" role="group">${['up', 'down', 'same'].map((w) => `<button type="button" data-key="say:${w}">${esc(T(WAY[w]))}</button>`).join('')}</div>` : ''}
        ${all() ? `<div class="clmx-row" role="group"><button type="button" data-key="verdict:holds" aria-pressed="${S.verdict === 'holds'}">${esc(t('Data supports it every time', 'डेटा हर बार साथ देता है'))}</button><button type="button" data-key="verdict:fails" aria-pressed="${S.verdict === 'fails'}">${esc(t('Data does not support it every time', 'डेटा हर बार साथ नहीं देता'))}</button></div>` : ''}
        <p class="clmx-note ${S.cls}" aria-live="polite">${esc(S.note ? T(S.note) : t('Tap a pair. Then say what the second quantity did.', 'एक जोड़ी पर टैप करो। फिर बताओ दूसरी राशि का क्या हुआ।'))}</p></div>`;
    }
    function act(k) {
      const [a, v] = k.split(':'), ev = [];
      if (a === 'pair') { S.cur = +v; S.cls = ''; S.note = S.done[v] ? null : t2(`What did "${c.y.en}" do in this pair?`, `इस जोड़ी में "${c.y.hi}" का क्या हुआ?`); ev.push('picked'); }
      else if (a === 'say') {
        if (S.cur == null) return;
        if (move(c.rows, S.cur) === v) { S.done[S.cur] = v; S.cls = 'ok'; S.note = all() ? t2('All pairs are checked. What is your verdict on the claim?', 'सारी जोड़ियाँ जाँच लीं। दावे पर तुम्हारा फ़ैसला क्या है?') : t2('Yes. Now tap the next pair.', 'हाँ। अब अगली जोड़ी पर टैप करो।'); ev.push('judged:right'); if (all()) ev.push('judged:all'); }
        else { S.cls = 'no'; S.note = t2('Read the two numbers again, the first and then the second.', 'दोनों संख्याएँ फिर पढ़ो, पहले पहली, फिर दूसरी।'); ev.push('judged:wrong'); }
      } else if (a === 'verdict') {
        const right = (v === 'holds') === holds(c); S.verdict = v; S.cls = right ? 'ok' : 'no';
        S.note = !right ? t2('Count the green and red lines again.', 'हरी और लाल लाइनें फिर गिनो।')
          : holds(c) ? t2('Yes, every pair agrees. This supports the claim for this data. It does not prove that one change caused the other.', 'हाँ, हर जोड़ी साथ देती है। इस डेटा में दावा टिकता है। इससे यह साबित नहीं होता कि एक बदलाव ने दूसरा कराया।')
            : t2('Yes. At least one pair goes the other way, so the claim does not hold every time. Look for another factor.', 'हाँ। कम से कम एक जोड़ी उल्टी जाती है, इसलिए दावा हर बार नहीं टिकता। कोई और कारण खोजो।');
        ev.push(right ? 'verdict:right' : 'verdict:wrong'); if (right) api.record('tested a claim against data');
      } else return;
      draw(); ev.forEach((e) => api.emit(e));
      const f = root.querySelector(`[data-key="${k}"]`); if (f) f.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; const k = b.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; } act(k); };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'claimtest', css, validate, keys, mount,
    demo: { x: t2('Price (₹)', 'दाम (₹)'), y: t2('Cups sold', 'बिके कप'), claim: 'falls', claimText: t2('When the price goes up, fewer cups are sold.', 'दाम बढ़ता है तो कम कप बिकते हैं।'), rows: [[5, 90], [8, 72], [10, 60], [12, 41]] },
    meta: {
      id: 'claimtest', colour: '#0369A1', tier: 'easy', name: t2('Test the claim', 'दावा परखो'),
      about: t2('Compare observations pair by pair and decide whether the data supports a claimed relationship.', 'आँकड़ों को जोड़ी-जोड़ी मिलाकर तय करो कि दावा किया गया संबंध टिकता है या नहीं।'),
      subjects: 'economics 11 (statistics), maths and science 8–12 (testing a relationship against data)',
      config: "{ x: {en,hi}, y: {en,hi}, claim: 'rises'|'falls', claimText: {en,hi}, rows: [[x, y] × 3–7, x rising] }",
      targets: ['pair:<i>', 'say:up', 'say:down', 'say:same', 'verdict:holds', 'verdict:fails'], events: ['picked', 'judged:right', 'judged:wrong', 'judged:all', 'verdict:right', 'verdict:wrong'],
      notes: 'The verdict is worked out from the rows. Data that moves together is never called proof of cause.',
    },
  });
})();
