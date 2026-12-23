// NetCyberAI Labs: the headgear rack. Four headgears hang on a rack: a wrapped turban, a conical bamboo hat, a dark
// woollen cap and a flat white pheta. A child stands waiting. Tap a headgear and it lifts off the rack and settles on
// the child's head; the card beside it says where in India it is worn and the greeting you hear there.
// Config: { hats: [four names] }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const HAT = {
    turban: { x: 60, name: { en: 'a wrapped turban', hi: 'लिपटी पगड़ी' }, where: { en: 'Punjab', hi: 'पंजाब' },
      hi: { en: 'Sat Sri Akal', hi: 'सत सरी अकाल' }, speak: 'Sat Sri Akal' },
    bamboo: { x: 148, name: { en: 'a bamboo hat', hi: 'बाँस की टोपी' }, where: { en: 'Assam and the north east', hi: 'असम और पूर्वोत्तर' },
      hi: { en: 'Nomoskar', hi: 'नमस्कार' }, speak: 'Nomoskar' },
    karakul: { x: 236, name: { en: 'a woollen cap', hi: 'ऊनी टोपी' }, where: { en: 'Kashmir', hi: 'कश्मीर' },
      hi: { en: 'Aadab', hi: 'आदाब' }, speak: 'Aadab' },
    pheta: { x: 320, name: { en: 'a flat pheta', hi: 'चपटी फेटा' }, where: { en: 'Maharashtra', hi: 'महाराष्ट्र' },
      hi: { en: 'Ram Ram', hi: 'राम राम' }, speak: 'Ram Ram' },
  };
  const ALL = ['turban', 'bamboo', 'karakul', 'pheta'];
  const HEAD = { x: 185, y: 168 };

  NCA_T.register({
    id: 'headgearrack',
    meta: {
      colour: '#C2410C',
      tier: 'mid',
      name: { en: 'The headgear rack', hi: 'टोपियों की खूँटी' },
      about: { en: 'Four headgears from four parts of India. Try each one on the child and hear the greeting that goes with it.',
               hi: 'भारत के चार कोनों से चार टोपियाँ। हर एक बच्चे के सिर पर रखो और उसके साथ का अभिवादन सुनो।' },
      subjects: 'evs 4-6 (diversity, our country), social science 6-7 (regions of India)',
      config: '{ hats: [four names] }',
      targets: ['hat:turban', 'hat:bamboo', 'hat:karakul', 'hat:pheta', 'reset'],
      events: ['worn:turban', 'worn:bamboo', 'worn:karakul', 'worn:pheta', 'all-worn', 'reset'],
      notes: 'The four headgears are drawn differently on purpose - wrapped and tall, conical and woven, round and ridged, flat and white - so no two can be confused. Wearing one is never wrong: each teaches a different part of India, which is the point of the topic.',
    },
    css: `
.hg-hit { cursor: pointer; }
.hg-hit:focus-visible .hg-ring { stroke: #02CFF9; stroke-width: 3.4; }
@keyframes hgSettle { from { transform: translateY(-54px) rotate(-6deg); opacity: .2 } to { transform: translateY(0) rotate(0); opacity: 1 } }
.hg-settle { animation: hgSettle .6s cubic-bezier(.2,.8,.2,1) 1 both; }
@keyframes hgBob { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-2px) } }
.hg-bob { animation: hgBob 2.4s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .hg-settle, .hg-bob { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.hats !== undefined) {
        if (!Array.isArray(c.hats) || c.hats.length !== 4) e.push('hats must list exactly the four headgears on the rack');
        else {
          const seen = {};
          c.hats.forEach((k) => {
            if (ALL.indexOf(k) < 0) e.push('unknown headgear "' + k + '": use turban, bamboo, karakul, pheta');
            if (seen[k]) e.push('"' + k + '" is listed twice');
            seen[k] = 1;
          });
        }
      }
      return e;
    },

    keys() {
      return { targets: ALL.map((k) => 'hat:' + k).concat(['reset']), events: ALL.map((k) => 'worn:' + k).concat(['all-worn', 'reset']) };
    },

    demo: { hats: ['turban', 'bamboo', 'karakul', 'pheta'] },

    mount(root, config, api) {
      const hats = (config && Array.isArray(config.hats) && config.hats.length === 4) ? config.hats : ALL.slice();
      const worn = {};
      let on = null;

      function hatArt(k, x, y, sc) {
        const s = sc || 1;
        let g = '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')">';
        if (k === 'turban') {
          // a tall wrapped turban: a dome, the crossing bands, a fan of folds and the tail at the side
          g += '<path d="M-28 0 q0 -18 12 -23 q16 -6 32 0 q12 5 12 23 z" fill="#E8622A" stroke="#9C3A10" stroke-width="2"/>';
          g += '<path d="M-26 -4 q26 -12 52 0" fill="none" stroke="#FBD5BE" stroke-width="2.2"/>';
          g += '<path d="M-24 -12 q24 -10 48 0" fill="none" stroke="#FBD5BE" stroke-width="2.2"/>';
          g += '<path d="M-12 -21 q6 -12 14 -13 q8 1 12 13" fill="#F0803F" stroke="#9C3A10" stroke-width="1.8"/>';
          g += '<path d="M-4 -22 q2 -8 8 -9 M2 -22 q3 -7 7 -6" fill="none" stroke="#9C3A10" stroke-width="1.2"/>';
          g += '<path d="M26 -6 q10 4 8 14 q-2 8 -10 8" fill="#D9531E" stroke="#9C3A10" stroke-width="1.8"/>';
        } else if (k === 'bamboo') {
          g += '<path d="M-34 0 L0 -34 L34 0 z" fill="#D9A94E" stroke="#8A6320" stroke-width="2"/>';
          g += '<path d="M-24 -7 h48 M-17 -15 h34 M-9 -24 h18" stroke="#8A6320" stroke-width="1.2"/>';
          g += '<ellipse cx="0" cy="0" rx="34" ry="6" fill="#C99A3E" stroke="#8A6320" stroke-width="1.6"/>';
        } else if (k === 'karakul') {
          g += '<path d="M-26 0 q0 -26 26 -26 q26 0 26 26 z" fill="#3F3A38" stroke="#1F1B1A" stroke-width="2"/>';
          for (let i = 0; i < 5; i++) g += '<path d="M' + (-20 + i * 10) + ' -2 v-18" stroke="#6A625F" stroke-width="1.4"/>';
          g += '<rect x="-26" y="-3" width="52" height="6" rx="3" fill="#26211F"/>';
        } else {
          g += '<path d="M-28 0 q2 -16 16 -18 l12 -10 l6 8 q14 4 16 20 z" fill="#F7F3EA" stroke="#9A8E76" stroke-width="2"/>';
          g += '<path d="M-20 -6 q20 -8 40 0" fill="none" stroke="#C9BFA6" stroke-width="2"/>';
        }
        return g + '</g>';
      }
      function child(withHat) {
        let g = '<g transform="translate(' + HEAD.x + ',' + (HEAD.y + 34) + ')">';
        g += '<path d="M-30 96 q6 -52 30 -52 q24 0 30 52 z" fill="#9BD3C0" stroke="#4E8C79" stroke-width="2"/>';
        g += '<path d="M-12 44 q12 14 24 0" fill="none" stroke="#4E8C79" stroke-width="1.6"/>';
        g += '<circle cy="18" r="24" fill="#F2C9A0" stroke="#9A6B45" stroke-width="2"/>';
        g += '<circle cx="-8" cy="14" r="2.4" fill="#3B2410"/><circle cx="8" cy="14" r="2.4" fill="#3B2410"/>';
        g += '<path d="M-6 26 q6 6 12 0" fill="none" stroke="#9A6B45" stroke-width="1.8"/>';
        if (withHat) g += '<g class="hg-settle">' + hatArt(withHat, 0, -8, 0.95) + '</g>';
        return g + '</g>';
      }
      function scene() {
        let s = '<rect width="' + W + '" height="' + H + '" fill="#FDF6EE"/>';
        s += '<text x="14" y="22" font-size="10.5" font-weight="800" fill="#8A3A12">' + esc(api.t({ en: 'the headgear rack', hi: 'टोपियों की खूँटी' })) + '</text>';
        s += '<rect x="10" y="34" width="350" height="8" rx="4" fill="#C08B5C" stroke="#8A5A32" stroke-width="1.6"/>';
        // the rack, one hook per hat
        hats.forEach((k) => {
          const x = HAT[k].x;
          const isOn = on === k;
          s += '<g class="hg-hit" data-key="hat:' + k + '" role="button" tabindex="0" aria-label="' + esc(api.t(HAT[k].name)) + '">';
          s += '<rect class="hg-ring" x="' + (x - 40) + '" y="46" width="80" height="76" fill="transparent"/>';
          if (!isOn) s += '<g class="hg-bob">' + hatArt(k, x, 108, 0.9) + '</g>';
          else {
            s += '<g opacity=".32">' + hatArt(k, x, 108, 0.9) + '</g>';
            s += '<text x="' + x + '" y="104" text-anchor="middle" font-size="10" font-weight="800" fill="#8A6B4A">' + esc(api.t({ en: 'worn', hi: 'पहनी' })) + '</text>';
          }
          if (worn[k] && !isOn) s += '<circle cx="' + (x + 26) + '" cy="60" r="7" fill="#2F7A46"/><path d="M' + (x + 23) + ' 60 l2 3 l4 -5" fill="none" stroke="#fff" stroke-width="1.6"/>';
          s += '</g>';
        });
        s += '<rect x="20" y="150" width="330" height="200" rx="10" fill="#FFFFFF" stroke="#E3D2BE" stroke-width="1.6"/>';
        s += child(on);
        // the card that says where this headgear is worn
        if (on) {
          const h = HAT[on];
          s += '<rect x="24" y="290" width="322" height="52" rx="7" fill="#FFF3E4" stroke="#C08B5C" stroke-width="1.6"/>';
          s += '<text x="36" y="309" font-size="10.5" font-weight="800" fill="#8A3A12">' + esc(api.t(h.where)) + '</text>';
          s += '<text x="36" y="325" font-size="10" font-weight="700" fill="#5B3A1E">' + esc(api.t(h.hi)) + '</text>';
          s += '<text x="36" y="338" font-size="9" fill="#7A5A3A">' + esc(api.t({ en: 'that is how a greeting sounds there', hi: 'वहाँ ऐसे अभिवादन करते हैं' })) + '</text>';
        } else {
          s += '<text x="185" y="312" text-anchor="middle" font-size="10.5" font-weight="700" fill="#B9A48C">' + esc(api.t({ en: 'tap a headgear to try it on', hi: 'टोपी दबाओ और पहनाओ' })) + '</text>';
        }
        s += '<g data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect x="288" y="352" width="72" height="24" rx="5" fill="#FFE9D2" stroke="#C08B5C" stroke-width="1.8"/>';
        s += '<text x="324" y="368" text-anchor="middle" font-size="10" font-weight="800" fill="#8A3A12">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A rack with four headgears and a child waiting to try one on', hi: 'चार टोपियों की खूँटी और एक बच्चा' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { Object.keys(worn).forEach((x) => delete worn[x]); on = null; draw(); api.emit('reset'); return; }
        if (k.indexOf('hat:') !== 0) return;
        const id = k.slice(4);
        if (on === id) { api.nudge(api.t({ en: 'It is already on. Try another one.', hi: 'यह पहने हुए है। दूसरी आज़माओ।' })); return; }
        on = id; worn[id] = true; draw();
        api.emit('worn:' + id);
        api.record(api.t({
          en: 'A ' + HAT[id].name.en + ' is worn in ' + HAT[id].where.en + '. There people greet you with "' + HAT[id].hi.en + '".',
          hi: HAT[id].where.hi + ' में ' + HAT[id].name.hi + ' पहनी जाती है। वहाँ "' + HAT[id].hi.hi + '" कहकर अभिवादन करते हैं।',
        }));
        try { if (api.speak) api.speak(HAT[id].speak); } catch (err) {}
        if (Object.keys(worn).length === 4) { api.emit('all-worn'); api.celebrate(); }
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
