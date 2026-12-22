// NetCyberAI Labs: the flow bench. Any EVS process where something moves: a drop climbs, a river runs, a fibre
// becomes cloth, a season turns. The child sends the mover along the stages and sees the order with their own eyes;
// a driver (speed) and a gate (a dam, a lid, a paved yard) change what happens. The stages are labels only, so the
// template never claims a science it cannot keep: the order, the gate and the speed are all it shows.
// Config: { mode: 'path'|'cycle', stages: [{id,label,detail?}] (2-8), mover, speed: 1-3, blockAt?, blockLabel? }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const MODES = ['path', 'cycle'];
  const SPEEDS = [1, 2, 3];
  const SLUG = /^[a-z0-9][a-z0-9-]*$/;
  const INK = '#1C1B1A', TEAL = '#0F766E', SAFFRON = '#E8702A', PLUM = '#6D28D9', SKY = '#0369A1', LINE = '#E7E1D6';

  // Stage positions. Pure, so keys() and the checker can ask without a DOM.
  function layout(mode, n) {
    const out = [];
    if (mode === 'cycle') {
      const cx = 180, cy = 150, r = 84;
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
        const c = Math.cos(a), s = Math.sin(a);
        out.push({
          x: Math.round((cx + r * c) * 10) / 10, y: Math.round((cy + r * s) * 10) / 10,
          lx: Math.round((cx + (r + 34) * c) * 10) / 10, ly: Math.round((cy + (r + 34) * s + 5) * 10) / 10,
          anchor: c > 0.34 ? 'start' : c < -0.34 ? 'end' : 'middle',
        });
      }
    } else {
      const dy = Math.min(46, 236 / Math.max(1, n - 1));
      for (let i = 0; i < n; i++) {
        const x = 58 + (i % 2) * 16, y = 40 + i * dy;
        out.push({ x, y, lx: x + 26, ly: y + 5, anchor: 'start' });
      }
    }
    return out;
  }

  NCA_T.register({
    id: 'flow',
    meta: {
      colour: '#0F766E',
      tier: 'mid',
      name: { en: 'Staged process', hi: 'चरणों वाली प्रक्रिया' },
      about: { en: 'Send a mover along a path or round a cycle of stages, slow it down and speed it up, and block one stage to see what a queue looks like when a step stops working.',
               hi: 'किसी चीज़ को रास्ते पर या चरणों के चक्र में चलाओ, उसे धीमा और तेज़ करो, और एक चरण रोककर देखो कि काम रुकने पर कतार कैसी बनती है।' },
      subjects: 'evs 4-6 (processes: water cycle, food chain, waste), science 6-8 (cycles), social science 6 (supply chains)',
      config: "{ mode: 'path'|'cycle', mover: {en,hi}, speed?: 1-3, stages: [{ id, label }] (2-8), blockAt?, blockLabel? }",
      targets: ['play', 'reset', 'slider:speed', 'toggle:block', 'stage:<id>'],
      events: ['sped-up', 'slowed', 'blocked', 'released', 'reset', 'picked', 'arrived', 'cycle-done', 'moved:<id>', 'picked:<id>'],
      notes: 'Every stage is drawn as its own object and labelled, and the mover is the thing the config names, so the same template carries a water cycle, a food chain or a supply chain without any stage turning into an identical card.',
    },
    css: `
.fl-wrap { display: flex; flex-direction: column; gap: 10px; }
.fl-stage { width: 100%; display: block; border-radius: 16px; background: linear-gradient(180deg, #FFFDF9, #F4F7F6); box-shadow: inset 0 1px 0 #fff, 0 2px 10px rgba(6,18,51,.07); }
.fl-btns { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
.fl-btn { min-height: 46px; min-width: 62px; padding: 0 16px; border-radius: 13px; border: 0; font: 800 17px/1 var(--font-display, system-ui); color: #fff; background: linear-gradient(160deg, #14B8A6, #0F766E); box-shadow: 0 3px 0 #0b5b55; cursor: pointer; }
.fl-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 #0b5b55; }
.fl-btn.fl-gate { background: linear-gradient(160deg, #FF7A1A, #E8702A); box-shadow: 0 3px 0 #b4551d; }
.fl-btn.fl-gate[aria-pressed="true"] { background: linear-gradient(160deg, #B42318, #8f1c13); box-shadow: 0 3px 0 #6d150e; }
.fl-btn.fl-reset { background: linear-gradient(160deg, #64748B, #475569); box-shadow: 0 3px 0 #334155; }
.fl-btn:disabled { opacity: .45; box-shadow: none; cursor: default; }
.fl-slide { display: flex; align-items: center; gap: 8px; font: 700 14px/1.2 var(--font-body, system-ui); color: var(--ink-2, #4A4642); }
.fl-slide input { width: 132px; height: 30px; accent-color: #0F766E; }
.fl-note { min-height: 34px; display: flex; align-items: center; gap: 8px; padding: 7px 12px; border-radius: 12px; font: 700 14px/1.35 var(--font-body, system-ui); background: #E4F3EA; color: #0b4f47; }
.fl-note[hidden] { display: none; }
.fl-node { cursor: pointer; }
.fl-node:focus { outline: none; }
.fl-node:focus-visible circle { stroke: #1D4ED8; stroke-width: 4; }
.fl-halo { animation: fl-halo 2.2s ease-in-out infinite; transform-origin: 0 0; }
@keyframes fl-halo { 0%, 100% { opacity: .18; } 50% { opacity: .5; } }
.fl-dash { animation: fl-dash 1.6s linear infinite; }
@keyframes fl-dash { to { stroke-dashoffset: -22; } }
@media (prefers-reduced-motion: reduce) { .fl-halo, .fl-dash { animation: none !important; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (!MODES.includes(c.mode)) e.push("mode must be 'path' or 'cycle'");
      const st = c.stages;
      if (!Array.isArray(st) || st.length < 2 || st.length > 8) e.push('stages must list 2 to 8 stages');
      else {
        const ids = new Set();
        st.forEach((s, i) => {
          if (!s || typeof s.id !== 'string' || !SLUG.test(s.id)) e.push('stage ' + (i + 1) + ' needs a short id of letters, digits and dashes');
          else if (ids.has(s.id)) e.push('stage id ' + s.id + ' is used twice');
          else ids.add(s.id);
          if (!s || !s.label || !s.label.en || !s.label.hi) e.push('stage ' + (i + 1) + ' needs a label in both languages');
        });
        if (c.blockAt != null && !ids.has(c.blockAt)) e.push('blockAt must name one of the stages');
      }
      if (!c.mover || !c.mover.en || !c.mover.hi) e.push('mover needs a name in both languages');
      if (c.speed != null && !SPEEDS.includes(c.speed)) e.push('speed must be 1, 2 or 3');
      if (c.blockLabel != null && (!c.blockLabel.en || !c.blockLabel.hi)) e.push('blockLabel needs both languages');
      return e;
    },

    keys(config) {
      const c = config || {};
      const st = Array.isArray(c.stages) ? c.stages : [];
      return {
        targets: ['play', 'reset', 'slider:speed', ...(c.blockAt ? ['toggle:block'] : []), ...st.map((s) => 'stage:' + s.id)],
        events: ['sped-up', 'slowed', 'blocked', 'released', 'reset', 'picked', 'arrived', 'cycle-done',
          ...st.map((s) => 'moved:' + s.id), ...st.map((s) => 'picked:' + s.id)],
      };
    },

    demo: {
      mode: 'cycle', mover: { en: 'a drop of water', hi: 'पानी की एक बूँद' }, speed: 2,
      stages: [
        { id: 'sea', label: { en: 'sea', hi: 'समुद्र' } },
        { id: 'vapour', label: { en: 'vapour', hi: 'भाप' } },
        { id: 'cloud', label: { en: 'cloud', hi: 'बादल' } },
        { id: 'rain', label: { en: 'rain', hi: 'बारिश' } },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const stages = (c.stages || []).slice(0, 8);
      const n = stages.length;
      const mode = MODES.includes(c.mode) ? c.mode : 'path';
      const pos = layout(mode, n);
      const calm = reducedMotion();
      const W = 360, H = mode === 'cycle' ? 300 : Math.max(200, 40 + Math.min(46, 236 / Math.max(1, n - 1)) * (n - 1) + 46);
      let speed = SPEEDS.includes(c.speed) ? c.speed : 2;
      let blocked = false;
      let at = 0;            // stage index the mover is at or just passed
      let t = 0;             // 0..1 along the whole run
      let running = false;
      let raf = 0;
      let last = 0;
      let destroyed = false;
      let done = false;

      const label = (i) => api.t(stages[i].label);
      const moverName = () => api.t(moverRaw);
      const gateRaw = c.blockLabel || { en: 'the gate', hi: 'दरवाज़ा' };
      const moverRaw = c.mover || { en: 'it', hi: 'यह' };
      const gateName = () => api.t(gateRaw);

      // Piecewise-linear position along the stage points (path mode) or round the circle (cycle mode).
      function pointAt(u) {
        if (mode === 'cycle') {
          const a = -Math.PI / 2 + u * 2 * Math.PI;
          return { x: 180 + 84 * Math.cos(a), y: 150 + 84 * Math.sin(a) };
        }
        const f = u * (n - 1);
        const i = Math.min(n - 2, Math.floor(f));
        const k = f - i;
        return { x: pos[i].x + (pos[i + 1].x - pos[i].x) * k, y: pos[i].y + (pos[i + 1].y - pos[i].y) * k };
      }
      const stageAt = (u) => (mode === 'cycle' ? Math.min(n - 1, Math.floor(u * n + 1e-6)) : Math.min(n - 1, Math.round(u * (n - 1))));
      const stopU = () => {
        if (!c.blockAt) return null;
        const i = stages.findIndex((s) => s.id === c.blockAt);
        return i < 0 ? null : mode === 'cycle' ? i / n : i / (n - 1);
      };

      function svg() {
        const parts = [];
        parts.push('<defs><linearGradient id="flsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E3EEF9"/><stop offset="1" stop-color="#FFFDF9"/></linearGradient></defs>');
        parts.push('<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#flsky)"/>');
        // the road the mover takes
        if (mode === 'cycle') {
          parts.push('<circle class="fl-dash" cx="180" cy="150" r="84" fill="none" stroke="' + TEAL + '" stroke-width="3" stroke-dasharray="7 9" opacity=".5"/>');
        } else {
          let d = 'M ' + pos[0].x + ' ' + pos[0].y;
          for (let i = 1; i < n; i++) d += ' L ' + pos[i].x + ' ' + pos[i].y;
          parts.push('<path class="fl-dash" d="' + d + '" fill="none" stroke="' + TEAL + '" stroke-width="4" stroke-dasharray="8 10" stroke-linecap="round" opacity=".55"/>');
        }
        // stages
        stages.forEach((s, i) => {
          const p = pos[i];
          const isGate = c.blockAt === s.id;
          parts.push('<g class="fl-node" role="button" tabindex="0" data-key="stage:' + esc(s.id) + '" aria-label="' + esc(label(i)) + '">');
          parts.push('<circle class="fl-halo" cx="' + p.x + '" cy="' + p.y + '" r="17" fill="' + (isGate ? SAFFRON : TEAL) + '"/>');
          parts.push('<circle cx="' + p.x + '" cy="' + p.y + '" r="13" fill="#FFFDF9" stroke="' + (isGate ? SAFFRON : TEAL) + '" stroke-width="3"/>');
          parts.push('<text x="' + p.x + '" y="' + (p.y + 5) + '" text-anchor="middle" font-size="13" font-weight="700" fill="' + (isGate ? SAFFRON : TEAL) + '">' + (i + 1) + '</text>');
          parts.push('<text data-t="s' + i + '" x="' + p.lx + '" y="' + p.ly + '" text-anchor="' + p.anchor + '" font-size="14" font-weight="600" fill="' + INK + '"/>');
          parts.push('</g>');
          if (isGate) parts.push('<rect id="fl-gate" x="' + (p.x - 22) + '" y="' + (p.y - 22) + '" width="44" height="6" rx="3" fill="' + SAFFRON + '" opacity="0"/>');
        });
        // the mover
        const p0 = pointAt(0);
        parts.push('<g id="fl-mover"><circle cx="' + p0.x + '" cy="' + p0.y + '" r="11" fill="' + SKY + '" stroke="#FFFDF9" stroke-width="2.5"/><circle cx="' + (p0.x - 3) + '" cy="' + (p0.y - 3) + '" r="3" fill="#FFFFFF" opacity=".75"/></g>');
        parts.push('<text data-t="mover" x="' + W / 2 + '" y="' + (mode === 'cycle' ? 20 : 20) + '" text-anchor="middle" font-size="14" font-weight="700" fill="' + PLUM + '"/>');
        return '<svg class="fl-stage" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(api.t({ en: 'A process that moves', hi: 'चलने वाला एक प्रोसेस' })) + '">' + parts.join('') + '</svg>';
      }

      function paintTexts() {
        stages.forEach((s, i) => {
          const el = root.querySelector('[data-t="s' + i + '"]');
          if (el) el.textContent = label(i);
        });
        const mv = root.querySelector('[data-t="mover"]');
        if (mv) mv.textContent = moverName();
      }

      function place() {
        const g = root.querySelector('#fl-mover');
        if (!g) return;
        const p = pointAt(Math.min(1, Math.max(0, t)));
        g.setAttribute('transform', 'translate(' + (p.x - pointAt(0).x) + ',' + (p.y - pointAt(0).y) + ')');
        const gate = root.querySelector('#fl-gate');
        if (gate) gate.setAttribute('opacity', blocked ? '1' : '0');
      }

      function note(text) {
        const el = root.querySelector('#fl-note');
        if (!el) return;
        el.textContent = text || '';
        el.hidden = !text;
      }

      function say(where) {
        note(api.t({ en: 'Now at: ' + where.en, hi: 'अब यहाँ: ' + where.hi }));
      }

      function tick(now) {
        if (!running || destroyed) return;
        const dt = Math.min(64, now - last);
        last = now;
        const per = 1500 / speed;                        // ms for one stage
        const span = mode === 'cycle' ? n : n - 1;
        const limit = blocked && stopU() != null ? stopU() : 1;
        t += (dt / per) / span;
        if (t >= limit) {
          t = limit;
          place();
          if (blocked && stopU() != null && Math.abs(limit - stopU()) < 1e-6) {
            running = false;
            api.emit('blocked');
            note({ en: gateRaw.en + ' is shut, so ' + moverRaw.en + ' waits here.', hi: gateRaw.hi + ' बंद है, इसलिए ' + moverRaw.hi + ' यहीं रुकता है।' });
            return;
          }
          if (mode === 'cycle') {
            t = 0; at = 0; place();
            api.emit('cycle-done');
            raf = requestAnimationFrame(tick);
            return;
          }
          running = false;
          done = true;
          api.emit('arrived');
          say(stages[n - 1].label);
          setBtn();
          return;
        }
        place();
        const s = stageAt(t);
        if (s !== at) {
          at = s;
          api.emit('moved:' + stages[s].id);
          say(stages[s].label);
          api.record(api.t({ en: 'Reached ' + stages[s].label.en, hi: stages[s].label.hi + ' तक पहुँचा' }));
        }
        raf = requestAnimationFrame(tick);
      }

      function play() {
        if (running) return;
        if (done && mode !== 'cycle') { t = 0; at = 0; done = false; place(); }
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(tick);
        setBtn();
      }
      function pause() { running = false; cancelAnimationFrame(raf); setBtn(); }

      function setBtn() {
        const b = root.querySelector('[data-key="play"]');
        if (!b) return;
        b.textContent = running ? api.t({ en: 'Pause', hi: 'रोको' }) : api.t({ en: 'Send it', hi: 'चलाओ' });
      }

      root.innerHTML = '<div class="fl-wrap">' + svg() +
        '<div class="fl-note" id="fl-note" role="status" aria-live="polite" hidden></div>' +
        '<div class="fl-btns">' +
          '<button type="button" class="fl-btn" data-key="play" aria-label="' + esc(api.t({ en: 'Send the mover along the stages', hi: 'इसे स्टेज पर चलाओ' })) + '"></button>' +
          '<button type="button" class="fl-btn fl-reset" data-key="reset" aria-label="' + esc(api.t({ en: 'Start again', hi: 'फिर से शुरू' })) + '">↺</button>' +
          (c.blockAt ? '<button type="button" class="fl-btn fl-gate" data-key="toggle:block" aria-pressed="false">' + esc(gateName()) + '</button>' : '') +
          '<label class="fl-slide">' + esc(api.t({ en: 'Speed', hi: 'रफ़्तार' })) +
            '<input type="range" min="1" max="3" step="1" value="' + speed + '" data-key="slider:speed" aria-label="' + esc(api.t({ en: 'Speed', hi: 'रफ़्तार' })) + '"></label>' +
        '</div></div>';
      paintTexts();
      place();
      setBtn();

      root.addEventListener('click', (e) => {
        const node = e.target.closest('[data-key^="stage:"]');
        if (node) {
          const id = node.dataset.key.slice(6);
          const i = stages.findIndex((s) => s.id === id);
          if (i >= 0) {
            api.emit('picked:' + id);
            api.record(api.t({ en: 'Tapped ' + stages[i].label.en, hi: stages[i].label.hi + ' पर टैप किया' }));
            const d = stages[i].detail;
            note(d ? api.t(d) : label(i));
          }
          return;
        }
        const b = e.target.closest('button[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'play') { running ? pause() : play(); }
        else if (key === 'reset') { pause(); t = 0; at = 0; done = false; blocked = false; place(); note(null); api.emit('reset'); }
        else if (key === 'toggle:block') {
          blocked = !blocked;
          b.setAttribute('aria-pressed', blocked ? 'true' : 'false');
          place();
          if (!blocked) { api.emit('released'); note({ en: gateRaw.en + ' is open again.', hi: gateRaw.hi + ' फिर खुल गया।' }); if (running) play(); }
          else { api.emit('blocked'); note({ en: gateRaw.en + ' is shut.', hi: gateRaw.hi + ' बंद कर दिया।' }); }
        }
      });
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const node = e.target.closest('[data-key^="stage:"]');
        if (!node) return;
        e.preventDefault();
        node.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
      root.addEventListener('input', (e) => {
        const s = e.target.closest('input[data-key="slider:speed"]');
        if (!s) return;
        if (!api.allowed('slider:speed')) { api.nudge('slider:speed'); s.value = String(speed); return; }
        const v = Math.max(1, Math.min(3, Number(s.value) || 2));
        if (v === speed) return;
        api.emit(v > speed ? 'sped-up' : 'slowed');
        speed = v;
        api.record(api.t({ en: 'Speed now ' + speed, hi: 'रफ़्तार अब ' + speed }));
      });

      return { destroy() { destroyed = true; running = false; cancelAnimationFrame(raf); } };
    },
  });
})();
