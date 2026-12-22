// NetCyberAI Labs: the living root bridge. A fig tree grows on the bank of a gorge. Its aerial roots hang over the water.
// Tap to let the years pass: the roots are trained across on bamboo, reach the far bank, and thicken into a bridge people
// can walk over. Tap once more to send a walker across. One control, because the point is the time it takes, not a choice.
// Config: { stage: number }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const TOP = 150, FLOOR = 300, GAPL = 120, GAPR = 250;

  NCA_T.register({
    id: 'rootbridge',
    meta: {
      colour: '#166534',
      tier: 'mid',
      name: { en: 'The bridge that grows', hi: 'पुल जो बढ़ता है' },
      about: { en: 'In the Khasi and Jaintia hills people train the roots of a fig tree across a stream. Tap to let the years pass and watch the roots reach the far bank and thicken into a bridge you can walk on.',
               hi: 'खासी और जयंतिया पहाड़ियों में लोग अंजीर के पेड़ की जड़ें नदी के पार तक साधते हैं। दबाओ और साल बीतने दो: जड़ें दूसरे किनारे तक पहुँचती हैं और मोटी होकर चलने लायक पुल बन जाती हैं।' },
      subjects: 'evs 4-6 (plants, north east India), science 6-8 (roots, growth)',
      config: '{ stage: 0-3 }',
      targets: ['grow', 'reset'],
      events: ['grown:10', 'grown:30', 'grown:50', 'crossed', 'reset'],
      notes: 'The years are printed on the control and on the card, so the long wait is never hidden: the bridge is only finished at fifty years. The root thickness is driven by the stage, so the picture can never show a finished bridge at ten years.',
    },
    css: `
.rb-hit { cursor: pointer; }
.rb-hit:focus-visible .rb-ring { stroke: #02CFF9; stroke-width: 3.2; }
@keyframes rbWalk { 0% { transform: translateX(0) } 100% { transform: translateX(128px) } }
.rb-walk { animation: rbWalk 3.4s ease-in-out forwards; }
@keyframes rbReach { 0% { opacity: 0 } 100% { opacity: 1 } }
.rb-reach { animation: rbReach .7s ease-out both; }
@media (prefers-reduced-motion: reduce) { .rb-walk { animation: none; transform: translateX(128px); } .rb-reach { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.stage !== undefined) {
        if (typeof c.stage !== 'number' || c.stage < 0 || c.stage > 3) e.push('stage must be 0, 1, 2 or 3: the years the bridge has had');
      }
      return e;
    },

    keys() {
      return { targets: ['grow', 'reset'], events: ['grown:10', 'grown:30', 'grown:50', 'crossed', 'reset'] };
    },

    demo: { stage: 0 },

    mount(root, config, api) {
      let stage = (config && typeof config.stage === 'number') ? config.stage : 0;
      let walking = false;
      const YEARS = [0, 10, 30, 50];

      function roots() {
        // every root is one curve from the trunk across the gap; how far it reaches and how thick it is come from the stage
        const reach = [0, 70, GAPR - 70, GAPR - 66][stage];
        const th = [0, 1.3, 2.4, 4.6][stage];
        let s = '';
        for (let i = 0; i < 6; i += 1) {
          const y0 = TOP + 2 + i * 5;
          const y1 = TOP + 10 + i * 7;
          const x1 = 70 + reach;
          s += '<path d="M70 ' + y0 + ' Q' + (70 + reach * 0.55) + ' ' + (y0 + 26) + ' ' + x1 + ' ' + y1 + '" fill="none" stroke="#6B4E2E" stroke-width="' + th + '" stroke-linecap="round"/>';
          if (stage >= 2) s += '<path d="M' + x1 + ' ' + y1 + ' q6 6 0 12" fill="none" stroke="#6B4E2E" stroke-width="' + (th * 0.7) + '" stroke-linecap="round"/>';
        }
        return s;
      }

      function scene() {
        let s = '<defs><linearGradient id="rbSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EAF6FB"/><stop offset="1" stop-color="#D7EDF5"/></linearGradient></defs>';
        s += '<rect width="' + W + '" height="' + H + '" fill="url(#rbSky)"/>';
        s += '<text x="14" y="22" font-size="10.5" font-weight="800" fill="#0B4F49">' + esc(api.t({ en: 'a gorge in the north east', hi: 'पूर्वोत्तर की एक घाटी' })) + '</text>';
        // the stream at the bottom of the gorge
        s += '<rect x="' + GAPL + '" y="284" width="' + (GAPR - GAPL) + '" height="16" fill="#8FC4DA"/>';
        s += '<path d="M' + GAPL + ' 292 q16 -4 32 0 q16 4 32 0 q16 -4 32 0 q16 4 32 0" fill="none" stroke="#6FB2CC" stroke-width="2"/>';
        // the two banks
        s += '<path d="M0 300 L0 ' + TOP + ' L' + GAPL + ' ' + TOP + ' L' + GAPL + ' 300 Z" fill="#C9A97A" stroke="#8A6B3A" stroke-width="2"/>';
        s += '<path d="M' + W + ' 300 L' + W + ' ' + TOP + ' L' + GAPR + ' ' + TOP + ' L' + GAPR + ' 300 Z" fill="#C9A97A" stroke="#8A6B3A" stroke-width="2"/>';
        s += '<path d="M0 ' + TOP + ' L' + GAPL + ' ' + TOP + ' L' + GAPL + ' ' + (TOP + 9) + ' L0 ' + (TOP + 9) + ' Z" fill="#9BC47A" stroke="#6F8A5A" stroke-width="1.5"/>';
        s += '<path d="M' + W + ' ' + TOP + ' L' + GAPR + ' ' + TOP + ' L' + GAPR + ' ' + (TOP + 9) + ' L' + W + ' ' + (TOP + 9) + ' Z" fill="#9BC47A" stroke="#6F8A5A" stroke-width="1.5"/>';
        // the fig tree on the left bank
        s += '<path d="M70 ' + (TOP + 6) + ' v-38" stroke="#7A5A36" stroke-width="8" stroke-linecap="round"/>';
        [[-18, -4, 14, 9], [18, -6, 14, 9], [-6, -18, 16, 10], [8, -18, 16, 10], [0, -6, 15, 9]].forEach((l) => {
          s += '<ellipse cx="' + (70 + l[0]) + '" cy="' + (112 + l[1]) + '" rx="' + l[2] + '" ry="' + l[3] + '" fill="#4E8C5A" stroke="#2F6B3C" stroke-width="1.5"/>';
        });
        // the bamboo the young roots are trained on
        if (stage === 1) {
          s += '<path d="M' + (GAPL - 4) + ' 176 L' + (GAPR + 4) + ' 172" stroke="#B8A24A" stroke-width="4" stroke-linecap="round"/>';
          s += '<path d="M' + (GAPL - 4) + ' 190 L' + (GAPR + 4) + ' 186" stroke="#B8A24A" stroke-width="3.4" stroke-linecap="round"/>';
          s += '<path d="M' + (GAPR - 40) + ' 176 v14 M' + (GAPL + 40) + ' 178 v14" stroke="#B8A24A" stroke-width="2.6"/>';
        }
        s += '<g class="rb-reach">' + roots() + '</g>';
        // a packed earth path on the finished bridge
        if (stage >= 3) {
          s += '<path d="M84 ' + (TOP + 4) + ' Q170 ' + (TOP - 6) + ' 250 ' + (TOP + 8) + '" fill="none" stroke="#A9885A" stroke-width="7" stroke-linecap="round" opacity=".85"/>';
          s += '<path d="M84 ' + (TOP + 4) + ' Q170 ' + (TOP - 6) + ' 250 ' + (TOP + 8) + '" fill="none" stroke="#8A6B3A" stroke-width="1.2" stroke-dasharray="4 6"/>';
        }
        // the walker
        if (walking || stage >= 3) {
          const wx = walking ? 100 : 228;
          s += '<g transform="translate(' + wx + ',' + (TOP - 30) + ')"><g class="' + (walking ? 'rb-walk' : '') + '">';
          s += '<circle cx="0" cy="0" r="5.5" fill="#0F766E"/><path d="M0 6 v12 M0 10 l-6 6 M0 10 l6 6 M0 18 l-4 8 M0 18 l4 8" stroke="#0F766E" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
          s += '</g></g>';
        }
        // the year label
        s += '<rect x="250" y="30" width="106" height="26" rx="5" fill="#FFFFFF" stroke="#9CC7BF" stroke-width="1.6"/>';
        s += '<text x="303" y="47" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0B4F49">' + esc(api.t({ en: 'year ' + YEARS[stage], hi: 'साल ' + YEARS[stage] })) + '</text>';
        // the one control
        const label = stage < 3 ? api.t({ en: 'let it grow', hi: 'बढ़ने दो' }) : api.t({ en: 'walk across', hi: 'पार चलो' });
        s += '<g class="rb-hit" data-key="grow" role="button" tabindex="0" aria-label="' + esc(label) + '">';
        s += '<rect class="rb-ring" x="126" y="60" width="118" height="30" rx="7" fill="' + (stage < 3 ? '#D7EDE8' : '#BFE8CE') + '" stroke="#0F766E" stroke-width="2"/>';
        s += '<text x="185" y="80" text-anchor="middle" font-size="11" font-weight="800" fill="#0B4F49">' + esc(label) + '</text></g>';
        // the card
        s += '<rect x="10" y="308" width="350" height="66" rx="8" fill="#FFFFFF" stroke="#9CC7BF" stroke-width="1.6"/>';
        const L = [
          [{ en: 'A fig tree grows on the bank of a stream.', hi: 'नदी के किनारे अंजीर का पेड़ उगता है।' },
           { en: 'Its roots hang in the air above the water.', hi: 'उसकी जड़ें पानी के ऊपर हवा में लटकती हैं।' }],
          [{ en: 'Ten years: the young roots are tied to bamboo.', hi: 'दस साल: नई जड़ें बाँस से बाँधी जाती हैं।' },
           { en: 'The bamboo carries them across the stream.', hi: 'बाँस उन्हें नदी के पार ले जाता है।' }],
          [{ en: 'Thirty years: the roots reach the far bank.', hi: 'तीस साल: जड़ें दूसरे किनारे तक पहुँचती हैं।' },
           { en: 'They thicken and grip the soil on both sides.', hi: 'वे मोटी होकर दोनों तरफ़ की मिट्टी पकड़ लेती हैं।' }],
          [{ en: 'Fifty years: the roots are a bridge.', hi: 'पचास साल: जड़ें पुल बन जाती हैं।' },
           { en: 'It is alive, so it keeps growing stronger.', hi: 'वह जीवित है, इसलिए और मज़बूत होता रहता है।' }],
        ][stage];
        let l1 = api.t(L[0]), l2 = api.t(L[1]);
        if (walking) { l1 = api.t({ en: 'People walk across on living roots.', hi: 'लोग जीवित जड़ों पर चलकर पार जाते हैं।' }); l2 = api.t({ en: 'The Khasi and Jaintia hills of Meghalaya have many such bridges.', hi: 'मेघालय की खासी और जयंतिया पहाड़ियों में ऐसे कई पुल हैं।' }); }
        s += '<text x="22" y="330" font-size="10" font-weight="700" fill="#0B4F49">' + esc(l1) + '</text>';
        s += '<text x="22" y="346" font-size="9.5" fill="#2F5C56">' + esc(l2) + '</text>';
        s += '<g data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect x="296" y="350" width="58" height="18" rx="4" fill="#D7EDE8" stroke="#0F766E" stroke-width="1.4"/>';
        s += '<text x="325" y="363" text-anchor="middle" font-size="9" font-weight="800" fill="#0B4F49">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A gorge with a stream at the bottom, a fig tree on the left bank, and its roots growing across to the right bank',
            hi: 'घाटी जिसके तले में नदी है, बाएँ किनारे पर अंजीर का पेड़, और उसकी जड़ें दाएँ किनारे तक बढ़ती हुई' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { stage = 0; walking = false; draw(); api.emit('reset'); return; }
        if (k !== 'grow') return;
        if (stage < 3) {
          stage += 1; walking = false; draw();
          api.emit('grown:' + YEARS[stage]);
          api.record(api.t({ en: 'Year ' + YEARS[stage] + '. The roots have grown further across the stream.', hi: 'साल ' + YEARS[stage] + '। जड़ें नदी के पार और बढ़ गई हैं।' }));
          return;
        }
        if (!walking) {
          walking = true; draw();
          api.emit('crossed');
          api.record(api.t({ en: 'A bridge of living roots carries people across, and it grows stronger every year.', hi: 'जीवित जड़ों का पुल लोगों को पार ले जाता है, और हर साल मज़बूत होता जाता है।' }));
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
