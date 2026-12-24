// Template: The average trap. A group wants to cross a river. The child finds the average height and the average depth,
// then walks across one point at a time and sees who goes under. All results come from the numbers given. Config:
//   { people: [2–5 { name: {en,hi}, h: height in cm }], depths: [3–8 depths in cm, in walking order] }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const isBi = (v) => !!v && typeof v.en === 'string' && typeof v.hi === 'string' && !!v.en.trim() && !!v.hi.trim();
  const num = (v) => typeof v === 'number' && isFinite(v) && v > 0 && v <= 250;
  const COL = ['#C2410C', '#6D28D9', '#0F766E', '#B42318', '#0369A1'];
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  const r1 = (v) => Math.round(v * 10) / 10;
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [];
    Object.keys(c).forEach((k) => { if (!['people', 'depths'].includes(k)) e.push('unknown key: ' + k); });
    if (!Array.isArray(c.people) || c.people.length < 2 || c.people.length > 5 || c.people.some((p) => !p || !isBi(p.name) || !num(p.h))) e.push('people: 2 to 5 of { name: {en,hi}, h: cm up to 250 }');
    if (!Array.isArray(c.depths) || c.depths.length < 3 || c.depths.length > 8 || !c.depths.every(num)) e.push('depths: 3 to 8 depths in cm, up to 250');
    return e;
  }
  const keys = () => ({ targets: ['average:height', 'average:depth', 'walk', 'say:safe', 'say:unsafe', 'reset'], events: ['avg:height', 'avg:depth', 'stepped', 'crossed', 'verdict:right', 'verdict:wrong'] });
  const css = `
.avgx { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.avgx > * { flex: 0 0 auto; }
.avgx button { min-height: 46px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 12px; font: inherit; font-weight: 700; cursor: pointer; }
.avgx-row { display: flex; flex-wrap: wrap; gap: 8px; } .avgx-row button { flex: 1 1 130px; }
.avgx svg { flex: none; width: 100%; height: 270px; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 16px; }
.avgx-p { transition: transform .5s; } .avgx-w { animation: avgx-w 2s ease-in-out infinite alternate; }
@keyframes avgx-w { to { transform: translateY(2px); } }
.avgx-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 48px; }
.avgx-note.ok { background: #E4F3EA; color: #1C1B1A; } .avgx-note.no { background: #FBE6E3; color: #1C1B1A; }
@media (prefers-reduced-motion: reduce) { .avgx * { animation: none !important; transition: none !important; } }`;
  function mount(root, c, api) {
    const t = (en, hi) => api.t({ en, hi }), T = (v) => api.t(v);
    const hs = c.people.map((p) => p.h), mh = r1(mean(hs)), md = r1(mean(c.depths)), deep = Math.max(...c.depths);
    const fresh = () => ({ h: false, d: false, at: -1, note: null, cls: '' });
    let S = fresh(), dead = false;
    const under = () => (S.at < 0 ? [] : c.people.filter((p) => p.h <= c.depths[S.at]));
    function scene() {
      const top = Math.max(deep, ...hs), Y = (v) => 60 + v * (160 / top), W = 300 / c.depths.length, water = 60;
      let bed = `M20 ${water}`;
      c.depths.forEach((d, i) => { bed += `L${30 + i * W + W / 2} ${Y(d)}`; });
      bed += `L340 ${water}`;
      let s = `<path class="avgx-w" d="${bed}Z" fill="#E3EEF9" stroke="#0369A1" stroke-width="2"/>`;
      c.depths.forEach((d, i) => { s += `<text x="${30 + i * W + W / 2}" y="${Y(d) + 16}" font-size="12" text-anchor="middle" fill="#1C1B1A">${d}</text>`; });
      const x = S.at < 0 ? 8 : 30 + S.at * W + W / 2, bottom = S.at < 0 ? water : Y(c.depths[S.at]);
      c.people.forEach((p, i) => {
        const hpx = p.h * (160 / top), gone = S.at >= 0 && p.h <= c.depths[S.at], px = (i - (c.people.length - 1) / 2) * 11;
        s += `<g class="avgx-p" style="transform:translate(${Math.max(10 + i * 11, x + px)}px,${bottom}px)"><line x1="0" y1="0" x2="0" y2="${-hpx + 12}" stroke="${COL[i]}" stroke-width="5" stroke-linecap="round" opacity="${gone ? 0.45 : 1}"/><circle cx="0" cy="${-hpx + 6}" r="6" fill="${gone ? '#FBE6E3' : '#FFFDF9'}" stroke="${COL[i]}" stroke-width="3"/></g>`;
      });
      return `<svg viewBox="0 -115 360 360" role="img" aria-label="${esc(t('River and the family', 'नदी और परिवार'))}">${s}<text x="180" y="236" font-size="12" text-anchor="middle" fill="#0369A1">${esc(t('water (depth in cm)', 'पानी (गहराई cm में)'))}</text></svg>`;
    }
    function draw() {
      const done = S.at === c.depths.length - 1;
      root.innerHTML = `<div class="avgx">${scene()}
        <div class="avgx-row" style="font-weight:700">${c.people.map((p, i) => `<span style="color:${COL[i]};background:#FFFDF9;border-radius:8px;padding:2px 6px">● ${esc(T(p.name))} ${p.h} cm</span>`).join('')}</div>
        <div class="avgx-row"><button type="button" data-key="average:height">${esc(t('Average height', 'औसत लंबाई'))}${S.h ? `: ${mh} cm` : ''}</button><button type="button" data-key="average:depth">${esc(t('Average depth', 'औसत गहराई'))}${S.d ? `: ${md} cm` : ''}</button></div>
        <div class="avgx-row"><button type="button" data-key="walk">${esc(done ? t('At the far side', 'पार पहुँच गए') : t('Walk one step', 'एक क़दम चलो'))}</button><button type="button" data-key="reset">${esc(t('Start again', 'फिर से शुरू करो'))}</button></div>
        ${done ? `<div class="avgx-row"><button type="button" data-key="say:safe">${esc(t('The averages showed it was safe', 'औसत से साबित था कि सुरक्षित है'))}</button><button type="button" data-key="say:unsafe">${esc(t('The averages could not show it was safe', 'औसत से सुरक्षा साबित नहीं हो सकती'))}</button></div>` : ''}
        <p class="avgx-note ${S.cls}" aria-live="polite">${esc(S.note ? T(S.note) : t('Find both averages before anyone steps in.', 'पानी में उतरने से पहले दोनों औसत निकालो।'))}</p></div>`;
    }
    function act(k) {
      const [a, v] = k.split(':'), ev = [];
      if (a === 'reset') S = fresh();
      else if (a === 'average') {
        S[v === 'height' ? 'h' : 'd'] = true; const list = v === 'height' ? hs : c.depths, sum = list.reduce((s, x) => s + x, 0);
        S.cls = ''; S.note = t2(`${list.join(' + ')} = ${sum}, and ${sum} ÷ ${list.length} ≈ ${v === 'height' ? mh : md} cm.`, `${list.join(' + ')} = ${sum}, और ${sum} ÷ ${list.length} ≈ ${v === 'height' ? mh : md} cm।`);
        ev.push('avg:' + v);
      } else if (a === 'walk') {
        if (S.at >= c.depths.length - 1) return;
        S.at += 1; const d = c.depths[S.at], u = under(); ev.push('stepped');
        S.cls = u.length ? 'no' : '';
        S.note = u.length ? t2(`Depth here is ${d} cm. Water is over the head of: ${u.map((p) => p.name.en).join(', ')}.`, `यहाँ गहराई ${d} cm है। पानी इनके सिर के ऊपर है: ${u.map((p) => p.name.hi).join(', ')}।`) : t2(`Depth here is ${d} cm. Every head is above water.`, `यहाँ गहराई ${d} cm है। सबका सिर पानी से ऊपर है।`);
        if (S.at === c.depths.length - 1) ev.push('crossed');
      } else if (a === 'say') {
        const right = v === 'unsafe'; // two averages alone never show that each person clears each point
        S.cls = right ? 'ok' : 'no';
        S.note = right ? t2(`Right. The deepest point is ${deep} cm. An average hides the biggest and the smallest values.`, `सही। सबसे गहरी जगह ${deep} cm है। औसत सबसे बड़े और सबसे छोटे मान को छिपा देता है।`) : t2('Check the deepest point against each height, one by one.', 'सबसे गहरी जगह को हर एक की लंबाई से मिलाकर देखो।');
        ev.push(right ? 'verdict:right' : 'verdict:wrong'); if (right) api.record('saw why averages alone cannot show a crossing is safe');
      } else return;
      draw(); ev.forEach((e) => api.emit(e));
      const f = root.querySelector(`[data-key="${k}"]`); if (f) f.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; const k = b.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; } act(k); };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'avgtrap', css, validate, keys, mount,
    demo: { people: [{ name: t2('Father', 'पिता'), h: 170 }, { name: t2('Mother', 'माँ'), h: 160 }, { name: t2('Elder child', 'बड़ा बच्चा'), h: 120 }, { name: t2('Younger child', 'छोटा बच्चा'), h: 100 }], depths: [40, 90, 130, 150, 60] },
    meta: {
      id: 'avgtrap', colour: '#B42318', tier: 'easy', name: t2('The average trap', 'औसत का जाल'),
      about: t2('Compare an average height with an average depth, then walk across and see what the averages hid.', 'औसत लंबाई और औसत गहराई मिलाओ, फिर नदी पार करके देखो कि औसत ने क्या छिपाया।'),
      subjects: 'economics 11 (statistics), maths 7–12 (limits of an average)',
      config: '{ people: [2–5 { name: {en,hi}, h: cm }], depths: [3–8 depths in cm] }',
      targets: ['average:height', 'average:depth', 'walk', 'say:safe', 'say:unsafe', 'reset'], events: ['avg:height', 'avg:depth', 'stepped', 'crossed', 'verdict:right', 'verdict:wrong'],
      notes: 'Averages and who goes under are computed. Two averages alone never show that a crossing is safe.',
    },
  });
})();
