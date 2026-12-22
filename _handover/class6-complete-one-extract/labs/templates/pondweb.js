// NetCyberAI Labs: build the pond's food chain from the pond itself. The living things are drawn where they live - algae
// in the shallows, small fish in the water, the big fish hunting, the heron on the bank - and the child taps them in the
// order the energy travels. Each one snaps into the next wooden slot of the chain, with an arrow lighting up behind it.
// Tap out of order and the chain says which link is still missing.
// Config: { chain: [{ id, label, kind }] in the true order (3-5); kind: 'plant'|'small'|'fish'|'bird'|'insect' }
(function () {
  const { esc } = window.NCA_LIB;
  const SKY = '#0369A1', TEAL = '#0F766E', LEAF = '#22C55E', PLUM = '#6D28D9', SAFFRON = '#E8702A';
  const W = 370, H = 385;

  NCA_T.register({
    id: 'pondweb',
    meta: {
      colour: "#0F766E",
      tier: "hard",
      name: { en: "Pond chain", hi: "तालाब की श्रृंखला" },
      about: { en: "Build the pond food chain by tapping the living things in the order the energy travels.", hi: "तालाब के जीवों को उस क्रम में छुओ जिस क्रम में ऊर्जा चलती है और श्रृंखला बनाओ।" },
      subjects: "evs 4-5 (food chains, habitats), science 7 (ecosystems)",
      config: "{ chain: [{ id, label, kind }] in the true order (3-5); kind: 'plant'|'small'|'fish'|'bird'|'insect' }",
      targets: ["org:<id>", "slot:1", "slot:2", "slot:3", "slot:4", "slot:5", "reset"],
      events: ["placed:<id>", "wrong-order", "complete", "reset"],
      notes: "Each link is drawn where it lives in the pond, and placing it moves a small copy onto the wooden shelf, so the chain is built out of the pond rather than out of a list. A wrong tap says which link is still missing instead of failing.",
    },
    css: `
.pw-hit { cursor: pointer; }
.pw-hit:focus-visible .pw-plate { stroke: #02CFF9; stroke-width: 4; }
.pw-fish { animation: pw-swim 5s ease-in-out infinite; }
@keyframes pw-swim { 0%, 100% { transform: translateX(0); } 50% { transform: translateX(12px); } }
@media (prefers-reduced-motion: reduce) { .pw-fish { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const ch = c.chain;
      if (!Array.isArray(ch) || ch.length < 3 || ch.length > 5) e.push('chain must list 3 to 5 links');
      else {
        const ids = new Set();
        ch.forEach((x, i) => {
          if (!x || typeof x.id !== 'string' || !/^[a-z0-9-]+$/.test(x.id)) e.push('link ' + (i + 1) + ' needs a short id');
          else if (ids.has(x.id)) e.push('link id ' + x.id + ' is used twice'); else ids.add(x.id);
          if (!x || !x.label || !x.label.en || !x.label.hi) e.push('link ' + (i + 1) + ' needs a label in both languages');
          if (!x || !['plant', 'small', 'fish', 'bird', 'insect'].includes(x.kind)) e.push('link ' + (i + 1) + ' kind must be plant, small, fish, bird or insect');
        });
      }
      return e;
    },

    keys(config) {
      const ch = (config || {}).chain || [];
      return {
        targets: [...ch.map((x) => 'org:' + x.id), ...ch.map((x, i) => 'slot:' + (i + 1)), 'reset'],
        events: [...ch.map((x) => 'placed:' + x.id), 'wrong-order', 'complete', 'reset'],
      };
    },

    demo: {
      chain: [
        { id: 'algae', label: { en: 'algae', hi: 'शैवाल' }, kind: 'plant' },
        { id: 'small-fish', label: { en: 'small fish', hi: 'छोटी मछली' }, kind: 'small' },
        { id: 'big-fish', label: { en: 'big fish', hi: 'बड़ी मछली' }, kind: 'fish' },
        { id: 'heron', label: { en: 'heron', hi: 'बगुला' }, kind: 'bird' }],
    },

    mount(root, config, api) {
      const c = config || {};
      const chain = (c.chain || []).slice(0, 5);
      let placed = [];

      // where each kind lives in the scene, so the chain is built out of the pond and not out of a list
      const HOME = {
        plant: [70, 214], small: [150, 200], fish: [214, 236], bird: [292, 150], insect: [116, 176],
      };

      function creature(kind, x, y, k) {
        const sc = k || 1;
        if (kind === 'plant') return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><ellipse cx="-10" cy="2" rx="14" ry="6" fill="#4f9d3a" opacity=".85"/><ellipse cx="8" cy="-2" rx="12" ry="5" fill="#5fb04a" opacity=".85"/><ellipse cx="0" cy="8" rx="10" ry="4" fill="#3f8a2e" opacity=".8"/></g>';
        if (kind === 'small') return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><path d="M-16 0 q16 -10 32 0 q-16 10 -32 0" fill="' + TEAL + '"/><path d="M16 0 l9 -6 v12 z" fill="' + TEAL + '"/><circle cx="-8" cy="-2" r="1.8" fill="#fff"/></g>';
        if (kind === 'fish') return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><path d="M-26 0 q26 -15 52 0 q-26 15 -52 0" fill="#0d6b63"/><path d="M26 0 l13 -9 v18 z" fill="#0d6b63"/><circle cx="-14" cy="-3" r="2.6" fill="#fff"/><path d="M-4 -8 q6 8 0 16" stroke="#0a5b54" stroke-width="2" fill="none"/></g>';
        if (kind === 'bird') return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><path d="M-4 10 q-2 -22 6 -26 q-10 -6 -14 -16 q16 6 22 14 q10 -4 16 -14 q0 16 -10 22 q6 10 4 22 q-12 6 -24 -2" fill="#E7E2D6" stroke="#8A8578" stroke-width="1.6"/><path d="M14 -18 l14 4 l-14 5 z" fill="' + SAFFRON + '"/><circle cx="6" cy="-20" r="2" fill="#2F2A22"/><path d="M2 14 v10 M10 14 v10" stroke="' + SAFFRON + '" stroke-width="2.4"/></g>';
        return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')"><ellipse rx="9" ry="5" fill="#7a6a4a"/><path d="M-9 -2 q9 -8 18 0" stroke="#5c4a2a" stroke-width="1.4" fill="none"/></g>';
      }

      function scene() {
        let s = '<defs>';
        s += '<linearGradient id="pwSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E8F4FD"/><stop offset="1" stop-color="#FFFDF9"/></linearGradient>';
        s += '<linearGradient id="pwWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9CC8EA"/><stop offset="1" stop-color="#3F7FA8"/></linearGradient>';
        s += '<linearGradient id="pwWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCA968"/><stop offset="1" stop-color="#B0743A"/></linearGradient>';
        s += '<linearGradient id="pwBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6DFA4"/><stop offset=".45" stop-color="#DFBE6E"/><stop offset="1" stop-color="#B98F3F"/></linearGradient>';
        s += '</defs>';
        s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#pwSky)"/>';
        // the bank behind the pond, with reeds
        // the far bank: a line of trees on the other side, so the sky band is not empty
        s += '<path d="M0 96 L370 96 L370 130 L0 130 Z" fill="#CFC3A8"/>';
        s += '<path d="M0 62 L40 40 L86 62 L128 44 L176 62 L214 46 L262 62 L306 42 L370 62 L370 96 L0 96 Z" fill="#B9C7A6"/>';
        [[30, 70], [92, 66], [150, 72], [212, 66], [268, 72], [330, 66]].forEach((tr) => {
          s += '<path d="M' + tr[0] + ' ' + (tr[1] - 18) + ' l-11 20 h22 z" fill="#5d8a4a" stroke="#3f6633" stroke-width="1.2"/>';
          s += '<path d="M' + tr[0] + ' ' + (tr[1] - 2) + ' l-8 14 h16 z" fill="#6d9c57" stroke="#3f6633" stroke-width="1.2"/>';
        });
        for (let i = 0; i < 7; i++) s += '<path d="M' + (18 + i * 52) + ' 130 q-5 -20 -2 -30 M' + (18 + i * 52) + ' 130 q5 -18 10 -26" stroke="#5d8a4a" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
        // the pond
        s += '<path d="M0 130 Q185 112 370 130 L370 276 Q185 296 0 276 Z" fill="url(#pwWater)"/>';
        for (let i = 0; i < 3; i++) s += '<path d="M' + (40 + i * 110) + ' ' + (156 + i * 20) + ' q16 -8 32 0 q16 8 32 0" fill="none" stroke="#EAF6FD" stroke-width="2" opacity=".6"/>';
        // the living things, where they live
        chain.forEach((x) => {
          const home = HOME[x.kind] || [185, 200];
          const isPlaced = placed.indexOf(x.id) >= 0;
          if (isPlaced) return;
          s += '<g class="pw-hit' + (x.kind === 'small' || x.kind === 'fish' ? ' pw-fish' : '') + '" data-key="org:' + esc(x.id) + '" role="button" tabindex="0" aria-label="' + esc(api.t(x.label)) + '">';
          s += creature(x.kind, home[0], home[1], 1);
          s += '<rect class="pw-plate" x="' + (home[0] - 32) + '" y="' + (home[1] + 18) + '" width="64" height="18" rx="3" fill="url(#pwWood)" stroke="#6E3F16" stroke-width="1.8"/>';
          s += '<text x="' + home[0] + '" y="' + (home[1] + 31) + '" text-anchor="middle" font-size="9" font-weight="800" fill="#3B2410">' + esc(api.t(x.label)) + '</text>';
          s += '</g>';
        });
        // the chain, on a wooden shelf along the bottom
        s += '<rect x="0" y="300" width="' + W + '" height="' + (H - 300) + '" fill="#B0743A"/>';
        s += '<path d="M0 300 h' + W + '" stroke="#6E3F16" stroke-width="3"/>';
        s += '<text x="14" y="316" font-size="9.5" font-weight="800" fill="#3B2410">' + esc(api.t({ en: 'the chain: who eats whom', hi: 'श्रृंखला: कौन किसे खाता है' })) + '</text>';
        const slotW = Math.min(70, Math.floor((W - 28) / chain.length));
        chain.forEach((x, i) => {
          const sx = 14 + i * slotW;
          const filled = placed[i] === x.id;
          s += '<g class="pw-hit" data-key="slot:' + (i + 1) + '" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'link ' + (i + 1), hi: 'कड़ी ' + (i + 1) })) + '">';
          s += '<rect class="pw-plate" x="' + sx + '" y="324" width="' + (slotW - 6) + '" height="48" rx="4" fill="' + (filled ? '#E4F3EA' : '#FFFDF9') + '" fill-opacity=".9" stroke="' + (filled ? TEAL : '#8A7A5C') + '" stroke-width="' + (filled ? 2.6 : 1.8) + '" stroke-dasharray="' + (filled ? '0' : '6 5') + '"/>';
          s += '<text x="' + (sx + 9) + '" y="' + 338 + '" font-size="9" font-weight="800" fill="#3B2410">' + (i + 1) + '</text>';
          if (filled) {
            s += creature(x.kind, sx + (slotW - 6) / 2, 356, 0.7);
          }
          s += '</g>';
          if (i < chain.length - 1) s += '<path d="M' + (sx + slotW - 6) + ' 348 l6 -4 v8 z" fill="' + (filled && placed[i + 1] ? TEAL : '#8A7A5C') + '"/>';
        });
        // the start-again plaque
        s += '<g class="pw-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="pw-plate" x="292" y="10" width="66" height="24" rx="4" fill="url(#pwWood)" stroke="#6E3F16" stroke-width="2"/>';
        s += '<path d="M294 15 h62" stroke="#F5D2A6" stroke-width="1.1" opacity=".8"/>';
        s += '<text x="325" y="27" text-anchor="middle" font-size="10.5" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text>';
        s += '</g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A pond with algae, small fish, a big fish and a heron, and a shelf of chain slots below', hi: 'तालाब में शैवाल, छोटी मछली, बड़ी मछली और बगुला, और नीचे श्रृंखला के खाने' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div class="pw-wrap" style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      function place(id) {
        const want = chain[placed.length];
        if (!want) return;
        if (want.id === id) {
          placed.push(id); draw();
          api.emit('placed:' + id);
          api.record(api.t({ en: want.label.en + ' is link ' + placed.length + '.', hi: want.label.hi + ' कड़ी ' + placed.length + ' है।' }));
          if (placed.length === chain.length) { api.emit('complete'); api.celebrate(); }
        } else {
          api.emit('wrong-order');
          api.nudge(api.t({ en: 'Not yet. The chain starts with the plant that makes its own food. Which link is still missing?', hi: 'अभी नहीं। श्रृंखला उस पौधे से शुरू होती है जो अपना खाना बनाता है। कौन-सी कड़ी बाकी है?' }));
        }
      }
      draw();
      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { placed = []; api.emit('reset'); draw(); return; }
        if (k.indexOf('org:') === 0) {
          const id = k.slice(4);
          if (!api.allowed('org:' + id)) { api.nudge('org:' + id); return; }
          place(id); return;
        }
        if (k.indexOf('slot:') === 0) {
          const n = Number(k.slice(5));
          if (!api.allowed(k)) { api.nudge(k); return; }
          if (placed[n - 1]) api.record(api.t({ en: 'Link ' + n + ' is already filled.', hi: 'कड़ी ' + n + ' पहले से भरी है।' }));
          else api.nudge(api.t({ en: 'Tap a living thing in the pond to fill link ' + n + '.', hi: 'कड़ी ' + n + ' भरने के लिए तालाब में कोई जीव छुओ।' }));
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
