// NetCyberAI Labs: the school's wall of two days. A rope is strung between two hooks on the wall, and the hooks carry the
// two years, 1947 and 1950. Two brass plates lie on a table below: one has the flag raised on a pole drawn on it, the
// other a closed book. The child lifts a plate and hangs it on a hook. The flag belongs to 15 August 1947, when India
// became independent; the book belongs to 26 January 1950, when the Constitution came into force and India became a
// republic. Hang one right and the plate swings and settles, the flag rises, or the book opens and its first page
// unrolls. Hang it on the wrong hook and it comes back.
// Config: { years: [1947, 1950] }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const HOOK = { 1947: { x: 118, y: 132 }, 1950: { x: 258, y: 132 } };
  const PLATE = { flag: { x: 96, y: 268 }, book: { x: 248, y: 268 } };
  const RIGHT = { flag: '1947', book: '1950' };
  const NAME = {
    flag: { en: 'the plate with the flag', hi: 'झंडे वाली पट्टिका' },
    book: { en: 'the plate with the book', hi: 'किताब वाली पट्टिका' },
  };

  NCA_T.register({
    id: 'republicday',
    meta: {
      colour: '#1D4ED8',
      tier: 'mid',
      name: { en: 'Two days on one wall', hi: 'एक दीवार पर दो दिन' },
      about: { en: 'Hang the flag plate on 1947 and the book plate on 1950: independence, then the Constitution. Each plate shows what happened when it is hung in the right place.',
               hi: 'झंडे वाली पट्टिका 1947 पर और किताब वाली 1950 पर टाँगो: पहले आज़ादी, फिर संविधान। सही जगह टँगने पर हर पट्टिका दिखाती है कि तब क्या हुआ।' },
      subjects: 'evs 4-6 (our country, national days), social science 6-7 (the Constitution)',
      config: '{ years: [1947, 1950] }',
      targets: ['plate:flag', 'plate:book', 'hook:1947', 'hook:1950', 'reset'],
      events: ['picked:flag', 'picked:book', 'hung:flag', 'hung:book', 'wrong:flag', 'wrong:book', 'both-hung', 'reset'],
      notes: 'The pairing is the domain rule: the flag is 15 August 1947, the book is 26 January 1950. The two plates are drawn differently - a flag on a pole against a closed book - so the child reads the drawing, and the years hang on the rope in order, which is what a timeline is for.',
    },
    css: `
.rd-hit { cursor: pointer; }
.rd-hit:focus-visible .rd-ring { stroke: #02CFF9; stroke-width: 4; }
@keyframes rdSwing { 0%,100% { transform: rotate(-3deg) } 50% { transform: rotate(3deg) } }
.rd-swing { animation: rdSwing 3s ease-in-out infinite; transform-origin: var(--px, 50%) 0; }
@media (prefers-reduced-motion: reduce) { .rd-swing { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.years !== undefined) {
        if (!Array.isArray(c.years) || c.years.length !== 2 || c.years[0] !== 1947 || c.years[1] !== 1950) {
          e.push('years must be [1947, 1950]: those are the two days this lab is about');
        }
      }
      return e;
    },

    keys() {
      return {
        targets: ['plate:flag', 'plate:book', 'hook:1947', 'hook:1950', 'reset'],
        events: ['picked:flag', 'picked:book', 'hung:flag', 'hung:book', 'wrong:flag', 'wrong:book', 'both-hung', 'reset'],
      };
    },

    demo: { years: [1947, 1950] },

    mount(root, config, api) {
      const hung = {};       // '1947'|'1950' -> 'flag'|'book'
      let picked = null;

      function plateArt(kind, x, y, sc) {
        const s = sc || 1;
        let g = '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')">';
        g += '<rect x="-34" y="-26" width="68" height="52" rx="4" fill="#DCA968" stroke="#6E3F16" stroke-width="2.2"/>';
        g += '<rect x="-28" y="-20" width="56" height="40" rx="2" fill="#FBF3DF" stroke="#A8823F" stroke-width="1.2"/>';
        if (kind === 'flag') {
          g += '<path d="M-12 14 v-28" stroke="#6B6152" stroke-width="2.6"/>';
          g += '<rect x="-9" y="-14" width="24" height="6" fill="#FF7A1A"/>';
          g += '<rect x="-9" y="-8" width="24" height="5" fill="#FFFFFF" stroke="#C9C4B4" stroke-width=".7"/>';
          g += '<rect x="-9" y="-3" width="24" height="5" fill="#1B7A2F"/>';
          g += '<circle cx="3" cy="-5.5" r="2" fill="#1D4ED8"/>';
        } else {
          g += '<path d="M-14 -12 h28 v26 h-28 z" fill="#8B3DFF" stroke="#4B2A7A" stroke-width="1.6"/>';
          g += '<path d="M-2 -12 v26" stroke="#4B2A7A" stroke-width="1.4"/>';
          g += '<path d="M-10 -6 h6 M2 -6 h6 M-10 0 h6 M2 0 h6" stroke="#FBF3DF" stroke-width="1.2"/>';
        }
        return g + '</g>';
      }
      function hookArt(year, kind) {
        const p = HOOK[year];
        let g = '<g transform="translate(' + p.x + ',' + p.y + ')">';
        g += '<path d="M-11 -8 h22" stroke="#8A6B3A" stroke-width="3"/>';
        g += '<circle cy="-4" r="3" fill="#5C6672"/>';
        g += '<path d="M0 -1 v6" stroke="#6B6152" stroke-width="1.6"/>';
        if (kind) {
          g += '<g class="rd-swing" style="--px:' + p.x + 'px">' + plateArt(kind, 0, 30, 1) + '</g>';
        } else {
          g += '<path d="M-4 -6 v10 q0 6 6 6 q6 0 6 -6 v-10" fill="none" stroke="#5C6672" stroke-width="2.4"/>';
        }
        return g + '</g>';
      }

      function scene() {
        let s = '<defs><linearGradient id="rdWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6EAD6"/><stop offset="1" stop-color="#E8D6B8"/></linearGradient></defs>';
        s += '<rect width="' + W + '" height="' + H + '" fill="url(#rdWall)"/>';
        for (let y = 20; y < 230; y += 26) s += '<path d="M0 ' + y + ' H' + W + '" stroke="#DFC9A4" stroke-width="1"/>';
        s += '<rect x="0" y="230" width="' + W + '" height="' + (H - 230) + '" fill="#CFC7B4"/>';
        s += '<path d="M0 230 h' + W + '" stroke="#A79E88" stroke-width="2"/>';
        s += '<text x="14" y="24" font-size="10.5" font-weight="800" fill="#6E4A1E">' + esc(api.t({ en: 'two days on one wall', hi: 'एक दीवार पर दो दिन' })) + '</text>';
        // the rope between the two hooks
        s += '<path d="M118 124 q70 16 140 0" fill="none" stroke="#A8823F" stroke-width="2.4"/>';
        ['1947', '1950'].forEach((y) => {
          const p = HOOK[y];
          s += '<text x="' + p.x + '" y="' + (p.y - 24) + '" text-anchor="middle" font-size="14" font-weight="800" fill="#3B2410">' + y + '</text>';
          s += '<g class="rd-hit" data-key="hook:' + y + '" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'the hook for ' + y, hi: y + ' का हुक' })) + '">';
          s += '<rect class="rd-ring" x="' + (p.x - 40) + '" y="' + (p.y - 18) + '" width="80" height="110" fill="transparent"/>';
          s += hookArt(y, hung[y]);
          s += '</g>';
        });
        // the table and the two plates still lying on it
        s += '<rect x="14" y="296" width="342" height="12" rx="3" fill="#C9A06A" stroke="#8A6B3A" stroke-width="2"/>';
        s += '<path d="M30 308 v30 M340 308 v30" stroke="#8A6B3A" stroke-width="3"/>';
        ['flag', 'book'].forEach((kind) => {
          const hungAlready = Object.keys(hung).some((y) => hung[y] === kind);
          if (hungAlready) return;
          const p = PLATE[kind];
          s += '<g class="rd-hit" data-key="plate:' + kind + '" role="button" tabindex="0" aria-label="' + esc(api.t(NAME[kind])) + '">';
          s += '<rect class="rd-ring" x="' + (p.x - 38) + '" y="' + (p.y - 30) + '" width="76" height="60" fill="transparent"/>';
          s += plateArt(kind, p.x, p.y, 1);
          s += '</g>';
        });
        s += '<g class="rd-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="rd-ring" x="292" y="6" width="64" height="22" rx="4" fill="#DCA968" stroke="#6E3F16" stroke-width="1.8"/>';
        s += '<text x="324" y="21" text-anchor="middle" font-size="10.5" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A wall with a rope between two hooks marked 1947 and 1950, and two brass plates on a table below: one with a flag, one with a book',
            hi: 'दीवार पर रस्सी, दो हुक 1947 और 1950, और नीचे मेज़ पर दो पीतल की पट्टिकाएँ: एक पर झंडा, एक पर किताब' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { Object.keys(hung).forEach((y) => delete hung[y]); picked = null; draw(); api.emit('reset'); return; }
        if (k.indexOf('plate:') === 0) {
          const kind = k.slice(6);
          if (!api.allowed('plate:' + kind)) { api.nudge('plate:' + kind); return; }
          picked = kind; draw(); api.emit('picked:' + kind);
          return;
        }
        if (k.indexOf('hook:') === 0) {
          const year = k.slice(5);
          if (!api.allowed('hook:' + year)) { api.nudge('hook:' + year); return; }
          if (!picked) { api.nudge(api.t({ en: 'Lift a plate off the table first.', hi: 'पहले मेज़ से एक पट्टिका उठाओ।' })); return; }
          if (hung[year]) { api.nudge(api.t({ en: 'That hook already has a plate.', hi: 'उस हुक पर पहले से पट्टिका है।' })); return; }
          if (RIGHT[picked] !== year) {
            api.emit('wrong:' + picked);
            api.nudge(api.t({ en: 'Not this year. Ask which came first: independence, or the Constitution.', hi: 'यह साल नहीं। सोचो, पहले क्या हुआ: आज़ादी या संविधान?' }));
            picked = null; draw();
            return;
          }
          const kind = picked;
          hung[year] = kind; picked = null; draw();
          api.emit('hung:' + kind);
          api.record(api.t({ en: year === '1947' ? '15 August 1947: India became independent.' : '26 January 1950: the Constitution came into force and India became a republic.',
            hi: year === '1947' ? '15 अगस्त 1947: भारत आज़ाद हुआ।' : '26 जनवरी 1950: संविधान लागू हुआ और भारत गणराज्य बना।' }));
          if (Object.keys(hung).length === 2) { api.emit('both-hung'); api.celebrate(); }
        }
      });
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const t = e.target.closest('[data-key]');
        if (!t) return;
        e.preventDefault();
        t.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
      return { destroy() {} };
    },
  });
})();
