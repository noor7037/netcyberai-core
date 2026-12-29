// NetCyberAI Labs: reading a rupee note with a lens. A note lies on the table and a round lens waits beside it. Tap
// anywhere on the note and the lens slides there and magnifies that patch. Five spots carry a name: the portrait, the
// emblem, the number in the corner, the panel of languages on the back, and the security thread. Find all five and
// the note is read.
// Config: { spots: [five names] }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const NOTE = { x: 35, y: 32, w: 300, h: 108 };   // the front; the back sits below it
  const BACK = { x: 35, y: 148, w: 130, h: 58 };
  const SPOT = {
    portrait: { x: 185, y: 86, r: 27, name: { en: 'the portrait', hi: 'तस्वीर' } },
    emblem: { x: 298, y: 74, r: 20, name: { en: 'the emblem', hi: 'राजचिह्न' } },
    numeral: { x: 296, y: 118, r: 22, name: { en: 'the number', hi: 'अंक' } },
    panel: { x: 100, y: 177, r: 26, name: { en: 'the panel of languages', hi: 'भाषाओं की पट्टी' } },
    thread: { x: 236, y: 86, r: 20, name: { en: 'the security thread', hi: 'सुरक्षा धागा' } },
  };
  const ALL = ['portrait', 'emblem', 'numeral', 'panel', 'thread'];
  const FACT = {
    portrait: { en: 'Mahatma Gandhi is in the middle of the front of every note.', hi: 'हर नोट के सामने वाले हिस्से के बीच में महात्मा गांधी की तस्वीर होती है।' },
    emblem: { en: 'The emblem of India, the Lion Capital, is printed on the right of the front.', hi: 'सामने दाईं ओर भारत का राजचिह्न छपा है: सिंह-मुद्रा।' },
    numeral: { en: 'The value is written as a number in the corner, so you can read it at a glance.', hi: 'कोने में अंकों में मूल्य लिखा है, जिससे वह तुरंत पढ़ा जा सके।' },
    panel: { en: 'The panel on the back carries the value in many Indian languages.', hi: 'पीछे की पट्टी पर मूल्य कई भारतीय भाषाओं में लिखा है।' },
    thread: { en: 'The thread is inside the paper, not printed on it. Hold a real note to the light and it shows.', hi: 'धागा कागज़ के अंदर है, छपा नहीं। असली नोट को रोशनी में देखो।' },
  };

  NCA_T.register({
    id: 'notelens',
    meta: {
      colour: '#7C3AED',
      tier: 'mid',
      name: { en: 'Reading a rupee note', hi: 'नोट को पढ़ो' },
      about: { en: 'Slide the lens over a rupee note and find what it carries: the portrait, the emblem, the number, the panel of languages and the security thread.',
               hi: 'नोट पर लेंस घुमाओ और देखो उस पर क्या-क्या है: तस्वीर, राजचिह्न, अंक, भाषाओं की पट्टी और सुरक्षा धागा।' },
      subjects: 'evs 4-6 (our money, national symbols), maths 4-5 (denominations)',
      config: '{ spots: [five names] }',
      targets: ['note', 'spot:portrait', 'spot:emblem', 'spot:numeral', 'spot:panel', 'spot:thread', 'reset'],
      events: ['found:portrait', 'found:emblem', 'found:numeral', 'found:panel', 'found:thread', 'empty', 'all-found', 'reset'],
      notes: 'The five spots are the five things a note carries that a child is asked to recognise. The lens magnifies by redrawing the note inside a clipped circle at 2.4x, so what it shows is the same drawing, only bigger. Every tap that is not on a named spot still moves the lens, so the lens is never dead.',
    },
    css: `
.nt-lens { transition: transform .45s cubic-bezier(.2,.8,.2,1); }
@media (prefers-reduced-motion: reduce) { .nt-lens { transition: none; } }
.nt-row { cursor: pointer; }
.nt-note { cursor: pointer; }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.spots !== undefined) {
        if (!Array.isArray(c.spots) || c.spots.length !== 5) {
          e.push('spots must list exactly the five named places on the note');
        } else {
          const seen = {};
          c.spots.forEach((k) => {
            if (ALL.indexOf(k) < 0) e.push('unknown spot "' + k + '": use portrait, emblem, numeral, panel, thread');
            if (seen[k]) e.push('"' + k + '" is listed twice');
            seen[k] = 1;
          });
        }
      }
      return e;
    },

    keys() {
      return {
        targets: ['note'].concat(ALL.map((k) => 'spot:' + k), ['reset']),
        events: ALL.map((k) => 'found:' + k).concat(['empty', 'all-found', 'reset']),
      };
    },

    demo: { spots: ['portrait', 'emblem', 'numeral', 'panel', 'thread'] },

    mount(root, config, api) {
      const spots = (config && Array.isArray(config.spots) && config.spots.length === 5) ? config.spots : ALL.slice();
      const found = {};
      let lens = { x: 320, y: 268 };
      const nm = (k) => api.t(SPOT[k].name);

      function noteBody() {
        let s = '<rect x="' + NOTE.x + '" y="' + NOTE.y + '" width="' + NOTE.w + '" height="' + NOTE.h + '" rx="9" fill="#E4DCF0" stroke="#6B5B8A" stroke-width="2"/>';
        s += '<rect x="' + (NOTE.x + 6) + '" y="' + (NOTE.y + 6) + '" width="' + (NOTE.w - 12) + '" height="' + (NOTE.h - 12) + '" rx="6" fill="none" stroke="#A99BC4" stroke-width="1.2"/>';
        // the portrait in its oval frame, in the middle of the front
        s += '<g transform="translate(103,-42)">';
        s += '<ellipse cx="82" cy="128" rx="27" ry="34" fill="#F3EEF9" stroke="#6B5B8A" stroke-width="1.6"/>';
        // the head: bald crown, two ears, round spectacles on the nose, and the shawl across the shoulders
        s += '<path d="M70 120 q0 -14 12 -14 q12 0 12 14 v8 q0 12 -12 12 q-12 0 -12 -12 z" fill="#E0D3F0" stroke="#6B5B8A" stroke-width="1.4"/>';
        s += '<circle cx="69" cy="118" r="2.6" fill="#E0D3F0" stroke="#6B5B8A" stroke-width="1.1"/>';
        s += '<circle cx="95" cy="118" r="2.6" fill="#E0D3F0" stroke="#6B5B8A" stroke-width="1.1"/>';
        s += '<circle cx="76.5" cy="116" r="4.2" fill="#FFFFFF" stroke="#4B3A6B" stroke-width="1.4"/>';
        s += '<circle cx="87.5" cy="116" r="4.2" fill="#FFFFFF" stroke="#4B3A6B" stroke-width="1.4"/>';
        s += '<path d="M80.7 116 h2.6" stroke="#4B3A6B" stroke-width="1.2"/>';
        s += '<path d="M82 120 v3 M79.6 125 q2.4 2 4.8 0" fill="none" stroke="#6B5B8A" stroke-width="1.1"/>';
        s += '<path d="M64 150 q18 -14 36 0 q-18 8 -36 0 z" fill="#CDBFE4" stroke="#6B5B8A" stroke-width="1.3"/>';
        s += '<path d="M72 140 q10 6 20 0" fill="none" stroke="#8B7BAE" stroke-width="1.1"/>';
        s += '</g>';
        // the emblem on the right: a small pillar with three heads and a base
        s += '<g transform="translate(168,-26)">';
        s += '<rect x="119" y="100" width="22" height="7" rx="1.6" fill="#CDBFE4" stroke="#6B5B8A" stroke-width="1.2"/>';
        s += '<circle cx="130" cy="103.5" r="1.7" fill="none" stroke="#6B5B8A" stroke-width="0.9"/>';
        [-6.5, 0, 6.5].forEach((dx, i) => {
          const cy = i === 1 ? 90 : 92;
          s += '<path d="M' + (130 + dx - 4) + ' ' + (cy + 5) + ' q0 -6 4 -6 q4 0 4 6 z" fill="#CDBFE4" stroke="#6B5B8A" stroke-width="1"/>';
          s += '<circle cx="' + (130 + dx) + '" cy="' + (cy + 3) + '" r="1" fill="#6B5B8A"/>';
        });
        s += '<path d="M119 110 h22" stroke="#6B5B8A" stroke-width="1.4"/></g>';
        // the number in two corners
        s += '<text x="64" y="58" text-anchor="middle" font-size="17" font-weight="800" fill="#4B3A6B">100</text>';
        s += '<text x="296" y="128" text-anchor="middle" font-size="26" font-weight="800" fill="#4B3A6B">100</text>';
        s += '<text x="98" y="76" text-anchor="middle" font-size="9" font-weight="700" fill="#4B3A6B">भारत</text>';
        s += '<text x="98" y="87" text-anchor="middle" font-size="8" font-weight="700" fill="#4B3A6B">INDIA</text>';
        // the back of the note, with the panel of languages in the middle
        s += '<rect x="' + BACK.x + '" y="' + BACK.y + '" width="' + BACK.w + '" height="' + BACK.h + '" rx="6" fill="#E4DCF0" stroke="#6B5B8A" stroke-width="1.8"/>';
        s += '<rect x="89" y="151" width="22" height="52" rx="2" fill="#F3EEF9" stroke="#6B5B8A" stroke-width="1.2"/>';
        for (let i = 0; i < 9; i++) s += '<path d="M92 ' + (156 + i * 5.4) + ' h16" stroke="#8B7BAE" stroke-width="1.2"/>';
        // the security thread: inside the paper, so it is dashed and faint
        s += '<path d="M236 38 v96" stroke="#9C8CBE" stroke-width="4" stroke-dasharray="3 3"/>';
        s += '<text x="98" y="126" text-anchor="middle" font-size="9" font-weight="700" fill="#4B3A6B">एक सौ रुपये</text>';
        return s;
      }

      function scene() {
        let s = '<rect width="' + W + '" height="' + H + '" fill="#F7F4FB"/>';
        s += '<text x="14" y="22" font-size="10.5" font-weight="800" fill="#4B3A6B">' + esc(api.t({ en: 'a note and a lens', hi: 'एक नोट और एक लेंस' })) + '</text>';
        s += '<g class="nt-note" data-key="note">' + noteBody() + '</g>';
        s += '<text x="174" y="181" font-size="10.5" font-weight="700" fill="#4B3A6B">' + esc(api.t({ en: 'the back of the note', hi: 'नोट का पीछे वाला हिस्सा' })) + '</text>';
        spots.forEach((k) => {
          const p = SPOT[k];
          s += '<g class="nt-row" data-key="spot:' + k + '" role="button" tabindex="0" aria-label="' + esc(nm(k)) + '">';
          s += '<rect x="' + (p.x - p.r) + '" y="' + (p.y - p.r) + '" width="' + (p.r * 2) + '" height="' + (p.r * 2) + '" fill="transparent"/>';
          if (found[k]) {
            s += '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + (p.r - 3) + '" fill="none" stroke="#2F7A46" stroke-width="2.2"/>';
            s += '<circle cx="' + (p.x + p.r - 6) + '" cy="' + (p.y - p.r + 6) + '" r="7" fill="#2F7A46"/>';
            s += '<path d="M' + (p.x + p.r - 9) + ' ' + (p.y - p.r + 6) + ' l2 3 l4 -5" fill="none" stroke="#FFFFFF" stroke-width="1.6"/>';
          }
          s += '</g>';
        });
        // the lens: the same note redrawn at 2.4x inside a clipped circle
        s += '<defs><clipPath id="ntClip"><circle cx="' + lens.x + '" cy="' + lens.y + '" r="40"/></clipPath></defs>';
        s += '<g clip-path="url(#ntClip)"><rect x="' + (lens.x - 40) + '" y="' + (lens.y - 40) + '" width="80" height="80" fill="#FFFFFF"/>';
        s += '<g transform="translate(' + lens.x + ',' + lens.y + ') scale(2.6) translate(' + (-lens.x) + ',' + (-lens.y) + ')">' + noteBody() + '</g></g>';
        s += '<circle cx="' + lens.x + '" cy="' + lens.y + '" r="40" fill="none" stroke="#4B3A6B" stroke-width="3"/>';
        s += '<circle cx="' + lens.x + '" cy="' + lens.y + '" r="44" fill="none" stroke="#C9BEDD" stroke-width="1.6"/>';
        // what has been read so far
        spots.forEach((k, i) => {
          const y = 226 + i * 26;
          s += '<g class="nt-row" data-key="spot:' + k + '" role="button" tabindex="0" aria-label="' + esc(nm(k)) + '">';
          s += '<rect x="14" y="' + (y - 14) + '" width="342" height="24" rx="4" fill="' + (found[k] ? '#E7F1EA' : '#FFFFFF') + '" stroke="' + (found[k] ? '#2F7A46' : '#B9AECF') + '" stroke-width="1.4"/>';
          s += '<text x="24" y="' + (y + 3) + '" font-size="10" font-weight="700" fill="' + (found[k] ? '#1F5A33' : '#6B5B8A') + '">' + (found[k] ? '✓ ' : '· ') + esc(nm(k)) + '</text>';
          s += '</g>';
        });
        s += '<g data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect x="14" y="356" width="80" height="22" rx="4" fill="#EDE6F7" stroke="#6B5B8A" stroke-width="1.6"/>';
        s += '<text x="54" y="371" text-anchor="middle" font-size="10" font-weight="800" fill="#4B3A6B">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A rupee note with a round lens over it, and a list of five things to find',
            hi: 'एक रुपये का नोट, उस पर गोल लेंस, और पाँच चीज़ों की सूची' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { Object.keys(found).forEach((x) => delete found[x]); lens = { x: 318, y: 272 }; draw(); api.emit('reset'); return; }
        if (k === 'note') {
          // a tap on bare paper still moves the lens there, so the lens answers every touch
          const svg = root.querySelector('svg');
          const r = svg.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H;
          lens = { x: x, y: y }; draw(); api.emit('empty'); return;
        }
        if (k.indexOf('spot:') !== 0) return;
        const id = k.slice(5);
        const p = SPOT[id];
        lens = { x: p.x, y: p.y };
        if (found[id]) { draw(); api.nudge(api.t({ en: 'You have already read that one.', hi: 'यह तुम पढ़ चुके हो।' })); return; }
        found[id] = true;
        draw();
        api.emit('found:' + id);
        api.record(api.t(FACT[id]));
        if (Object.keys(found).length === 5) { api.emit('all-found'); api.celebrate(); }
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
