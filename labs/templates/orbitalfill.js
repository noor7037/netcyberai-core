// Template: Orbital filling. Tap boxes to seat the electrons of an atom one by one. Aufbau, Hund and Pauli are enforced:
// a wrong seat is refused with the rule it breaks. Cr and Cu end with the 4s to 3d shift. Elements 1 to 36.
//   Config: { element: 'N', list?: ['C','N',…] (up to 6), start?: electrons already seated }
(function () {
  const { esc } = window.NCA_LIB, t2 = (en, hi) => ({ en, hi });
  const EL = 'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr'.split(' '), ORD = [['1s', 1], ['2s', 1], ['2p', 3], ['3s', 1], ['3p', 3], ['4s', 1], ['3d', 5], ['4p', 3]], SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', sup = (n) => String(n).replace(/\d/g, (d) => SUP[d]);
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = Object.keys(c).filter((k) => !['element', 'list', 'start'].includes(k)).map((k) => 'unknown key: ' + k);
    if (!EL.includes(c.element)) e.push('element must be a symbol from H to Kr');
    if (c.list != null && !(Array.isArray(c.list) && c.list.length <= 6 && c.list.every((x) => EL.includes(x)) && c.list.includes(c.element))) e.push('list must hold up to 6 symbols from H to Kr and include element');
    if (c.start != null && !(Number.isInteger(c.start) && c.start >= 0 && c.start < EL.indexOf(c.element) + 1)) e.push('start must be a whole number below the atomic number');
    return e;
  }
  const keys = (c) => ({ targets: ['box:*', 'element:*', 'next', 'undo', 'shift'], events: ['placed', 'undone', 'blocked:aufbau', 'blocked:hund', 'blocked:pauli', 'full', 'shifted', ...(c.list || [c.element]).flatMap((x) => ['element:' + x, 'done:' + x])] });
  const css = `
.orbf > * { flex: 0 0 auto; }
.orbf { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.orbf-pad { background: #FFFDF9; color: #1C1B1A; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 10px; display: flex; flex-direction: column-reverse; gap: 6px; } .orbf-sub { display: flex; align-items: center; gap: 4px; } .orbf-sub b { width: 32px; }
.orbf button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 10px; font: inherit; font-weight: 700; cursor: pointer; } .orbf button.bx { width: 46px; padding: 0; border-radius: 6px; border: 2px solid #1C1B1A; background: #FFFDF9; color: #1C1B1A; font-size: 22px; line-height: 1; letter-spacing: -1px; }
.orbf button.bx.one { background: #FBF1D3; } .orbf button.bx.two { background: #E4F3EA; } .orbf button.bx.no { border-color: #B42318; background: #FBE6E3; } .orbf-row { display: flex; flex-wrap: wrap; gap: 8px; } .orbf-row button { flex: 1; } .orbf button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.orbf-res { margin: 0; text-align: center; font-weight: 800; font-size: 18px; } .orbf-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 64px; } .orbf-note.no { background: #FBE6E3; color: #1C1B1A; } .orbf-note.ok { background: #E4F3EA; color: #1C1B1A; }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), list = c.list || [c.element], S = { el: c.element, b: {}, log: [], msg: null, bad: null, shifted: false }; let dead = false;
    const Z = () => EL.indexOf(S.el) + 1, cnt = (o) => S.b[o].reduce((a, x) => a + x, 0), total = () => ORD.reduce((a, [o]) => a + cnt(o), 0);
    const nextSeat = () => { for (const [o, k] of ORD) if (cnt(o) < 2 * k) { const e = S.b[o].indexOf(0); return [o, e >= 0 ? e : S.b[o].indexOf(1)]; } return null; };
    function reset(n) { S.b = Object.fromEntries(ORD.map(([o, k]) => [o, Array(k).fill(0)])); S.log = []; S.msg = null; S.bad = null; S.shifted = false; for (let i = 0; i < n; i++) seat(...nextSeat()); }
    function seat(o, i) { S.b[o][i]++; S.log.push([o, i]); }
    root.innerHTML = '<div class="orbf"><div class="orbf-row els"></div><p class="orbf-res" aria-live="polite"></p><div class="orbf-pad"></div><p class="orbf-note" aria-live="polite"></p><div class="orbf-row ctl"></div></div>'; const q = (s) => root.querySelector(s);
    const special = () => (S.el === 'Cr' || S.el === 'Cu') && total() === Z() && !S.shifted;
    function draw() {
      const last = ORD.findIndex(([o]) => o === top(Z())), rows = ORD.slice(0, Math.min(ORD.length, last + 2));
      q('.els').innerHTML = list.length > 1 ? list.map((x) => `<button type="button" data-key="element:${x}" aria-pressed="${x === S.el}">${x}</button>`).join('') : '';
      q('.orbf-pad').innerHTML = rows.map(([o]) => `<div class="orbf-sub"><b>${o}</b>${S.b[o].map((x, i) => `<button type="button" class="bx ${['', 'one', 'two'][x]}${S.bad === o + i ? ' no' : ''}" data-key="box:${o}:${i + 1}" aria-label="${o} ${i + 1}: ${x}">${['', '↑', '↑↓'][x]}</button>`).join('')}</div>`).join('');
      const conf = ['1s', '2s', '2p', '3s', '3p', '3d', '4s', '4p'].filter((o) => cnt(o)).map((o) => o + sup(cnt(o))).join(' '); q('.orbf-res').textContent = `${S.el} (Z = ${Z()}): ${conf || '…'}`;
      const n = q('.orbf-note'), left = Z() - total(); n.className = 'orbf-note' + (S.bad ? ' no' : left === 0 && !special() ? ' ok' : '');
      n.innerHTML = S.msg || (left > 0 ? `${t('Electrons still to seat', 'अभी बैठाने हैं, इलेक्ट्रॉन')}: ${left}. ${t('Tap a box.', 'किसी खाने को दबाओ।')}` : special() ? t('By the simple order this looks finished. But 3d is one electron short of a half-filled or full set. Shift one 4s electron.', 'सीधे क्रम से यह पूरा लगता है। पर 3d को आधा या पूरा भरने में एक इलेक्ट्रॉन की कमी है। 4s का एक इलेक्ट्रॉन खिसकाओ।') : `${t('All seated. Unpaired electrons', 'सब बैठ गए। अयुग्मित इलेक्ट्रॉन')}: ${ORD.reduce((a, [o]) => a + S.b[o].filter((x) => x === 1).length, 0)}`);
      q('.ctl').innerHTML = `<button type="button" data-key="next">${t('Seat next one for me', 'अगला तुम बैठा दो')}</button><button type="button" data-key="undo">${t('Undo', 'वापस')}</button>${S.el === 'Cr' || S.el === 'Cu' ? `<button type="button" data-key="shift">4s → 3d</button>` : ''}`;
    }
    const top = (z) => { let s = 0; for (const [o, k] of ORD) { s += 2 * k; if (s >= z) return o; } return '4p'; };
    function done() { api.emit('placed'); if (total() === Z() && !special()) { api.emit('done:' + S.el); api.record(q('.orbf-res').textContent); } }
    function tap(o, i) {
      S.bad = null; S.msg = null; const [no] = nextSeat() || []; let why = null;
      if (total() >= Z()) { S.msg = t('The atom is neutral now: electrons equal protons.', 'परमाणु अब उदासीन है: इलेक्ट्रॉन और प्रोटॉन बराबर हैं।'); draw(); api.emit('full'); return; }
      if (S.b[o][i] === 2) why = ['pauli', t('Pauli: a box holds two electrons at most, with opposite spins.', 'पाउली: एक खाने में ज़्यादा से ज़्यादा दो इलेक्ट्रॉन, उल्टे चक्रण के साथ।')]; else if (o !== no) why = ['aufbau', `${t('Aufbau: a lower-energy subshell is still open. Fill this first', 'ऑफबाऊ: कम ऊर्जा वाला उपकोश अभी खाली है। पहले इसे भरो')}: ${no}`]; else if (S.b[o][i] === 1 && S.b[o].includes(0)) why = ['hund', t('Hund: put one electron in every box of this subshell before pairing.', 'हुंड: जोड़ा बनाने से पहले इस उपकोश के हर खाने में एक-एक इलेक्ट्रॉन रखो।')];
      if (why) { S.bad = o + i; S.msg = why[1]; draw(); api.emit('blocked:' + why[0]); return; } seat(o, i); draw(); done();
    }
    const click = (ev) => {
      const b = ev.target.closest('button[data-key]'); if (!b || dead) return; const k = b.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; } const [a, v, i] = k.split(':');
      if (a === 'box') return tap(v, i - 1); S.bad = null; S.msg = null;
      if (a === 'element') { S.el = v; reset(0); draw(); api.emit(k); } else if (k === 'next') { const s = total() < Z() && nextSeat(); if (!s) return tap('1s', 0); seat(...s); draw(); done(); } else if (k === 'undo') { if (S.shifted) { S.shifted = false; S.b['4s'][0]++; S.b['3d'][S.el === 'Cr' ? 4 : S.b['3d'].lastIndexOf(2)]--; } else { const s = S.log.pop(); if (s) S.b[s[0]][s[1]]--; } draw(); api.emit('undone'); } else if (k === 'shift') { if (!special()) { S.msg = t('First seat all the electrons in order.', 'पहले सारे इलेक्ट्रॉन क्रम से बैठाओ।'); draw(); return; } S.b['4s'][0]--; const d = S.b['3d'], e = d.indexOf(0); d[e >= 0 ? e : d.indexOf(1)]++; S.shifted = true; draw(); api.emit('shifted'); done(); }
    };
    root.addEventListener('click', click); reset(c.start || 0); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({ id: 'orbitalfill', css, validate, keys, mount, demo: { element: 'N', list: ['C', 'N', 'O'] },
    meta: { id: 'orbitalfill', colour: '#0F766E', tier: 'light', name: t2('Orbital filling', 'कक्षक भरो'), about: t2('Seat electrons box by box under the Aufbau, Hund and Pauli rules.', 'ऑफबाऊ, हुंड और पाउली के नियमों से खानों में इलेक्ट्रॉन बैठाओ।'), subjects: 'chemistry 11–12 (electronic configuration, blocks, unpaired electrons)', config: "{ element: 'H'…'Kr', list?: up to 6 symbols, start?: electrons already seated }", targets: ['box:*', 'element:*', 'next', 'undo', 'shift'], events: ['placed', 'undone', 'blocked:aufbau', 'blocked:hund', 'blocked:pauli', 'full', 'shifted', 'element:*', 'done:*'], notes: 'done:X fires when every electron sits in the ground state; Cr and Cu need shift first. Box keys are box:2p:1.' } });
})();
