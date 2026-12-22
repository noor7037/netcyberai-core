// NetCyberAI Labs: energy from fuel. A mud stove (chulha) with wood under a pot of water. Light the wood and it burns:
// the flame gives heat to the pot, and smoke goes up. More wood, a bigger flame, hotter water. Put it out and the heat
// stops. The heat bar, the card and the record line all come from the same burning count.
// Config: { maxSticks: 3 }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const STOVE_X = 126;
  const COLD = 26, STEP = 10;

  NCA_T.register({
    id: 'fuelfire',
    meta: {
      colour: '#B91C1C',
      tier: 'mid',
      name: { en: 'Wood, fire and a pot of water', hi: 'लकड़ी, आग और पानी का बर्तन' },
      about: { en: 'Light the wood under the pot. The burning wood gives out heat, and the water in the pot gets hotter. One more stick makes a bigger flame and the water climbs higher. Put the fire out and the heat stops coming. The smoke that goes up is part of what burning costs.',
               hi: 'बर्तन के नीचे लकड़ी जलाओ। जलती लकड़ी गरमी देती है, और बर्तन का पानी गरम होता है। एक और लकड़ी डालो तो लौ बड़ी होती है और पानी और गरम होता है। आग बुझाओ तो गरमी आनी बंद हो जाती है। ऊपर उठता धुआँ जलाने की एक कीमत है।' },
      subjects: 'evs 4-6 (fuel, heat, air), science 6-8 (burning, energy transfer)',
      config: '{ maxSticks: 3 }',
      targets: ['light', 'wood', 'out', 'reset'],
      events: ['lit', 'wood', 'out', 'reset'],
      notes: 'The flame height, the heat bar and the card sentence all come from the number of sticks burning, so a big flame can never be drawn with the card saying one stick. Putting the fire out stops the heat rising but does not pretend the water went cold at once.',
    },
    css: `
.ff-hit { cursor: pointer; }
.ff-hit:focus-visible .ff-ring { stroke: #02CFF9; stroke-width: 3.2; }
@keyframes ffFlick { 0%,100% { transform: scaleY(1) } 50% { transform: scaleY(.9) } }
.ff-flame { transform-origin: center bottom; animation: ffFlick .5s ease-in-out infinite; }
@keyframes ffSmoke { 0% { opacity: .75; transform: translateY(0) } 100% { opacity: 0; transform: translateY(-22px) } }
.ff-smoke { animation: ffSmoke 2.4s linear infinite; }
@media (prefers-reduced-motion: reduce) { .ff-flame, .ff-smoke { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.maxSticks !== undefined && (typeof c.maxSticks !== 'number' || c.maxSticks < 1 || c.maxSticks > 4)) e.push('maxSticks must be a number from 1 to 4');
      return e;
    },

    keys() {
      return { targets: ['light', 'wood', 'out', 'reset'], events: ['lit', 'wood', 'out', 'reset'] };
    },

    demo: { maxSticks: 3 },

    mount(root, config, api) {
      const MAX = (config && config.maxSticks) || 3;
      let sticks = 0, lit = false, wasLit = false, reached = COLD;

      function temp() { return lit ? COLD + sticks * STEP : reached; }

      function scene() {
        const t = temp();
        if (lit) reached = t;
        const frac = Math.max(0, Math.min(1, (t - COLD) / (STEP * MAX)));
        let s = '<rect width="' + W + '" height="' + H + '" fill="#FFFBF5"/>';
        s += '<text x="14" y="24" font-size="10.5" font-weight="800" fill="#7F1D1D">' + esc(api.t({ en: 'a mud stove, wood and a pot', hi: 'मिट्टी का चूल्हा, लकड़ी और बर्तन' })) + '</text>';

        // the ground
        s += '<rect x="0" y="286" width="' + W + '" height="' + (H - 286) + '" fill="#EDE9E4"/>';
        s += '<path d="M0 286 H' + W + '" stroke="#B8B2AA" stroke-width="2"/>';

        // the smoke, rising from the fire on both sides of the pot
        if (lit) {
          [-46, -34, 40, 52].forEach((dx, i) => {
            s += '<path class="ff-smoke" style="animation-delay:' + (i * 0.55) + 's" d="M' + (STOVE_X + dx) + ' 244 q-8 -18 2 -30 q10 -12 2 -26" stroke="#9CA3AF" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.7"/>';
          });
        }

        // the chulha: a mud ring with a mouth
        s += '<path d="M62 286 q0 -58 64 -58 q64 0 64 58 Z" fill="#A16207" stroke="#713F12" stroke-width="2.4"/>';
        s += '<path d="M92 286 q0 -34 34 -34 q34 0 34 34 Z" fill="#3F2A0C"/>';
        // the three stones that hold the pot
        s += '<rect x="70" y="216" width="18" height="14" rx="5" fill="#A16207" stroke="#713F12" stroke-width="2"/>';
        s += '<rect x="164" y="216" width="18" height="14" rx="5" fill="#A16207" stroke="#713F12" stroke-width="2"/>';
        s += '<text x="' + STOVE_X + '" y="302" text-anchor="middle" font-size="9" font-weight="700" fill="#713F12">' + esc(api.t({ en: 'stove', hi: 'चूल्हा' })) + '</text>';

        // the flame in the mouth of the stove, its height set by the number of sticks burning
        if (lit && sticks > 0) {
          const fh = 8 + sticks * 9;
          const base = 284;
          s += '<g class="ff-flame">';
          [-1, 0, 1].forEach((k, i) => {
            const cx = STOVE_X + k * (7 + sticks * 2);
            const h = k === 0 ? fh : fh * 0.72;
            const w = 5 + sticks * 2;
            s += '<path d="M' + (cx - w) + ' ' + base + ' q-' + w + ' -' + (h * 0.45).toFixed(0) + ' ' + w + ' -' + h + ' q' + (w * 1.7).toFixed(0) + ' ' + (h * 0.5).toFixed(0) + ' ' + w + ' ' + h + ' Z" fill="' + (i === 1 ? '#FDE047' : '#F97316') + '" stroke="#C2410C" stroke-width="1.2"/>';
          });
          s += '</g>';
        }

        // the wood, in front of the flame
        for (let i = 0; i < sticks; i += 1) {
          const bx = 96 + i * 14;
          s += '<rect x="' + bx + '" y="270" width="10" height="18" rx="3" transform="rotate(' + (i % 2 ? 12 : -12) + ' ' + (bx + 5) + ' 279)" fill="#8B5E3C" stroke="#5B3A1E" stroke-width="1.6"/>';
        }

        // the pot of water, on the stones
        s += '<path d="M96 216 q0 24 12 30 h36 q12 -6 12 -30 Z" fill="#94A3B8" stroke="#475569" stroke-width="2"/>';
        s += '<ellipse cx="126" cy="216" rx="30" ry="8" fill="#7DD3FC" stroke="#475569" stroke-width="2"/>';
        if (lit && sticks > 0) {
          s += '<path class="ff-smoke" d="M118 206 q-6 -10 0 -18" stroke="#BAE6FD" stroke-width="3" fill="none" stroke-linecap="round"/>';
          s += '<path class="ff-smoke" style="animation-delay:.9s" d="M134 206 q6 -10 0 -18" stroke="#BAE6FD" stroke-width="3" fill="none" stroke-linecap="round"/>';
        }
        s += '<text x="126" y="240" text-anchor="middle" font-size="8.5" font-weight="700" fill="#0C4A6E">' + esc(api.t({ en: 'water', hi: 'पानी' })) + '</text>';

        // the heat bar: how warm the water is
        s += '<text x="200" y="200" font-size="9" font-weight="700" fill="#7F1D1D">' + esc(api.t({ en: 'how warm the water is', hi: 'पानी कितना गरम है' })) + '</text>';
        s += '<rect x="200" y="208" width="94" height="18" rx="9" fill="#FEE2E2" stroke="#B91C1C" stroke-width="1.8"/>';
        s += '<rect x="202" y="210" width="' + Math.max(0, 90 * frac).toFixed(1) + '" height="14" rx="7" fill="#DC2626"/>';
        s += '<text x="330" y="222" text-anchor="middle" font-size="11" font-weight="800" fill="#7F1D1D">' + esc(t + ' °C') + '</text>';

        // the card
        let line1, line2;
        if (!lit) {
          if (wasLit) line1 = api.t({ en: 'the fire is out', hi: 'आग बुझ गई' });
          else line1 = sticks === 0
            ? api.t({ en: 'no wood, no fire', hi: 'लकड़ी नहीं, आग नहीं' })
            : api.t({ en: 'wood ready, not lit', hi: 'लकड़ी रखी है, जली नहीं' });
          line2 = api.t({ en: 'the water reads ' + t + ' °C', hi: 'पानी ' + t + ' °C है' });
        } else {
          line1 = api.t({ en: sticks + (sticks === 1 ? ' stick burning' : ' sticks burning'), hi: sticks + ' लकड़ी जल रही है' });
          line2 = api.t({ en: 'the water reads ' + t + ' °C', hi: 'पानी ' + t + ' °C है' });
        }
        s += '<rect x="12" y="306" width="346" height="38" rx="8" fill="#FFFFFF" stroke="#B91C1C" stroke-width="1.8"/>';
        s += '<text x="22" y="322" font-size="9.6" font-weight="700" fill="#7F1D1D">' + esc(line1) + '</text>';
        s += '<text x="22" y="337" font-size="10" font-weight="800" fill="#111827">' + esc(line2) + '</text>';

        // the buttons
        s += '<g class="ff-hit" data-key="light" role="button" tabindex="0"><rect class="ff-ring" x="12" y="352" width="80" height="26" rx="13" fill="#FEF3C7" stroke="#B45309" stroke-width="2"/><text x="52" y="369" text-anchor="middle" font-size="10" font-weight="800" fill="#7C2D12">' + esc(api.t({ en: 'light it', hi: 'जलाओ' })) + '</text></g>';
        s += '<g class="ff-hit" data-key="wood" role="button" tabindex="0"><rect class="ff-ring" x="100" y="352" width="96" height="26" rx="13" fill="#DCFCE7" stroke="#3F6212" stroke-width="2"/><text x="148" y="369" text-anchor="middle" font-size="10" font-weight="800" fill="#365314">' + esc(api.t({ en: 'add wood', hi: 'लकड़ी डालो' })) + '</text></g>';
        s += '<g class="ff-hit" data-key="out" role="button" tabindex="0"><rect class="ff-ring" x="204" y="352" width="86" height="26" rx="13" fill="#E0F2FE" stroke="#0369A1" stroke-width="2"/><text x="247" y="369" text-anchor="middle" font-size="10" font-weight="800" fill="#075985">' + esc(api.t({ en: 'put it out', hi: 'बुझाओ' })) + '</text></g>';
        s += '<g class="ff-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से' })) + '"><rect class="ff-ring" x="298" y="350" width="30" height="30" rx="15" fill="#FEE2E2" stroke="#B91C1C" stroke-width="2"/><path d="M313 357 a8 8 0 1 1 -6.4 3.2" stroke="#B91C1C" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>';

        return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' +
          esc(api.t({ en: 'A mud stove with wood burning under a pot of water, and a bar that shows how warm the water is',
            hi: 'मिट्टी का चूल्हा जिसमें पानी के बर्तन के नीचे लकड़ी जल रही है, और पट्टी जो दिखाती है पानी कितना गरम है' })) + '">' + s + '</svg>';
      }

      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { sticks = 0; lit = false; wasLit = false; reached = COLD; draw(); api.emit('reset'); return; }
        if (k === 'light') {
          if (lit) return;
          if (sticks === 0) sticks = 1;
          lit = true; wasLit = true; draw();
          api.emit('lit');
          api.record(api.t({ en: 'The wood catches. ' + sticks + ' stick' + (sticks === 1 ? '' : 's') + ' burning, and the water reads ' + temp() + ' °C.',
            hi: 'लकड़ी पकड़ लेती है। ' + sticks + ' लकड़ी जल रही है, और पानी ' + temp() + ' °C है।' }));
          return;
        }
        if (k === 'wood') {
          if (sticks >= MAX) return;
          sticks += 1; draw();
          api.emit('wood');
          api.record(api.t({ en: 'One more stick goes in. ' + sticks + ' burning, and the water reads ' + temp() + ' °C.',
            hi: 'एक और लकड़ी डाली। ' + sticks + ' जल रही हैं, और पानी ' + temp() + ' °C है।' }));
          return;
        }
        if (k === 'out') {
          if (!lit) return;
          lit = false; draw();
          api.emit('out');
          api.record(api.t({ en: 'The fire is out. No more heat comes, and the water stays at ' + reached + ' °C.',
            hi: 'आग बुझ गई। अब गरमी नहीं आती, और पानी ' + reached + ' °C पर रहता है।' }));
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
