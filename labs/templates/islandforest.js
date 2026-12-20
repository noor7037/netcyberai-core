// NetCyberAI Labs: why island trees have stilts. A shore is cut open so the water and the land are both visible. On the
// left a mangrove stands on arching stilt roots, on the right a bare sand bank with nothing holding it. Tap the tide and
// the water rises: the sand on the right slumps into the sea, while the roots on the left hold their soil, and the fish
// come in under them. Tap the roots and the fish to see what each does.
// Config: { spots: [four names] }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const LOW = 232, HIGH = 202;   // the water line at low and high tide

  NCA_T.register({
    id: 'islandforest',
    meta: {
      colour: '#15803D',
      tier: 'mid',
      name: { en: 'Roots that hold an island', hi: 'जड़ें जो द्वीप थामती हैं' },
      about: { en: 'Island trees stand on stilt roots that arch out of the trunk and into the mud. Raise the tide and watch: the bare sand washes away, the rooted shore stays, and fish shelter among the roots.',
               hi: 'द्वीप के पेड़ ऊँची जड़ों पर खड़े होते हैं जो तने से निकलकर कीचड़ में जाती हैं। ज्वार बढ़ाओ और देखो: खुली रेत बह जाती है, जड़ों वाला किनारा टिका रहता है, और मछलियाँ जड़ों में छिपती हैं।' },
      subjects: 'evs 4-6 (plants, coasts, habitats), science 6-8 (roots, erosion)',
      config: '{ spots: [four names] }',
      targets: ['tide', 'roots', 'fish', 'reset'],
      events: ['tide-high', 'tide-low', 'roots-hold', 'fish-shelter', 'sand-washed', 'reset'],
      notes: 'The comparison is the domain rule: the two shores are drawn alike except for the roots, so what happens to each on the same tide is the lesson. The water line only has two positions, low and high, so the picture can never show a half tide that muddles the comparison.',
    },
    css: `
.if-hit { cursor: pointer; }
.if-hit:focus-visible .if-ring { stroke: #02CFF9; stroke-width: 3.4; }
.if-water { transition: transform .9s cubic-bezier(.3,.7,.3,1); }
@media (prefers-reduced-motion: reduce) { .if-water { transition: none; } }
@keyframes ifWash { 0% { transform: translate(0,0); opacity: 1 } 100% { transform: translate(26px,10px); opacity: 0 } }
.if-wash { animation: ifWash 2.4s ease-in infinite; }
@keyframes ifSwim { 0%,100% { transform: translateX(0) } 50% { transform: translateX(10px) } }
.if-swim { animation: ifSwim 3.2s ease-in-out infinite; }
@keyframes ifLift { 0%,100% { opacity: .4 } 50% { opacity: 1 } }
.if-lift { animation: ifLift 2.2s ease-in-out infinite; }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.spots !== undefined) {
        if (!Array.isArray(c.spots) || c.spots.length !== 4) e.push('spots must list exactly the four things to tap');
        else {
          const seen = {};
          ['tide', 'roots', 'fish', 'reset'].forEach((k) => {
            if (c.spots.indexOf(k) < 0) e.push('the spot "' + k + '" is missing, so part of the picture can never be explained');
          });
          c.spots.forEach((k) => {
            if (['tide', 'roots', 'fish', 'reset'].indexOf(k) < 0) e.push('unknown spot "' + k + '": use tide, roots, fish, reset');
            if (seen[k]) e.push('"' + k + '" is listed twice');
            seen[k] = 1;
          });
        }
      }
      return e;
    },

    keys() {
      return { targets: ['tide', 'roots', 'fish', 'reset'], events: ['tide-high', 'tide-low', 'roots-hold', 'fish-shelter', 'sand-washed', 'reset'] };
    },

    demo: { spots: ['tide', 'roots', 'fish', 'reset'] },

    mount(root, config, api) {
      let high = false;
      let rootsSeen = false;
      let fishSeen = false;
      const level = () => (high ? HIGH : LOW);

      function scene() {
        const wl = level();
        const sea = '#8FC4DA', seaD = '#6FB2CC';
        let s = '<defs><linearGradient id="ifSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EAF6FB"/><stop offset="1" stop-color="#CFE8F2"/></linearGradient></defs>';
        s += '<rect width="' + W + '" height="' + H + '" fill="url(#ifSky)"/>';
        s += '<text x="14" y="22" font-size="10.5" font-weight="800" fill="#0B4F49">' + esc(api.t({ en: 'a shore, cut open', hi: 'किनारा, काटकर खोला' })) + '</text>';
        // the sea, from the water line down to the sea floor
        s += '<g class="if-water" transform="translate(0,' + (wl - LOW) + ')">';
        s += '<rect x="0" y="' + LOW + '" width="' + W + '" height="' + (300 - LOW) + '" fill="' + sea + '" opacity=".9"/>';
        s += '<path d="M0 ' + LOW + ' q15 -6 30 0 q15 6 30 0 q15 -6 30 0 q15 6 30 0 q15 -6 30 0 q15 6 30 0 q15 -6 30 0 q15 6 30 0 q15 -6 30 0 q15 6 30 0 q15 -6 30 0 q15 6 30 0 q15 -6 30 0" fill="none" stroke="' + seaD + '" stroke-width="2.6"/>';
        s += '</g>';
        // the sea floor both banks stand on
        s += '<rect x="0" y="300" width="' + W + '" height="10" fill="#B99B6B"/><path d="M0 300 H' + W + '" stroke="#8A6B3A" stroke-width="1.6"/>';
        // the rooted bank on the left: soil with a grass strip, sloping into the sea
        s += '<path d="M0 300 L0 186 L94 186 Q112 188 116 208 L130 300 Z" fill="#C9A97A" stroke="#8A6B3A" stroke-width="2"/>';
        s += '<path d="M0 186 L94 186 Q110 188 114 202 L0 200 Z" fill="#9BC47A" stroke="#6F8A5A" stroke-width="1.6"/>';
        // the bare bank on the right: the same size, nothing holding it
        const bank = high
          ? 'M276 300 L270 288 L274 274 L262 262 L270 250 L258 238 Q262 200 282 196 L322 196 Q338 198 340 218 L346 300 Z'
          : 'M266 300 L264 218 Q266 198 282 196 L322 196 Q338 198 340 218 L346 300 Z';
        s += '<path d="' + bank + '" fill="#E6D6AC" stroke="#A89060" stroke-width="2"/>';
        if (high) s += '<path d="M246 300 q12 -14 26 -6 q10 4 12 6 z" fill="#D8C48F" stroke="#A89060" stroke-width="1.6"/>';
        s += '<path d="M296 196 q6 -5 11 0 q-2 4 -6 4 q-4 0 -5 -4 z" fill="#BFA97C" stroke="#A89060" stroke-width="1.2"/>';
        s += '<circle cx="292" cy="230" r="1.6" fill="#C4AE80"/><circle cx="306" cy="248" r="1.4" fill="#C4AE80"/><circle cx="284" cy="262" r="1.5" fill="#C4AE80"/><circle cx="314" cy="222" r="1.4" fill="#C4AE80"/><circle cx="300" cy="282" r="1.6" fill="#C4AE80"/>';
        if (high) {
          s += '<path d="M268 214 q10 18 4 40 q-8 -6 -8 -22 z" fill="' + sea + '" opacity=".55"/>';
          [[250, 226, 3.2], [240, 236, 2.6], [232, 248, 3.4], [246, 258, 2.4], [226, 262, 3], [238, 272, 2.6], [252, 284, 2.8]].forEach((g) => {
            s += '<circle cx="' + g[0] + '" cy="' + g[1] + '" r="' + g[2] + '" fill="#C4AE80" opacity=".9"/>';
          });
          s += '<circle class="if-wash" cx="266" cy="222" r="3" fill="#C4AE80"/>';
          s += '<circle class="if-wash" style="animation-delay:.7s" cx="258" cy="240" r="2.6" fill="#C4AE80"/>';
          s += '<circle class="if-wash" style="animation-delay:1.4s" cx="250" cy="258" r="3" fill="#C4AE80"/>';
          s += '<circle class="if-wash" style="animation-delay:1.9s" cx="262" cy="276" r="2.4" fill="#C4AE80"/>';
        }
        // the mangrove: trunk, crown, and the stilt roots that arch into the mud
        s += '<path d="M58 192 v-46" stroke="#7A5A36" stroke-width="9" stroke-linecap="round"/>';
        [[-24, -6, 15, 9], [24, -8, 15, 9], [-12, -20, 17, 10], [12, -22, 17, 10], [0, -30, 16, 9], [-30, -18, 12, 8], [30, -20, 12, 8]].forEach((l) => {
          s += '<ellipse cx="' + (58 + l[0]) + '" cy="' + (152 + l[1]) + '" rx="' + l[2] + '" ry="' + l[3] + '" fill="#4E8C5A" stroke="#2F6B3C" stroke-width="1.5"/>';
        });
        s += '<g class="' + (rootsSeen ? 'if-lift' : '') + '">';
        [[-44, 10], [-26, 20], [-4, 22], [18, 20], [38, 10]].forEach((r) => {
          s += '<path d="M58 168 q' + (r[0] / 2) + ' 16 ' + r[0] + ' ' + (32 + r[1]) + '" fill="none" stroke="#6B4E2E" stroke-width="4.6" stroke-linecap="round"/>';
        });
        s += '</g>';
        // coral on the sea floor, in the water
        s += '<path d="M172 298 v-22 M172 284 q-11 -5 -13 -16 M172 286 q11 -5 13 -16 M172 276 q-6 -4 -9 -12 M172 278 q7 -4 10 -13" fill="none" stroke="#D9534F" stroke-width="3.2" stroke-linecap="round"/>';
        s += '<text x="196" y="292" font-size="10" font-weight="800" fill="#8A3A12">' + esc(api.t({ en: 'coral', hi: 'मूँगा' })) + '</text>';
        // fish sheltering in the channel
        const fy = high ? 226 : 262;
        s += '<g class="if-swim">';
        s += '<path d="M206 ' + fy + ' q11 -8 22 0 q-11 8 -22 0 z" fill="#F2A03A" stroke="#B45309" stroke-width="1.5"/>';
        s += '<path d="M206 ' + fy + ' l-8 -6 v12 z" fill="#F2A03A" stroke="#B45309" stroke-width="1.5"/>';
        s += '<circle cx="221" cy="' + (fy - 2) + '" r="1.3" fill="#3B2410"/>';
        s += '</g>';
        s += '<g class="if-swim" style="animation-delay:1.2s">';
        s += '<path d="M238 ' + (fy + 20) + ' q9 -6 18 0 q-9 6 -18 0 z" fill="#7FD1C0" stroke="#0F766E" stroke-width="1.4"/>';
        s += '</g>';
        // the tide control
        s += '<g class="if-hit" data-key="tide" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'the tide', hi: 'ज्वार' })) + '">';
        s += '<rect class="if-ring" x="252" y="34" width="104" height="30" rx="6" fill="' + (high ? '#BFE0EF' : '#E8F4FB') + '" stroke="#2E6A86" stroke-width="1.8"/>';
        s += '<text x="304" y="54" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0B4F49">' + esc(api.t(high ? { en: 'high tide', hi: 'पूरा ज्वार' } : { en: 'low tide', hi: 'भाटा' })) + '</text></g>';
        // the two tappable parts of the tree and the fish
        s += '<g class="if-hit" data-key="roots" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'the stilt roots', hi: 'ऊँची जड़ें' })) + '">';
        s += '<circle class="if-ring" cx="58" cy="186" r="26" fill="transparent"/>';
        s += '<path d="M30 206 L40 200" stroke="#5B3A1E" stroke-width="1.2"/>';
        s += '<text x="12" y="218" font-size="10" font-weight="800" fill="#5B3A1E">' + esc(api.t({ en: 'stilt roots', hi: 'ऊँची जड़ें' })) + '</text></g>';
        s += '<g class="if-hit" data-key="fish" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'the fish', hi: 'मछली' })) + '">';
        s += '<circle class="if-ring" cx="216" cy="' + fy + '" r="22" fill="transparent"/></g>';
        // the card
        s += '<rect x="10" y="312" width="350" height="62" rx="8" fill="#FFFFFF" stroke="#9CC7BF" stroke-width="1.6"/>';
        let line1 = api.t({ en: 'Tap the tide and watch the two shores.', hi: 'ज्वार दबाओ और दोनों किनारे देखो।' });
        let line2 = api.t({ en: 'The left shore has roots. The right one has nothing.', hi: 'बाएँ किनारे पर जड़ें हैं। दाएँ पर कुछ नहीं।' });
        if (rootsSeen) { line1 = api.t({ en: 'The stilt roots arch out and grip the mud.', hi: 'ऊँची जड़ें फैलकर कीचड़ को पकड़ती हैं।' }); line2 = api.t({ en: 'They hold the soil when the water rises.', hi: 'पानी बढ़ने पर वे मिट्टी थामे रहती हैं।' }); }
        if (high) { line1 = api.t({ en: 'High tide: the sand on the right washes away.', hi: 'पूरा ज्वार: दाईं रेत बह जाती है।' }); line2 = api.t({ en: 'The rooted shore stays, and fish come in under the roots.', hi: 'जड़ों वाला किनारा टिका रहता है, और मछलियाँ जड़ों में आ जाती हैं।' }); }
        if (fishSeen) { line1 = api.t({ en: 'Small fish shelter among the roots.', hi: 'छोटी मछलियाँ जड़ों में छिपती हैं।' }); line2 = api.t({ en: 'Roots hold the land and make a nursery for the sea.', hi: 'जड़ें ज़मीन थामती हैं और समुद्र का पालना भी बनती हैं।' }); }
        s += '<text x="22" y="334" font-size="10" font-weight="700" fill="#0B4F49">' + esc(line1) + '</text>';
        s += '<text x="22" y="350" font-size="9.5" fill="#2F5C56">' + esc(line2) + '</text>';
        s += '<g data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect x="296" y="352" width="58" height="18" rx="4" fill="#D7EDE8" stroke="#0F766E" stroke-width="1.4"/>';
        s += '<text x="325" y="365" text-anchor="middle" font-size="9" font-weight="800" fill="#0B4F49">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A cut away shore: a mangrove on stilt roots on the left, a bare sand bank on the right, sea water and fish between them, coral on the sea floor',
            hi: 'कटा हुआ किनारा: बाएँ ऊँची जड़ों वाला पेड़, दाएँ खुली रेत का किनारा, बीच में समुद्र और मछलियाँ, तले में मूँगा' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { high = false; rootsSeen = false; fishSeen = false; draw(); api.emit('reset'); return; }
        if (k === 'tide') {
          high = !high; draw();
          if (high) {
            api.emit('tide-high');
            api.record(api.t({ en: 'The water rises over both shores. The bare sand on the right slumps into the sea.', hi: 'पानी दोनों किनारों पर बढ़ता है। दाईं खुली रेत समुद्र में धँस जाती है।' }));
            api.emit('sand-washed');
          } else {
            api.emit('tide-low');
            api.record(api.t({ en: 'The water falls back. The rooted shore is still there; the sand has been carried away.', hi: 'पानी उतर जाता है। जड़ों वाला किनारा अभी भी है; रेत बह गई।' }));
          }
          return;
        }
        if (k === 'roots') {
          rootsSeen = true; draw();
          api.emit('roots-hold');
          api.record(api.t({ en: 'The stilt roots arch out of the trunk and grip the mud, so the soil cannot slide into the sea.', hi: 'ऊँची जड़ें तने से निकलकर कीचड़ को पकड़ती हैं, इसलिए मिट्टी समुद्र में नहीं खिसकती।' }));
          return;
        }
        if (k === 'fish') {
          fishSeen = true; draw();
          api.emit('fish-shelter');
          api.record(api.t({ en: 'Fish and crabs shelter among the roots, so the roots are a nursery for the sea too.', hi: 'मछलियाँ और केकड़े जड़ों में छिपते हैं, इसलिए जड़ें समुद्र का पालना भी हैं।' }));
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
