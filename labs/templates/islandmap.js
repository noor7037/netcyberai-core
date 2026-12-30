// NetCyberAI Labs: a boat down the island chain. The Bay of Bengal holds two island groups of India: the Andamans in
// the north and the Nicobars in the south, with the Ten Degree Channel between them. A boat waits at Sri Vijaya Puram. Barren
// Island is to its north-east; every later stop is further south. Tap the next stop and the boat sails to it, leaving a wake, and the card says what is there. The last stop is
// Indira Point on Great Nicobar, the southernmost tip of India.
// Config: { stops: [five names] }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;

  // the order the boat must keep: north-east to the volcano first, then south
  const STOP = {
    portblair: { x: 158, y: 108, r: 23, name: { en: 'Sri Vijaya Puram', hi: 'श्री विजयपुरम' },
      fact: { en: 'This town, once called Port Blair, is the capital of the islands. It sits in the Andaman group, in the Bay of Bengal.',
              hi: 'यह शहर, जिसका पुराना नाम पोर्ट ब्लेयर था, द्वीपों की राजधानी है। यह अंडमान समूह में, बंगाल की खाड़ी में है।' } },
    barren: { x: 232, y: 68, r: 17, name: { en: 'Barren Island', hi: 'बैरन द्वीप' },
      fact: { en: 'Barren Island is the only active volcano in India. Smoke still comes out of it.',
              hi: 'बैरन द्वीप भारत का एकमात्र जीवित ज्वालामुखी है। उसमें से अब भी धुआँ निकलता है।' } },
    channel: { x: 186, y: 190, r: 12, name: { en: 'Ten Degree Channel', hi: 'दस डिग्री चैनल' },
      fact: { en: 'The Ten Degree Channel is the wide water between the Andamans and the Nicobars. The boat crosses it going south.',
              hi: 'दस डिग्री चैनल अंडमान और निकोबार के बीच का चौड़ा पानी है। नाव दक्षिण जाते हुए इसे पार करती है।' } },
    greatnicobar: { x: 146, y: 238, r: 20, name: { en: 'Great Nicobar', hi: 'बड़ा निकोबार' },
      fact: { en: 'Great Nicobar is the southern island of the Nicobar group, and its tip is called Indira Point.',
              hi: 'बड़ा निकोबार निकोबार समूह का दक्षिणी द्वीप है, और उसका सिरा इंदिरा पॉइंट कहलाता है।' } },
    indirapoint: { x: 124, y: 292, r: 13, name: { en: 'Indira Point', hi: 'इंदिरा पॉइंट' },
      fact: { en: 'Indira Point is the southernmost place in India. South of it there is only open sea.',
              hi: 'इंदिरा पॉइंट भारत का सबसे दक्षिणी स्थान है। उसके दक्षिण में सिर्फ़ खुला समुद्र है।' } },
  };
  const ORDER = ['portblair', 'barren', 'channel', 'greatnicobar', 'indirapoint'];

  NCA_T.register({
    id: 'islandmap',
    meta: {
      colour: '#0E7490',
      tier: 'mid',
      name: { en: 'A boat down the islands', hi: 'द्वीपों से नीचे नाव' },
      about: { en: 'Sail from Sri Vijaya Puram to the volcano, then south to Indira Point, island by island, and see what each stop holds: the capital, a live volcano, the channel between the two groups, and the southern tip of India.',
               hi: 'श्री विजयपुरम से ज्वालामुखी तक जाओ, फिर एक-एक द्वीप करके दक्षिण में इंदिरा पॉइंट तक चलो और देखो हर पड़ाव पर क्या है: राजधानी, जीवित ज्वालामुखी, दोनों समूहों के बीच का चैनल, और भारत का दक्षिणी सिरा।' },
      subjects: 'evs 4-6 (our country, islands, landforms), social science 6-7 (map of India)',
      config: '{ stops: [five names] }',
      targets: ['stop:portblair', 'stop:barren', 'stop:channel', 'stop:greatnicobar', 'stop:indirapoint', 'reset'],
      events: ['sailed:portblair', 'sailed:barren', 'sailed:channel', 'sailed:greatnicobar', 'sailed:indirapoint', 'wrong:portblair', 'wrong:barren', 'wrong:channel', 'wrong:greatnicobar', 'wrong:indirapoint', 'all-sailed', 'reset'],
      notes: 'The order is the domain rule: the boat goes north-east from Sri Vijaya Puram to Barren Island, then turns south to the Ten Degree Channel, Great Nicobar, Indira Point. The channel is drawn as water, not land, so a child never taps a gap expecting an island.',
    },
    css: `
.im-hit { cursor: pointer; }
.im-hit:focus-visible .im-ring { stroke: #02CFF9; stroke-width: 3.4; }
.im-boat { transition: transform .8s cubic-bezier(.3,.7,.3,1); }
@media (prefers-reduced-motion: reduce) { .im-boat { transition: none; } }
@keyframes imWave { 0%,100% { opacity: .25 } 50% { opacity: .8 } }
.im-wave { animation: imWave 2.6s ease-in-out infinite; }
@keyframes imSmoke { 0% { opacity: .5; transform: translateY(0) scale(1) } 100% { opacity: 0; transform: translateY(-14px) scale(1.6) } }
.im-smoke { animation: imSmoke 2.4s ease-out infinite; }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.stops !== undefined) {
        if (!Array.isArray(c.stops) || c.stops.length !== 5) e.push('stops must list exactly the five places the boat visits');
        else {
          const seen = {};
          c.stops.forEach((k) => {
            if (ORDER.indexOf(k) < 0) e.push('unknown stop "' + k + '": use portblair, barren, channel, greatnicobar, indirapoint');
            if (seen[k]) e.push('"' + k + '" is listed twice');
            seen[k] = 1;
          });
          ORDER.forEach((k) => { if (c.stops.indexOf(k) < 0) e.push('the stop "' + k + '" is missing, so the boat can never finish the chain'); });
        }
      }
      return e;
    },

    keys() {
      return {
        targets: ORDER.map((k) => 'stop:' + k).concat(['reset']),
        events: ORDER.map((k) => 'sailed:' + k).concat(ORDER.map((k) => 'wrong:' + k), ['all-sailed', 'reset']),
      };
    },

    demo: { stops: ORDER.slice() },

    mount(root, config, api) {
      const at0 = STOP.portblair;
      let visited = {};
      let boat = { x: at0.x - 48, y: at0.y - 4 };
      const nm = (k) => api.t(STOP[k].name);

      function island(k) {
        const p = STOP[k];
        let g = '';
        if (k === 'channel') {
          // the channel is water, drawn as a band of waves, never as land
          for (let i = 0; i < 4; i++) {
            g += '<path d="M' + (p.x - 34 + i * 18) + ' ' + (p.y + (i % 2 ? 4 : 0)) + ' q6 -5 12 0 q6 5 12 0" fill="none" stroke="#8FC4DA" stroke-width="2"/>';
          }
          return g;
        }
        g += '<path d="M' + (p.x - p.r) + ' ' + p.y + ' q' + (p.r * 0.4) + ' -' + (p.r * 0.9) + ' ' + p.r + ' -' + (p.r * 0.7) + ' q' + (p.r * 0.8) + ' 0 ' + p.r + ' ' + (p.r * 0.7) + ' q-' + (p.r * 0.3) + ' ' + (p.r * 0.6) + ' -' + p.r + ' ' + (p.r * 0.5) + ' z" fill="#B9D08C" stroke="#6F8A5A" stroke-width="1.8"/>';
        g += '<path d="M' + (p.x - p.r) + ' ' + (p.y + 1) + ' q' + (p.r * 0.4) + ' -' + (p.r * 0.7) + ' ' + p.r + ' -' + (p.r * 0.5) + '" fill="none" stroke="#F3E6C8" stroke-width="2.6" opacity=".9"/>';
        if (k === 'barren') {
          g += '<path d="M' + (p.x - 11) + ' ' + (p.y + 2) + ' l11 -19 l11 19 z" fill="#8A7A6A" stroke="#5B4A3A" stroke-width="1.6"/>';
          g += '<path d="M' + (p.x - 4) + ' ' + (p.y - 8) + ' l4 -9 l4 9 z" fill="#C2653A" stroke="#5B4A3A" stroke-width="1.1"/>';
          g += '<circle class="im-smoke" cx="' + p.x + '" cy="' + (p.y - 22) + '" r="4.6" fill="#B9AFA4"/>';
          g += '<circle class="im-smoke" style="animation-delay:1.2s" cx="' + (p.x + 3) + '" cy="' + (p.y - 26) + '" r="3.4" fill="#CFC6BC"/>';
        }
        if (k === 'indirapoint') g += '<path d="M' + p.x + ' ' + p.y + ' v10" stroke="#7E8C63" stroke-width="1.6"/>';
        return g;
      }
      function scene() {
        let s = '<rect width="' + W + '" height="' + H + '" fill="#CFE8F2"/>';
        s += '<g class="im-wave" stroke="#A8D4E4" stroke-width="1.6" fill="none">';
        for (let y = 40; y < H; y += 34) s += '<path d="M0 ' + y + ' q10 -5 20 0 q10 5 20 0 q10 -5 20 0 q10 5 20 0 q10 -5 20 0 q10 5 20 0 q10 -5 20 0 q10 5 20 0 q10 -5 20 0 q10 5 20 0 q10 -5 20 0 q10 5 20 0 q10 -5 20 0 q10 5 20 0 q10 -5 20 0 q10 5 20 0 q10 -5 20 0 q10 5 20 0 q10 -5 20 0"/>';
        s += '</g>';
        s += '<text x="14" y="22" font-size="10.5" font-weight="800" fill="#0B4F49">' + esc(api.t({ en: 'the Bay of Bengal', hi: 'बंगाल की खाड़ी' })) + '</text>';
        s += '<text x="352" y="22" text-anchor="end" font-size="10.5" font-weight="800" fill="#0B4F49">' + esc(api.t({ en: 'N', hi: 'उ' })) + ' ↑</text>';
        // the mainland tip, so the child sees where the islands sit
        // the peninsula, so the child reads the shape and sees its tip pointing at the islands:
        // north edge, east coast down to the tip, west coast back up
        s += '<path d="M2 34 L96 28 L108 48 L106 70 L100 90 L88 104 L66 90 L44 72 L20 52 Z" fill="#CFE0B4" stroke="#7E8C63" stroke-width="1.8"/>';
        s += '<path d="M96 28 L108 48" stroke="#7E8C63" stroke-width="1.4"/>';
        s += '<text x="52" y="66" text-anchor="middle" font-size="11" font-weight="800" fill="#3F5C2E">' + esc(api.t({ en: 'India', hi: 'भारत' })) + '</text>';
        s += '<text x="66" y="116" text-anchor="middle" font-size="9.5" font-weight="700" fill="#4E6B3A">' + esc(api.t({ en: 'the tip', hi: 'सिरा' })) + '</text>';
        ORDER.forEach((k) => {
          const p = STOP[k];
          const on = !!visited[k];
          s += '<g class="im-hit" data-key="stop:' + k + '" role="button" tabindex="0" aria-label="' + esc(nm(k)) + '">';
          s += '<circle class="im-ring" cx="' + p.x + '" cy="' + p.y + '" r="' + (p.r + 14) + '" fill="transparent"/>';
          s += island(k);
          s += '<text x="' + (p.x + p.r + 8) + '" y="' + (p.y + 4) + '" font-size="10.5" font-weight="800" fill="' + (on ? '#2F7A46' : '#1E4E5E') + '">' + esc(nm(k)) + '</text>';
          s += '</g>';
        });
        // the boat, which sails from stop to stop
        s += '<g class="im-boat" transform="translate(' + boat.x.toFixed(1) + ',' + boat.y.toFixed(1) + ')">';
        s += '<path d="M-16 6 h32 l-6 9 h-20 z" fill="#C2703A" stroke="#7A3F14" stroke-width="1.8"/>';
        s += '<path d="M0 6 v-18 l13 18 z" fill="#FBF3DF" stroke="#7A3F14" stroke-width="1.6"/>';
        s += '<path d="M-18 16 q18 6 36 0" fill="none" stroke="#8FC4DA" stroke-width="2.2"/>';
        s += '</g>';
        s += '<rect x="10" y="316" width="350" height="58" rx="8" fill="#FFFFFF" stroke="#9CC7BF" stroke-width="1.6"/>';
        const last = Object.keys(visited).pop();
        if (last) {
          s += '<text x="22" y="336" font-size="11" font-weight="800" fill="#0B4F49">' + esc(nm(last)) + '</text>';
          const f = STOP[last].fact;
          const words = api.t(f).split(' ');
          let line = '', ly = 352;
          const lines = [];
          words.forEach((w) => {
            if ((line + ' ' + w).trim().length > 62) { lines.push(line.trim()); line = w; } else line = line + ' ' + w;
          });
          lines.push(line.trim());
          lines.slice(0, 3).forEach((l, i) => { s += '<text x="22" y="' + (350 + i * 11) + '" font-size="9.5" fill="#2F5C56">' + esc(l) + '</text>'; });
        } else {
          s += '<text x="185" y="350" text-anchor="middle" font-size="10.5" font-weight="700" fill="#7A8B85">' + esc(api.t({ en: 'tap Sri Vijaya Puram to start', hi: 'शुरू करने के लिए श्री विजयपुरम दबाओ' })) + '</text>';
        }
        s += '<g data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect x="292" y="112" width="64" height="22" rx="5" fill="#D7EDE8" stroke="#0F766E" stroke-width="1.6"/>';
        s += '<text x="324" y="127" text-anchor="middle" font-size="9.5" font-weight="800" fill="#0B4F49">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A sea chart with the Andaman and Nicobar islands running north to south, a boat and a fact card',
            hi: 'समुद्र का नक्शा जिसमें अंडमान और निकोबार द्वीप उत्तर से दक्षिण हैं, एक नाव और जानकारी का कार्ड' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') {
          visited = {}; boat = { x: at0.x - 48, y: at0.y - 4 }; draw(); api.emit('reset'); return;
        }
        if (k.indexOf('stop:') !== 0) return;
        const id = k.slice(5);
        if (visited[id]) { api.nudge(api.t({ en: 'The boat has already been there.', hi: 'नाव वहाँ जा चुकी है।' })); return; }
        const next = ORDER[Object.keys(visited).length];
        if (id !== next) {
          api.emit('wrong:' + id);
          api.nudge(api.t({ en: 'One stop at a time: first the volcano, then south. Which stop comes next?', hi: 'एक बार में एक पड़ाव: पहले ज्वालामुखी, फिर दक्षिण। अब कौन सा पड़ाव है?' }));
          return;
        }
        visited[id] = true;
        boat = { x: STOP[id].x - 48, y: STOP[id].y - 4 };
        draw();
        api.emit('sailed:' + id);
        api.record(api.t(STOP[id].fact));
        if (Object.keys(visited).length === 5) { api.emit('all-sailed'); api.celebrate(); }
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
