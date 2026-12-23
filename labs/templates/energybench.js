// NetCyberAI Labs: the energy bench. Four everyday machines that move: an air balloon rocket, a rubber-band
// instrument, two cans warming in the sun, and a wheel turned by moving air or water. The child changes one thing
// (how much air, how tight the band, shade or sun, how strong the flow) and watches the machine answer it.
// Config: { mode: 'balloon'|'band'|'solar'|'wheel', air?, tension?, flow?, shade?, load? }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const MODES = ['balloon', 'band', 'solar', 'wheel'];
  const INK = '#1C1B1A', TEAL = '#0F766E', SAFFRON = '#E8702A', PLUM = '#6D28D9', SKY = '#0369A1', GOLD = '#F5B90A';
  const lvl = (v, d) => (Number.isInteger(v) && v >= 1 && v <= 3 ? v : d);

  NCA_T.register({
    id: 'energybench',
    meta: {
      colour: '#FF7A1A',
      tier: 'mid',
      name: { en: 'Energy bench', hi: 'ऊर्जा की मेज़' },
      about: { en: 'Four ways energy shows itself: let the air out of a balloon and it shoots along a string, pluck a rubber band and hear the pitch change with tension, stand a tin of water in the sun with and without shade, and turn a water wheel with more or less flow.',
               hi: 'ऊर्जा के चार रूप: गुब्बारे की हवा छोड़ो तो वह धागे पर आगे बढ़ता है, रबर बैंड को खींचकर छोड़ो तो तनाव के साथ सुर बदलता है, पानी की टिन धूप में छाया के साथ और बिना रखो, और कम या ज़्यादा बहाव से पानी का चक्र घुमाओ।' },
      subjects: 'evs 5 (energy), science 6-8 (energy, sound, heat, forces)',
      config: "{ mode: 'balloon'|'band'|'solar'|'wheel', air?: 1-3, tension?: 1-3, flow?: 1-3, shade?: boolean, load?: boolean }",
      targets: ['release', 'pluck', 'wait', 'play', 'slider:air', 'slider:tension', 'slider:time', 'slider:flow', 'toggle:shade', 'toggle:load', 'reset'],
      events: ['released', 'moved', 'vibrating', 'pitch:high', 'pitch:low', 'warmed', 'reading', 'spun', 'faster', 'slower', 'stopped', 'reset'],
      notes: 'The mode decides what is drawn and which controls exist; keys() reports the controls for the chosen mode only, so a guided step can never name a slider that is not on the bench. The rubber-band pitch, the tin temperature and the wheel speed are computed from the slider value, not stored answers.',
    },
    css: `
.eb-wrap { display: flex; flex-direction: column; gap: 10px; }
.eb-stage { width: 100%; display: block; border-radius: 16px; background: linear-gradient(180deg, #FFFDF9, #F4F1F8); box-shadow: inset 0 1px 0 #fff, 0 2px 10px rgba(6,18,51,.07); }
.eb-btns { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
.eb-btn { min-height: 46px; min-width: 62px; padding: 0 16px; border-radius: 13px; border: 0; font: 800 16px/1 var(--font-display, system-ui); color: #fff; background: linear-gradient(160deg, #FF7A1A, #E8702A); box-shadow: 0 3px 0 #b4551d; cursor: pointer; }
.eb-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 #b4551d; }
.eb-btn.eb-alt { background: linear-gradient(160deg, #14B8A6, #0F766E); box-shadow: 0 3px 0 #0b5b55; }
.eb-btn.eb-reset { background: linear-gradient(160deg, #64748B, #475569); box-shadow: 0 3px 0 #334155; }
.eb-btn[aria-pressed="true"] { background: linear-gradient(160deg, #B42318, #8f1c13); box-shadow: 0 3px 0 #6d150e; }
.eb-btn:disabled { opacity: .45; box-shadow: none; cursor: default; }
.eb-slide { display: flex; align-items: center; gap: 8px; font: 700 14px/1.2 var(--font-body, system-ui); color: var(--ink-2, #4A4642); }
.eb-slide input { width: 130px; height: 30px; accent-color: #E8702A; }
.eb-note { min-height: 34px; display: flex; align-items: center; gap: 8px; padding: 7px 12px; border-radius: 12px; font: 700 14px/1.35 var(--font-body, system-ui); background: #FBF1D3; color: #6b4a05; }
.eb-note[hidden] { display: none; }
.eb-spin { animation: eb-spin 1.4s linear infinite; }
@keyframes eb-spin { to { transform: rotate(360deg); } }
.eb-puff { animation: eb-puff .9s ease-out infinite; }
@keyframes eb-puff { 0% { opacity: .85; transform: translateX(0) scale(.7); } 100% { opacity: 0; transform: translateX(-26px) scale(1.4); } }
.eb-sun { animation: eb-sun 3s ease-in-out infinite; }
@keyframes eb-sun { 0%, 100% { opacity: .75; } 50% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .eb-spin, .eb-puff, .eb-sun { animation: none !important; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (!MODES.includes(c.mode)) e.push("mode must be one of 'balloon', 'band', 'solar', 'wheel'");
      for (const k of ['air', 'tension', 'flow']) if (c[k] != null && ![1, 2, 3].includes(c[k])) e.push(k + ' must be 1, 2 or 3');
      if (c.shade != null && typeof c.shade !== 'boolean') e.push('shade must be true or false');
      if (c.load != null && typeof c.load !== 'boolean') e.push('load must be true or false');
      return e;
    },

    keys(config) {
      const m = (config || {}).mode;
      if (m === 'balloon') return { targets: ['release', 'slider:air', 'reset'], events: ['released', 'moved', 'reset'] };
      if (m === 'band') return { targets: ['pluck', 'slider:tension', 'reset'], events: ['vibrating', 'pitch:high', 'pitch:low', 'reset'] };
      if (m === 'solar') return { targets: ['wait', 'slider:time', 'toggle:shade', 'reset'], events: ['warmed', 'reading', 'reset'] };
      if (m === 'wheel') return { targets: ['play', 'slider:flow', 'toggle:load', 'reset'], events: ['spun', 'faster', 'slower', 'stopped', 'reset'] };
      return { targets: ['reset'], events: ['reset'] };
    },

    demo: { mode: 'balloon', air: 2 },

    mount(root, config, api) {
      const c = config || {};
      const mode = MODES.includes(c.mode) ? c.mode : 'balloon';
      const calm = reducedMotion();
      let air = lvl(c.air, 2), tension = lvl(c.tension, 2), flow = lvl(c.flow, 2);
      let shade = !!c.shade, load = !!c.load;
      let running = false, raf = 0, destroyed = false;

      const T = (en, hi) => ({ en, hi });
      function note(x) {
        const el = root.querySelector('#eb-note');
        if (!el) return;
        el.textContent = x ? api.t(x) : '';
        el.hidden = !x;
      }
      const secs = (s) => String(Math.round(s * 10) / 10);

      // ---------- balloon ----------
      function balloonSVG() {
        return '<svg class="eb-stage" viewBox="0 0 360 210" role="img" aria-label="' + esc(api.t(T('Balloon air rocket', 'गुब्बारे की हवा से रॉकेट'))) + '">' +
          '<rect width="360" height="210" fill="#FFFDF9"/>' +
          '<rect x="24" y="150" width="312" height="6" rx="3" fill="#E7E1D6"/>' +
          '<line x1="24" y1="120" x2="336" y2="120" stroke="#E7E1D6" stroke-width="2" stroke-dasharray="6 8"/>' +
          '<g id="eb-craft"><g transform="translate(0,0)">' +
            '<path d="M46 96 q0 -40 26 -40 q26 0 26 40 q-8 26 -26 26 q-18 0 -26 -26z" fill="' + SAFFRON + '" stroke="#B4551D" stroke-width="2"/>' +
            '<path d="M60 118 l4 16 h10 l4 -16" fill="#FFFDF9" stroke="#B4551D" stroke-width="2"/>' +
            '<rect x="18" y="112" width="26" height="9" rx="4" fill="' + SKY + '"/>' +
            '<text data-t="craft" x="70" y="82" text-anchor="middle" font-size="13" font-weight="700" fill="#7a3a0c"/>' +
          '</g></g>' +
          '<g id="eb-puffs" opacity="0"><g class="eb-puff"><circle cx="16" cy="116" r="7" fill="#9AD6E8"/></g>' +
            '<g class="eb-puff" style="animation-delay:.3s"><circle cx="12" cy="110" r="5" fill="#C3E6F2"/></g>' +
            '<g class="eb-puff" style="animation-delay:.6s"><circle cx="14" cy="122" r="6" fill="#9AD6E8"/></g></g>' +
          '<text data-t="air" x="180" y="196" text-anchor="middle" font-size="14" font-weight="700" fill="' + PLUM + '"/>' +
          '<text data-t="track" x="180" y="34" text-anchor="middle" font-size="13" fill="#6B6560"/>' +
        '</svg>';
      }

      function balloonRun() {
        if (running) return;
        running = true;
        const dist = 40 + air * 76;
        const dur = calm ? 0 : 900 + air * 220;
        const g = root.querySelector('#eb-craft');
        const puffs = root.querySelector('#eb-puffs');
        if (puffs) puffs.setAttribute('opacity', calm ? '0' : '1');
        api.emit('released');
        api.record(api.t(T('Let the air out with ' + air + ' puffs of air', 'हवा ' + air + ' स्तर तक छोड़ी')));
        const t0 = performance.now();
        const step = (now) => {
          if (destroyed) return;
          const k = dur ? Math.min(1, (now - t0) / dur) : 1;
          const e = 1 - Math.pow(1 - k, 2.2);
          if (g) g.setAttribute('transform', 'translate(' + Math.round(dist * e) + ',0)');
          if (k < 1) raf = requestAnimationFrame(step);
          else {
            running = false;
            if (puffs) puffs.setAttribute('opacity', '0');
            api.emit('moved');
            note(T('The air went one way and the balloon went the other way, ' + dist + ' steps.', 'हवा एक तरफ़ गई और गुब्बारा दूसरी तरफ़, ' + dist + ' कदम।'));
          }
        };
        raf = requestAnimationFrame(step);
      }

      // ---------- band ----------
      function bandSVG() {
        return '<svg class="eb-stage" viewBox="0 0 360 200" role="img" aria-label="' + esc(api.t(T('Rubber band instrument', 'रबर बैंड का साज़'))) + '">' +
          '<rect width="360" height="200" fill="#FFFDF9"/>' +
          '<rect x="92" y="86" width="10" height="52" rx="4" fill="#8a6a4a"/><rect x="258" y="86" width="10" height="52" rx="4" fill="#8a6a4a"/>' +
          '<path id="eb-band" d="M102 112 L258 112" stroke="' + TEAL + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
          '<g id="eb-ripple" opacity="0" stroke="' + SAFFRON + '" stroke-width="2" fill="none">' +
            '<path d="M150 88 q10 -8 20 0"/><path d="M190 88 q10 -8 20 0"/><path d="M150 136 q10 8 20 0"/><path d="M190 136 q10 8 20 0"/></g>' +
          '<text data-t="band" x="180" y="176" text-anchor="middle" font-size="14" font-weight="700" fill="' + PLUM + '"/>' +
          '<text data-t="pitch" x="180" y="40" text-anchor="middle" font-size="15" font-weight="700" fill="' + TEAL + '"/>' +
        '</svg>';
      }

      function pluck() {
        const band = root.querySelector('#eb-band');
        const ripple = root.querySelector('#eb-ripple');
        const freq = [0, 7, 12, 18][tension];
        const amp = [0, 9, 7, 5][tension];
        api.emit('vibrating');
        api.record(api.t(T('Plucked the band at tightness ' + tension, 'बैंड को ' + tension + ' कस कर छेड़ा')));
        if (ripple) ripple.setAttribute('opacity', calm ? '0' : '1');
        const t0 = performance.now();
        const dur = calm ? 0 : 1500;
        const step = (now) => {
          if (destroyed) return;
          const k = dur ? Math.min(1, (now - t0) / dur) : 1;
          const decay = 1 - k;
          if (band) {
            let d = 'M102 112';
            const steps = 22;
            for (let i = 1; i <= steps; i++) {
              const x = 102 + (156 * i) / steps;
              const y = 112 + Math.sin((i / steps) * Math.PI * freq) * amp * decay * Math.sin(k * Math.PI * 9);
              d += ' L' + Math.round(x) + ' ' + Math.round(y);
            }
            band.setAttribute('d', d);
          }
          if (k < 1) raf = requestAnimationFrame(step);
          else {
            if (band) band.setAttribute('d', 'M102 112 L258 112');
            if (ripple) ripple.setAttribute('opacity', '0');
            note(tension === 3 ? T('A tight band shakes fast, so the note is high.', 'कसा बैंड तेज़ कंपन करता है, इसलिए आवाज़ ऊँची है।') : tension === 1 ? T('A loose band shakes slowly, so the note is low.', 'ढीला बैंड धीरे कंपन करता है, इसलिए आवाज़ नीची है।') : T('Faster shaking gives a higher note.', 'तेज़ कंपन से आवाज़ ऊँची होती है।'));
          }
        };
        raf = requestAnimationFrame(step);
        const p = root.querySelector('[data-t="pitch"]');
        if (p) p.textContent = api.t(tension === 3 ? T('high note', 'ऊँची आवाज़') : tension === 1 ? T('low note', 'नीची आवाज़') : T('middle note', 'बीच की आवाज़'));
      }

      // ---------- solar ----------
      let mins = 0, black = 26, white = 26;
      function solarSVG() {
        return '<svg class="eb-stage" viewBox="0 0 360 230" role="img" aria-label="' + esc(api.t(T('Two cans in the sun', 'धूप में दो डिब्बे'))) + '">' +
          '<rect width="360" height="230" fill="#FFFDF9"/>' +
          '<g class="eb-sun"><circle cx="308" cy="42" r="22" fill="' + GOLD + '"/>' +
            '<g stroke="' + GOLD + '" stroke-width="3">' +
              '<line x1="308" y1="8" x2="308" y2="0"/><line x1="342" y1="42" x2="352" y2="42"/><line x1="332" y1="18" x2="340" y2="10"/>' +
              '<line x1="284" y1="18" x2="276" y2="10"/><line x1="274" y1="42" x2="264" y2="42"/>' +
            '</g></g>' +
          '<rect x="0" y="196" width="360" height="34" fill="#F1EAE0"/>' +
          '<g><rect x="58" y="120" width="64" height="76" rx="8" fill="#1C1B1A"/><rect x="66" y="112" width="48" height="10" rx="4" fill="#4A4642"/>' +
            '<text data-t="blackcan" x="90" y="212" text-anchor="middle" font-size="12" font-weight="700" fill="#1C1B1A"/></g>' +
          '<g><rect x="196" y="120" width="64" height="76" rx="8" fill="#FFFDF9" stroke="#B9B2A6" stroke-width="2"/><rect x="204" y="112" width="48" height="10" rx="4" fill="#D9D2C6"/>' +
            '<text data-t="whitecan" x="228" y="212" text-anchor="middle" font-size="12" font-weight="700" fill="#4A4642"/></g>' +
          '<rect id="eb-shade" x="40" y="96" width="240" height="16" rx="6" fill="' + SKY + '" opacity="0"/>' +
          '<text data-t="tblack" x="90" y="102" text-anchor="middle" font-size="16" font-weight="800" fill="' + SAFFRON + '"/>' +
          '<text data-t="twhite" x="228" y="102" text-anchor="middle" font-size="16" font-weight="800" fill="' + TEAL + '"/>' +
          '<text data-t="mins" x="180" y="26" text-anchor="middle" font-size="14" font-weight="700" fill="' + PLUM + '"/>' +
          '<g stroke="' + GOLD + '" stroke-width="2" stroke-dasharray="4 6" opacity=".8"><line x1="250" y1="60" x2="140" y2="104"/><line x1="250" y1="60" x2="100" y2="104"/></g>' +
        '</svg>';
      }
      function paintSolar() {
        const tb = root.querySelector('[data-t="tblack"]'), tw = root.querySelector('[data-t="twhite"]'), tm = root.querySelector('[data-t="mins"]');
        if (tb) tb.textContent = Math.round(black) + '°';
        if (tw) tw.textContent = Math.round(white) + '°';
        if (tm) tm.textContent = api.t(T(mins + ' minutes in the sun', 'धूप में ' + mins + ' मिनट'));
        const sh = root.querySelector('#eb-shade');
        if (sh) sh.setAttribute('opacity', shade ? '0.85' : '0');
      }
      function solarWait() {
        if (shade) {
          note(T('In the shade both cans stay cool: no sun, no warming.', 'छाया में दोनों डिब्बे ठंडे रहते हैं: धूप नहीं, गरमी नहीं।'));
          api.emit('reading');
          return;
        }
        mins += 10;
        black = Math.min(58, black + 4.2);
        white = Math.min(58, white + 1.5);
        paintSolar();
        api.emit(black > white + 3 ? 'warmed' : 'reading');
        api.record(api.t(T('Waited ' + mins + ' minutes: black ' + Math.round(black) + ' degrees', mins + ' मिनट रुके: काला ' + Math.round(black) + ' डिग्री')));
        note(black > white + 3 ? T('The black can is warmer: dark colours soak up more sunlight.', 'काला डिब्बा ज़्यादा गरम है: गहरे रंग ज़्यादा धूप सोखते हैं।') : T('Both cans are still cool.', 'दोनों डिब्बे अभी ठंडे हैं।'));
      }

      // ---------- wheel ----------
      let angle = 0, spinning = false, lastSpin = 0;
      function wheelSVG() {
        return '<svg class="eb-stage" viewBox="0 0 360 240" role="img" aria-label="' + esc(api.t(T('A wheel turned by moving air or water', 'हवा या पानी से घूमता पहिया'))) + '">' +
          '<rect width="360" height="240" fill="#FFFDF9"/>' +
          '<g id="eb-wheel" transform="translate(180,124)">' +
            '<circle cx="0" cy="0" r="66" fill="none" stroke="#E7E1D6" stroke-width="2"/>' +
            '<g id="eb-blades">' +
              [0, 45, 90, 135, 180, 225, 270, 315].map((a) => '<g transform="rotate(' + a + ')"><path d="M0 0 L14 -58 L-14 -58 Z" fill="' + (a % 90 === 0 ? SAFFRON : TEAL) + '" opacity=".9"/></g>').join('') +
            '</g>' +
            '<circle cx="0" cy="0" r="10" fill="#FFFDF9" stroke="#1C1B1A" stroke-width="3"/>' +
          '</g>' +
          '<g stroke="' + SKY + '" stroke-width="3" stroke-linecap="round" opacity=".85"><line x1="6" y1="124" x2="96" y2="124"/><line x1="6" y1="112" x2="86" y2="112"/><line x1="6" y1="136" x2="86" y2="136"/></g>' +
          '<text data-t="flow" x="52" y="98" text-anchor="middle" font-size="12" font-weight="700" fill="' + SKY + '"/>' +
          '<text data-t="speed" x="180" y="222" text-anchor="middle" font-size="15" font-weight="700" fill="' + PLUM + '"/>' +
        '</svg>';
      }
      function spinStep() {
        const bl = root.querySelector('#eb-blades');
        const dur = (3.4 - flow * 0.8) * (load ? 1.9 : 1);
        if (bl) {
          if (calm) { angle = (angle + 45) % 360; bl.setAttribute('transform', 'rotate(' + angle + ')'); }
          else { bl.style.animation = 'eb-spin ' + secs(dur) + 's linear infinite'; }
        }
        const sp = root.querySelector('[data-t="speed"]');
        if (sp) sp.textContent = api.t(load ? T('slow turn, with a load', 'भार के साथ धीमा घूमना') : flow === 3 ? T('fast turn', 'तेज़ घूमना') : flow === 2 ? T('steady turn', 'ठीक-ठाक घूमना') : T('slow turn', 'धीमा घूमना'));
      }
      function spin(on) {
        spinning = on;
        const bl = root.querySelector('#eb-blades');
        if (bl) bl.style.animation = on ? '' : 'none';
        if (on) spinStep();
        const b = root.querySelector('[data-key="play"]');
        if (b) { b.textContent = api.t(on ? T('Stop', 'रोको') : T('Start', 'चलाओ')); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
      }

      // ---------- shell ----------
      const svgHTML = mode === 'balloon' ? balloonSVG() : mode === 'band' ? bandSVG() : mode === 'solar' ? solarSVG() : wheelSVG();
      const controls =
        (mode === 'balloon' ? '<button type="button" class="eb-btn" data-key="release">' + esc(api.t(T('Let the air out', 'हवा छोड़ो'))) + '</button>' +
          '<label class="eb-slide">' + esc(api.t(T('Air', 'हवा'))) + '<input type="range" min="1" max="3" step="1" value="' + air + '" data-key="slider:air" aria-label="' + esc(api.t(T('How much air', 'कितनी हवा'))) + '"></label>' : '') +
        (mode === 'band' ? '<button type="button" class="eb-btn" data-key="pluck">' + esc(api.t(T('Pluck', 'छेड़ो'))) + '</button>' +
          '<label class="eb-slide">' + esc(api.t(T('Tightness', 'कसाव'))) + '<input type="range" min="1" max="3" step="1" value="' + tension + '" data-key="slider:tension" aria-label="' + esc(api.t(T('How tight', 'कितना कसा'))) + '"></label>' : '') +
        (mode === 'solar' ? '<button type="button" class="eb-btn" data-key="wait">' + esc(api.t(T('Wait 10 minutes', '10 मिनट रुको'))) + '</button>' +
          '<button type="button" class="eb-btn eb-alt" data-key="toggle:shade" aria-pressed="' + (shade ? 'true' : 'false') + '">' + esc(api.t(T('Shade', 'छाया'))) + '</button>' +
          '<label class="eb-slide">' + esc(api.t(T('Sun', 'धूप'))) + '<input type="range" min="1" max="3" step="1" value="2" data-key="slider:time" aria-label="' + esc(api.t(T('How long', 'कितनी देर'))) + '"></label>' : '') +
        (mode === 'wheel' ? '<button type="button" class="eb-btn" data-key="play" aria-pressed="false">' + esc(api.t(T('Start', 'चलाओ'))) + '</button>' +
          '<button type="button" class="eb-btn eb-alt" data-key="toggle:load" aria-pressed="' + (load ? 'true' : 'false') + '">' + esc(api.t(T('Add a load', 'भार लगाओ'))) + '</button>' +
          '<label class="eb-slide">' + esc(api.t(T('Flow', 'बहाव'))) + '<input type="range" min="1" max="3" step="1" value="' + flow + '" data-key="slider:flow" aria-label="' + esc(api.t(T('How strong the flow', 'बहाव कितना तेज़'))) + '"></label>' : '') +
        '<button type="button" class="eb-btn eb-reset" data-key="reset" aria-label="' + esc(api.t(T('Start again', 'फिर से शुरू'))) + '">↺</button>';

      root.innerHTML = '<div class="eb-wrap">' + svgHTML + '<div class="eb-note" id="eb-note" role="status" aria-live="polite" hidden></div><div class="eb-btns">' + controls + '</div></div>';

      // static labels (they are data-t, so fill them in the chosen language at draw time)
      const L2 = {
        craft: T('balloon', 'गुब्बारा'), air: T('the air pushes back', 'हवा पीछे धकेलती है'), track: T('the rocket travels this way', 'रॉकेट इस तरफ़ जाता है'),
        band: T('rubber band', 'रबर बैंड'), pitch: T('middle note', 'बीच की आवाज़'),
        blackcan: T('black can', 'काला डिब्बा'), whitecan: T('white can', 'सफ़ेद डिब्बा'),
        tblack: '26°', twhite: '26°', mins: T('0 minutes in the sun', 'धूप में 0 मिनट'),
        flow: T('moving air', 'चलती हवा'), speed: T('steady turn', 'ठीक-ठाक घूमना'),
      };
      root.querySelectorAll('[data-t]').forEach((el) => {
        const v = L2[el.getAttribute('data-t')];
        if (v && typeof v === 'object') el.textContent = api.t(v);
      });
      if (mode === 'solar') paintSolar();
      if (mode === 'wheel') spinStep();

      root.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'release') balloonRun();
        else if (key === 'pluck') pluck();
        else if (key === 'wait') solarWait();
        else if (key === 'play') { if (spinning) { spin(false); api.emit('stopped'); } else { spin(true); api.emit('spun'); } }
        else if (key === 'toggle:shade') {
          shade = !shade;
          b.setAttribute('aria-pressed', shade ? 'true' : 'false');
          paintSolar();
          note(shade ? T('The shade stops the sunlight.', 'छाया धूप रोक देती है।') : T('The sun is back on both cans.', 'दोनों डिब्बों पर फिर धूप है।'));
        } else if (key === 'toggle:load') {
          load = !load;
          b.setAttribute('aria-pressed', load ? 'true' : 'false');
          spinStep();
          note(load ? T('A load makes the wheel turn slower.', 'भार से पहिया धीमा घूमता है।') : T('The wheel turns freely again.', 'पहिया फिर खुलकर घूमता है।'));
        } else if (key === 'reset') {
          air = lvl(c.air, 2); tension = lvl(c.tension, 2); flow = lvl(c.flow, 2); shade = !!c.shade; load = !!c.load;
          mins = 0; black = 26; white = 26;
          const cr = root.querySelector('#eb-craft'); if (cr) cr.setAttribute('transform', 'translate(0,0)');
          const pf = root.querySelector('#eb-puffs'); if (pf) pf.setAttribute('opacity', '0');
          const bd = root.querySelector('#eb-band'); if (bd) bd.setAttribute('d', 'M102 112 L258 112');
          if (mode === 'solar') paintSolar();
          if (mode === 'wheel') { spin(false); spinStep(); }
          note(null);
          api.emit('reset');
        }
      });

      root.addEventListener('input', (e) => {
        const s = e.target.closest('input[data-key]');
        if (!s) return;
        const key = s.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        const v = Math.max(1, Math.min(3, Number(s.value) || 2));
        if (key === 'slider:air') { air = v; note(T('Air set to ' + v + '. Now let it out.', 'हवा ' + v + ' पर सेट। अब छोड़ो।')); }
        if (key === 'slider:tension') {
          const up = v > tension;
          tension = v;
          api.emit(up ? 'pitch:high' : 'pitch:low');
          note(up ? T('Tighter band, faster shaking.', 'ज़्यादा कसा बैंड, तेज़ कंपन।') : T('Looser band, slower shaking.', 'ढीला बैंड, धीमा कंपन।'));
        }
        if (key === 'slider:flow') {
          const up = v > flow;
          flow = v;
          spinStep();
          if (spinning) api.emit(up ? 'faster' : 'slower');
        }
        if (key === 'slider:time') { note(T('The longer it stays in the sun, the warmer it gets.', 'जितनी देर धूप में रहेगा, उतना गरम होगा।')); }
      });

      return { destroy() { destroyed = true; cancelAnimationFrame(raf); } };
    },
  });
})();
