// NetCyberAI Labs: how high can you go? Three heights - a hill, a plane, space - and the view changes with each: a
// wide horizon, then fields and roads from above, then the curve of the Earth with no borders at all.
// Config: { views: [ids] }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const V = {
    hill: { name: { en: 'from a hill', hi: 'पहाड़ी से' }, see: { en: 'Houses, trees and a road that stops at the next hill.', hi: 'घर, पेड़ और अगली पहाड़ी पर रुकती सड़क।' } },
    plane: { name: { en: 'from a plane', hi: 'हवाई जहाज़ से' }, see: { en: 'Fields like a quilt, roads like lines, no people at all.', hi: 'रज़ाई जैसे खेत, लकीरों जैसी सड़कें, कोई आदमी नहीं।' } },
    space: { name: { en: 'from space', hi: 'अंतरिक्ष से' }, see: { en: 'The curve of the Earth, whole oceans, and no borders anywhere.', hi: 'पृथ्वी का घुमाव, पूरे महासागर, और कहीं कोई सरहद नहीं।' } },
  };
  const ALL = ['hill', 'plane', 'space'];

  NCA_T.register({
    id: 'ch10space',
    meta: {
      colour: '#1B2440', tier: 'mid',
      name: { en: 'How high can you go?', hi: 'तुम कितना ऊँचा जा सकते हो?' },
      about: { en: 'Climb from a hill to a plane to space and watch what appears and what disappears from the view.',
               hi: 'पहाड़ी से हवाई जहाज़ और फिर अंतरिक्ष तक जाओ और देखो नज़ारे में क्या आता और क्या छिपता है।' },
      subjects: 'evs 4-6 (earth, space, maps)',
      config: '{ views: [ids] }',
      targets: ['view:*', 'reset'],
      events: ['seen:*', 'all-seen', 'reset'],
      notes: 'The three views are drawn from the same place at three heights, so the difference is what the height does, not three unrelated pictures. Borders never appear in any view, which is the point of the last one.',
    },
    css: `
.sp-hit { cursor: pointer; }
.sp-hit:focus-visible .sp-ring { stroke: #02CFF9; stroke-width: 3.4; }
`,
    validate(config) {
      const e = [];
      const c = config || {};
      if (c.views !== undefined) {
        if (!Array.isArray(c.views) || c.views.length < 2) e.push('views must list at least two heights');
        else c.views.forEach((id) => { if (!V[id]) e.push('view ' + id + ' is not one of the heights'); });
      }
      return e;
    },
    keys(config) {
      const list = (config && Array.isArray(config.views) && config.views.length) ? config.views : ALL;
      return { targets: list.map((id) => 'view:' + id).concat(['reset']),
               events: list.map((id) => 'seen:' + id).concat(['all-seen', 'reset']) };
    },
    demo: { views: ALL.slice() },

    mount(root, config, api) {
      const list = (config && Array.isArray(config.views) && config.views.length) ? config.views.slice() : ALL.slice();
      const seen = {};
      let now = list[0];

      function view() {
        let s = '';
        if (now === 'hill') {
          s += '<rect x="14" y="34" width="342" height="212" rx="8" fill="#DDF1FB"/>';
          s += '<path d="M14 200 q40 -34 80 -12 q30 16 60 4 q40 -18 70 6 q30 18 52 2 v46 h-262 z" fill="#9DBA7C"/>';
          s += '<rect x="70" y="176" width="26" height="20" fill="#EFE2CB" stroke="#8A6B3A" stroke-width="1.4"/>';
          s += '<path d="M68 176 l15 -12 l15 12 z" fill="#B9846A" stroke="#8A6B3A" stroke-width="1.2"/>';
          s += '<rect x="150" y="168" width="30" height="24" fill="#EFE2CB" stroke="#8A6B3A" stroke-width="1.4"/>';
          s += '<path d="M148 168 l17 -13 l17 13 z" fill="#B9846A" stroke="#8A6B3A" stroke-width="1.2"/>';
          s += '<rect x="237" y="186" width="6" height="12" fill="#8A6B3A"/>';
          s += '<circle cx="240" cy="176" r="12" fill="#7FB05E" stroke="#3B6B2C" stroke-width="1.4"/>';
          s += '<path d="M20 232 q60 -10 120 2 q60 12 120 -4 q40 -8 80 4" fill="none" stroke="#8A8070" stroke-width="3"/>';
          s += '<path d="M292 246 q12 -30 31 -30 q19 0 31 30 z" fill="#7FA86A" stroke="#5C7A3A" stroke-width="1.2"/>';
          s += '<circle cx="330" cy="90" r="16" fill="#FFD23F" stroke="#E0A800" stroke-width="2"/>';
        } else if (now === 'plane') {
          s += '<rect x="14" y="34" width="342" height="212" rx="8" fill="#DCEBF3"/>';
          for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) {
            s += '<rect x="' + (22 + k * 112) + '" y="' + (42 + i * 50) + '" width="104" height="42" fill="' + ((i + k) % 2 ? '#CFE3B4' : '#E8D48A') + '" stroke="#A08A5E" stroke-width="1"/>';
          }
          s += '<path d="M14 128 h342" stroke="#9AA5B1" stroke-width="4"/>';
          s += '<path d="M180 34 v212" stroke="#9AA5B1" stroke-width="4"/>';
        } else {
          s += '<rect x="14" y="34" width="342" height="212" rx="8" fill="#0B1220"/>';
          s += '<circle cx="185" cy="140" r="96" fill="#2E6EA6" stroke="#8FB6D6" stroke-width="2"/>';
          s += '<path d="M120 88 q34 -22 62 -4 q18 12 -6 26 q-30 14 -52 -4 q-14 -10 -4 -18 z" fill="#3F8F5B"/>';
          s += '<path d="M196 116 q40 -10 62 12 q10 26 -14 34 q-34 8 -46 -14 q-8 -22 -2 -32 z" fill="#3F8F5B"/>';
          s += '<path d="M112 130 q26 -8 40 10 q6 26 -16 30 q-26 2 -30 -18 q-2 -16 6 -22 z" fill="#CFE3B4"/>';
          s += '<path d="M118 112 q18 -6 26 5 M210 160 q16 -6 24 5" fill="none" stroke="#FFFDF9" stroke-width="6" stroke-linecap="round" opacity=".8"/>';
        }
        return s;
      }

      function scene() {
        let s = '<rect width="' + W + '" height="' + H + '" fill="' + (now === 'space' ? '#131A2A' : '#F2F7FB') + '"/>';
        s += '<text x="14" y="24" font-size="11" font-weight="800" fill="' + (now === 'space' ? '#E8EEFB' : '#0B3E62') + '">' + esc(api.t({ en: 'the same place, three heights', hi: 'एक ही जगह, तीन ऊँचाइयाँ' })) + '</text>';
        s += view();
        list.forEach((id, i) => {
          const x = 14 + i * 118, on = now === id;
          s += '<g class="sp-hit" data-key="view:' + id + '" role="button" tabindex="0" aria-label="' + esc(api.t(V[id].name)) + '">';
          s += '<rect class="sp-ring" x="' + x + '" y="256" width="112" height="32" rx="6" fill="' + (on ? '#FFD23F' : (now === 'space' ? '#243049' : '#FFFDF9')) + '" stroke="' + (on ? '#C99A00' : '#9CBFDC') + '" stroke-width="1.8"/>';
          s += '<text x="' + (x + 56) + '" y="276" text-anchor="middle" font-size="10.5" font-weight="800" fill="' + (on ? '#3B2410' : (now === 'space' ? '#E8EEFB' : '#0B3E62')) + '">' + esc(api.t(V[id].name)) + '</text>';
          s += '</g>';
        });
        s += '<rect x="14" y="298" width="342" height="72" rx="6" fill="#FFFDF9" stroke="#9CBFDC" stroke-width="1.6"/>';
        s += '<text x="24" y="318" font-size="10.5" font-weight="800" fill="#0B3E62">' + esc(api.t(V[now].name)) + '</text>';
        s += '<text x="24" y="336" font-size="9.5" fill="#2F5C56">' + esc(api.t(V[now].see)) + '</text>';
        s += '<text x="24" y="356" font-size="9.5" fill="#2F5C56">' + esc(api.t({ en: 'seen: ' + Object.keys(seen).length + ' of ' + list.length, hi: 'देखे: ' + list.length + ' में से ' + Object.keys(seen).length })) + '</text>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'One view drawn three ways: a hill with houses and a road, fields from a plane, and the curved Earth from space',
            hi: 'एक ही नज़ारा तीन तरह: घरों और सड़क वाली पहाड़ी, हवाई जहाज़ से खेत, और अंतरिक्ष से घूमती पृथ्वी' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (!api.allowed(k)) { api.nudge(k); return; }
        if (k === 'reset') { now = list[0]; Object.keys(seen).forEach((x) => delete seen[x]); draw(); api.emit('reset'); return; }
        const id = k.slice(5);
        if (!V[id]) return;
        now = id; seen[id] = true; draw();
        api.record(api.t({ en: 'View: ' + V[id].name.en + '. ' + V[id].see.en, hi: 'नज़ारा: ' + V[id].name.hi + '। ' + V[id].see.hi }));
        api.emit('seen:' + id);
        if (list.every((x) => seen[x])) api.emit('all-seen');
      });
      root.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { const g = e.target.closest('[data-key]'); if (g) { e.preventDefault(); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); } } });
      return { destroy() {} };
    },
  });
})();
