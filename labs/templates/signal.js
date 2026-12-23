// NetCyberAI Labs: सड़क पार करो. The light runs by itself between the red hand and the walking figure. The child
// waits on the footpath and taps the zebra crossing only when the walking figure is lit. The crossing and the light
// are drawn in the scene; the only control is the crossing itself.
// Config: { ask: {en,hi}, need: 1-3, why: {en,hi} }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;

  NCA_T.register({
    id: 'signal',
    meta: {
      colour: '#B42318',
      tier: 'easy',
      name: { en: 'Cross when it is safe', hi: 'सुरक्षित हो तब पार करो' },
      about: { en: 'The light changes by itself. Tap the crossing when the walking figure is lit.', hi: 'बत्ती ख़ुद बदलती है। जब चलता हुआ आदमी जले, तब क्रॉसिंग छुओ।' },
      subjects: 'hindi',
      config: '{ ask: {en,hi}, need: 1-3, why: {en,hi} }',
      targets: ['reset', 'cross'],
      events: ['crossed:right', 'crossed:wrong', 'done', 'reset'],
      notes: 'Tap the zebra crossing when the walking figure is lit. Tapping while the red hand is on shakes and warns.',
    },
    css: `
.sg-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.sg-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.sg-cross { cursor: pointer; }
.sg-cross text { pointer-events: none; }
.sg-cross.sg-shake { animation: sg-shake .34s ease-in-out 1; }
@keyframes sg-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
@media (prefers-reduced-motion: reduce) { .sg-cross.sg-shake { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (!c.ask || !c.ask.en || !c.ask.hi) e.push('ask needs en and hi');
      if (!c.why || !c.why.en || !c.why.hi) e.push('why needs en and hi');
      if (!(c.need >= 1 && c.need <= 3)) e.push('need: 1 to 3');
      return e;
    },

    keys() {
      return { targets: ['reset', 'cross'], events: ['crossed:right', 'crossed:wrong', 'done', 'reset'] };
    },

    demo: {
      ask: { en: 'Wait for the walking figure, then cross', hi: 'चलता हुआ आदमी जले, फिर पार करो' },
      need: 1,
      why: { en: 'The walking figure means the cars have stopped for you.', hi: 'चलते हुए आदमी का मतलब है कि गाड़ियाँ तुम्हारे लिए रुक गई हैं।' },
    },

    mount(root, config, api) {
      const c = config || {};
      const need = c.need || 1;
      const calm = reducedMotion();
      const T = (o) => esc(api.t(o));
      let walk = false;
      let done = 0;
      let shake = false;
      let timer = 0;

      function render() {
        const finished = done >= need;
        root.innerHTML = '<div class="sg-wrap"><svg class="sg-stage" viewBox="0 0 360 430" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">'
          + '<rect width="360" height="430" fill="#FFFDF9"/>'
          + '<rect x="0" y="0" width="360" height="30" fill="#FEF3C7"/>'
          + '<text x="12" y="20" font-size="12" font-weight="700" fill="#854D0E">'
          + T(finished ? { en: 'crossed safely', hi: 'सुरक्षित पार हुए' } : { en: 'watch the light, then cross', hi: 'बत्ती देखो, फिर पार करो' })
          + '</text>'
          + '<g class="sg-cross" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से' })) + '">'
          + '<rect x="288" y="4" width="66" height="22" rx="7" fill="#FFFDF9" stroke="#D9CDB4" stroke-width="1.2"/>'
          + '<text x="321" y="19" font-size="12" font-weight="700" text-anchor="middle" fill="#7A4E00">' + T({ en: 'again', hi: 'फिर से' }) + '</text></g>'
          + '<rect x="10" y="38" width="340" height="36" rx="7" fill="#FFFDF9" stroke="#C9B48C" stroke-width="1.4"/>'
          + '<text x="180" y="62" font-size="12.5" font-weight="800" text-anchor="middle" fill="#33230F">'
          + T(finished ? { en: 'you waited for the walking figure every time', hi: 'हर बार तुमने चलते हुए आदमी का इंतज़ार किया' } : c.ask) + '</text>'
          + '<rect x="0" y="82" width="360" height="70" fill="#DCEFF7"/>'
          // the road and its zebra stripes
          + '<rect x="0" y="152" width="360" height="120" fill="#64748B"/>'
          + '<g fill="#F1F5F9">' + [0, 1, 2, 3, 4].map((i) => '<rect x="' + (120 + i * 44) + '" y="166" width="34" height="92"/>').join('') + '</g>'
          + '<rect x="100" y="162" width="7" height="100" fill="#F1F5F9"/>'
          // the footpath along the bottom
          + '<rect x="0" y="272" width="360" height="26" fill="#E2E8F0"/>'
          + '<path d="M0 272 h360" stroke="#CBD5E1" stroke-width="2"/>'
          // the pedestrian light on its post
          + '<g><rect x="300" y="60" width="8" height="212" fill="#475569"/>'
          + '<rect x="284" y="60" width="40" height="74" rx="8" fill="#1F2937"/>'
          + '<rect x="290" y="66" width="28" height="28" rx="5" fill="' + (walk ? '#1F2937' : '#EF4444') + '"/>'
          + '<path d="M298 74 v10 M298 74 l-4 4 M298 74 l4 4" stroke="' + (walk ? '#7F1D1D' : '#FFF7ED') + '" stroke-width="2.4" stroke-linecap="round"/>'
          + '<rect x="290" y="100" width="28" height="28" rx="5" fill="' + (walk ? '#22C55E' : '#1F2937') + '"/>'
          + '<circle cx="304" cy="106" r="3.4" fill="' + (walk ? '#052E16' : '#3F6212') + '"/>'
          + '<path d="M304 110 v8 M304 112 l-4 5 M304 112 l4 5 M304 118 l-3 5 M304 118 l3 5" stroke="' + (walk ? '#052E16' : '#3F6212') + '" stroke-width="2" stroke-linecap="round"/></g>'
          // the car: waiting at the stripe when the walking figure is on
          + '<g><rect x="20" y="176" width="76" height="34" rx="9" fill="#0F766E"/>'
          + '<rect x="32" y="164" width="46" height="18" rx="7" fill="#14B8A6"/>'
          + '<circle cx="38" cy="214" r="8" fill="#1C1B1A"/><circle cx="80" cy="214" r="8" fill="#1C1B1A"/></g>'
          // the crossing itself: the tappable stripe
          + '<g class="sg-cross' + (shake ? ' sg-shake' : '') + '" data-key="cross" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'cross the road', hi: 'सड़क पार करो' })) + '">'
          + '<rect x="120" y="166" width="34" height="92" fill="' + (walk ? '#FDE68A' : '#F1F5F9') + '" stroke="' + (walk ? '#B45309' : 'transparent') + '" stroke-width="2"/>'
          + '<text x="137" y="150" font-size="11.5" font-weight="800" text-anchor="middle" fill="#1C1B1A">' + T({ en: 'cross here', hi: 'यहाँ से पार' }) + '</text></g>'
          // the child waiting at the kerb, feet on the footpath
          + '<g><circle cx="170" cy="256" r="8" fill="#FCD34D"/>'
          + '<path d="M159 288 q0 -24 11 -24 q11 0 11 24 z" fill="#6D28D9"/>'
          + '<path d="M162 288 v6 M178 288 v6" stroke="#4C1D95" stroke-width="3" stroke-linecap="round"/></g>'
          + '<rect x="0" y="298" width="360" height="132" fill="#FFFDF9"/>'
          + '<rect x="10" y="306" width="340" height="46" rx="7" fill="' + (walk ? '#E1F3EF' : '#FBE6E3') + '"/>'
          + '<text x="180" y="326" font-size="12.5" font-weight="800" text-anchor="middle" fill="' + (walk ? '#0F766E' : '#B42318') + '">'
          + T(walk ? { en: 'the walking figure is on: cross now', hi: 'चलता हुआ आदमी जल रहा है: अब पार करो' }
                  : { en: 'the red hand is on: wait', hi: 'लाल हाथ जल रहा है: रुको' }) + '</text>'
          + '<text x="180" y="344" font-size="11.5" text-anchor="middle" fill="#4A3418">'
          + T(finished ? c.why : { en: 'look at the light, not at the road', hi: 'बत्ती देखो, सड़क नहीं' }) + '</text>'
          + '<text x="180" y="374" font-size="12" font-weight="700" text-anchor="middle" fill="#6B6560">'
          + T({ en: done + ' of ' + need + ' safe crossings', hi: need + ' में से ' + done + ' सुरक्षित पार' }) + '</text>'
          + '</svg></div>';
      }

      function tick() {
        walk = !walk;
        render();
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') { done = 0; shake = false; walk = false; render(); api.emit('reset'); return; }
        if (key !== 'cross') return;
        if (walk) {
          done += 1;
          shake = false;
          walk = false;
          render();
          api.emit('crossed:right');
          api.record(api.t({ en: 'Crossed on the walking figure', hi: 'चलते हुए आदमी पर पार किया' }));
          if (done >= need) { api.celebrate(); api.emit('done'); }
        } else {
          shake = true;
          render();
          api.toast(api.t({ en: 'Not yet. The red hand means the cars are still coming.', hi: 'अभी नहीं। लाल हाथ का मतलब है गाड़ियाँ अभी आ रही हैं।' }));
          api.emit('crossed:wrong');
        }
      });
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const b = e.target.closest && e.target.closest('[data-key]');
        if (!b) return;
        e.preventDefault();
        b.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });

      render();
      timer = setInterval(tick, calm ? 5000 : 4000);
      return { destroy() { clearInterval(timer); } };
    },
  });
})();
