// NetCyberAI Labs: a class seasons journal. Five school days are pinned along the top of a wall chart; below each day
// is an empty column. Pick a day, then record what the sky did - sun, cloud or rain - and the column fills with that
// day's mark and a bar. The notebook page beside it keeps the same record in words.
// Config: { days: 3|4|5 }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const SKY = {
    sun: { name: { en: 'sunny', hi: 'धूप' }, colour: '#FFD23F', rain: 0 },
    cloud: { name: { en: 'cloudy', hi: 'बादल' }, colour: '#C9D6E2', rain: 1 },
    rain: { name: { en: 'rainy', hi: 'बारिश' }, colour: '#6BA3C9', rain: 2 },
  };
  const ALL = ['sun', 'cloud', 'rain'];

  NCA_T.register({
    id: 'ch09journal',
    meta: {
      colour: '#0F766E', tier: 'easy',
      name: { en: 'The seasons journal', hi: 'मौसम की डायरी' },
      about: { en: 'Keep a five-day weather record on a wall chart: pick the day, record the sky, and watch the chart fill.',
               hi: 'दीवार के चार्ट पर पाँच दिन का मौसम रखो: दिन चुनो, आसमान दर्ज करो, और चार्ट भरता देखो।' },
      subjects: 'evs 4-6 (weather records, seasons), mathematics 4-5 (charts)',
      config: '{ days: 3|4|5 }',
      targets: ['day:1', 'day:2', 'day:3', 'day:4', 'day:5', 'sky:sun', 'sky:cloud', 'sky:rain', 'reset'],
      events: ['picked:*', 'recorded:*', 'all-recorded', 'reset'],
      notes: 'The record is kept twice, as a class really keeps it: a mark and a bar on the chart, and a line of words in the notebook. A day can be recorded once; tapping it again offers the next day.',
    },
    css: `
.jn-hit { cursor: pointer; }
.jn-hit:focus-visible .jn-ring { stroke: #02CFF9; stroke-width: 3.4; }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.days !== undefined && (!Number.isInteger(c.days) || c.days < 3 || c.days > 5)) e.push('days must be 3, 4 or 5');
      return e;
    },

    keys(config) {
      const n = (config && Number.isInteger(config.days)) ? config.days : 5;
      const days = [];
      for (let i = 1; i <= n; i++) days.push('day:' + i);
      return { targets: days.concat(ALL.map((k) => 'sky:' + k), ['reset']),
        events: days.map((d) => 'picked:' + d.slice(4)).concat(days.map((d) => 'recorded:' + d.slice(4)), ['all-recorded', 'reset']) };
    },

    demo: { days: 5 },

    mount(root, config, api) {
      const n = (config && Number.isInteger(config.days)) ? config.days : 5;
      let day = 0;
      const rec = {};

      function mark(kind, x, y) {
        if (kind === 'sun') return '<circle cx="' + x + '" cy="' + y + '" r="6" fill="#FFD23F" stroke="#C99A00" stroke-width="1.2"/>';
        if (kind === 'cloud') return '<path d="M' + (x - 9) + ' ' + (y + 3) + ' q0 -7 6 -7 q2 -6 8 -2 q7 -1 6 6 q5 3 1 5 h-20 q-4 -2 -1 -2 z" fill="#C9D6E2" stroke="#5C7A93" stroke-width="1"/>';
        return '<path d="M' + (x - 7) + ' ' + (y - 4) + ' l4 6 M' + x + ' ' + (y - 4) + ' l4 6 M' + (x + 7) + ' ' + (y - 4) + ' l4 6" stroke="#0369A1" stroke-width="2" stroke-linecap="round"/>';
      }
      function scene() {
        let s = '<rect width="' + W + '" height="' + H + '" fill="#F7F3E8"/>';
        s += '<text x="14" y="24" font-size="11" font-weight="800" fill="#14532D">' + esc(api.t({ en: 'our seasons journal', hi: 'हमारी मौसम डायरी' })) + '</text>';
        // the wall chart
        s += '<rect x="14" y="40" width="342" height="176" rx="6" fill="#FFFDF9" stroke="#9CC7A6" stroke-width="2"/>';
        s += '<text x="26" y="58" font-size="10" font-weight="800" fill="#14532D">' + esc(api.t({ en: 'the class chart', hi: 'कक्षा का चार्ट' })) + '</text>';
        s += '<path d="M26 154 H344" stroke="#CFE0D4" stroke-width="1.6"/>';
        for (let i = 1; i <= 5; i++) {
          const x = 40 + (i - 1) * 62;
          const on = day === i, done = rec[i];
          s += '<g class="jn-hit" data-key="day:' + i + '" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'day ' + i, hi: 'दिन ' + i })) + '">';
          s += '<rect class="jn-ring" x="' + (x - 22) + '" y="66" width="44" height="122" rx="5" fill="transparent"/>';
          s += '<circle cx="' + x + '" cy="74" r="7" fill="' + (done ? '#0F766E' : '#E7E1D6') + '" stroke="#7A8B85" stroke-width="1.2"/>';
          s += '<text x="' + x + '" y="78" text-anchor="middle" font-size="9" font-weight="800" fill="' + (done ? '#FFFFFF' : '#3B4A5C') + '">' + i + '</text>';
          if (done) {
            const h = 18 + SKY[done].rain * 22;
            s += '<rect x="' + (x - 11) + '" y="' + (150 - h) + '" width="22" height="' + h + '" rx="2" fill="' + SKY[done].colour + '" stroke="#5C7A93" stroke-width="1.2"/>';
            s += mark(done, x, 132);
          }
          if (on && !done) s += '<rect x="' + (x - 22) + '" y="66" width="44" height="122" rx="5" fill="none" stroke="#0F766E" stroke-width="2.4" stroke-dasharray="5 4"/>';
          s += '</g>';
        }
        // the notebook page
        s += '<rect x="14" y="226" width="204" height="146" rx="4" fill="#FFFDF9" stroke="#C9C4B4" stroke-width="2"/>';
        s += '<path d="M24 240 H208" stroke="#E7E1D6" stroke-width="1"/>';
        s += '<text x="26" y="240" font-size="9.5" font-weight="800" fill="#3B4A5C">' + esc(api.t({ en: 'notebook', hi: 'नोटबुक' })) + '</text>';
        for (let i = 1; i <= 5; i++) {
          const y = 258 + (i - 1) * 22;
          s += '<text x="28" y="' + y + '" font-size="9.5" fill="#3B4A5C">' + i + '. ' + esc(api.t(rec[i] ? SKY[rec[i]].name : { en: 'not yet', hi: 'अभी नहीं' })) + '</text>';
        }
        // the three sky controls
        ALL.forEach((k, i) => {
          const x = 240 + i * 42, y = 250;
          s += '<g class="jn-hit" data-key="sky:' + k + '" role="button" tabindex="0" aria-label="' + esc(api.t(SKY[k].name)) + '">';
          s += '<rect class="jn-ring" x="' + (x - 20) + '" y="' + (y - 22) + '" width="40" height="46" rx="6" fill="#FFFDF9" stroke="#9CC7A6" stroke-width="1.6"/>';
          s += mark(k, x, y - 2);
          s += '<text x="' + x + '" y="' + (y + 18) + '" text-anchor="middle" font-size="8.5" font-weight="700" fill="#14532D">' + esc(api.t(SKY[k].name)) + '</text>';
          s += '</g>';
        });
        s += '<g class="jn-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="jn-ring" x="288" y="4" width="70" height="22" rx="5" fill="#DCA968" stroke="#6E3F16" stroke-width="1.8"/>';
        s += '<text x="323" y="19" text-anchor="middle" font-size="10" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        s += '<text x="228" y="300" font-size="9.5" font-weight="700" fill="#14532D">' + esc(api.t({ en: 'pick a day,', hi: 'दिन चुनो,' })) + '</text>';
        s += '<text x="228" y="314" font-size="9.5" fill="#2F5C56">' + esc(api.t({ en: 'then the sky', hi: 'फिर आसमान' })) + '</text>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A wall chart with five day columns and a notebook page beside it, with three sky signs: sun, cloud and rain',
            hi: 'दीवार पर चार्ट जिसमें पाँच दिन के खाने हैं और बगल में नोटबुक का पन्ना, तीन निशान: धूप, बादल और बारिश' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { day = 0; Object.keys(rec).forEach((x) => delete rec[x]); draw(); api.emit('reset'); return; }
        if (k.indexOf('day:') === 0) {
          const d = Number(k.slice(4));
          if (!api.allowed(k)) { api.nudge(k); return; }
          if (rec[d]) { api.nudge(api.t({ en: 'That day is already recorded. Pick an empty one.', hi: 'वह दिन दर्ज है। खाली दिन चुनो।' })); return; }
          day = d; draw();
          api.emit('picked:' + d);
          api.record(api.t({ en: 'Picked day ' + d + '.', hi: 'दिन ' + d + ' चुना।' }));
          return;
        }
        if (k.indexOf('sky:') === 0) {
          const kind = k.slice(4);
          if (!api.allowed(k)) { api.nudge(k); return; }
          if (!day) { api.nudge(api.t({ en: 'Pick a day first.', hi: 'पहले दिन चुनो।' })); return; }
          rec[day] = kind; const d = day; day = 0; draw();
          api.emit('recorded:' + d);
          api.record(api.t({ en: 'Day ' + d + ': ' + SKY[kind].name.en + '.', hi: 'दिन ' + d + ': ' + SKY[kind].name.hi + '।' }));
          if (Object.keys(rec).length === n) { api.emit('all-recorded'); api.celebrate(); }
        }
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
