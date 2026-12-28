// Template: Continuity check. Two shots of one scene: an earlier one and the one being filmed now. The child changes
// what is in the new shot (or where the camera stands) and a stated rule works out the result: the shots join when
// everything the camera can see is the same as before. A thing the camera cannot see does not count. Film, media,
// observation and language subjects.
// Config: { scene: 'field'|'seller', task: {en,hi}, earlier: {prop: option}, start: {prop: option},
//           labels?: none. Props and options are fixed per scene (see SCENES). }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const T = (en, hi) => ({ en, hi });
  const SCENES = {
    field: [
      { id: 'flowers', label: T('Kash flowers', 'कास के फूल'), options: [['full', T('In bloom', 'खिले हुए')], ['eaten', T('Eaten away', 'चर लिए गए')]] },
      { id: 'smoke', label: T('Engine smoke', 'इंजन का धुआँ'), options: [['black', T('Black', 'काला')], ['white', T('White', 'सफ़ेद')]] },
      { id: 'side', label: T('Train comes from', 'रेलगाड़ी आती है'), options: [['left', T('The left', 'बाईं ओर से')], ['right', T('The right', 'दाईं ओर से')]] },
    ],
    seller: [
      { id: 'build', label: T('Body', 'कद-काठी'), options: [['heavy', T('Heavy', 'भारी')], ['thin', T('Thin', 'दुबली')]] },
      { id: 'face', label: T('Face', 'चेहरा'), options: [['old', T('The first man', 'पहले आदमी का')], ['new', T('A new man', 'नए आदमी का')]] },
      { id: 'camera', label: T('Camera sees', 'कैमरा देखता है'), free: true, options: [['front', T('His front', 'सामने से')], ['back', T('His back', 'पीठ से')]] },
    ],
  };
  const W = {
    before: T('Shot filmed earlier', 'पहले लिया गया शॉट'),
    now: T('Shot you are filming now', 'अभी लिया जा रहा शॉट'),
    rule: T('Rule: the two shots join only when everything the camera can see is the same. What it cannot see does not count.', 'नियम: दोनों शॉट तभी जुड़ते हैं जब कैमरे को दिखने वाली हर चीज़ एक जैसी हो। जो दिखता ही नहीं, वह गिना नहीं जाता।'),
    joins: T('The shots join. A viewer will not notice.', 'शॉट जुड़ गए। दर्शक को पता नहीं चलेगा।'),
    jump: T('A viewer will notice a change in:', 'दर्शक को बदलाव दिखेगा:'),
    hidden: T('The face is hidden from the camera, so it does not count.', 'चेहरा कैमरे से छिपा है, इसलिए गिना नहीं जाता।'),
    reset: T('Start again', 'फिर से'),
  };
  const bi = (x) => !!x && typeof x.en === 'string' && typeof x.hi === 'string' && !!x.en.trim() && !!x.hi.trim();
  const visible = (scene, p, state) => !p.free && !(scene === 'seller' && p.id === 'face' && state.camera === 'back');
  const diffs = (scene, earlier, state) => SCENES[scene].filter((p) => visible(scene, p, state) && state[p.id] !== earlier[p.id]);

  function field(s) {
    const tuft = (x, y) => (s.flowers === 'full'
      ? `<path d="M${x} ${y}q-3 -20 2 -34" stroke="#0F766E" stroke-width="2" fill="none"/><ellipse cx="${x + 4}" cy="${y - 39}" rx="5" ry="11" fill="#FFFDF9" stroke="#1C1B1A" stroke-width="1.5" transform="rotate(20 ${x + 4} ${y - 39})"/>`
      : `<path d="M${x} ${y}l-3 -9M${x} ${y}l4 -7" stroke="#0F766E" stroke-width="2" fill="none"/>`);
    const tufts = Array.from({ length: 16 }, (_, i) => tuft(18 + i * 21, i % 2 ? 136 : 146)).join('');
    const flip = s.side === 'right' ? 'translate(360 0) scale(-1 1)' : '';
    const smoke = s.smoke === 'black' ? '#1C1B1A' : '#FFFDF9';
    return `<g transform="${flip}"><path d="M10 92H350" stroke="#1C1B1A" stroke-width="3"/>
      <g class="cy-train"><rect x="66" y="62" width="54" height="22" rx="4" fill="#FBE6E3" stroke="#1C1B1A" stroke-width="2"/><rect x="42" y="50" width="26" height="34" rx="3" fill="#FBF1D3" stroke="#1C1B1A" stroke-width="2"/><rect x="104" y="44" width="10" height="18" fill="#C2410C"/><circle cx="54" cy="88" r="7" fill="#E8702A"/><circle cx="84" cy="88" r="7" fill="#E8702A"/><circle cx="108" cy="88" r="7" fill="#E8702A"/>
      <circle class="cy-puff" cx="104" cy="32" r="9" fill="${smoke}" stroke="#1C1B1A"/><circle class="cy-puff" cx="86" cy="24" r="12" fill="${smoke}" stroke="#1C1B1A"/><circle class="cy-puff" cx="64" cy="18" r="14" fill="${smoke}" stroke="#1C1B1A"/></g></g>${tufts}`;
  }
  function seller(s) {
    const w = s.build === 'heavy' ? 30 : 15;
    const back = s.camera === 'back';
    const face = back ? '' : `<circle cx="175" cy="45" r="2.5" fill="#1C1B1A"/><circle cx="189" cy="45" r="2.5" fill="#1C1B1A"/>` + (s.face === 'old'
      ? '<path d="M172 57q10 -7 20 0" stroke="#1C1B1A" stroke-width="4" fill="none"/>'
      : '<path d="M175 57q7 6 14 0" stroke="#1C1B1A" stroke-width="2" fill="none"/><path d="M169 36h12M183 36h12" stroke="#1C1B1A" stroke-width="3"/>');
    return `<path d="M20 146H340" stroke="#1C1B1A" stroke-width="3"/><path d="M290 146V46M330 146V46M286 46H334" stroke="#C2410C" stroke-width="5" fill="none"/>
      <g class="cy-man"><path d="M${182 - w} 120L${182 - w * 0.7} 70Q182 60 ${182 + w * 0.7} 70L${182 + w} 120Z" fill="#E4F3EA" stroke="#1C1B1A" stroke-width="2"/><path d="M172 120V146M192 120V146" stroke="#1C1B1A" stroke-width="4"/>
      <circle cx="182" cy="47" r="19" fill="${back ? '#1C1B1A' : '#FBF1D3'}" stroke="#1C1B1A" stroke-width="2"/>${face}
      <path d="M${182 - w * 0.8} 78L130 74" stroke="#1C1B1A" stroke-width="3"/><path d="M108 74h44l-8 18h-28Z" fill="#FBF1D3" stroke="#C2410C" stroke-width="2"/></g>`;
  }
  const draw = (scene, s, label) => `<svg class="cy-stage" viewBox="0 0 360 160" role="img" aria-label="${esc(label)}">${scene === 'field' ? field(s) : seller(s)}</svg>`;

  NCA_T.register({
    id: 'continuity',
    meta: {
      colour: '#0369A1',
      tier: 'core',
      name: { en: 'Continuity check', hi: 'शॉट जोड़ो' },
      about: { en: 'Change the new shot until it joins the earlier one, by a stated rule.', hi: 'नया शॉट तब तक बदलो जब तक वह तय नियम से पुराने में न जुड़ जाए।' },
      subjects: 'english, hindi, media studies',
      config: "{ scene: 'field'|'seller', task: {en,hi}, earlier: {prop: option}, start: {prop: option} }",
      targets: ['pick:*', 'reset'],
      events: ['picked:*', 'matched', 'mismatch', 'reset'],
      notes: 'The result comes from the rule, never from the config. In the seller scene the camera position can hide the face.',
    },
    css: `
.cy-wrap { display: flex; flex-direction: column; gap: 10px; }
.cy-wrap > * { flex: 0 0 auto; }
.cy-task { padding: 12px 14px; border-radius: 14px; border: 2px solid #6D28D9; background: #EFE9FB; color: #1C1B1A; font: 800 16px/1.45 var(--font-display, system-ui); }
.cy-rule { font: 600 13px/1.45 var(--font-body, system-ui); color: #4A4642; }
.cy-shot { font: 800 13px/1.4 var(--font-body, system-ui); color: #0369A1; }
.cy-stage { flex: none; aspect-ratio: 9 / 4; height: auto; width: 100%; max-width: 360px; margin: 0 auto; display: block; border-radius: 16px; background: #E3EEF9; border: 1px solid #E7E1D6; }
.cy-verdict { min-height: 44px; padding: 10px 12px; border-radius: 12px; background: #FBF1D3; color: #1C1B1A; font: 800 15px/1.4 var(--font-body, system-ui); }
.cy-verdict[data-ok="yes"] { background: #E4F3EA; }
.cy-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.cy-row b { flex: 1 0 100%; font: 800 14px/1.3 var(--font-body, system-ui); color: #1C1B1A; }
.cy-btn { flex: 1 1 130px; min-height: 44px; padding: 8px 10px; border-radius: 12px; border: 2px solid #E7E1D6; background: #FFFDF9; color: #1C1B1A; font: 700 15px/1.3 var(--font-body, system-ui); cursor: pointer; }
.cy-btn[aria-pressed="true"] { border-color: #0369A1; background: #E3EEF9; }
.cy-reset { align-self: flex-start; min-height: 44px; padding: 0 16px; border-radius: 12px; border: 2px solid #E7E1D6; background: #FFFDF9; color: #1C1B1A; font: 800 15px/1 var(--font-display, system-ui); cursor: pointer; }
`,

    validate(c) {
      const e = [];
      if (!c || !SCENES[c.scene]) return ["scene: 'field' or 'seller'"];
      if (!bi(c.task)) e.push('task: needs en and hi');
      for (const p of SCENES[c.scene]) {
        const ok = (v) => p.options.some((o) => o[0] === v);
        if (!ok(c.start && c.start[p.id])) e.push('start.' + p.id + ': not an option');
        if (!p.free && !ok(c.earlier && c.earlier[p.id])) e.push('earlier.' + p.id + ': not an option');
      }
      if (!e.length && !diffs(c.scene, c.earlier, c.start).length) e.push('start: must not join already');
      return e;
    },

    keys(c) {
      const picks = (SCENES[c && c.scene] || []).flatMap((p) => p.options.map((o) => p.id + '-' + o[0]));
      return {
        targets: picks.map((k) => 'pick:' + k).concat('pick:*', 'reset'),
        events: picks.map((k) => 'picked:' + k).concat('matched', 'mismatch', 'reset'),
      };
    },

    demo: { scene: 'field', task: T('Make the new shot join the old one.', 'नया शॉट पुराने से जोड़ो।'), earlier: { flowers: 'full', smoke: 'black', side: 'left' }, start: { flowers: 'eaten', smoke: 'white', side: 'left' } },

    mount(root, c, api) {
      let state = Object.assign({}, c.start);
      function render(changed) {
        const d = diffs(c.scene, c.earlier, state);
        const hid = c.scene === 'seller' && state.camera === 'back';
        const before = Object.assign({ camera: 'front' }, c.earlier);
        root.innerHTML = `<div class="cy-wrap">
          <div class="cy-task">${esc(api.t(c.task))}</div>
          <div class="cy-rule">${esc(api.t(W.rule))}</div>
          <div class="cy-shot">${esc(api.t(W.before))}</div>${draw(c.scene, before, api.t(W.before))}
          <div class="cy-shot">${esc(api.t(W.now))}</div>${draw(c.scene, state, api.t(W.now))}
          <div class="cy-verdict" data-ok="${d.length ? 'no' : 'yes'}" role="status" aria-live="polite">${esc(d.length ? api.t(W.jump) + ' ' + d.map((p) => api.t(p.label)).join(', ') + '.' : api.t(W.joins))}${hid ? ' ' + esc(api.t(W.hidden)) : ''}</div>
          ${SCENES[c.scene].map((p) => `<div class="cy-row"><b>${esc(api.t(p.label))}</b>${p.options.map(([v, l]) => `<button type="button" class="cy-btn" data-key="pick:${p.id}-${v}" aria-pressed="${state[p.id] === v}">${esc(api.t(l))}</button>`).join('')}</div>`).join('')}
          <button type="button" class="cy-reset" data-key="reset">↺ ${esc(api.t(W.reset))}</button>
        </div>`;
        const el = root.querySelectorAll('.cy-stage')[1];
        if (changed && !reducedMotion() && el.animate) el.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 450, easing: 'ease-out' });
      }
      function click(e) {
        const b = e.target.closest('button[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') { state = Object.assign({}, c.start); render(true); api.emit('reset'); return; }
        const [prop, val] = key.slice(5).split('-');
        state[prop] = val;
        render(true);
        const again = root.querySelector(`[data-key="${key}"]`);
        if (again) again.focus({ preventScroll: true });
        api.record(api.t(SCENES[c.scene].find((p) => p.id === prop).label));
        api.emit('picked:' + prop + '-' + val);
        api.emit(diffs(c.scene, c.earlier, state).length ? 'mismatch' : 'matched');
      }
      root.addEventListener('click', click);
      render(false);
      return { destroy() { root.removeEventListener('click', click); } };
    },
  });
})();
