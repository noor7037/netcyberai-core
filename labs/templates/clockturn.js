// Template: A clock you turn. One face, drawn from the lab's own times: hour numerals, sixty minute ticks, an hour hand
// and a minute hand that move together. The child turns the minute hand in fives with a wood key (and the hour hand with
// the hour key) until the hands stand at the asked time; the digital strip under the face reads the time back in words.
// Elapsed mode starts at a given time and the plate reads how long has gone by; 24-hour mode keeps the 24-hour form for
// the answer; set mode asks for a time to be shown. Once the hands reach the asked time, three dealt wood plaques ask
// the one thing the face alone does not say - the elapsed minutes, the 24-hour form, or the minutes past the hour.
// Every time is computed in minutes since midnight, so the hands, the strip and the answer cannot drift apart.
// Config: { mode: 'elapsed' | '24h' | 'set', time: '09:15', ask: 135 }
(function () {
  const { esc } = window.NCA_LIB;

  const CSS = `
.clk { display: block; height: 100%; min-height: 0; }
.clk-svg { display: block; width: 100%; height: 100%; max-height: 100%; min-height: 0; touch-action: manipulation; }
.clk-svg text { font-family: var(--font-body, system-ui); }
.clk-tap { cursor: pointer; }
.clk-tap:focus-visible { outline: 3px solid #FF7A1A; outline-offset: 3px; border-radius: 10px; }
`;

  const pad = (n) => (n < 10 ? '0' + n : String(n));
  const hm = (m) => pad(Math.floor(((m % 1440) + 1440) % 1440 / 60)) + ':' + pad(((m % 60) + 60) % 60);
  function parseTime(s) {
    if (typeof s === 'number') return ((s % 1440) + 1440) % 1440;
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '').trim());
    if (!m) return NaN;
    const h = +m[1], mi = +m[2];
    if (h > 23 || mi > 59) return NaN;
    return h * 60 + mi;
  }
  const h12 = (m) => { const h = Math.floor(m / 60) % 12; return h === 0 ? 12 : h; };
  const ampm = (m) => (Math.floor(m / 60) % 24 < 12 ? 'am' : 'pm');
  const dv = (n) => String(n).replace(/[0-9]/g, (d) => '०१२३४५६७८९'[+d]);
  const words = (mins, T) => {
    const h = Math.floor(mins / 60), m2 = mins % 60;
    if (h && m2) return T(h + (h === 1 ? ' hour ' : ' hours ') + m2 + (m2 === 1 ? ' minute' : ' minutes'), dv(h) + ' घंटे ' + dv(m2) + ' मिनट');
    if (h) return T(h + (h === 1 ? ' hour' : ' hours'), h + ' घंटे');
    return T(m2 + (m2 === 1 ? ' minute' : ' minutes'), dv(m2) + ' मिनट');
  };

  NCA_T.register({
    meta: {
      colour: '#B45309',
      tier: 'mid',
      name: { en: 'Turn the clock', hi: 'घड़ी घुमाओ' },
      about: { en: 'Turn the minute hand in fives and watch the hour hand follow, then say how long has passed, or write the time the 24-hour way.', hi: 'मिनट की सुई को पाँच-पाँच में घुमाओ और घंटे की सुई को साथ चलते देखो, फिर बताओ कितना समय बीता, या समय को 24 घंटे के तरीके से लिखो।' },
      subjects: 'maths 3-8 (time, elapsed time, 24-hour clock)',
      config: "{ mode: 'elapsed', time: '09:15', ask: 135 }",
      targets: ['answer', 'answer:0', 'answer:1', 'answer:2', 'again', 'step:*', 'step:5', 'step:60'],
      events: ['set:*', 'turned:*', 'answered:right', 'answered:wrong'],
      notes: 'Every time is minutes since midnight: the hands, the digital strip, the elapsed reading and the answer plaques all come from config.time and config.ask, so the face and the answer cannot drift apart. The plaques open only when the hands stand at the asked time.',
    },
    id: 'clockturn',
    css: CSS,

    validate(c) {
      const e = [];
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
      Object.keys(c).forEach((k) => { if (!['mode', 'time', 'ask', 'minuteStep'].includes(k)) e.push('unknown key: ' + k); });
      if (c.minuteStep !== undefined && (!Number.isInteger(c.minuteStep) || c.minuteStep < 1 || c.minuteStep > 30)) e.push('minuteStep: whole minutes, 1 to 30 (default 5)');
      if (!['elapsed', '24h', 'set'].includes(c.mode)) e.push("mode: one of 'elapsed', '24h', 'set'");
      const start = parseTime(c.time);
      if (isNaN(start)) e.push("time: 'HH:MM' with hours 0-23 and minutes 0-59");
      if (c.mode === 'elapsed') {
        if (typeof c.ask === 'number') {
          if (!Number.isInteger(c.ask) || c.ask <= 0 || c.ask > 720) e.push('ask: whole minutes, 1 to 720, or a later time');
          else if (!isNaN(start) && start + c.ask > 1440) e.push('ask runs past midnight');
        } else if (isNaN(parseTime(c.ask))) {
          e.push("ask: whole minutes, or a later time as 'HH:MM'");
        } else if (!isNaN(start) && parseTime(c.ask) <= start) {
          e.push('ask must be later than time');
        }
      } else {
        if (isNaN(parseTime(c.ask))) e.push("ask: 'HH:MM'");
        if (c.mode === '24h' && !isNaN(parseTime(c.ask)) && parseTime(c.ask) < 13 * 60) e.push('24h mode needs an afternoon or evening time, 13:00 or later');
      }
      if (c.mode === 'set' && !isNaN(start) && !isNaN(parseTime(c.ask)) && parseTime(c.ask) <= start) e.push('ask must be later than time');
      return e;
    },

    keys(c) {
      const mStep = Number.isInteger(c && c.minuteStep) ? c.minuteStep : 5;
      // A bare `answer` and `step:*` stay declared for the Class 5 defs written before the keys were split.
      return { targets: ['answer', 'answer:0', 'answer:1', 'answer:2', 'again', 'step:*', 'step:' + mStep, 'step:60'], events: ['set:*', 'turned:*', 'answered:right', 'answered:wrong'] };
    },

    demo: { mode: 'elapsed', time: '09:15', ask: 135 },

    mount(root, config, api) {
      const t = (x) => api.t(x);
      const T = (en, hi) => t({ en, hi });
      const cfg = config || {};
      const mStep = Number.isInteger(cfg.minuteStep) ? cfg.minuteStep : 5;
      const mode = cfg.mode || 'elapsed';
      const start = parseTime(cfg.time);
      const target = mode === 'elapsed' ? (typeof cfg.ask === 'number' ? start + cfg.ask : parseTime(cfg.ask)) : parseTime(cfg.ask);
      const elapsed = target - start;
      const S = { now: start, stage: 'turn', opts: null, right: null, bad: -1, fb: null, fbKind: '', done: false, moves: 0 };
      let H = 430, geo = null, dead = false;
      const timers = [];
      const later = (fn, ms) => { const id = setTimeout(() => { if (!dead) fn(); }, ms); timers.push(id); return id; };

      root.innerHTML = `<div class="clk"><svg class="clk-svg" role="group" aria-label="${esc(T('A clock you turn', 'घुमाने वाली घड़ी'))}"></svg></div>`;
      const svg = root.querySelector('svg');
      function stageBox() { const st = (root.closest && root.closest('#stage')) || root; return [st.clientWidth || 0, st.clientHeight || 0]; }
      function sceneH() { const [w, h] = stageBox(); if (w > 40 && h > 40) return Math.max(380, Math.min(720, Math.round((370 * h) / w))); return 430; }
      const wrap = (text, maxW, fs) => { const b2 = Math.max(6, Math.floor(maxW / (fs * 0.56))); const out = []; let cur = ''; String(text).split(/\s+/).forEach((w) => { const nx = cur ? cur + ' ' + w : w; if (nx.length > b2 && cur) { out.push(cur); cur = w; } else cur = nx; }); if (cur) out.push(cur); return out; };
      const defs = (u) => `<defs>
        <linearGradient id="${u}-wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2D3A6"/><stop offset=".6" stop-color="#D8A468"/><stop offset="1" stop-color="#B8814A"/></linearGradient>
        <linearGradient id="${u}-br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7DFA0"/><stop offset=".55" stop-color="#D9A441"/><stop offset="1" stop-color="#A9761F"/></linearGradient>
        <filter id="${u}-sh" x="-30%" y="-30%" width="170%" height="180%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#0F172A" flood-opacity=".2"/></filter>
      </defs>`;

      function deal(vals, right, key) {
        const arr = vals.slice();
        let seed = 101;
        const s2 = key + ':' + right;
        for (let i = 0; i < s2.length; i++) seed = (seed * 31 + s2.charCodeAt(i)) >>> 0;
        const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
        for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t2 = arr[i]; arr[i] = arr[j]; arr[j] = t2; }
        const at = (seed >>> 9) % arr.length;
        const cur2 = arr.indexOf(right);
        if (cur2 >= 0 && cur2 !== at) { const t2 = arr[at]; arr[at] = arr[cur2]; arr[cur2] = t2; }
        return arr;
      }

      // the answer, and two answers a child would give from a misread of the face
      function answerKey() {
        if (mode === 'elapsed') {
          const v = elapsed;
          return { right: String(v), opts: [String(v), String(v + 60), String(v - 15 > 0 ? v - 15 : v + 15)] };
        }
        if (mode === '24h') {
          const v = hm(target);
          const alt = h12(target) + ':' + pad(target % 60);
          return { right: v, opts: [v, alt, hm(target + 120)] };
        }
        const v = target % 60;
        return { right: String(v), opts: [String(v), String(v + 10), String(v + 25)] };
      }
      const K = answerKey();

      function sceneFace(u, A) {
        const cx = A.x + A.w / 2;
        const stripH = 46;
        const r = Math.min(A.w * 0.33, (A.h - stripH - 24) * 0.46);
        const cy = A.y + 8 + r;
        const nowMin = S.now % 60, nowHour = Math.floor(S.now / 60) % 12;
        const mAng = (nowMin / 60) * Math.PI * 2;
        const hAng = ((nowHour + nowMin / 60) / 12) * Math.PI * 2;
        let out = '';
        out += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="#FFFDF7" stroke="#B08A4A" stroke-width="3"/>`;
        for (let i = 0; i < 60; i++) {
          const a = (i / 60) * Math.PI * 2;
          const big = i % 5 === 0;
          const r1b = r - (big ? 14 : 8), r2b = r - 3;
          out += `<line x1="${(cx + r1b * Math.sin(a)).toFixed(1)}" y1="${(cy - r1b * Math.cos(a)).toFixed(1)}" x2="${(cx + r2b * Math.sin(a)).toFixed(1)}" y2="${(cy - r2b * Math.cos(a)).toFixed(1)}" stroke="${big ? '#3B2412' : '#A79880'}" stroke-width="${big ? 2 : 1}"/>`;
        }
        for (let h = 1; h <= 12; h++) {
          const a = (h / 12) * Math.PI * 2;
          out += `<text x="${(cx + (r - 26) * Math.sin(a)).toFixed(1)}" y="${(cy - (r - 26) * Math.cos(a) + 5).toFixed(1)}" font-size="${Math.max(11, r * 0.19).toFixed(0)}" font-weight="800" text-anchor="middle" fill="#3B2412">${h}</text>`;
        }
        // the hour hand, then the minute hand, both driven by the one time
        const hx = cx + r * 0.46 * Math.sin(hAng), hy = cy - r * 0.46 * Math.cos(hAng);
        const mx = cx + r * 0.72 * Math.sin(mAng), my = cy - r * 0.72 * Math.cos(mAng);
        out += `<line x1="${(cx - 6 * Math.sin(hAng)).toFixed(1)}" y1="${(cy + 6 * Math.cos(hAng)).toFixed(1)}" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="#3B2412" stroke-width="${Math.max(5, r * 0.075).toFixed(1)}" stroke-linecap="round"/>`;
        out += `<line x1="${(cx - 9 * Math.sin(mAng)).toFixed(1)}" y1="${(cy + 9 * Math.cos(mAng)).toFixed(1)}" x2="${mx.toFixed(1)}" y2="${my.toFixed(1)}" stroke="#B3261E" stroke-width="${Math.max(3, r * 0.045).toFixed(1)}" stroke-linecap="round"/>`;
        out += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${Math.max(4, r * 0.06).toFixed(1)}" fill="url(#${u}-br)" stroke="#7A5A12" stroke-width="1.3"/>`;
        // the digital strip: the time the hands show, and in 24-hour mode the 24-hour form once it is earned
        const sy = cy + r + 12;
        const shown = h12(S.now) + ':' + pad(S.now % 60) + ' ' + ampm(S.now);
        const second = mode === '24h' ? (S.done ? hm(S.now) : '--:--') : (mode === 'elapsed' ? T('started ' + hm(start), 'शुरू ' + hm(start)) : T('minutes past ' + h12(start), h12(start) + ' बजे के बाद मिनट'));
        out += `<rect x="${(cx - 84).toFixed(1)}" y="${sy.toFixed(1)}" width="168" height="${stripH}" rx="8" fill="#0F172A" opacity=".92"/>
          <text x="${cx.toFixed(1)}" y="${(sy + 21).toFixed(1)}" font-size="17" font-weight="800" text-anchor="middle" fill="#FDE68A">${esc(shown)}</text>
          <text x="${cx.toFixed(1)}" y="${(sy + 37).toFixed(1)}" font-size="10" font-weight="700" text-anchor="middle" fill="#CBD5E1">${esc(second)}</text>`;
        return out;
      }

      function headSub() {
        if (S.done) {
          const why = mode === 'elapsed'
            ? T('From ' + hm(start) + ' to ' + hm(target) + ' is ' + words(elapsed, T) + ', which is ' + elapsed + ' minutes.', hm(start) + ' से ' + hm(target) + ' तक ' + words(elapsed, T) + ' हैं, यानी ' + elapsed + ' मिनट।')
            : mode === '24h'
              ? T(h12(target) + ':' + pad(target % 60) + ' in the afternoon is ' + hm(target) + ' the 24-hour way: add 12 to the afternoon hours.', 'दोपहर ' + h12(target) + ':' + pad(target % 60) + ' 24 घंटे के तरीके से ' + hm(target) + ' है: दोपहर के घंटों में 12 जोड़ो।')
              : T('The minute hand stands on ' + (target % 60) + ', so it is ' + (target % 60) + ' minutes past ' + h12(start) + '.', 'मिनट की सुई ' + (target % 60) + ' पर है, इसलिए ' + h12(start) + ' बजे के बाद ' + (target % 60) + ' मिनट हैं।');
          return { head: T('Yes: ' + hm(target), 'हाँ: ' + hm(target)), sub: why };
        }
        if (S.stage === 'answer') {
          const sub = mode === 'elapsed' ? T('count the minutes the hands moved', 'सुइयाँ जितने मिनट चलीं, वे गिनो')
            : mode === '24h' ? T('the 24-hour form of that time', 'उस समय का 24 घंटे वाला रूप')
              : T('how many minutes past the hour', 'घंटे के बाद कितने मिनट');
          return { head: T('Now answer', 'अब उत्तर दो'), sub };
        }
        if (mode === 'elapsed') {
          return { head: T('Starts at ' + hm(start) + ', lasts ' + words(elapsed, T), hm(start) + ' पर शुरू, ' + words(elapsed, T)), sub: T('turn the clock to the time it ends', 'घड़ी को उस समय पर घुमाओ जब वह खत्म होती है') };
        }
        if (mode === '24h') {
          return { head: T('It is ' + hm(start) + '. Turn to ' + h12(target) + ':' + pad(target % 60) + ' in the afternoon.', hm(start) + ' बजे हैं। दोपहर ' + h12(target) + ':' + pad(target % 60) + ' पर घुमाओ।'), sub: T('the hour hand is the short one', 'घंटे की सुई छोटी है') };
        }
        return { head: T('Turn the clock to ' + hm(target), 'घड़ी को ' + hm(target) + ' पर घुमाओ'), sub: T('each tap of the brass key moves ' + mStep + (mStep === 1 ? ' minute' : ' minutes'), 'पीतल की कुंजी का हर टैप ' + dv(mStep) + ' मिनट चलाता है') };
      }

      function draw() {
        if (dead) return;
        H = sceneH();
        const W = 370, plateTop = 4, plateH = 54, keyH = 46;
        geo = { W, H, plateTop, plateH, keyTop: H - keyH };
        const u = 'clk' + (draw.uid || (draw.uid = Math.floor(Math.random() * 1e6)));
        const optBand = S.opts ? 54 : 0;
        const y0 = plateTop + plateH + 8;
        const y1 = geo.keyTop - 8 - optBand;
        const A = { x: 8, y: y0, w: W - 16, h: Math.max(120, y1 - y0) };
        const scene = sceneFace(u, A);
        let pl = '';
        if (S.opts) {
          const n = S.opts.length, pw = (W - 32) / n - 8, plY = geo.keyTop - 54;
          S.opts.forEach((v, i) => {
            const x = 12 + i * (pw + 8);
            pl += `<g class="clk-tap" data-key="answer:${i}" role="button" tabindex="0" filter="url(#${u}-sh)">
              <rect x="${x.toFixed(1)}" y="${(plY + 4).toFixed(1)}" width="${pw.toFixed(1)}" height="44" rx="9" fill="url(#${u}-wd)" stroke="${S.bad === i ? '#B3261E' : '#8A5A2B'}" stroke-width="1.8"/>
              <text x="${(x + pw / 2).toFixed(1)}" y="${(plY + 32).toFixed(1)}" font-size="16" font-weight="800" text-anchor="middle" fill="#3B2412">${esc(String(v))}</text></g>`;
          });
        }
        const hs = headSub();
        const head = S.fb || hs.head;
        const edge = S.done || S.fbKind === 'good' ? '#0F766E' : S.fbKind === 'bad' ? '#B3261E' : '#B45309';
        const face = S.done || S.fbKind === 'good' ? '#0F766E' : S.fbKind === 'bad' ? '#B3261E' : '#7C3A05';
        const hl = wrap(head, W - 34, 13);
        const sl = wrap(hs.sub, W - 30, 11);
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.innerHTML = `${defs(u)}
          <rect x="6" y="${plateTop}" width="${W - 12}" height="${plateH}" rx="10" fill="#FFF8ED" stroke="${edge}" stroke-width="1.8"/>
          ${hl.slice(0, 2).map((ln, q) => `<text x="${W / 2}" y="${plateTop + (hl.length > 1 ? 19 : 24) + q * 15}" font-size="13.5" font-weight="800" text-anchor="middle" fill="${face}">${esc(ln)}</text>`).join('')}
          ${sl.slice(0, 2).map((ln, q) => `<text x="${W / 2}" y="${plateTop + (hl.length > 1 ? 47 : 41) + q * 12}" font-size="11" font-weight="700" text-anchor="middle" fill="#6B4A1E">${esc(ln)}</text>`).join('')}
          ${scene}
          ${pl}
          <g class="clk-tap" data-key="step:${mStep}" role="button" tabindex="0">
            <rect x="12" y="${geo.keyTop + 6}" width="126" height="34" rx="8" fill="url(#${u}-br)" stroke="#7A5A12" stroke-width="1.8"/>
            <text x="75" y="${geo.keyTop + 29}" font-size="12.5" font-weight="800" text-anchor="middle" fill="#3A2A05">${esc(T('+ ' + mStep + (mStep === 1 ? ' minute' : ' minutes'), '+ ' + dv(mStep) + ' मिनट'))}</text>
          </g>
          <g class="clk-tap" data-key="step:60" role="button" tabindex="0">
            <rect x="146" y="${geo.keyTop + 6}" width="112" height="34" rx="8" fill="url(#${u}-wd)" stroke="#8A5A2B" stroke-width="1.6"/>
            <text x="202" y="${geo.keyTop + 29}" font-size="12.5" font-weight="800" text-anchor="middle" fill="#3B2412">${esc(T('+ 1 hour', '+ १ घंटा'))}</text>
          </g>
          <g class="clk-tap" data-key="again" role="button" tabindex="0">
            <rect x="${W - 110}" y="${geo.keyTop + 6}" width="98" height="34" rx="8" fill="url(#${u}-wd)" stroke="#8A5A2B" stroke-width="1.6"/>
            <text x="${W - 61}" y="${geo.keyTop + 29}" font-size="12.5" font-weight="800" text-anchor="middle" fill="#3B2412">${esc(T('again', 'फिर'))}</text>
          </g>`;
      }

      function openKeys() {
        S.stage = 'answer';
        S.opts = deal(K.opts, K.right, mode + cfg.time + cfg.ask);
        S.right = K.right;
        S.bad = -1; S.fb = null; S.fbKind = '';
      }

      function step(mins) {
        if (!api.allowed('step:' + mins)) { api.nudge(); return; }
        if (S.stage !== 'turn') return;
        S.now = (S.now + mins) % 1440;
        S.moves += 1;
        const at = hm(S.now);
        api.record(T('Turned the hands to ' + at, 'सुइयाँ ' + at + ' पर घुमाईं'));
        draw();
        api.emit('turned:' + at);
        if (S.now === target) {
          openKeys();
          api.emit('set:' + at);
          draw();
        }
      }

      function answer(i) {
        if (!S.opts) return;
        if (!api.allowed('answer:' + i) && !api.allowed('answer')) { api.nudge(); return; }
        const v = S.opts[i];
        if (String(v) === String(K.right)) {
          S.done = true; S.stage = 'done'; S.opts = null; S.fbKind = 'good'; S.fb = null;
          api.record(T('Answered ' + K.right, 'उत्तर ' + K.right + ' दिया'));
          api.emit('answered:right');
          api.celebrate();
          draw();
          return;
        }
        S.bad = i; S.fbKind = 'bad';
        S.fb = mode === 'elapsed'
          ? T('Not those minutes. Count on from ' + hm(start) + ' to ' + hm(target) + ' in hours and fives.', 'वे मिनट नहीं। ' + hm(start) + ' से ' + hm(target) + ' तक घंटों और पाँच-पाँच में गिनो।')
          : mode === '24h'
            ? T('Not that form. The afternoon hours get 12 added to them.', 'वह रूप नहीं। दोपहर के घंटों में 12 जोड़ते हैं।')
            : T('Not those minutes. Each small tick past the hour is one minute, each number is five.', 'वे मिनट नहीं। घंटे के बाद हर छोटा निशान एक मिनट है, हर अंक पाँच।');
        draw(); api.emit('answered:wrong');
        later(() => { S.bad = -1; S.fb = null; S.fbKind = ''; draw(); }, 1600);
      }

      function again() {
        S.now = start; S.stage = 'turn'; S.opts = null; S.done = false; S.bad = -1; S.fb = null; S.fbKind = ''; S.moves = 0;
        draw();
      }

      const keyOf = (ev) => { const el = ev.target && ev.target.closest ? ev.target.closest('[data-key]') : null; return el ? el.getAttribute('data-key') : null; };
      const tap = (k) => {
        if (dead) return;
        if (k === 'again') { if (!api.allowed('again')) { api.nudge(); return; } again(); return; }
        if (k.startsWith('answer:')) { answer(parseInt(k.slice(7), 10)); return; }
        if (k.startsWith('step:')) { step(parseInt(k.slice(5), 10)); return; }
      };
      const onDown = (ev) => { const k = keyOf(ev); if (!k) return; ev.preventDefault(); tap(k); };
      const onKey = (ev) => { if (ev.key !== 'Enter' && ev.key !== ' ' && ev.key !== 'Spacebar') return; const k = keyOf(ev); if (!k) return; ev.preventDefault(); tap(k); };
      svg.addEventListener('pointerdown', onDown);
      svg.addEventListener('keydown', onKey);
      let ro = null, lastW = 0, lastH = 0, timer = null;
      const reflow = () => { if (dead) return; const [w, h] = stageBox(); if (Math.abs(w - lastW) > 6 || Math.abs(h - lastH) > 6) { lastW = w; lastH = h; draw(); } };
      if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(reflow, 60); }); ro.observe(root); }
      const b0 = stageBox(); lastW = b0[0]; lastH = b0[1];
      draw();
      later(draw, 140);
      later(draw, 420);
      return { destroy() { dead = true; timers.forEach(clearTimeout); clearTimeout(timer); if (ro) ro.disconnect(); svg.removeEventListener('pointerdown', onDown); svg.removeEventListener('keydown', onKey); } };
    },
  });
})();
