// Template: Seat counter. Seats are worked out from numbers the child sets, by the rule printed on screen.
//   share: seats = population ÷ 10 lakh; the seats are shared among three groups in proportion to their population
//          (largest remainder). This is the Cabinet Mission ratio, on a sample province.
//   vote:  five sample constituencies and three parties, counted First Past the Post and by proportion.
//   quota: the Single Transferable Vote quota, votes ÷ (seats + 1), plus 1.
//   house:  a House of 543; is there a majority, alone or with an ally?
//   reserve: reserved seats for Scheduled Castes and Scheduled Tribes in proportion to population.
// Config: share { pop: start population in lakh, shares: [a, b] in per cent (the third group gets the rest) };
//   vote {}; quota { votes, seats }; reserve { seats, sc, st }.
(function () {
  const { esc } = window.NCA_LIB;
  const t = (en, hi) => ({ en, hi });
  const GROUPS = [t('General', 'सामान्य'), t('Muslims', 'मुसलमान'), t('Sikhs', 'सिख')];
  const FILL = ['#0369A1', '#0F766E', '#E8702A'];
  const TINT = ['#0369A1', '#0F766E', '#E8702A', '#6D28D9'];
  // largest remainder: whole parts first, then the left-over seats to the largest fractions
  function apportion(weights, seats) {
    const total = weights.reduce((a, b) => a + b, 0), exact = weights.map((w) => (w * seats) / total), out = exact.map(Math.floor);
    exact.map((x, i) => [x - out[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, seats - out.reduce((a, b) => a + b, 0)).forEach(([, i]) => { out[i]++; });
    return out;
  }
  const isInt = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
  // the other modes are a row of steppers, a button and a result: { key: [label, min, max, step, unit] }
  const SPEC = {
    vote: { a: [t('Party A: swing', 'दल A: झुकाव'), -20, 20, 5, ''], c: [t('Party C: swing', 'दल C: झुकाव'), -10, 20, 5, ''], bunch: [t('Party C\'s voters', 'दल C के मतदाता'), 0, 1, 1, ''] },
    house: { a: [t('Party A seats', 'दल A की सीटें'), 100, 300, 10, ''], b: [t('Party B seats', 'दल B की सीटें'), 10, 150, 10, ''], join: [t('Party B', 'दल B'), 0, 1, 1, ''] },
    quota: { votes: [t('Votes (MLAs)', 'वोट (विधायक)'), 100, 300, 10, ''], seats: [t('Seats to fill', 'भरने वाली सीटें'), 1, 8, 1, ''] },
    reserve: { seats: [t('Seats in the sample State', 'नमूना राज्य की सीटें'), 20, 100, 10, ''], sc: [t('Scheduled Castes in population', 'आबादी में अनुसूचित जाति'), 0, 40, 5, '%'], st: [t('Scheduled Tribes in population', 'आबादी में अनुसूचित जनजाति'), 0, 40, 5, '%'] },
  };
  const BASE_A = [45, 44, 46, 40, 42], BASE_B = [35, 36, 34, 40, 38], EVEN_C = [20, 20, 20, 20, 20], BUNCH_C = [60, 10, 10, 10, 10];
  function constituencies(v) {
    return BASE_A.map((a0, i) => {
      const c = Math.max(0, Math.min(90, (v.bunch ? BUNCH_C : EVEN_C)[i] + v.c)), rest = 100 - c;
      const a1 = Math.max(0, a0 + v.a), a = Math.round((rest * a1) / (a1 + BASE_B[i]));
      return [a, rest - a, c];
    });
  }
  const PARTY = ['A', 'B', 'C'];
  function result(mode, v) {
    if (mode === 'vote') {
      const rows = constituencies(v), win = rows.map((r) => r.indexOf(Math.max(...r)));
      const fptp = PARTY.map((_, p) => win.filter((w) => w === p).length), votes = PARTY.map((_, p) => rows.reduce((s, r) => s + r[p], 0) / rows.length);
      return { rows, win, fptp, pr: apportion(votes, 5), votes };
    }
    if (mode === 'house') { const side = v.a + (v.join ? v.b : 0); return { side, has: side >= 272 }; }
    if (mode === 'quota') return { quota: Math.floor(v.votes / (v.seats + 1)) + 1 };
    const sc = Math.round((v.seats * v.sc) / 100), st = Math.round((v.seats * v.st) / 100);
    return { sc, st, open: v.seats - sc - st };
  }
  // the drawings: a house of seats, ballot boxes, voters and chairs; each redraws with the numbers
  const svg = (h, body) => `<svg class="stn-art" viewBox="0 0 360 ${h}" role="img" aria-hidden="true"><rect width="360" height="${h}" rx="14" fill="#E3EEF9"/>${body}</svg>`;
  const tx = (x, y, s, size) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size || 13}" font-weight="800" fill="#1C1B1A">${s}</text>`;
  // seats in half circles; colours is one entry per seat
  function arc(cx, cy, radius, colours) {
    const n = colours.length, rows = n > 40 ? 4 : n > 16 ? 3 : n > 6 ? 2 : 1, spots = [];
    const radii = Array.from({ length: rows }, (_, i) => radius * (1 - i * 0.17)), total = radii.reduce((a, b) => a + b, 0);
    let left = n;
    radii.forEach((r, i) => { const k = i === rows - 1 ? left : Math.round((n * r) / total); left -= k; for (let j = 0; j < k; j++) { const a = k === 1 ? Math.PI / 2 : Math.PI - (j * Math.PI) / (k - 1); spots.push([a, cx + r * Math.cos(a), cy - r * Math.sin(a)]); } });
    spots.sort((a, b) => b[0] - a[0]);
    return spots.map((p, i) => `<circle class="in" style="animation-delay:${Math.min(i * 12, 500)}ms" cx="${p[1].toFixed(1)}" cy="${p[2].toFixed(1)}" r="${n > 40 ? 4.6 : 7}" fill="${colours[i]}" stroke="#1C1B1A" stroke-width="1"/>`).join('');
  }
  const bySeat = (by) => by.flatMap((n, g) => Array(n).fill(FILL[g]));
  function art(mode, v, done, r, tr) {
    if (mode === 'vote') {
      const rows = constituencies(v);
      let h = rows.map((row, i) => { const x = 8 + i * 70; let y = 100; return `<g data-key="up:c">${row.map((pct, p) => { const ht = pct * 0.7; y -= ht; return `<rect x="${x + 6}" y="${y.toFixed(1)}" width="52" height="${ht.toFixed(1)}" fill="${FILL[p]}" stroke="#FFFDF9"/>`; }).join('')}<rect x="${x + 6}" y="30" width="52" height="70" fill="none" stroke="#1C1B1A" stroke-width="2"/><rect x="${x + 20}" y="24" width="24" height="5" fill="#1C1B1A"/>${done ? `<path class="in" d="M${x + 32} 106l9 14h-18z" fill="${FILL[r.win[i]]}" stroke="#1C1B1A"/>` : ''}</g>`; }).join('');
      h += tx(180, 16, tr('Five ballot boxes, one for each seat', 'पाँच मतपेटियाँ, हर सीट की एक'));
      if (done) h += arc(92, 208, 62, bySeat(r.fptp)) + arc(268, 208, 62, bySeat(r.pr)) + tx(92, 224, 'FPTP') + tx(268, 224, 'PR');
      else h += tx(180, 170, '?', 40);
      return svg(232, h);
    }
    if (mode === 'house') {
      const seats = [...Array(Math.round(v.a / 10)).fill(FILL[0]), ...Array(Math.round(v.b / 10)).fill(v.join ? '#0F766E' : '#E8702A')];
      while (seats.length < 54) seats.push('#C9C3B6');
      const x = 20 + (320 * 272) / 543, wa = (320 * v.a) / 543, wb = (320 * v.b) / 543;
      let h = tx(180, 18, tr('One dot is about 10 seats', 'एक बिंदु लगभग 10 सीट')) + arc(180, 140, 112, seats);
      h += `<g data-key="up:join"><rect x="20" y="168" width="320" height="26" fill="#FFFDF9" stroke="#1C1B1A"/><rect x="20" y="168" width="${wa}" height="26" fill="${FILL[0]}"/><rect x="${20 + wa}" y="168" width="${wb}" height="26" fill="${v.join ? '#0F766E' : '#E8702A'}"/></g><path d="M${x} 160v42" stroke="#B42318" stroke-width="3" stroke-dasharray="5 3"/>` + tx(x, 218, '272');
      if (done) h += tx(180, 120, r.has ? '✓' : '?', 36);
      return svg(228, h);
    }
    if (mode === 'quota') {
      const n = v.votes / 10, q = Math.floor(v.votes / (v.seats + 1)) + 1, per = q / 10;
      let h = tx(180, 18, tr('Each figure is 10 voters', 'हर आकृति 10 वोटर'));
      for (let i = 0; i < n; i++) { const g = done ? Math.floor(i / per) : -1, f = g < 0 ? '#8A8578' : g < v.seats ? [TINT[0], TINT[1], TINT[2], TINT[3]][g % 4] : '#C9C3B6'; const x = 18 + (i % 15) * 23, y = 36 + Math.floor(i / 15) * 24; h += `<g class="${done ? 'in' : ''}" style="animation-delay:${i * 15}ms"><circle cx="${x}" cy="${y}" r="5" fill="${f}" stroke="#1C1B1A"/><path d="M${x - 7} ${y + 16}q0-12 7-12t7 12z" fill="${f}" stroke="#1C1B1A"/></g>`; }
      const base = 40 + Math.ceil(n / 15) * 24;
      h += Array.from({ length: v.seats }, (_, i) => { const x = 180 - v.seats * 20 + i * 40; return `<g data-key="up:seats"><rect x="${x + 4}" y="${base + 6}" width="32" height="24" rx="5" fill="${done ? [TINT[0], TINT[1], TINT[2], TINT[3]][i % 4] : '#FFFDF9'}" stroke="#1C1B1A" stroke-width="2"/><path d="M${x + 8} ${base + 30}v10M${x + 32} ${base + 30}v10" stroke="#1C1B1A" stroke-width="3"/></g>`; }).join('');
      return svg(base + 50, h);
    }
    const n = v.seats, cols = 10, open = n - r.sc - r.st;
    let h = tx(180, 18, tr('One chair is one seat', 'एक कुर्सी, एक सीट'));
    for (let i = 0; i < n; i++) { const f = !done ? '#FFFDF9' : i < r.sc ? '#0369A1' : i < r.sc + r.st ? '#0F766E' : '#F2C14E'; const x = 24 + (i % cols) * 32, y = 30 + Math.floor(i / cols) * 26; h += `<g class="${done ? 'in' : ''}" style="animation-delay:${i * 8}ms"><path d="M${x + 4} ${y}h16v13h-16zM${x + 1} ${y + 13}h22M${x + 4} ${y + 13}v8M${x + 20} ${y + 13}v8" fill="${f}" stroke="#1C1B1A" stroke-width="1.6"/></g>`; }
    const base = 34 + Math.ceil(n / cols) * 26;
    if (done) h += [['SC', r.sc, '#0369A1'], ['ST', r.st, '#0F766E'], [tr('Open', 'खुली'), open, '#F2C14E']].map(([name, k, f], i) => `<circle cx="${70 + i * 100}" cy="${base + 8}" r="6" fill="${f}" stroke="#1C1B1A"/>` + tx(100 + i * 100, base + 13, name + ' ' + k)).join('');
    return svg(base + 24, h);
  }
  function shareArt(S, by, tr) {
    const sh = [100 - S.g1 - S.g2, S.g1, S.g2];
    let h = tx(90, 18, tr('People', 'आबादी')) + tx(262, 18, tr('Seats', 'सीटें'));
    for (let i = 0; i < 100; i++) { const g = i < sh[0] ? 0 : i < sh[0] + sh[1] ? 1 : 2; h += `<circle cx="${27 + (i % 10) * 14}" cy="${32 + Math.floor(i / 10) * 12}" r="4.6" fill="${FILL[g]}"/>`; }
    h += `<g data-key="up:g1"><rect x="14" y="152" width="72" height="44" rx="10" fill="#FFFDF9" stroke="${FILL[1]}" stroke-width="3"/>${tx(50, 180, sh[1] + '%', 15)}</g><g data-key="up:g2"><rect x="96" y="152" width="72" height="44" rx="10" fill="#FFFDF9" stroke="${FILL[2]}" stroke-width="3"/>${tx(132, 180, sh[2] + '%', 15)}</g>`;
    h += S.counted ? arc(264, 150, 84, bySeat(by)) : tx(264, 110, '?', 40);
    return svg(206, h);
  }

  function validate(c) {
    if (!c || (c.mode !== 'share' && !SPEC[c.mode])) return ['mode must be share, vote, house, quota or reserve'];
    const e = [];
    if (c.mode !== 'share') {
      const want = c.mode === 'vote' || c.mode === 'house' ? [] : Object.keys(SPEC[c.mode]);
      Object.keys(c).forEach((k) => { if (k !== 'mode' && !want.includes(k)) e.push('unknown key: ' + k); });
      want.forEach((k) => { const [, a, b, step] = SPEC[c.mode][k]; if (!isInt(c[k], a, b) || (c[k] - a) % step) e.push(`${k}: ${a} to ${b} in steps of ${step}`); });
      return e;
    }
    Object.keys(c).forEach((k) => { if (!['mode', 'pop', 'shares'].includes(k)) e.push('unknown key: ' + k); });
    if (!isInt(c.pop, 100, 600) || c.pop % 10) e.push('pop: 100 to 600 lakh in steps of 10');
    if (!Array.isArray(c.shares) || c.shares.length !== 2 || !c.shares.every((x) => isInt(x, 0, 100) && x % 5 === 0) || c.shares[0] + c.shares[1] > 100) e.push('shares: two percentages in steps of 5, together at most 100');
    return e;
  }
  const names = (mode) => (mode === 'share' ? ['pop', 'g1', 'g2'] : Object.keys(SPEC[mode]));
  const keys = (c) => ({ targets: [...names(c.mode).flatMap((n) => ['up:' + n, 'down:' + n]), 'up:*', 'down:*', 'count'], events: ['changed', ...names(c.mode).map((n) => 'changed:' + n), 'counted'] });
  const css = `
.stn { display: flex; flex-direction: column; gap: 10px; padding: 10px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.stn > * { flex: 0 0 auto; }
.stn p { margin: 0; }
.stn-art { display: block; width: 100%; height: auto; } .stn-art [data-key] { cursor: pointer; }
.stn-art .in { animation: stn-in .7s ease-out both; } @keyframes stn-in { from { opacity: 0; translate: 0 10px; } }
@media (prefers-reduced-motion: reduce) { .stn-art * { animation: none !important; } }
.stn-step { display: grid; grid-template-columns: 1fr 44px 76px 44px; align-items: center; gap: 6px; font-weight: 700; font-size: 14px; } .stn-step output { text-align: center; font-size: 17px; }
.stn button { min-height: 44px; min-width: 44px; border-radius: 12px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); font: inherit; font-weight: 800; cursor: pointer; }
.stn .stn-run { border-color: #C2410C; background: #FBF1D3; color: #1C1B1A; }
.stn-row { display: flex; justify-content: space-between; gap: 8px; font-weight: 700; } .stn-row b i { display: inline-block; width: 12px; height: 12px; border-radius: 50%; margin-right: 6px; }
.stn-out { border-radius: 14px; padding: 10px 12px; background: var(--sunk); font-weight: 700; }
.stn-note { font-size: 13px; }`;
  function other(root, c, api) {
    const T = (x) => esc(api.t(x)), tr = (en, hi) => T(t(en, hi)), spec = SPEC[c.mode];
    const S = { v: c.mode === 'vote' ? { a: 0, c: 0, bunch: 0 } : c.mode === 'house' ? { a: 230, b: 60, join: 0 } : Object.assign({}, c), done: false };
    const dot = (p) => `<i style="background:${FILL[p]}"></i>`;
    const bar = (label, by) => `<div class="stn-row"><b>${label}</b><span>${PARTY.map((n, p) => `${dot(p)}${n}: ${by[p]}`).join(' ')}</span></div>`;
    function out() {
      const r = result(c.mode, S.v), v = S.v;
      if (c.mode === 'vote') return `${r.rows.map((row, i) => `<div class="stn-row"><span>${tr('Seat', 'सीट')} ${i + 1}: A ${row[0]}%, B ${row[1]}%, C ${row[2]}%</span><b>${dot(r.win[i])}${PARTY[r.win[i]]}</b></div>`).join('')}<p>${tr('Share of all votes', 'कुल वोट में हिस्सा')}: ${PARTY.map((n, p) => n + ' ' + Math.round(r.votes[p]) + '%').join(', ')}</p>${bar(tr('First past the post', 'सबसे आगे वाला जीते'), r.fptp)}${bar(tr('By proportion', 'अनुपात से'), r.pr)}`;
      if (c.mode === 'house') return `<p>${tr('Majority: 272 of 543', 'बहुमत: 543 में 272')}</p><p><b>${r.has ? tr('This side has a majority.', 'इस पक्ष के पास बहुमत है।') : tr('No majority: the President must judge who can command the House.', 'बहुमत नहीं: राष्ट्रपति को परखना होगा कि सदन का समर्थन किसके पास।')}</b></p>`;
      if (c.mode === 'quota') return `<p>(${v.votes} ÷ (${v.seats} + 1)) + 1 = <b>${r.quota}</b></p><p>${tr('A candidate needs this many votes to win.', 'जीतने के लिए उम्मीदवार को इतने वोट चाहिए।')}</p>`;
      return `<p>${tr('Reserved for Scheduled Castes', 'अनुसूचित जाति के लिए आरक्षित')}: <b>${r.sc}</b></p><p>${tr('Reserved for Scheduled Tribes', 'अनुसूचित जनजाति के लिए आरक्षित')}: <b>${r.st}</b></p><p>${tr('Open seats', 'खुली सीटें')}: <b>${r.open}</b></p><p>${tr('In a reserved seat every voter votes; only candidates of that group stand.', 'आरक्षित सीट पर हर मतदाता वोट देता है; बस उस समूह के उम्मीदवार खड़े होते हैं।')}</p>`;
    }
    const NOTE = {
      house: t('Simplified model: a House of 543 with made-up parties. A majority is more than half.', 'आसान मॉडल: 543 का सदन, काल्पनिक दल। बहुमत यानी आधे से ज़्यादा।'),
      vote: t('Simplified model: five sample seats and three made-up parties. A swing moves a party\'s support in every seat. By proportion, 5 seats follow the share of all votes (largest fractions get the left-over seats).', 'आसान मॉडल: पाँच नमूना सीटें और तीन काल्पनिक दल। झुकाव हर सीट में दल का समर्थन बदलता है। अनुपात में 5 सीटें कुल वोट के हिस्से से बँटती हैं (बची सीटें सबसे बड़े दशमलव हिस्सों को)।'),
      quota: t('The quota formula used for Rajya Sabha elections. Fractions are dropped before adding 1.', 'राज्य सभा चुनाव वाला कोटा सूत्र। 1 जोड़ने से पहले दशमलव हिस्सा हटा दिया जाता है।'),
      reserve: t('Simplified model: reserved seats follow the share in population, rounded to a whole seat. Which seats are reserved is decided by the Delimitation Commission.', 'आसान मॉडल: आरक्षित सीटें आबादी के हिस्से से, पूरी सीट तक गोल करके। कौन सी सीट आरक्षित हो, यह परिसीमन आयोग तय करता है।'),
    };
    const show = (k, val) => (k === 'join' ? (val ? tr('with A', 'A के साथ') : tr('outside', 'बाहर')) : k === 'bunch' ? (val ? tr('in one seat', 'एक सीट में') : tr('spread out', 'फैले हुए')) : (c.mode === 'vote' && val > 0 ? '+' : '') + val + spec[k][4]);
    function draw() {
      root.innerHTML = `<div class="stn">${art(c.mode, S.v, S.done, result(c.mode, S.v), tr)}${Object.entries(spec).map(([k, [label]]) => `<div class="stn-step"><span>${T(label)}</span><button type="button" data-key="down:${k}" aria-label="${T(label)} −">−</button><output>${show(k, S.v[k])}</output><button type="button" data-key="up:${k}" aria-label="${T(label)} +">+</button></div>`).join('')}
        <button type="button" class="stn-run" data-key="count">${tr('Work it out', 'हिसाब लगाओ')}</button>
        <div class="stn-out" aria-live="polite">${S.done ? out() : tr('Set the numbers, then work it out.', 'संख्याएँ तय करो, फिर हिसाब लगाओ।')}</div><p class="stn-note">${T(NOTE[c.mode])}</p></div>`;
    }
    const click = (ev) => {
      const b = ev.target.closest('[data-key]'); if (!b) return;
      const k = b.getAttribute('data-key');
      if (!api.allowed(k)) { api.nudge(k); return; }
      const [a, n] = k.split(':'), evs = [];
      if (a === 'count') { S.done = true; evs.push('counted'); }
      else { const [, lo, hi, step] = spec[n]; S.v[n] = Math.min(hi, Math.max(lo, S.v[n] + (a === 'up' ? step : -step))); S.done = false; evs.push('changed:' + n, 'changed'); }
      draw();
      const f = root.querySelector(`[data-key="${k}"]`); if (f) f.focus({ preventScroll: true });
      evs.forEach((e) => api.emit(e));
    };
    root.addEventListener('click', click); draw();
    return { destroy() { root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  function mount(root, c, api) {
    if (c.mode !== 'share') return other(root, c, api);
    const T = (x) => esc(api.t(x)), tr = (en, hi) => T(t(en, hi));
    const S = { pop: c.pop, g1: c.shares[0], g2: c.shares[1], counted: false };
    function draw() {
      const sh = [100 - S.g1 - S.g2, S.g1, S.g2], seats = Math.round(S.pop / 10), by = apportion(sh, seats);
      const step = (k, label, v) => `<div class="stn-step"><span>${label}</span><button type="button" data-key="down:${k}" aria-label="${label} −">−</button><output>${v}</output><button type="button" data-key="up:${k}" aria-label="${label} +">+</button></div>`;
      root.innerHTML = `<div class="stn">${shareArt(S, by, tr)}${step('pop', tr('Sample province: people', 'नमूना प्रांत: आबादी'), S.pop + ' ' + tr('lakh', 'लाख'))}${step('g1', T(GROUPS[1]) + ' %', S.g1 + '%')}${step('g2', T(GROUPS[2]) + ' %', S.g2 + '%')}
        <p>${T(GROUPS[0])}: <b>${sh[0]}%</b></p>
        <button type="button" class="stn-run" data-key="count">${tr('Share out the seats', 'सीटें बाँटो')}</button>
        <div class="stn-out" aria-live="polite">${S.counted ? `<p>${S.pop} ${tr('lakh', 'लाख')} ÷ 10 = <b>${seats} ${tr('seats', 'सीटें')}</b></p>${GROUPS.map((n, g) => `<div class="stn-row"><b><i style="background:${FILL[g]}"></i>${T(n)} ${sh[g]}%</b><span>${by[g]} ${tr('seats', 'सीटें')}</span></div>`).join('')}` : tr('Set the numbers, then share out the seats.', 'संख्याएँ तय करो, फिर सीटें बाँटो।')}</div>
        <p class="stn-note">${tr('Simplified model: 1 seat for about 10 lakh people; seats follow each group\'s share; left-over seats go to the largest fractions. The percentages are samples, not real data.', 'आसान मॉडल: लगभग 10 लाख लोगों पर 1 सीट; हर समूह को उसके हिस्से के हिसाब से; बची सीटें सबसे बड़े दशमलव हिस्सों को। प्रतिशत नमूने हैं, असली आँकड़े नहीं।')}</p></div>`;
    }
    const click = (ev) => {
      const b = ev.target.closest('[data-key]'); if (!b) return;
      const k = b.getAttribute('data-key');
      if (!api.allowed(k)) { api.nudge(k); return; }
      const [a, v] = k.split(':'), out = [];
      if (a === 'count') { S.counted = true; out.push('counted'); api.record(api.t(t('Shared out the seats', 'सीटें बाँटीं')) + ': ' + Math.round(S.pop / 10)); }
      else {
        const d = a === 'up' ? 1 : -1;
        if (v === 'pop') S.pop = Math.min(600, Math.max(100, S.pop + d * 10));
        else S[v] = Math.min(100 - S[v === 'g1' ? 'g2' : 'g1'], Math.max(0, S[v] + d * 5));
        S.counted = false; out.push('changed:' + v, 'changed');
      }
      draw();
      const f = root.querySelector(`[data-key="${k}"]`); if (f) f.focus({ preventScroll: true });
      out.forEach((e) => api.emit(e));
    };
    root.addEventListener('click', click); draw();
    return { destroy() { root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'seatcount', css, validate, keys, mount,
    demo: { mode: 'share', pop: 300, shares: [25, 10] },
    meta: {
      id: 'seatcount', colour: '#0369A1', tier: 'mid', name: t('Seat counter', 'सीट काउंटर'),
      about: t('Change the numbers and see how seats are worked out and shared.', 'संख्याएँ बदलो और देखो कि सीटें कैसे निकलती और बँटती हैं।'),
      subjects: 'political science 11–12', config: "{ mode: 'share', pop: 100–600 (lakh), shares: [g1 %, g2 %] } | { mode: 'vote' } | { mode: 'house' } | { mode: 'quota', votes, seats } | { mode: 'reserve', seats, sc, st }",
      targets: ['up:pop', 'down:pop', 'count'], events: ['changed', 'counted'], notes: 'A simplified model on sample numbers; the rule is printed on screen.',
    },
  });
})();
