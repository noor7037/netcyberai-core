// Template: Carve a seal and press it. A pressed impression is the mirror image of the carving, and what is cut in comes out raised.
// Config: { goals: [1-3 of {animal:'bull'|'elephant'|'goat', faces:'left'|'right'}] }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const isBi = (x) => x && typeof x.en === 'string' && x.en.trim() && typeof x.hi === 'string' && x.hi.trim();

  const ART = {
    bull: ['M-34 -8q0 -16 20 -16h24l12 -14l18 4l-4 14l-12 4v36h-9l-3 -18h-28l-4 18h-9l-1 -20z', 'M26 -36q8 -14 20 -14', t2('bull', 'बैल')],
    elephant: ['M-36 -6q2 -26 32 -24q22 0 26 12q18 -8 20 12q0 18 -6 30h-8q6 -16 2 -26l-10 4v28h-10v-16h-20v16h-10v-20l-6 -4z', 'M30 -2q8 8 18 4', t2('elephant', 'हाथी')],
    goat: ['M-28 -6q4 -14 20 -14h18l8 -18l16 6l-8 6l6 10l-14 4v32h-7l-3 -18h-18l-5 18h-7v-22z', 'M22 -38q-8 -18 -26 -14', t2('goat', 'बकरी')],
  };
  const SIDE = { left: t2('left', 'बाएँ'), right: t2('right', 'दाएँ') };
  function validate(c) {
    if (!c || !Array.isArray(c.goals) || !c.goals.length || c.goals.length > 3 || Object.keys(c).length !== 1) return ['goals: 1 to 3'];
    return c.goals.every((g) => g && ART[g.animal] && SIDE[g.faces]) ? [] : ['each goal needs animal bull|elephant|goat and faces left|right'];
  }
  const keys = (c) => ({ targets: ['pick:bull', 'pick:elephant', 'pick:goat', 'pick:*', 'turn', 'press'], events: ['picked:bull', 'picked:elephant', 'picked:goat', 'turned', 'pressed', ...((c && c.goals) || []).map((g, i) => 'goal:' + (i + 1)), 'wrong-way', 'all-goals'] });
  function scene(c, api, T, t) {
    let animal = '', face = 1, pressed = false, at = 0, note = '';
    const beast = (x, y, f, fill, line) => `<g transform="translate(${x} ${y}) scale(${f} 1)"><path d="${ART[animal][0]}" fill="${fill}" stroke="${line}" stroke-width="3" stroke-linejoin="round"/><path d="${ART[animal][1]}" fill="none" stroke="${line}" stroke-width="4" stroke-linecap="round"/></g>`;
    return {
      html() {
        const g = c.goals[at];
        return `<p class="slp-goal">${g ? t('Make an impression of this animal:', 'इस जानवर की छाप बनाओ:') + ' ' + T(ART[g.animal][2]) + ' · ' + t('facing', 'मुँह') + ' ' + T(SIDE[g.faces]) : t('All impressions made. Try any seal.', 'सारी छापें बन गईं। कोई भी मुहर आज़माओ।')}</p>
          <svg viewBox="0 0 360 190" role="img" aria-label="${t('Seal on the left, clay on the right, a sketch', 'बाएँ मुहर, दाएँ मिट्टी, एक स्केच')}"><rect width="360" height="190" fill="#EDE3D3"/><rect x="18" y="30" width="140" height="140" rx="10" fill="#C9C3B6" stroke="#5C5046" stroke-width="4"/>${animal ? beast(88, 108, face, '#8D8578', '#5C5046') : ''}<path d="M202 36q70 -14 136 4q14 64 -2 128q-66 16 -134 -2q-14 -66 0 -130z" fill="#B5651D"/>${pressed ? `<g class="slp-in"><rect x="212" y="48" width="116" height="116" rx="8" fill="none" stroke="#8C4A14" stroke-width="3"/>${beast(270, 108, -face, '#D98E4A', '#FBF1D3')}</g>` : ''}<text x="88" y="20" text-anchor="middle" font-size="15" font-weight="800" fill="#1C1B1A">${t('seal', 'मुहर')}</text><text x="270" y="20" text-anchor="middle" font-size="15" font-weight="800" fill="#1C1B1A">${t('clay', 'मिट्टी')}</text></svg>
          <div class="slp-row">${Object.keys(ART).map((a) => `<button type="button" data-key="pick:${a}" aria-pressed="${animal === a}">${T(ART[a][2])}</button>`).join('')}</div>
          <div class="slp-row"><button type="button" data-key="turn">${t('Turn the carving round', 'उकेरी आकृति पलटो')}</button><button type="button" data-key="press">${t('Press on clay', 'मिट्टी पर दबाओ')}</button></div>
          <p class="slp-note" aria-live="polite">${note || t('Pick an animal to carve into the seal.', 'मुहर पर उकेरने के लिए जानवर चुनो।')}</p>`;
      },
      act(k) {
        if (k === 'turn') { face = -face; pressed = false; note = t('The carving now faces', 'उकेरी आकृति अब देखती है') + ' ' + T(SIDE[face > 0 ? 'right' : 'left']); return ['turned']; }
        if (k.startsWith('pick:')) { const a = k.slice(5); if (!ART[a]) return null; animal = a; pressed = false; note = t('Cut into the stone. It faces', 'पत्थर में काटा गया। मुँह') + ' ' + T(SIDE[face > 0 ? 'right' : 'left']); return ['picked:' + a]; }
        if (!animal) { note = t('The seal is still blank.', 'मुहर अभी ख़ाली है।'); return []; }
        pressed = true;
        const faces = face > 0 ? 'left' : 'right', g = c.goals[at];
        note = t('The impression is raised and faces', 'छाप उभरी हुई है और देखती है') + ' ' + T(SIDE[faces]) + '. ';
        if (!g) return ['pressed'];
        if (g.animal === animal && g.faces === faces) {
          at++; note += t('That is the one asked for.', 'यही माँगा गया था।'); api.record(`${api.t(ART[animal][2])} · ${api.t(SIDE[faces])}`);
          if (at === c.goals.length) { api.celebrate(); return ['pressed', 'goal:' + at, 'all-goals']; }
          return ['pressed', 'goal:' + at];
        }
        note += g.animal === animal ? t('The carving must face the other way round.', 'उकेरी आकृति को उलटी तरफ़ रखना होगा।') : t('A different animal was asked for.', 'दूसरा जानवर माँगा गया था।');
        return ['pressed', 'wrong-way'];
      },
    };
  }
  const css = `
.slp { display: flex; flex-direction: column; gap: 10px; padding: 10px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.slp > * { flex: 0 0 auto; }
.slp svg { display: block; width: 100%; max-width: 420px; margin: 0 auto; border-radius: 16px; }
.slp [data-key] { cursor: pointer; }
.slp button { min-height: 44px; min-width: 44px; padding: 8px 12px; border-radius: 14px; border: 2px solid var(--line); background: var(--surface); color: var(--ink); font: inherit; font-weight: 700; cursor: pointer; }
.slp-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.slp-goal { margin: 0; font-weight: 800; }
.slp-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.slp-in { animation: slp-in .6s ease; } @keyframes slp-in { from { opacity: 0; transform: translateY(-14px); } }
.slp button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
@media (prefers-reduced-motion: reduce) { .slp-in { animation: none; } }`;
  function mount(root, c, api) {
    const T = (x) => esc(api.t(x)), t = (en, hi) => T({ en, hi });
    const view = scene(c, api, T, t);
    const draw = () => { root.innerHTML = `<div class="slp">${view.html()}</div>`; };
    const press = (el) => {
      const k = el.getAttribute('data-key');
      if (!api.allowed(k)) { api.nudge(k); return; }
      const out = view.act(k);
      if (!out) return;
      draw(); out.forEach((e) => api.emit(e));
      const f = [...root.querySelectorAll('[data-key]')].find((x) => x.getAttribute('data-key') === k);
      if (f && f.focus) f.focus({ preventScroll: true });
    };
    const click = (ev) => { const b = ev.target.closest('[data-key]'); if (b && root.contains(b)) press(b); };
    const keydown = (ev) => { const b = ev.target.closest('g[data-key]'); if (b && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); press(b); } };
    root.addEventListener('click', click); root.addEventListener('keydown', keydown); draw();
    return { destroy() { root.removeEventListener('click', click); root.removeEventListener('keydown', keydown); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'sealpress', css, validate, keys, mount,
    demo: { goals: [{ animal: 'bull', faces: 'right' }] },
    meta: {
      id: 'sealpress', colour: '#0F766E', tier: 'mid', name: t2('Carve a seal and press it', 'मुहर उकेरो और दबाओ'),
      about: t2('Carve an animal into a seal, press it on clay and see which way the impression faces.', 'मुहर पर जानवर उकेरो, मिट्टी पर दबाओ और देखो छाप किधर देखती है।'),
      subjects: 'fine art 6–12, history (Harappan seals), maths (reflection)',
      config: "{ goals: [1-3 of {animal:'bull'|'elephant'|'goat', faces:'left'|'right'}] }",
      targets: ['pick:bull', 'pick:elephant', 'pick:goat', 'turn', 'press'], events: ['picked:<animal>', 'turned', 'pressed', 'goal:<n>', 'wrong-way', 'all-goals'],
      notes: 'A pressed impression is the mirror image of the carving, and what is cut in comes out raised.',
    },
  });
})();
