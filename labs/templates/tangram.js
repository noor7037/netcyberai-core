// Template: Tangram. The seven pieces are handed over one at a time. A piece starts on the table, turned away from
// its home; tap it (or press turn) to rotate it by 45°, drag it into the square and it snaps home when it fits.
// The pieces, their home slots and the square they fill are computed from the classic 4 x 4 tangram, so the
// finished figure is the square by construction - the check is that every piece sits on its own slot.
(function () {
  const { esc } = window.NCA_LIB;

  const V = (x, y) => ({ x, y });
  const sub = (a, b) => V(a.x - b.x, a.y - b.y);
  const add = (a, b) => V(a.x + b.x, a.y + b.y);
  const cen = (pts) => { let x = 0, y = 0; pts.forEach((p) => { x += p.x; y += p.y; }); return V(x / pts.length, y / pts.length); };

  // The classic seven pieces of the 4 x 4 square, in square units.
  const PIECES = [
    { n: { en: 'large triangle', hi: 'बड़ा त्रिभुज' }, p: [V(0, 0), V(4, 0), V(2, 2)], fill: '#F7A8B8', edge: '#B23A55' },
    { n: { en: 'large triangle', hi: 'बड़ा त्रिभुज' }, p: [V(0, 0), V(2, 2), V(0, 4)], fill: '#9FD3F2', edge: '#1F6E96' },
    { n: { en: 'medium triangle', hi: 'मध्यम त्रिभुज' }, p: [V(2, 4), V(4, 4), V(4, 2)], fill: '#FFD98A', edge: '#B57A0E' },
    { n: { en: 'square', hi: 'वर्ग' }, p: [V(3, 1), V(4, 2), V(3, 3), V(2, 2)], fill: '#BDE5B4', edge: '#3E7A38' },
    { n: { en: 'small triangle', hi: 'छोटा त्रिभुज' }, p: [V(4, 0), V(4, 2), V(3, 1)], fill: '#D6C6F5', edge: '#5B44A8' },
    { n: { en: 'small triangle', hi: 'छोटा त्रिभुज' }, p: [V(1, 3), V(2, 2), V(3, 3)], fill: '#FBC79B', edge: '#A85B22' },
    { n: { en: 'parallelogram', hi: 'समांतर चतुर्भुज' }, p: [V(0, 4), V(1, 3), V(3, 3), V(2, 4)], fill: '#A8E6DE', edge: '#1F7A6C' },
  ].map((q, i) => {
    const c = cen(q.p);
    return { ...q, i, home: q.p.map((p) => sub(p, c)), hc: c };
  });

  // hand them over in an order that builds from the big pieces, and start each one turned away from home
  const ORDER = [0, 1, 2, 3, 4, 5, 6];
  const START_ANG = [315, 315, 315, 45, 315, 315, 135];

  const rot = (p, deg) => {
    const r = (deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
    return V(p.x * c - p.y * s, p.x * s + p.y * c);
  };

  const CSS = `
.tg { display: block; height: 100%; min-height: 0; }
.tg-svg { display: block; width: 100%; height: 100%; max-height: 100%; min-height: 0; touch-action: none; }
.tg-svg text { font-family: var(--font-body, system-ui); }
.tg-pc { cursor: grab; }
.tg-pc:active { cursor: grabbing; }
.tg-tile { cursor: pointer; }
.tg-tile:focus-visible, .tg-pc:focus-visible { outline: 3px solid #FF7A1A; outline-offset: 3px; border-radius: 10px; }
`;

  NCA_T.register({
    meta: { "colour": "#7C5CBF", "tier": "mid", "name": { "en": "Tangram", "hi": "टैनग्राम" }, "about": { "en": "The seven tangram pieces come one at a time. Turn each piece with the brass key and drag it into the square; it snaps home when it fits.", "hi": "टैनग्राम के सात टुकड़े एक-एक करके आते हैं। पीतल की कुंजी से टुकड़ा घुमाओ और वर्ग में खिसकाओ; सही जगह पर वह बैठ जाता है।" }, "subjects": "maths 3–8 (tangram, angles, area)", "config": "{ mode: 'tangram', task: 'square' }", "targets": ["piece:*", "turn", "again"], "events": ["placed", "constructed"], "notes": "The seven pieces are the classic dissection of the 4 x 4 square, so a finished picture is the square by construction; a piece locks only on its own slot at a whole turn." },
    id: 'tangram',
    css: CSS,

    validate(c) {
      const e = [];
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object { mode, task }'];
      Object.keys(c).forEach((k) => { if (!['mode', 'task'].includes(k)) e.push('unknown key: ' + k); });
      if (c.mode !== 'tangram') e.push("mode: only 'tangram' is built so far");
      if (c.task !== 'square') e.push("task: only 'square' is built so far");
      return e;
    },

    keys() {
      return { targets: ['piece:*', 'turn', 'again'], events: ['placed', 'constructed'] };
    },

    demo: { mode: 'tangram', task: 'square' },

    mount(root, config, api) {
      const t = (x) => api.t(x);
      const T = (en, hi) => t({ en, hi });
      const S = { at: 0, ang: 0, pos: null, placed: [], drag: null, said: false, fb: null, fbKind: '' };
      let H = 430, geo = null, dead = false;
      const timers = [];
      const later = (fn, ms) => { const id = setTimeout(() => { if (!dead) fn(); }, ms); timers.push(id); return id; };
      root.innerHTML = `<div class="tg"><svg class="tg-svg" role="group" aria-label="${esc(T('Tangram', 'टैनग्राम'))}"></svg></div>`;
      const svg = root.querySelector('svg');
      function stageBox() { const st = (root.closest && root.closest('#stage')) || root; return [st.clientWidth || 0, st.clientHeight || 0]; }
      function sceneH() { const [w, h] = stageBox(); if (w > 40 && h > 40) return Math.max(360, Math.min(700, Math.round((370 * h) / w))); return 430; }
      const wrap = (text, maxW, fs) => { const b = Math.max(6, Math.floor(maxW / (fs * 0.56))); const out = []; let cur = ''; String(text).split(/\s+/).forEach((w) => { const nx = cur ? cur + ' ' + w : w; if (nx.length > b && cur) { out.push(cur); cur = w; } else cur = nx; }); if (cur) out.push(cur); return out; };
      const defs = (u) => `<defs>
        <linearGradient id="${u}-br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7DFA0"/><stop offset=".55" stop-color="#D9A441"/><stop offset="1" stop-color="#A9761F"/></linearGradient>
        <linearGradient id="${u}-wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2D3A6"/><stop offset=".6" stop-color="#D8A468"/><stop offset="1" stop-color="#B8814A"/></linearGradient>
        <filter id="${u}-sh" x="-30%" y="-30%" width="170%" height="180%"><feDropShadow dx="0" dy="3" stdDeviation="2.4" flood-color="#0F172A" flood-opacity=".28"/></filter>
      </defs>`;

      const curPiece = () => PIECES[ORDER[S.at]];
      const homePts = (pc) => pc.home.map((p) => V(p.x + pc.hc.x, p.y + pc.hc.y));
      function piecePts(pc, ang, pos) { return pc.home.map((p) => add(rot(p, ang), pos)); }

      function resetPiece() {
        const pc = curPiece();
        S.ang = START_ANG[pc.i] || 90;
        S.pos = null; // draw() parks it on the tray at the square's own scale
        S.drag = null;
      }

      function draw() {
        if (dead) return;
        H = sceneH();
        const W = 370, plateTop = 4, plateH = 54, keyH = 46;
        geo = { W, H, plateTop, plateH, keyTop: H - keyH - 4 };
        const boardTop = plateTop + plateH + 8, boardBot = geo.keyTop - 8, boardH = boardBot - boardTop;
        // the square takes the top of the board and a tray strip under it holds the piece, so a piece is never
        // drawn at a different scale from the square it has to fill
        // the tray is reserved out of the square's size: trayH stays at least as tall as the square, so a piece
        // parked on the tray can never reach the key row
        const s = Math.max(120, Math.min(W - 56, Math.floor((boardH - 12) / 2.06)));
        const k = s / 4;
        const sx = (W - s) / 2, sy = boardTop;
        const trayTop = sy + s + 12, trayH = boardBot - trayTop;
        // the tray hugs the piece rather than the stage: a piece is at most s wide, so s + 40 centred is the shelf
        const trayW = Math.min(W - 20, s + 40);
        geo.sq = { x: sx, y: sy, k };
        geo.tray = { x: (W - trayW) / 2, y: trayTop, w: trayW, h: trayH };
        geo.bounds = { l: (10 - sx) / k, r: (W - 10 - sx) / k, t: (boardTop - sy) / k, b: (boardBot - sy) / k };
        if (!S.pos) S.pos = V((W / 2 - sx) / k, (trayTop + trayH / 2 - sy) / k);
        const u = 'tg' + (draw.uid || (draw.uid = Math.floor(Math.random() * 1e6)));
        const U = (p) => V(sx + p.x * k, sy + p.y * k);

        const done = S.at >= ORDER.length;
        let placedSVG = '';
        S.placed.forEach((i) => {
          const pc = PIECES[i];
          const pts = homePts(pc).map((p) => U(p)).map((p) => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ');
          placedSVG += `<polygon points="${pts}" fill="${pc.fill}" stroke="${pc.edge}" stroke-width="1.8" stroke-linejoin="round"/>`;
        });

        let liveSVG = '';
        if (!done) {
          const pc = curPiece();
          const pts = piecePts(pc, S.ang, S.pos).map((p) => U(p)).map((p) => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ');
          liveSVG = `<g class="tg-pc" data-key="piece:${pc.i}" role="button" tabindex="0" filter="url(#${u}-sh)" aria-label="${esc(api.t(pc.n))}">
            <polygon points="${pts}" fill="${pc.fill}" stroke="${pc.edge}" stroke-width="2.6" stroke-linejoin="round"/>
          </g>`;
        }

        const nameNow = done ? T('all seven pieces', 'सातों टुकड़े') : api.t(curPiece().n);
        const head = S.fb || (done
          ? T('All seven pieces make the square.', 'सातों टुकड़े मिलकर वर्ग बनाते हैं।')
          : T('Turn it and drag it into the square.', 'इसे घुमाओ और वर्ग में खिसकाओ।'));
        const sub = done
          ? T('5 triangles, 1 square, 1 parallelogram', '5 त्रिभुज, 1 वर्ग, 1 समांतर चतुर्भुज')
          : T('piece ' + Math.min(S.at + 1, 7) + ' of 7 · ' + nameNow, 'टुकड़ा ' + Math.min(S.at + 1, 7) + '/7 · ' + nameNow);
        const edge = S.fbKind === 'good' ? '#0F766E' : '#7A5A12';
        const face = S.fbKind === 'good' ? '#0F766E' : '#3A2A05';
        const hl = wrap(head, W - 34, 13);

        const turnOn = !done;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.innerHTML = `${defs(u)}
          <rect x="6" y="${plateTop}" width="${W - 12}" height="${plateH}" rx="10" fill="#FFF9EA" stroke="${edge}" stroke-width="1.8"/>
          ${hl.slice(0, 2).map((ln, q) => `<text x="${W / 2}" y="${plateTop + (hl.length > 1 ? 19 : 24) + q * 15}" font-size="13.5" font-weight="800" text-anchor="middle" fill="${face}">${esc(ln)}</text>`).join('')}
          <text x="${W / 2}" y="${plateTop + (hl.length > 1 ? 47 : 41)}" font-size="11" font-weight="700" text-anchor="middle" fill="#6B6152">${esc(sub)}</text>
          <rect x="${sx}" y="${sy}" width="${s}" height="${s}" fill="#F4F1FF" stroke="#4B3A8F" stroke-width="2.2" stroke-dasharray="7 6" rx="2"/>
          <rect x="${geo.tray.x}" y="${geo.tray.y}" width="${geo.tray.w}" height="${geo.tray.h}" rx="9" fill="#FBF4E4" stroke="#C9B48A" stroke-width="1.4"/>
          ${done ? (() => {
            const lines = wrap(T('No gap, no overlap: the seven pieces fill the square.', 'न कोई जगह खाली, न कोई टुकड़ा ऊपर: सातों टुकड़े वर्ग भर देते हैं।'), geo.tray.w - 18, 11.5).slice(0, 5);
            const y0 = geo.tray.y + geo.tray.h / 2 - (lines.length - 1) * 7;
            return lines.map((ln, q) => `<text x="${geo.tray.x + geo.tray.w / 2}" y="${(y0 + q * 14).toFixed(1)}" font-size="11.5" font-weight="800" text-anchor="middle" fill="#6B6152">${esc(ln)}</text>`).join('');
          })() : ''}
          ${placedSVG}
          ${liveSVG}
          <g class="tg-tile" data-key="turn" role="button" tabindex="0" opacity="${turnOn ? 1 : .45}" aria-label="${esc(T('Turn the piece 45 degrees', 'टुकड़े को 45 डिग्री घुमाओ'))}">
            <rect x="12" y="${geo.keyTop + 4}" width="126" height="34" rx="8" fill="url(#${u}-br)" stroke="#7A5A12" stroke-width="1.6"/>
            <text x="75" y="${geo.keyTop + 27}" font-size="13" font-weight="800" text-anchor="middle" fill="#3A2A05">${esc(T('turn 45°', '45° घुमाओ'))}</text>
          </g>
          <g class="tg-tile" data-key="again" role="button" tabindex="0" aria-label="${esc(T('Start the square again', 'वर्ग फिर से शुरू करो'))}">
            <rect x="${W - 112}" y="${geo.keyTop + 4}" width="100" height="34" rx="8" fill="url(#${u}-wd)" stroke="#8A5A2B" stroke-width="1.6"/>
            <text x="${W - 62}" y="${geo.keyTop + 27}" font-size="13" font-weight="800" text-anchor="middle" fill="#3B2412">${esc(T('again', 'फिर'))}</text>
          </g>`;
      }

      function turn(step) {
        if (S.at >= ORDER.length) return;
        S.ang = ((S.ang + step) % 360 + 360) % 360;
        // a piece already sitting on its own place locks the moment it faces home: turning it there is the last step
        const c = facing();
        if (c.angOk && c.d < 0.6) { placeNow(); return; }
        draw();
      }

      // the facing test is translation-free: the piece's own outline, turned by the current angle, has to sit on
      // its home outline. A square piece therefore counts as facing home at 90 degrees, a triangle does not.
      function facing() {
        const pc = curPiece();
        const turned = pc.home.map((q) => rot(q, S.ang));
        const angOk = turned.every((q) => pc.home.some((h) => Math.hypot(q.x - h.x, q.y - h.y) < 0.25));
        return { angOk, d: Math.hypot(S.pos.x - pc.hc.x, S.pos.y - pc.hc.y) };
      }
      function placeNow() {
        const pc = curPiece();
        {
          S.pos = V(pc.hc.x, pc.hc.y);
          S.placed.push(pc.i);
          S.at++;
          api.record(T('Placed the ' + pc.n.en, pc.n.hi + ' रखा'));
          api.emit('placed');
          if (S.at >= ORDER.length) {
            S.fb = T('All seven pieces make the square.', 'सातों टुकड़े मिलकर वर्ग बनाते हैं।');
            S.fbKind = 'good';
            api.record(T('Finished the tangram square', 'टैनग्राम वर्ग पूरा किया'));
            api.emit('constructed');
            api.celebrate();
          } else {
            resetPiece();
            S.fb = T('That one fits. Here is the next piece.', 'यह सही बैठा। अगला टुकड़ा यह है।');
            S.fbKind = 'good';
            later(() => { S.fb = null; S.fbKind = ''; draw(); }, 1300);
          }
        }
        draw();
      }
      function tryDrop() {
        const c = facing();
        if (c.angOk && c.d < 0.6) { placeNow(); return; }
        S.fb = c.angOk
          ? T('Not this spot. Drag it onto the dashed square.', 'यह जगह नहीं। इसे बिंदुदार वर्ग पर खिसकाओ।')
          : T('Turn it first: it is not facing the right way.', 'पहले घुमाओ: इसका रुख सही नहीं है।');
        S.fbKind = '';
        draw();
        later(() => { if (!S.fbKind) { S.fb = null; draw(); } }, 1500);
      }

      function again() {
        S.at = 0; S.placed = []; S.fb = null; S.fbKind = ''; S.said = false;
        resetPiece();
        draw();
      }

      function tap(key) {
        if (dead) return;
        if (key === 'turn') {
          if (!api.allowed('turn')) { api.nudge(); return; }
          turn(45);
          return;
        }
        if (key === 'again') {
          if (!api.allowed('again')) { api.nudge(); return; }
          again();
        }
      }

      const keyOf = (ev) => { const el = ev.target && ev.target.closest ? ev.target.closest('[data-key]') : null; return el ? el.getAttribute('data-key') : null; };
      const toUnit = (ev) => {
        const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
        const px = ((ev.clientX - r.left) / r.width) * vb.width, py = ((ev.clientY - r.top) / r.height) * vb.height;
        const s = geo.sq, k = s.k;
        return V((px - s.x) / k, (py - s.y) / k);
      };
      const onDown = (ev) => {
        if (dead) return;
        const el = ev.target && ev.target.closest ? ev.target.closest('[data-key^="piece:"]') : null;
        if (el && S.at < ORDER.length) {
          ev.preventDefault();
          if (!api.allowed('piece:' + curPiece().i)) { api.nudge(); return; }
          S.drag = { moved: 0, at: toUnit(ev), from: V(S.pos.x, S.pos.y) };
          try { el.setPointerCapture(ev.pointerId); } catch (e) { /* older engines */ }
          return;
        }
        const k = keyOf(ev);
        if (!k) return;
        ev.preventDefault();
        tap(k);
      };
      const onMove = (ev) => {
        if (!S.drag) return;
        const p = toUnit(ev);
        const dx = p.x - S.drag.at.x, dy = p.y - S.drag.at.y;
        S.drag.moved = Math.max(S.drag.moved, Math.hypot(dx, dy));
        const b = geo.bounds;
        S.pos = V(Math.max(b.l, Math.min(b.r, S.drag.from.x + dx)), Math.max(b.t, Math.min(b.b, S.drag.from.y + dy)));
        draw();
      };
      const onUp = (ev) => {
        if (!S.drag) return;
        const moved = S.drag.moved;
        S.drag = null;
        if (moved < 0.12) { turn(45); return; }
        tryDrop();
      };
      const onKey = (ev) => {
        if (ev.key !== 'Enter' && ev.key !== ' ' && ev.key !== 'Spacebar') return;
        const k = keyOf(ev);
        if (!k) return;
        ev.preventDefault();
        if (k.startsWith('piece:')) { turn(45); return; }
        tap(k);
      };

      svg.addEventListener('pointerdown', onDown);
      svg.addEventListener('pointermove', onMove);
      svg.addEventListener('pointerup', onUp);
      svg.addEventListener('pointercancel', onUp);
      svg.addEventListener('keydown', onKey);
      let ro = null, lastW = 0, lastH = 0, timer = null;
      const reflow = () => { if (dead) return; const [w, h] = stageBox(); if (Math.abs(w - lastW) > 6 || Math.abs(h - lastH) > 6) { lastW = w; lastH = h; draw(); } };
      if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(reflow, 60); }); ro.observe(root); }
      const b0 = stageBox(); lastW = b0[0]; lastH = b0[1];
      resetPiece();
      draw();
      later(draw, 140);
      later(draw, 420);
      return { destroy() { dead = true; timers.forEach(clearTimeout); clearTimeout(timer); if (ro) ro.disconnect(); svg.removeEventListener('pointerdown', onDown); svg.removeEventListener('pointermove', onMove); svg.removeEventListener('pointerup', onUp); svg.removeEventListener('pointercancel', onUp); svg.removeEventListener('keydown', onKey); } };
    },
  });
})();
