// Template: Spin bench. One body on an axle whose mass can be moved in or out along its arms; the bench works out the
// moment of inertia I = m r² + I0, the angular velocity from the angular momentum L = I ω, and the kinetic energy ½ I ω²,
// from the real relations. Two jobs: 'skater' keeps L fixed and shows the spin change; 'inertia' lets the child set a
// torque and watches α = τ / I and the spin build up. Nothing is drawn that the numbers do not give.
// Config: { mode: 'skater'|'inertia', m: mass on each arm (kg), mbody: the body's own mass (kg), L0: fixed angular
//   momentum for skater mode (kg m²/s), tau0: starting torque for inertia mode (N m), r0: starting arm radius (m) }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const num = (x, d) => (Math.round(x * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d);
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [];
    Object.keys(c).forEach((k) => { if (!['mode', 'm', 'mbody', 'L0', 'tau0', 'r0'].includes(k)) e.push('unknown key: ' + k); });
    if (!['skater', 'inertia'].includes(c.mode)) e.push('mode must be skater or inertia');
    if (!(typeof c.m === 'number' && c.m > 0 && c.m <= 50)) e.push('m must be a number from 0 to 50 kg');
    if (!(typeof c.mbody === 'number' && c.mbody >= 0 && c.mbody <= 50)) e.push('mbody must be a number from 0 to 50 kg');
    if (c.mode === 'skater' && !(typeof c.L0 === 'number' && c.L0 > 0 && c.L0 <= 500)) e.push('L0 must be a number from 0 to 500 kg m²/s');
    if (c.mode === 'inertia' && !(typeof c.tau0 === 'number' && c.tau0 >= 0 && c.tau0 <= 200)) e.push('tau0 must be a number from 0 to 200 N m');
    if (!(typeof c.r0 === 'number' && c.r0 >= 0.1 && c.r0 <= 1.5)) e.push('r0 must be a number from 0.1 to 1.5 m');
    return e;
  }
  const keys = (c) => (c.mode === 'skater'
    ? { targets: ['slider:r', 'slider:r:*', 'spin', 'reset'], events: ['moved:r', 'pulled', 'spun', 'reset'] }
    : { targets: ['slider:tau', 'slider:tau:*', 'spin', 'reset'], events: ['moved:tau', 'spun', 'reset'] });
  const css = `
.spb { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); max-width: 620px; margin: 0 auto; } .spb > * { flex: 0 0 auto; }
.spb svg { width: 100%; display: block; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; }
.spb-row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.spb-row label { font-weight: 700; min-width: 96px; }
.spb-row input[type=range] { flex: 1 1 160px; min-height: 44px; }
.spb button { min-height: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 16px; font: inherit; font-weight: 700; cursor: pointer; }
.spb button[data-key="spin"] { background: #0F766E; border-color: #0F766E; color: #fff; }
.spb-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.spb-read { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 10px; font-weight: 700; }
.spb-read span { background: #E3EEF9; border-radius: 10px; padding: 6px 8px; }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi }));
    const S = { r: c.r0, tau: c.tau0 || 0, th: 0, w: 0, run: false, t0: 0, raf: 0, last: 0 };
    let dead = false;
    const I = () => 2 * c.m * S.r * S.r + c.mbody * 0.09; // two masses on the arms plus the body's own (k = 0.3 m)
    const L = () => (c.mode === 'skater' ? c.L0 : I() * S.w);
    const wNow = () => (c.mode === 'skater' ? c.L0 / I() : S.w);
    const K = () => 0.5 * I() * wNow() * wNow();
    root.innerHTML = `<div class="spb"><svg viewBox="0 0 360 240" role="img" aria-label="${t('A spinning body with two masses on sliding arms', 'घूमता पिंड जिसकी भुजाओं पर दो द्रव्यमान सरकते हैं')}"></svg>
      <div class="spb-row"><label for="spb-r">${t('Arm length r', 'भुजा की लंबाई r')}</label><input id="spb-r" type="range" min="10" max="150" step="5" value="${Math.round(c.r0 * 100)}" data-key="slider:r"></div>
      <div class="spb-row"><label for="spb-tau">${t('Torque τ', 'बल आघूर्ण τ')}</label><input id="spb-tau" type="range" min="0" max="20" step="1" value="${c.tau0 || 0}" data-key="slider:tau"></div>
      <div class="spb-row"><button type="button" data-key="spin">${t('Spin it', 'घुमाओ')}</button><button type="button" data-key="reset">${t('Reset', 'रीसेट')}</button></div>
      <div class="spb-read" aria-live="polite"></div><p class="spb-note" aria-live="polite"></p></div>`;
    const svg = root.querySelector('svg'), read = root.querySelector('.spb-read'), note = root.querySelector('.spb-note');
    const rIn = root.querySelector('#spb-r'), tauIn = root.querySelector('#spb-tau');
    if (c.mode === 'skater') root.querySelector('#spb-tau').closest('.spb-row').style.display = 'none';
    else root.querySelector('#spb-r').closest('.spb-row').style.display = 'none';
    const draw = () => {
      const R = 30 + S.r * 100, px = 180, py = 120;
      let g = `<circle cx="${px}" cy="${py}" r="${R}" fill="#E3EEF9" stroke="#0369A1" stroke-width="2"/>`;
      const a = S.th;
      for (const s of [1, -1]) {
        const x = px + s * Math.cos(a) * R * 0.92, y = py + s * Math.sin(a) * R * 0.92;
        g += `<path d="M${px} ${py}L${x.toFixed(1)} ${y.toFixed(1)}" stroke="#6D28D9" stroke-width="4" stroke-linecap="round"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" fill="#C2410C"/>`;
      }
      g += `<circle cx="${px}" cy="${py}" r="7" fill="#1C1B1A"/><text x="${px}" y="${py - R - 12}" text-anchor="middle" font-size="13" font-weight="700" fill="#1C1B1A">ω = ${num(wNow(), 2)} rad/s</text>`;
      g += `<text x="14" y="22" font-size="12" font-weight="700" fill="#0F766E">${esc(api.t(c.mode === 'skater' ? t2('L fixed: pull the masses in and watch the spin', 'L तय: द्रव्यमान पास खींचो और घुमाव देखो') : t2('Set a torque and watch the spin build up', 'बल आघूर्ण सेट करो और घुमाव बढ़ता देखो')))}</text>`;
      svg.innerHTML = g;
    };
    const panel = () => {
      read.innerHTML = `<span>I = ${num(I(), 3)} kg m²</span><span>ω = ${num(wNow(), 2)} rad/s</span><span>L = ${num(L(), 2)} kg m²/s</span><span>K = ${num(K(), 2)} J</span>`;
    };
    const spin = () => {
      if (dead || !S.run) return;
      const now = performance.now(), dt = Math.min(0.05, (now - (S.last || now)) / 1000); S.last = now;
      if (c.mode === 'inertia') S.w += (S.tau / I()) * dt;
      S.th += wNow() * dt; draw(); panel(); S.raf = requestAnimationFrame(spin);
    };
    const setR = (v) => { S.r = Math.max(0.1, Math.min(1.5, v / 100)); draw(); panel(); api.emit('moved:r'); if (S.r <= 0.35) api.emit('pulled'); };
    const say = (x) => { note.innerHTML = x; };
    const onInput = (ev) => {
      const el = ev.target.closest('input[data-key]'); if (!el || dead) return;
      const k = el.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; }
      if (k === 'slider:r') setR(+el.value); else { S.tau = +el.value; panel(); api.emit('moved:tau'); }
    };
    const onClick = (ev) => {
      const b = ev.target.closest('button[data-key]'); if (!b || dead) return;
      const k = b.dataset.key; if (!api.allowed(k)) { api.nudge(k); return; }
      if (k === 'spin') { S.run = true; S.last = 0; if (c.mode === 'inertia' && S.w === 0) S.w = 0; say(t('Watch the numbers as it turns. Change the slider and look again.', 'घूमते समय नंबर देखो। स्लाइडर बदलो और फिर देखो।')); api.emit('spun'); spin(); return; }
      S.run = false; S.th = 0; S.w = 0; S.r = c.r0; S.tau = c.tau0 || 0; if (rIn) rIn.value = Math.round(c.r0 * 100); if (tauIn) tauIn.value = c.tau0 || 0; draw(); panel(); say(t('Reset. Try the other setting.', 'रीसेट। दूसरी सेटिंग आज़माओ।')); api.emit('reset');
    };
    root.addEventListener('input', onInput); root.addEventListener('click', onClick);
    draw(); panel();
    say(api.t(c.mode === 'skater'
      ? t2('L = I ω stays the same. Drag the arm slider and read what happens to ω.', 'L = I ω वैसा ही रहता है। भुजा का स्लाइडर खींचो और देखो ω का क्या होता है।')
      : t2('α = τ / I. Set a torque, press Spin it, and read how fast the spin builds up.', 'α = τ / I। बल आघूर्ण सेट करो, घुमाओ दबाओ, और देखो घुमाव कितनी तेज़ी से बढ़ता है।')));
    return { destroy() { dead = true; S.run = false; cancelAnimationFrame(S.raf); root.removeEventListener('input', onInput); root.removeEventListener('click', onClick); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'spinbench', css, validate, keys, mount,
    demo: { mode: 'skater', m: 2, mbody: 1.6, L0: 12, tau0: 4, r0: 1.2 },
    meta: {
      id: 'spinbench', colour: '#6D28D9', tier: 'medium', name: t2('Spin bench', 'घुमाव बेंच'),
      about: t2('Move the mass along the arms of a spinning body and read its moment of inertia, angular velocity, angular momentum and energy from the real relations.', 'घूमते पिंड की भुजाओं पर द्रव्यमान सरकाओ और उसका जड़त्व आघूर्ण, कोणीय वेग, कोणीय संवेग और ऊर्जा असली संबंधों से पढ़ो।'),
      subjects: 'physics 11–12 (moment of inertia, angular momentum, rotational dynamics)',
      config: '{ mode: "skater"|"inertia", m, mbody, L0, tau0, r0 }', targets: ['slider:r', 'slider:tau', 'spin', 'reset'], events: ['moved:r', 'moved:tau', 'pulled', 'spun', 'reset'],
      notes: 'I = 2 m r² + mbody × 0.09, taking the body as a disc of radius 0.3 m. In skater mode L is held fixed, so ω = L / I; in inertia mode ω grows as τ / I. Kinetic energy is ½ I ω².',
    },
  });
})();
