// Template: Survey a village. 40 houses are drawn along a road, each with a monthly income.
// mode 'sample': pick a sample size and a method (lottery, or the houses nearest the road), draw, and compare the sample
// average with the true average. Rule: sampling error = true average - sample average. 'census' takes all 40 houses.
// mode 'reach': pick a way to collect data (visit, post, phone). Rule: a visit reaches every house, post reaches houses
// where someone reads, phone reaches houses with a phone; cost = houses reached x cost of one.
// Config: { mode: 'sample', incomes: [40 whole rupees, row by row from the road] }
//      or { mode: 'reach', noPhone: [house numbers 0-39], noRead: [house numbers 0-39], cost: { visit, post, phone } }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const WAYS = { visit: t2('Visit each house', 'घर-घर जाकर पूछो'), post: t2('Post a form', 'डाक से फ़ॉर्म भेजो'), phone: t2('Phone them', 'फ़ोन करो') };
  const SIZES = [5, 10, 20];
  const isList = (v) => Array.isArray(v) && v.every((x) => Number.isInteger(x) && x >= 0 && x < 40);
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [], allow = c.mode === 'reach' ? ['mode', 'noPhone', 'noRead', 'cost'] : ['mode', 'incomes'];
    Object.keys(c).forEach((k) => { if (!allow.includes(k)) e.push('unknown key: ' + k); });
    if (c.mode === 'sample') {
      if (!Array.isArray(c.incomes) || c.incomes.length !== 40 || !c.incomes.every((v) => Number.isInteger(v) && v > 0)) e.push('incomes: 40 whole numbers above 0');
    } else if (c.mode === 'reach') {
      if (!isList(c.noPhone) || !isList(c.noRead)) e.push('noPhone and noRead: lists of house numbers 0 to 39');
      if (!c.cost || !['visit', 'post', 'phone'].every((k) => Number.isInteger(c.cost[k]) && c.cost[k] > 0)) e.push('cost: visit, post and phone in whole rupees');
    } else e.push("mode: 'sample' or 'reach'");
    return e;
  }
  const keys = (c) => (c.mode === 'reach'
    ? { targets: ['way:visit', 'way:post', 'way:phone', 'reset'], events: ['tried:visit', 'tried:post', 'tried:phone'] }
    : { targets: ['method:lottery', 'method:road', ...SIZES.map((n) => 'size:' + n), 'draw', 'census', 'reset'], events: ['drawn', 'lottery', 'road', 'census', 'chose:lottery', 'chose:road'] });
  const css = `
.vilx { display: flex; flex-direction: column; gap: 8px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.vilx > * { flex: 0 0 auto; }
.vilx button { min-height: 46px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 4px 10px; font: inherit; font-weight: 700; cursor: pointer; }
.vilx button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.vilx-row { display: flex; flex-wrap: wrap; gap: 8px; } .vilx-row button { flex: 1 1 90px; }
.vilx-h { margin: 0; font-weight: 800; font-size: 15px; }
.vilx svg { width: 100%; height: auto; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 16px; }
.vilx-h1 { transition: opacity .4s; } .vilx-pick { animation: vilx-pop .5s ease-out both; }
@keyframes vilx-pop { from { opacity: .2; } }
.vilx-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 48px; }
@media (prefers-reduced-motion: reduce) { .vilx * { animation: none !important; transition: none !important; } }`;
  const money = (v) => '₹' + Math.round(v).toLocaleString('en-IN');
  function mount(root, c, api) {
    const t = (en, hi) => api.t({ en, hi }), T = (v) => api.t(v);
    const fresh = () => ({ method: 'lottery', size: 10, picked: [], way: null, draws: 0, note: null });
    let S = fresh(), dead = false;
    const avg = (ids) => ids.reduce((a, i) => a + c.incomes[i], 0) / ids.length;
    const all = Array.from({ length: 40 }, (_, i) => i);
    const reached = (w) => all.filter((i) => (w === 'post' ? !c.noRead.includes(i) : w === 'phone' ? !c.noPhone.includes(i) : true));
    function scene() {
      const on = c.mode === 'reach' ? (S.way ? reached(S.way) : all) : S.picked;
      let s = `<rect x="6" y="8" width="348" height="24" rx="6" fill="#D9D2C5"/><path d="M14 20H346" stroke="#FFFDF9" stroke-width="3" stroke-dasharray="12 9" fill="none"/><text x="180" y="50" font-size="13" text-anchor="middle" fill="#1C1B1A">${esc(t('road at the top', 'ऊपर सड़क है'))}</text>`;
      all.forEach((i) => {
        const x = 12 + (i % 8) * 43, y = 60 + Math.floor(i / 8) * 44, lit = on.includes(i);
        const roof = lit ? '#C2410C' : '#B8AE9C', wall = lit ? '#FBF1D3' : '#FFFDF9';
        s += `<g class="vilx-h1${lit && c.mode === 'sample' ? ' vilx-pick' : ''}" opacity="${c.mode === 'reach' && !lit ? 0.3 : 1}"><path d="M${x} ${y + 14}l16 -13 16 13z" fill="${roof}"/><rect x="${x + 3}" y="${y + 14}" width="26" height="20" fill="${wall}" stroke="#1C1B1A" stroke-width="1.5"/>`;
        if (c.mode === 'sample') s += `<text x="${x + 16}" y="${y + 28}" font-size="11" font-weight="700" text-anchor="middle" fill="#1C1B1A">${Math.round(c.incomes[i] / 1000)}k</text>`;
        else {
          if (!c.noPhone.includes(i)) s += `<rect x="${x + 7}" y="${y + 18}" width="6" height="11" rx="1.5" fill="#0369A1"/>`;
          if (!c.noRead.includes(i)) s += `<path d="M${x + 17} ${y + 20}h9v9h-9zM${x + 21.5} ${y + 20}v9" fill="none" stroke="#6D28D9" stroke-width="1.5"/>`;
        }
        s += '</g>';
      });
      return `<svg viewBox="0 0 360 282" role="img" aria-label="${esc(t('A village of 40 houses', '40 घरों का गाँव'))}">${s}</svg>`;
    }
    function draw() {
      const btn = (key, label, on) => `<button type="button" data-key="${key}" aria-pressed="${!!on}">${esc(label)}</button>`;
      let top, note;
      if (c.mode === 'reach') {
        top = `<div class="vilx-row">${Object.keys(WAYS).map((w) => btn('way:' + w, T(WAYS[w]), S.way === w)).join('')}</div><p class="vilx-h">${esc(t('Blue: has a phone · Purple: someone can read', 'नीला: फ़ोन है · बैंगनी: कोई पढ़ सकता है'))}</p>`;
        note = S.way ? t(`Reached ${reached(S.way).length} of 40 houses. Cost: ${money(reached(S.way).length * c.cost[S.way])}.`, `40 में से ${reached(S.way).length} घरों तक पहुँचे। ख़र्च: ${money(reached(S.way).length * c.cost[S.way])}।`) : t('Pick a way to collect the data.', 'आँकड़े जुटाने का एक तरीक़ा चुनो।');
      } else {
        top = `<div class="vilx-row">${btn('method:lottery', t('Lottery', 'लॉटरी'), S.method === 'lottery')}${btn('method:road', t('Nearest the road', 'सड़क के पास वाले'), S.method === 'road')}</div>
          <div class="vilx-row">${SIZES.map((n) => btn('size:' + n, t(n + ' houses', n + ' घर'), S.size === n)).join('')}</div>
          <div class="vilx-row">${btn('draw', t('Draw sample', 'नमूना लो'))}${btn('census', t('Census: all 40', 'जनगणना: सभी 40'))}${btn('reset', t('Start again', 'फिर से'))}</div>`;
        if (!S.picked.length) note = t('Each house shows its monthly income in thousands of rupees.', 'हर घर पर महीने की आय हज़ार रुपयों में लिखी है।');
        else {
          const tr = Math.round(avg(all)), sa = Math.round(avg(S.picked));
          note = t(`Average of ${S.picked.length} houses: ${money(sa)}. All 40: ${money(tr)}. Error = ${money(tr)} − ${money(sa)} = ${(tr - sa < 0 ? '−' : '') + money(Math.abs(tr - sa))}.`, `${S.picked.length} घरों का औसत: ${money(sa)}। सभी 40 का: ${money(tr)}। त्रुटि = ${money(tr)} − ${money(sa)} = ${(tr - sa < 0 ? '−' : '') + money(Math.abs(tr - sa))}।`);
        }
      }
      root.innerHTML = `<div class="vilx">${scene()}${top}<p class="vilx-note" aria-live="polite">${esc(note)}</p>${c.mode === 'reach' ? btn('reset', t('Start again', 'फिर से')) : ''}</div>`;
    }
    function act(k) {
      const [a, v] = k.split(':'), ev = [];
      if (a === 'reset') S = fresh();
      else if (a === 'way') { S.way = v; ev.push('tried:' + v); api.record('tried ' + v); }
      else if (a === 'method') { S.method = v; S.picked = []; ev.push('chose:' + v); }
      else if (a === 'size') { S.size = +v; S.picked = []; }
      else if (a === 'census') { S.picked = all; ev.push('census'); api.record('took a census'); }
      else if (a === 'draw') {
        // the lottery is a fixed shuffled order, started at a new place on every draw, so results can be repeated
        S.picked = S.method === 'road' ? all.slice(0, S.size) : Array.from({ length: S.size }, (_, i) => ((i + S.draws * 7) * 17 + 5) % 40);
        S.draws++; ev.push('drawn', S.method); api.record(`drew ${S.size} houses by ${S.method}`);
      }
      draw(); ev.forEach((e) => api.emit(e));
      const el = root.querySelector(`[data-key="${k}"]`); if (el) el.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; const k = b.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; } act(k); };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  // sample figures: houses near the road earn more
  const demo = { mode: 'sample', incomes: Array.from({ length: 40 }, (_, i) => 16000 - Math.floor(i / 8) * 2000 + ((i * 3) % 5) * 500) };
  NCA_T.register({
    id: 'villagesurvey', css, validate, keys, mount, demo,
    meta: {
      id: 'villagesurvey', colour: '#0369A1', tier: 'easy', name: t2('Survey a village', 'गाँव का सर्वे'),
      about: t2('Draw samples from a village of 40 houses, or try ways of collecting data, and see what each misses.', '40 घरों के गाँव से नमूने लो, या आँकड़े जुटाने के तरीक़े आज़माओ, और देखो किसमें क्या छूटता है।'),
      subjects: 'economics 11 and mathematics 9–12 (sampling and collection of data), geography',
      config: "{ mode: 'sample', incomes[40] } or { mode: 'reach', noPhone[], noRead[], cost: { visit, post, phone } }",
      targets: ['method:lottery', 'method:road', 'size:<5|10|20>', 'draw', 'census', 'way:<visit|post|phone>', 'reset'], events: ['drawn', 'lottery', 'road', 'census', 'tried:<way>'],
      notes: 'Sample figures. The lottery draws are a fixed shuffled order.',
    },
  });
})();
