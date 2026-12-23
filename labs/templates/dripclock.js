// NetCyberAI Labs: a tap on the school wall, dripping into a measuring glass, with a wall clock and a day card beside
// it. Open the tap and the drops fall one by one; the glass has 1, 2 and 3 ml marks and the minute hand turns as the
// drops add up. One minute of dripping gives 3 ml. Then the day card fills the bucket: a day of the same drip is
// 4.3 litres. Shutting the tap stops it. Nothing is marked before it is done.
// Config: { drips: true }  (the rates are fixed by the domain: 20 drops = 1 ml, 60 drops = 1 minute = 3 ml)
(function () {
  const { esc, tween } = window.NCA_LIB;
  const W = 370, H = 385;
  const PER_ML = 20, PER_MIN = 60, DAY_ML = 1440 * 3;
  const GLASS_TOP = 172, GLASS_BOT = 228, SPOUT = 120, X_DROP = 95;

  NCA_T.register({
    id: 'dripclock',
    meta: {
      colour: '#0EA5E9',
      tier: 'mid',
      name: { en: 'The dripping tap', hi: 'टपकता नल' },
      about: { en: 'Let a tap drip for a minute and read the glass, then see what the same drip loses in a day.',
               hi: 'नल को एक मिनट टपकने दो और गिलास पढ़ो, फिर देखो वही टपकन एक दिन में कितना पानी बहा देती है।' },
      subjects: 'evs 4-6 (water, saving water), mathematics 5 (measurement, rates)',
      config: "{ drips: true }",
      targets: ['tap', 'clock', 'day', 'reset'],
      events: ['opened', 'closed', 'minute:3', 'day:4', 'reset'],
      notes: 'The numbers are the domain rule and are checked in code: 20 drops make 1 ml, a minute of one drop every second is 60 drops and 3 ml, and a day of it is 4.3 litres. The glass marks and the bucket marks are drawn at those numbers.',
    },
    css: `
.dc-hit { cursor: pointer; }
.dc-hit:focus-visible .dc-ring { stroke: #02CFF9; stroke-width: 4; }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.drips !== undefined && c.drips !== true) e.push('drips must be true: this lab is about a dripping tap');
      return e;
    },

    keys() {
      return { targets: ['tap', 'clock', 'day', 'reset'], events: ['opened', 'closed', 'minute:3', 'day:4', 'reset'] };
    },

    demo: { drips: true },

    mount(root, config, api) {
      let open = false, drops = 0, minuteDone = false, dayDone = false, bucket = 0, stopTween = null, raf = 0, last = 0, phase = 0;
      const ml = () => Math.min(3, drops / PER_ML);

      function tapArt() {
        const a = open ? 26 : 0;
        let g = '<g transform="translate(0,0)">';
        g += '<rect x="20" y="74" width="46" height="14" rx="4" fill="#9AA5B1" stroke="#5C6672" stroke-width="1.8"/>';
        g += '<rect x="58" y="60" width="24" height="42" rx="5" fill="#B7C0C9" stroke="#5C6672" stroke-width="1.8"/>';
        g += '<path d="M74 96 q0 10 20 10 q6 0 6 -6 v-4" fill="none" stroke="#9AA5B1" stroke-width="9" stroke-linecap="round"/>';
        g += '<rect x="94" y="96" width="12" height="8" rx="3" fill="#5C6672"/>';
        g += '<g transform="rotate(' + a + ' 70 62)"><path d="M70 62 h22" stroke="#C4231B" stroke-width="5" stroke-linecap="round"/><circle cx="92" cy="62" r="4" fill="#8A1510"/></g>';
        g += '<path d="M62 102 h8" stroke="#5C6672" stroke-width="2"/>';
        return g + '</g>';
      }
      function glassArt() {
        const lvl = ml();
        const h = (GLASS_BOT - GLASS_TOP) * (lvl / 3);
        let g = '<g>';
        g += '<path d="M78 ' + GLASS_TOP + ' h34 l-4 ' + (GLASS_BOT - GLASS_TOP) + ' h-26 z" fill="#EAF6FB" stroke="#6B8A99" stroke-width="2" opacity=".95"/>';
        if (h > 0.5) g += '<path d="M79.5 ' + (GLASS_BOT - h).toFixed(1) + ' h31 l-3.5 ' + h.toFixed(1) + ' h-24 z" fill="#5AA9D6" opacity=".85"/>';
        for (let i = 1; i <= 3; i++) {
          const y = GLASS_BOT - (GLASS_BOT - GLASS_TOP) * (i / 3);
          g += '<path d="M110 ' + y.toFixed(1) + ' h8" stroke="#4A6B7A" stroke-width="1.4"/>';
          g += '<text x="120" y="' + (y + 3.5).toFixed(1) + '" font-size="8.5" fill="#3B5563">' + i + ' ml</text>';
        }
        g += '<path d="M76 ' + GLASS_BOT + ' h38" stroke="#8A6B4A" stroke-width="4"/>';
        g += '<text x="95" y="' + (GLASS_BOT + 22) + '" text-anchor="middle" font-size="10" font-weight="800" fill="#1C6E96">' + lvl.toFixed(1) + ' ml</text>';
        return g + '</g>';
      }
      function clockArt() {
        const ang = (drops / PER_MIN) * Math.PI * 2 - Math.PI / 2;
        let g = '<g transform="translate(250,84)">';
        g += '<circle r="30" fill="#FFFDF4" stroke="#6E4A1E" stroke-width="2.6"/>';
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          g += '<path d="M' + (Math.cos(a) * 24).toFixed(1) + ' ' + (Math.sin(a) * 24).toFixed(1) + ' L' + (Math.cos(a) * 28).toFixed(1) + ' ' + (Math.sin(a) * 28).toFixed(1) + '" stroke="#8A6B3A" stroke-width="1.4"/>';
        }
        g += '<path d="M0 0 L' + (Math.cos(ang) * 21).toFixed(1) + ' ' + (Math.sin(ang) * 21).toFixed(1) + '" stroke="#C4231B" stroke-width="2.6" stroke-linecap="round"/>';
        g += '<path d="M0 0 L0 -15" stroke="#3B2410" stroke-width="3" stroke-linecap="round"/>';
        g += '<circle r="2.6" fill="#3B2410"/>';
        g += '<text x="0" y="44" text-anchor="middle" font-size="9.5" font-weight="700" fill="#6E4A1E">' + esc(api.t({ en: 'one minute', hi: 'एक मिनट' })) + '</text>';
        return g + '</g>';
      }
      function dayArt() {
        let g = '<g transform="translate(322,150)">';
        g += '<rect x="-26" y="-30" width="52" height="60" rx="3" fill="#FFFDF4" stroke="#6E4A1E" stroke-width="2"/>';
        g += '<rect x="-26" y="-30" width="52" height="12" fill="#E8702A" opacity=".85"/>';
        g += '<circle cx="-12" cy="-2" r="7" fill="#FFD23F" stroke="#E0A800" stroke-width="1.4"/>';
        g += '<path d="M8 -8 a8 8 0 1 0 0 14 a9 9 0 1 1 0 -14" fill="#9AA5B1"/>';
        g += '<text x="0" y="24" text-anchor="middle" font-size="9" font-weight="800" fill="#6E4A1E">' + esc(api.t({ en: 'one day', hi: 'एक दिन' })) + '</text>';
        return g + '</g>';
      }
      function bucketArt() {
        const h = 62 * Math.min(1, bucket / 4.3);
        let g = '<g transform="translate(238,300)">';
        g += '<path d="M-44 -34 h88 l-8 62 h-72 z" fill="#C9D6DD" stroke="#5C7A8A" stroke-width="2.4"/>';
        if (h > 0.6) g += '<path d="M-41 ' + (-34 + 62 - h).toFixed(1) + ' h82 l-7 ' + h.toFixed(1) + ' h-68 z" fill="#5AA9D6" opacity=".9"/>';
        for (let i = 1; i <= 4; i++) {
          const y = -34 + 62 * (1 - i / 4.3);
          g += '<path d="M38 ' + y.toFixed(1) + ' h8" stroke="#3B5563" stroke-width="1.4"/>';
          g += '<text x="48" y="' + (y + 3.5).toFixed(1) + '" font-size="8.5" fill="#3B5563">' + i + ' L</text>';
        }
        g += '<path d="M-44 -34 q44 -22 88 0" fill="none" stroke="#5C7A8A" stroke-width="2.2"/>';
        g += '<text x="0" y="40" text-anchor="middle" font-size="10" font-weight="800" fill="#1C6E96">' + bucket.toFixed(1) + ' L</text>';
        return g + '</g>';
      }

      function scene() {
        const surfaceY = GLASS_BOT - (GLASS_BOT - GLASS_TOP) * (ml() / 3);
        const cyc = (phase % 1);
        const dropY = SPOUT + (surfaceY - SPOUT) * cyc;
        let s = '<defs><linearGradient id="dcWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2DFC2"/><stop offset="1" stop-color="#E4CBA6"/></linearGradient></defs>';
        s += '<rect width="' + W + '" height="' + H + '" fill="url(#dcWall)"/>';
        for (let y = 16; y < 230; y += 22) {
          s += '<path d="M0 ' + y + ' H' + W + '" stroke="#D3B892" stroke-width="1.2"/>';
          for (let x = (y % 44 ? 0 : 30); x < W; x += 60) s += '<path d="M' + x + ' ' + y + ' V' + (y + 22) + '" stroke="#D3B892" stroke-width="1.2"/>';
        }
        s += '<rect x="0" y="230" width="' + W + '" height="' + (H - 230) + '" fill="#CFC7B4"/>';
        s += '<path d="M0 230 h' + W + '" stroke="#A79E88" stroke-width="2"/>';
        s += '<text x="14" y="24" font-size="10.5" font-weight="800" fill="#6E4A1E">' + esc(api.t({ en: 'a tap that will not shut', hi: 'एक नल जो बंद नहीं होता' })) + '</text>';
        s += '<g class="dc-hit" data-key="tap" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'the tap handle', hi: 'नल का हैंडल' })) + '">';
        s += '<rect class="dc-ring" x="50" y="52" width="70" height="60" fill="transparent"/>' + tapArt() + '</g>';
        s += '<g class="dc-hit" data-key="clock" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'run one minute on the clock', hi: 'घड़ी पर एक मिनट चलाओ' })) + '">';
        s += '<circle class="dc-ring" cx="250" cy="84" r="34" fill="transparent"/>' + clockArt() + '</g>';
        s += '<g class="dc-hit" data-key="day" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'the whole day card', hi: 'पूरे दिन का कार्ड' })) + '">';
        s += '<rect class="dc-ring" x="294" y="116" width="56" height="68" fill="transparent"/>' + dayArt() + '</g>';
        s += glassArt();
        if (open && cyc < 0.96) {
          s += '<circle cx="' + X_DROP + '" cy="' + dropY.toFixed(1) + '" r="3.4" fill="#3FA9E0" stroke="#1C6E96" stroke-width="1"/>';
          if (cyc > 0.88) s += '<ellipse cx="' + X_DROP + '" cy="' + surfaceY.toFixed(1) + '" rx="' + (6 + cyc * 10).toFixed(1) + '" ry="2.2" fill="none" stroke="#5AA9D6" stroke-width="1.2" opacity=".8"/>';
        }
        s += bucketArt();
        s += '<g class="dc-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="dc-ring" x="14" y="348" width="72" height="24" rx="4" fill="#DCA968" stroke="#6E3F16" stroke-width="2"/>';
        s += '<text x="50" y="365" text-anchor="middle" font-size="11" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A tap dripping into a measuring glass with 1, 2 and 3 ml marks, a wall clock and a bucket with litre marks',
            hi: 'नल से पानी की बूँदें 1, 2 और 3 ml के निशान वाले गिलास में गिर रही हैं, दीवार पर घड़ी और लीटर के निशान वाली बाल्टी' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }

      function loop(now) {
        if (!open) { raf = 0; return; }
        if (!last) last = now;
        const dt = now - last;
        last = now;
        phase += dt / 300;                 // one drop every 0.3 s
        if (phase >= 1) {
          const add = Math.floor(phase);
          phase -= add;
          for (let i = 0; i < add; i++) {
            drops += 1;
            if (drops === PER_MIN && !minuteDone) {
              minuteDone = true;
              api.emit('minute:3');
              api.record(api.t({ en: 'One minute of dripping: 60 drops, 3 ml.', hi: 'एक मिनट की टपकन: 60 बूँदें, 3 ml।' }));
            }
          }
          if (drops > PER_MIN) drops = PER_MIN;
        }
        draw();
        raf = requestAnimationFrame(loop);
      }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { open = false; drops = 0; minuteDone = false; dayDone = false; bucket = 0; phase = 0; if (raf) cancelAnimationFrame(raf); raf = 0; draw(); api.emit('reset'); return; }
        if (k === 'tap') {
          if (!api.allowed('tap')) { api.nudge('tap'); return; }
          open = !open;
          if (open) { api.emit('opened'); api.record(api.t({ en: 'The tap is open and the drops are falling.', hi: 'नल खुला है और बूँदें गिर रही हैं।' })); if (!raf) { last = 0; raf = requestAnimationFrame(loop); } }
          else { if (raf) cancelAnimationFrame(raf); raf = 0; api.emit('closed'); api.record(api.t({ en: 'The tap is shut and nothing more is lost.', hi: 'नल बंद है और अब कुछ बर्बाद नहीं हो रहा।' })); }
          draw();
          return;
        }
        if (k === 'clock') {
          if (!api.allowed('clock')) { api.nudge('clock'); return; }
          if (!open) { api.nudge(api.t({ en: 'Open the tap first, then run the minute.', hi: 'पहले नल खोलो, फिर एक मिनट चलाओ।' })); return; }
          drops = PER_MIN;
          if (!minuteDone) { minuteDone = true; api.record(api.t({ en: 'One minute of dripping: 60 drops, 3 ml.', hi: 'एक मिनट की टपकन: 60 बूँदें, 3 ml।' })); }
          draw();
          api.emit('minute:3');
          return;
        }
        if (k === 'day') {
          if (!api.allowed('day')) { api.nudge('day'); return; }
          if (stopTween) stopTween();
          stopTween = tween(1400, (t) => { bucket = 4.3 * t; draw(); }, () => {
            bucket = 4.3; dayDone = true; draw();
            api.emit('day:4');
            api.record(api.t({ en: 'A whole day of the same drip: 4.3 litres in the bucket.', hi: 'उसी टपकन का पूरा दिन: बाल्टी में 4.3 लीटर।' }));
          });
        }
      });
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const t = e.target.closest('[data-key]');
        if (!t) return;
        e.preventDefault();
        t.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
      return { destroy() { if (raf) cancelAnimationFrame(raf); if (stopTween) stopTween(); } };
    },
  });
})();
