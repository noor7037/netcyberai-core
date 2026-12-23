// NetCyberAI Labs: five stages of cotton to cloth lie on a bench in a scrambled order - a woven cloth, a boll on its
// twig, carding with a bow, a charkha, and a ginning box. Tap the stage that comes next in the real order and it does
// its work: seeds drop, the bow twangs, the wheel turns, the cloth grows. The picture order never shows the answer.
// Config: { stages: [five ids] }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const ORDER = ['boll', 'gin', 'card', 'spin', 'weave'];
  const NAME = {
    boll: { en: 'cotton boll', hi: 'रुई का टपका' },
    gin: { en: 'ginning', hi: 'बीज निकालना' },
    card: { en: 'carding', hi: 'धुनना' },
    spin: { en: 'spinning', hi: 'कातना' },
    weave: { en: 'weaving', hi: 'बुनना' },
  };
  const SAY = {
    boll: { en: 'The boll opens and the white cotton shows.', hi: 'टपका खुलता है और सफ़ेद रुई दिखती है।' },
    gin: { en: 'The seeds come out of the cotton.', hi: 'रुई से बीज निकलते हैं।' },
    card: { en: 'The bow fluffs the cotton into a soft roll.', hi: 'धुनकी रुई को फुलाकर नरम रोल बनाती है।' },
    spin: { en: 'The wheel twists the roll into a strong thread.', hi: 'चरखा रोल को घुमाकर मज़बूत धागा बनाता है।' },
    weave: { en: 'The thread is woven into cloth.', hi: 'धागे से कपड़ा बुना जाता है।' },
  };
  // where each stage sits on the bench: deliberately not the story order
  const AT = { weave: [66, 128], boll: [186, 122], card: [300, 136], spin: [110, 268], gin: [252, 274] };

  NCA_T.register({
    id: 'ch08cotton',
    meta: {
      colour: '#E8702A',
      tier: 'mid',
      name: { en: 'From cotton to cloth', hi: 'रुई से कपड़ा' },
      about: { en: 'Five steps from a cotton boll to a woven cloth. Find the next step each time and watch it work.',
               hi: 'रुई के टपके से बुने कपड़े तक पाँच कदम। हर बार अगला कदम ढूँढो और उसे काम करते देखो।' },
      subjects: 'evs 4-6 (clothes), science 6 (fibre to fabric)',
      config: '{ stages: [five ids] }',
      targets: ['stage:*', 'reset'],
      events: ['done:*', 'wrong:*', 'complete', 'reset'],
      notes: 'The five drawings are each a different object at a different size, so a child cannot read the order off the layout. The true order lives in the template: a boll is picked, ginned, carded, spun, then woven.',
    },
    css: `
.ct-hit { cursor: pointer; }
.ct-hit:focus-visible .ct-ring { stroke: #02CFF9; stroke-width: 4; }
@keyframes ctSpin { 0% { transform: rotate(0deg) } 100% { transform: rotate(360deg) } }
.ct-wheel { animation: ctSpin 1.6s linear infinite; transform-origin: 0 0; }
@keyframes ctFluff { 0%,100% { transform: scale(1) } 50% { transform: scale(1.08) } }
.ct-fluff { animation: ctFluff 1.4s ease-in-out infinite; transform-origin: 0 0; }
@media (prefers-reduced-motion: reduce) { .ct-wheel, .ct-fluff { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.stages !== undefined) {
        if (!Array.isArray(c.stages) || c.stages.length !== 5) e.push('stages must list all five steps');
        else {
          const seen = {};
          c.stages.forEach((k) => { if (ORDER.indexOf(k) < 0) e.push('unknown stage "' + k + '"'); if (seen[k]) e.push('"' + k + '" is listed twice'); seen[k] = 1; });
        }
      }
      return e;
    },

    keys() {
      return { targets: ORDER.map((k) => 'stage:' + k).concat(['reset']),
        events: ORDER.map((k) => 'done:' + k).concat(ORDER.map((k) => 'wrong:' + k), ['complete', 'reset']) };
    },

    demo: { stages: ['boll', 'gin', 'card', 'spin', 'weave'] },

    mount(root, config, api) {
      let done = [];

      function art(id, live) {
        let s = '';
        if (id === 'boll') {
          s += '<path d="M-18 26 q10 -14 20 -2 q6 -18 14 -2" fill="none" stroke="#6B7F3A" stroke-width="2.4"/>';
          s += '<path d="M0 22 l-8 -14 M0 22 l9 -13" stroke="#6B7F3A" stroke-width="1.8"/>';
          s += '<g class="' + (live ? 'ct-fluff' : '') + '">';
          s += '<circle cx="0" cy="2" r="15" fill="#FFFDF6" stroke="#D8CBB0" stroke-width="1.6"/>';
          s += '<circle cx="-9" cy="6" r="9" fill="#FFFDF6" stroke="#D8CBB0" stroke-width="1.4"/>';
          s += '<circle cx="10" cy="7" r="8" fill="#FFFDF6" stroke="#D8CBB0" stroke-width="1.4"/>';
          s += '</g>';
          s += '<path d="M-16 14 q6 10 16 10 q10 0 16 -10" fill="none" stroke="#8A6B3A" stroke-width="2"/>';
        } else if (id === 'gin') {
          s += '<rect x="-22" y="-6" width="44" height="26" rx="3" fill="#B98A52" stroke="#6E3F16" stroke-width="2"/>';
          s += '<rect x="-18" y="-2" width="36" height="12" rx="2" fill="#F6F1E3" stroke="#8A6B3A" stroke-width="1.2"/>';
          s += '<circle cx="0" cy="-2" r="5" fill="none" stroke="#6E3F16" stroke-width="1.6"/>';
          s += '<path d="M22 -2 h10 q6 0 6 7" fill="none" stroke="#6E3F16" stroke-width="2"/>';
          s += '<rect x="-20" y="22" width="40" height="7" rx="2" fill="#8A6B3A" stroke="#5E3A16" stroke-width="1.4"/>';
          for (let i = 0; i < 4; i++) s += '<ellipse cx="' + (-13 + i * 9) + '" cy="25" rx="3" ry="2.2" fill="#3B2410"/>';
        } else if (id === 'card') {
          s += '<path d="M-26 18 q26 -34 52 0" fill="none" stroke="#8A6B3A" stroke-width="3"/>';
          s += '<path d="M-26 18 q26 -26 52 0" fill="none" stroke="#F3E2C6" stroke-width="1.4"/>';
          s += '<path d="M-20 8 q20 -6 40 0" fill="none" stroke="#B98A52" stroke-width="1.2"/>';
          s += '<g class="' + (live ? 'ct-fluff' : '') + '">';
          s += '<ellipse cx="0" cy="26" rx="24" ry="9" fill="#FFFDF6" stroke="#D8CBB0" stroke-width="1.4"/>';
          s += '<ellipse cx="-4" cy="21" rx="14" ry="6" fill="#FFFFFF" stroke="#E2D8C2" stroke-width="1.1"/>';
          s += '</g>';
        } else if (id === 'spin') {
          s += '<circle cx="-16" cy="0" r="20" fill="none" stroke="#8A6B3A" stroke-width="3"/>';
          s += '<g class="' + (live ? 'ct-wheel' : '') + '" transform="translate(-16,0)">';
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            s += '<path d="M0 0 L' + (Math.cos(a) * 18).toFixed(1) + ' ' + (Math.sin(a) * 18).toFixed(1) + '" stroke="#B98A52" stroke-width="1.6"/>';
          }
          s += '<circle r="3.4" fill="#6E3F16"/></g>';
          s += '<path d="M2 -1 h30" stroke="#6E3F16" stroke-width="2.6"/>';
          s += '<path d="M32 -7 q9 7 0 14 q-9 -7 0 -14 z" fill="#F3E2C6" stroke="#8A6B3A" stroke-width="1.6"/>';
          s += '<path d="M32 7 q12 8 26 4" fill="none" stroke="#E8702A" stroke-width="1.8"/>';
        } else {
          s += '<rect x="-26" y="-26" width="5" height="52" fill="#9A6B3A"/>';
          s += '<rect x="21" y="-26" width="5" height="52" fill="#9A6B3A"/>';
          s += '<rect x="-30" y="-30" width="60" height="6" rx="2" fill="#B98A52" stroke="#6E3F16" stroke-width="1.2"/>';
          for (let i = 0; i < 5; i++) s += '<path d="M' + (-18 + i * 9) + ' -24 V18" stroke="#CFC0A4" stroke-width="1.6"/>';
          s += '<rect x="-22" y="12" width="44" height="12" rx="2" fill="#F6F1E3" stroke="#B9A985" stroke-width="1.2"/>';
          for (let r = 0; r < 3; r++) s += '<path d="M-20 ' + (15 + r * 4) + ' H20" stroke="' + (r % 2 ? '#0F766E' : '#E8702A') + '" stroke-width="2.6"/>';
          s += '<ellipse cx="0" cy="0" rx="7" ry="3" fill="#8A5A2A" stroke="#5E3A16" stroke-width="1"/>';
        }
        return s;
      }
      function scene() {
        let s = '<defs>' + '<linearGradient id="ctBench" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBF3E6"/><stop offset="1" stop-color="#F0E4CE"/></linearGradient>' + '</defs>';
        s += '<rect width="' + W + '" height="' + H + '" fill="url(#ctBench)"/>';
        s += '<text x="14" y="24" font-size="11" font-weight="800" fill="#7A4E1E">' + esc(api.t({ en: 'cotton, step by step', hi: 'रुई, एक-एक कदम' })) + '</text>';
        s += '<rect x="0" y="330" width="' + W + '" height="55" fill="#C9A06A"/><path d="M0 330 h' + W + '" stroke="#8A6B3A" stroke-width="2.4"/>';
        ORDER.forEach((id) => {
          const p = AT[id];
          const n = done.indexOf(id);
          const live = n === done.length - 1 && n >= 0;
          s += '<g class="ct-hit" data-key="stage:' + id + '" role="button" tabindex="0" aria-label="' + esc(api.t(NAME[id])) + '">';
          s += '<rect class="ct-ring" x="' + (p[0] - 44) + '" y="' + (p[1] - 42) + '" width="88" height="92" rx="6" fill="transparent"/>';
          s += '<g transform="translate(' + p[0] + ',' + p[1] + ')">' + art(id, live) + '</g>';
          s += '<text x="' + p[0] + '" y="' + (p[1] + 52) + '" text-anchor="middle" font-size="10" font-weight="800" fill="#5A4A2E">' + esc(api.t(NAME[id])) + '</text>';
          if (n >= 0) {
            s += '<circle cx="' + (p[0] + 34) + '" cy="' + (p[1] - 34) + '" r="9" fill="#0F766E"/>';
            s += '<text x="' + (p[0] + 34) + '" y="' + (p[1] - 30) + '" text-anchor="middle" font-size="11" font-weight="800" fill="#FFFFFF">' + (n + 1) + '</text>';
          }
          s += '</g>';
        });
        s += '<g class="ct-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="ct-ring" x="288" y="4" width="70" height="22" rx="5" fill="#DCA968" stroke="#6E3F16" stroke-width="1.8"/>';
        s += '<text x="323" y="19" text-anchor="middle" font-size="10" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        s += '<rect x="14" y="338" width="342" height="38" rx="6" fill="#FFFDF9" stroke="#C9A06A" stroke-width="1.6"/>';
        s += '<text x="24" y="354" font-size="10" font-weight="800" fill="#7A4E1E">' + esc(api.t({ en: 'steps done: ' + done.length + ' of 5', hi: 'कदम पूरे: 5 में से ' + done.length })) + '</text>';
        s += '<text x="24" y="369" font-size="9.5" fill="#5A4A2E">' + esc(api.t({ en: 'Tap the step that comes next.', hi: 'जो कदम अगला है उसे दबाओ।' })) + '</text>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'Five cotton-to-cloth stages on a wooden bench: a cotton boll, a ginning box with seeds, carding with a bow, a spinning wheel and a small loom with woven cloth',
            hi: 'लकड़ी की मेज़ पर रुई से कपड़े तक के पाँच कदम: रुई का टपका, बीज निकालने का डिब्बा, धुनकी से धुनना, चरखा और बुने कपड़े का छोटा करघा' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { done = []; draw(); api.emit('reset'); return; }
        if (k.indexOf('stage:') !== 0) return;
        const id = k.slice(6);
        if (!api.allowed(k)) { api.nudge(k); return; }
        if (done.indexOf(id) >= 0) { api.nudge(api.t({ en: 'That step is already done.', hi: 'वह कदम हो चुका है।' })); return; }
        const want = ORDER[done.length];
        if (id !== want) {
          api.emit('wrong:' + id);
          api.nudge(api.t({ en: 'Not yet. Ask what has to happen before this step.', hi: 'अभी नहीं। सोचो, इससे पहले क्या होना है।' }));
          return;
        }
        done.push(id); draw();
        api.emit('done:' + id);
        api.record(api.t(SAY[id]));
        if (done.length === 5) { api.emit('complete'); api.celebrate(); }
      });
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const tg = e.target.closest('[data-key]');
        if (!tg) return;
        e.preventDefault();
        tg.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
      return { destroy() {} };
    },
  });
})();
