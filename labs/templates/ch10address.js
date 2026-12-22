// NetCyberAI Labs: an address, from the house out to the country. Five nested boxes; the child taps them from the
// smallest place to the biggest and each tap names the step. The nesting is the lesson, so the boxes are drawn inside
// one another rather than listed.
// Config: { levels: [ids] }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const L = {
    home: { name: { en: 'my house', hi: 'मेरा घर' }, box: [150, 128, 70, 58], colour: '#FBE6C8', edge: '#C9A06A' },
    street: { name: { en: 'my street', hi: 'मेरी गली' }, box: [122, 104, 126, 106], colour: '#EFE2CB', edge: '#C9A06A' },
    city: { name: { en: 'my city', hi: 'मेरा शहर' }, box: [92, 80, 186, 154], colour: '#DDEAC4', edge: '#7FA05A' },
    state: { name: { en: 'my state', hi: 'मेरा राज्य' }, box: [58, 56, 254, 202], colour: '#E4EFF8', edge: '#5C7A93' },
    country: { name: { en: 'my country', hi: 'मेरा देश' }, box: [24, 32, 322, 250], colour: '#FDF3D8', edge: '#C99A00' },
  };
  const ALL = ['home', 'street', 'city', 'state', 'country'];

  NCA_T.register({
    id: 'ch10address',
    meta: {
      colour: '#0F766E', tier: 'early',
      name: { en: 'From my home to my country', hi: 'मेरे घर से मेरे देश तक' },
      about: { en: 'Tap the places in order, from the smallest to the biggest, and see how each one sits inside the next.',
               hi: 'जगहों को छोटे से बड़े क्रम में दबाओ और देखो कि हर एक अगले के अंदर कैसे बैठती है।' },
      subjects: 'evs 4-6 (my surroundings, maps)',
      config: '{ levels: [ids] }',
      targets: ['level:*', 'reset'],
      events: ['said:*', 'all-said', 'reset'],
      notes: 'The five places are nested boxes, so size is shown before it is read. The order is fixed in the template: house, street, city, state, country.',
    },
    css: `
.ad-hit { cursor: pointer; }
.ad-hit:focus-visible .ad-ring { stroke: #02CFF9; stroke-width: 3.4; }
`,
    validate(config) {
      const e = [];
      const c = config || {};
      if (c.levels !== undefined) {
        if (!Array.isArray(c.levels) || c.levels.length < 2) e.push('levels must list at least two places');
        else c.levels.forEach((id) => { if (!L[id]) e.push('level ' + id + ' is not in the address'); });
      }
      return e;
    },
    keys(config) {
      const list = (config && Array.isArray(config.levels) && config.levels.length) ? config.levels : ALL;
      return { targets: list.map((id) => 'level:' + id).concat(['reset']),
               events: list.map((id) => 'said:' + id).concat(['all-said', 'reset']) };
    },
    demo: { levels: ALL.slice() },

    mount(root, config, api) {
      const list = (config && Array.isArray(config.levels) && config.levels.length) ? config.levels.slice() : ALL.slice();
      const said = {};
      let last = null;

      function scene() {
        const n = Object.keys(said).length;
        let s = '<rect width="' + W + '" height="' + H + '" fill="#FBF6EA"/>';
        s += '<text x="14" y="24" font-size="11" font-weight="800" fill="#3B2410">' + esc(api.t({ en: 'where I live, smallest to biggest', hi: 'मैं कहाँ रहता हूँ, छोटे से बड़े तक' })) + '</text>';
        list.slice().reverse().forEach((id) => {
          const p = L[id], b = p.box, on = !!said[id];
          s += '<g class="ad-hit" data-key="level:' + id + '" role="button" tabindex="0" aria-label="' + esc(api.t(p.name)) + '">';
          s += '<rect class="ad-ring" x="' + b[0] + '" y="' + b[1] + '" width="' + b[2] + '" height="' + b[3] + '" rx="8" fill="' + p.colour + '" stroke="' + (on ? '#0F766E' : p.edge) + '" stroke-width="' + (on ? 3 : 1.8) + '"/>';
          s += '</g>';
        });
        list.forEach((id) => {
          const p = L[id], b = p.box;
          const ty = b[1] + 14;
          s += '<text x="' + (b[0] + 8) + '" y="' + ty + '" font-size="10" font-weight="800" fill="#3B2410">' + esc(api.t(p.name)) + '</text>';
        });
        // the house itself
        s += '<path d="M172 156 l13 -12 l13 12 v20 h-26 z" fill="#FFFDF9" stroke="#8A6B3A" stroke-width="1.8"/>';
        s += '<rect x="181" y="164" width="8" height="12" fill="#C9A06A"/>';
        s += '<rect x="14" y="300" width="342" height="70" rx="6" fill="#FFFDF9" stroke="#C9A06A" stroke-width="1.6"/>';
        s += '<text x="24" y="320" font-size="10.5" font-weight="800" fill="#3B2410">' + esc(api.t({ en: 'named: ' + n + ' of ' + list.length, hi: 'नाम लिए: ' + list.length + ' में से ' + n })) + '</text>';
        s += '<text x="24" y="338" font-size="9.5" fill="#5A4A2E">' + esc(last
          ? api.t({ en: 'Last: ' + L[last].name.en + '.', hi: 'अभी: ' + L[last].name.hi + '।' })
          : api.t({ en: 'Start with the smallest place: the house.', hi: 'सबसे छोटी जगह से शुरू करो: घर।' })) + '</text>';
        s += '<text x="24" y="356" font-size="9.5" fill="#5A4A2E">' + esc(api.t({ en: 'Each place holds the one before it.', hi: 'हर जगह अपने से पहले वाली को घेरे रहती है।' })) + '</text>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'Five boxes one inside another: my country, my state, my city, my street, and a small house in the middle',
            hi: 'एक-दूसरे के अंदर पाँच खाने: मेरा देश, मेरा राज्य, मेरा शहर, मेरी गली, और बीच में एक छोटा घर' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (!api.allowed(k)) { api.nudge(k); return; }
        if (k === 'reset') { Object.keys(said).forEach((x) => delete said[x]); last = null; draw(); api.emit('reset'); return; }
        const id = k.slice(6);
        if (!L[id]) return;
        said[id] = true; last = id; draw();
        api.record(api.t({ en: 'Named ' + L[id].name.en + '.', hi: L[id].name.hi + ' का नाम लिया।' }));
        api.emit('said:' + id);
        if (list.every((x) => said[x])) api.emit('all-said');
      });
      root.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { const g = e.target.closest('[data-key]'); if (g) { e.preventDefault(); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); } } });
      return { destroy() {} };
    },
  });
})();
