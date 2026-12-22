// Template: Line up. A numbered rail of empty places, and a trough of shuffled slips at the bottom. Tap a slip, then
// the place it belongs in (either order, mouse, touch or keyboard); tap a placed slip to take it back. The brass Check
// key says how many places are right without naming which, and after a wrong check it marks the first place that is
// out of line. A cycle (cyclic: true) accepts any starting point, because a life cycle has no first step.
// Config: { items: [{ id, text: {en,hi} }] in the correct order (3-10), cyclic?: boolean }
(function () {
  const { esc } = window.NCA_LIB;
  const ID_RE = /^[A-Za-z0-9_-]{1,32}$/;
  const isText = (x) => x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() && x.hi.trim();
  const DEV = /[\u0900-\u097F]/;
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  // Deterministic deal that never hands the slips over in the authored order, nor (for a cycle) in any rotation of it.
  function deal(n, seed, cyclic) {
    let a = seed >>> 0;
    const rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let x = a; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    const p = Array.from({ length: n }, (_, i) => i);
    const bad = (q) => { for (let r = 0; r < (cyclic ? n : 1); r++) { let ok = true; for (let i = 0; i < n; i++) if (q[i] !== (i + r) % n) { ok = false; break; } if (ok) return true; } return false; };
    for (let tries = 0; tries < 60; tries++) {
      for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
      if (!bad(p)) break;
    }
    return p;
  }

  const CSS = `
.lu { display: block; height: 100%; min-height: 0; }
.lu-svg { display: block; width: 100%; height: 100%; max-height: 100%; min-height: 0; touch-action: manipulation; }
.lu-svg text { font-family: var(--font-body, system-ui); }
.lu-tile { cursor: pointer; }
.lu-tile:focus-visible, .lu-hit:focus-visible { outline: 3px solid #FF7A1A; outline-offset: 3px; border-radius: 10px; }
.lu-shake { animation: lu-shake .42s ease; }
.lu-pop { animation: lu-pop .45s ease; }
@keyframes lu-shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-6px); } 45% { transform: translateX(5px); } 70% { transform: translateX(-3px); } }
@keyframes lu-pop { 0% { transform: scale(.92); } 60% { transform: scale(1.04); } 100% { transform: scale(1); } }
@media (prefers-reduced-motion: reduce) { .lu-shake, .lu-pop { animation: none; } }
`;

  NCA_T.register({
    meta: {"colour": "#0F766E", "tier": "mid", "name": {"en": "Line up", "hi": "क्रम में लगाओ"}, "about": {"en": "A numbered rail of empty places and a trough of shuffled slips. Tap a slip, then the place it belongs in, and the brass Check key says how many places are right.", "hi": "क्रमांकित खाली जगहें और नीचे बिखरी पर्चियाँ। एक पर्ची छुओ, फिर उसकी जगह, और पीतल की जाँच कुंजी बताती है कि कितनी जगहें सही हैं।"}, "subjects": "any subject 3-8 (steps of a process, a story, a cycle)", "config": "{ items: 3-10 of { id, text }, cyclic?: boolean }", "targets": ["item:*", "slot:*", "check", "reset"], "events": ["placed:*", "ordered", "wrong-order"], "notes": "Slips are dealt in a fixed order that is never the authored order, and for a cycle never a rotation of it, so the trough never reads out the answer."},
    id: 'lineup',
    css: CSS,

    validate(c) {
      const e = [];
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object { items, cyclic? }'];
      Object.keys(c).forEach((k) => { if (k !== 'items' && k !== 'cyclic') e.push('unknown key: ' + k + ' (use items, cyclic)'); });
      if (c.cyclic != null && typeof c.cyclic !== 'boolean') e.push('cyclic must be true or false');
      if (!Array.isArray(c.items) || c.items.length < 3 || c.items.length > 10) { e.push('items: 3 to 10 steps in the correct order'); return e; }
      const ids = new Set(), texts = new Set();
      c.items.forEach((it, i) => {
        const w = 'items[' + i + ']';
        if (!it || typeof it !== 'object') { e.push(w + ': an object { id, text }'); return; }
        Object.keys(it).forEach((k) => { if (k !== 'id' && k !== 'text') e.push(w + ': unknown key ' + k); });
        if (typeof it.id !== 'string' || !ID_RE.test(it.id)) e.push(w + ': id must be letters, digits, - or _ (1 to 32)');
        else if (ids.has(it.id)) e.push(w + ': duplicate id ' + it.id);
        else ids.add(it.id);
        if (!isText(it.text)) e.push(w + '.text: needs {en, hi}, both non-empty');
        else {
          if (it.text.en.length > 80 || it.text.hi.length > 90) e.push(w + '.text: at most 80 characters in English');
          if (it.text.hi !== it.text.en && !DEV.test(it.text.hi) && /[A-Za-z]/.test(it.text.hi)) e.push(w + '.text: the hi text must be in Devanagari');
          const key = it.text.en.trim().toLowerCase();
          if (texts.has(key)) e.push(w + '.text: the same step text appears twice');
          texts.add(key);
        }
      });
      return e;
    },

    keys(c) {
      const items = (c && Array.isArray(c.items) ? c.items : []).filter((d) => d && typeof d.id === 'string').map((d) => d.id);
      const n = items.length, slots = [];
      for (let i = 1; i <= n; i++) slots.push('slot:' + i);
      return { targets: ['item:*'].concat(items.map((i) => 'item:' + i), slots, ['check', 'reset']), events: items.map((i) => 'placed:' + i).concat(items.map((i) => 'picked:' + i), ['ordered', 'wrong-order']) };
    },

    demo: {
      items: [
        { id: 's1', text: { en: 'Fill the pot with water', hi: 'बर्तन में पानी भरो' } },
        { id: 's2', text: { en: 'Light the stove', hi: 'चूल्हा जलाओ' } },
        { id: 's3', text: { en: 'Boil the water', hi: 'पानी उबालो' } },
        { id: 's4', text: { en: 'Add the tea leaves', hi: 'चाय की पत्ती डालो' } },
      ],
    },

    mount(root, config, api) {
      const t = (x) => api.t(x);
      const T = (en, hi) => t({ en, hi });
      const items = config.items;
      const n = items.length;
      const cyclic = !!config.cyclic;
      const byId = Object.fromEntries(items.map((it) => [it.id, it]));
      const order = deal(n, hash(items.map((it) => it.id).join('|')), cyclic);
      const S = { slots: new Array(n).fill(null), tray: order.map((i) => items[i].id), sel: null, fb: null, fbKind: '', bad: -1, fresh: null };
      let H = 430, geo = null, dead = false;
      const timers = [];
      const later = (fn, ms) => { const id = setTimeout(() => { if (!dead) fn(); }, ms); timers.push(id); return id; };

      root.innerHTML = `<div class="lu"><svg class="lu-svg" role="group" aria-label="${esc(T('Put the steps in order', 'स्टेप्स को क्रम में लगाओ'))}"></svg></div>`;
      const svg = root.querySelector('svg');
      const filled = () => S.slots.filter(Boolean).length;
      const idxOf = (id) => items.findIndex((it) => it.id === id);

      function stageBox() { const st = (root.closest && root.closest('#stage')) || root; return [st.clientWidth || 0, st.clientHeight || 0]; }
      function sceneH() { const [w, h] = stageBox(); if (w > 40 && h > 40) return Math.max(360, Math.min(700, Math.round((370 * h) / w))); return 430; }
      function wrapLines(text, maxW, fs, maxLines) {
        const budget = Math.max(4, Math.floor(maxW / (fs * 0.56)));
        const words = String(text).split(/\s+/), lines = [];
        let cur = '';
        words.forEach((w) => { const nx = cur ? cur + ' ' + w : w; if (nx.length > budget && cur) { lines.push(cur); cur = w; } else cur = nx; });
        if (cur) lines.push(cur);
        if (lines.length > maxLines) { const keep = lines.slice(0, maxLines); keep[maxLines - 1] = keep[maxLines - 1].replace(/.{2}$/, '…'); return keep; }
        return lines;
      }
      const woodDefs = (u) => `<defs>
        <linearGradient id="${u}-wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2D3A6"/><stop offset=".6" stop-color="#D8A468"/><stop offset="1" stop-color="#B8814A"/></linearGradient>
        <linearGradient id="${u}-pp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFDF7"/><stop offset="1" stop-color="#F1E8D7"/></linearGradient>
        <linearGradient id="${u}-br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7DFA0"/><stop offset=".55" stop-color="#D9A441"/><stop offset="1" stop-color="#A9761F"/></linearGradient>
        <filter id="${u}-sh" x="-30%" y="-30%" width="170%" height="180%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#0F172A" flood-opacity=".22"/></filter>
      </defs>`;
      const linesSVG = (lines, cx, y0, fs, fill) => lines.map((ln, k) => `<text x="${cx}" y="${y0 + k * (fs + 3)}" font-size="${fs}" font-weight="700" text-anchor="middle" fill="${fill}">${esc(ln)}</text>`).join('');

      function layout() {
        H = sceneH();
        const W = 370, plateTop = 4, plateH = 54;
        const k = Math.max(1, S.tray.length);
        const rowsWanted = k > 4 ? 3 : k > 2 ? 2 : 1;
        const trayH = Math.min(Math.round(H * 0.42), rowsWanted * 46 + 14);
        const railTop = plateTop + plateH + 8;
        const railBot = H - trayH - 8;
        const railH = railBot - railTop;
        const slotH = railH / n;
        geo = { W, H, plateTop, plateH, railTop, railBot, slotH, trayTop: railBot + 6, trayH: H - railBot - 10 };
      }

      function draw() {
        if (dead) return;
        layout();
        const { W, plateTop, railTop, slotH, trayTop, trayH } = geo;
        const u = 'lu' + (draw.uid || (draw.uid = Math.floor(Math.random() * 1e6)));
        const ink = '#2A1B08';
        let rail = '', trough = '';
        // ---- the numbered rail
        const textFs = Math.max(9.5, Math.min(12.5, slotH * 0.30));
        for (let i = 0; i < n; i++) {
          const y = railTop + i * slotH, h = slotH - 6;
          const id = S.slots[i];
          const bad = S.bad === i;
          const selSlot = S.sel != null && !id;
          rail += `<g class="lu-tile${bad ? ' lu-shake' : ''}${S.fresh === id ? ' lu-pop' : ''}" data-key="slot:${i + 1}" role="button" tabindex="0" aria-label="${esc(T('Place', 'जगह') + ' ' + (i + 1))}">
            <rect x="8" y="${y}" width="26" height="${h}" rx="6" fill="url(#${u}-br)" stroke="#7A5A12" stroke-width="1.4"/>
            <text x="21" y="${y + h / 2 + 5}" font-size="13" font-weight="800" text-anchor="middle" fill="#3A2A05">${i + 1}</text>
            <rect x="40" y="${y}" width="${W - 50}" height="${h}" rx="8" fill="${id ? '#FFFDF7' : '#F6F1E7'}" stroke="${bad ? '#B3261E' : selSlot ? '#B8860B' : '#C9BFA8'}" stroke-width="${bad ? 2.6 : selSlot ? 2.2 : 1.6}" ${id ? '' : 'stroke-dasharray="5 4"'}/>
            ${id ? linesSVG(wrapLines(api.t(byId[id].text), W - 74, textFs, 2), 40 + (W - 50) / 2, y + h / 2 - ((wrapLines(api.t(byId[id].text), W - 74, textFs, 2).length - 1) * (textFs + 3)) / 2 + textFs * 0.35, textFs, ink) : ''}
          </g>`;
        }
        // ---- the trough of slips, and the two keys
        const keyW = 54, keyX = W - keyW - 8;
        const k = S.tray.length;
        const rows = k > 4 ? 3 : k > 2 ? 2 : 1;
        const cols = Math.max(1, Math.ceil(k / rows));
        const availW = keyX - 14, availH = trayH - 8;
        const slipW = Math.min(120, (availW - 6) / cols);
        const slipH = Math.min(46, availH / rows - 4);
        const slipLines = slipH >= 40 ? 3 : 2;
        const slipFs = Math.max(8.5, Math.min(10, (slipH - 8) / slipLines - 1.5));
        S.tray.forEach((id, j) => {
          const r = Math.floor(j / cols), c = j % cols;
          const x = 12 + c * (slipW + 4), y = trayTop + 5 + r * (slipH + 4);
          const sel = S.sel === id;
          trough += `<g class="lu-tile${sel ? ' lu-pop' : ''}" data-key="item:${esc(id)}" role="button" tabindex="0" aria-pressed="${sel}" filter="url(#${u}-sh)">
            <rect x="${x}" y="${y}" width="${slipW}" height="${slipH}" rx="7" fill="url(#${u}-pp)" stroke="${sel ? '#B8860B' : '#B9AE96'}" stroke-width="${sel ? 2.6 : 1.6}"/>
            ${linesSVG(wrapLines(api.t(byId[id].text), slipW - 10, slipFs, slipLines), x + slipW / 2, y + slipH / 2 - ((wrapLines(api.t(byId[id].text), slipW - 10, slipFs, slipLines).length - 1) * (slipFs + 3)) / 2 + slipFs * 0.35, slipFs, ink)}
          </g>`;
        });
        trough += `<g class="lu-hit" data-key="check" role="button" tabindex="0" aria-label="${esc(T('Check', 'जाँच'))}">
            <rect x="${keyX}" y="${trayTop + 6}" width="${keyW}" height="34" rx="8" fill="url(#${u}-br)" stroke="#7A5A12" stroke-width="1.6"/>
            <rect x="${keyX + 2}" y="${trayTop + 8}" width="${keyW - 4}" height="29" rx="6" fill="none" stroke="#FFF6DC" stroke-width="1" opacity=".5"/>
            <text x="${keyX + keyW / 2}" y="${trayTop + 28}" font-size="12" font-weight="800" text-anchor="middle" fill="#3A2A05">${esc(T('check', 'जाँच'))}</text></g>
          <g class="lu-hit" data-key="reset" role="button" tabindex="0" aria-label="${esc(T('Start again', 'फिर से'))}">
            <rect x="${keyX}" y="${trayTop + 46}" width="${keyW}" height="34" rx="8" fill="url(#${u}-wd)" stroke="#8A5A2B" stroke-width="1.6"/>
            <rect x="${keyX + 2}" y="${trayTop + 48}" width="${keyW - 4}" height="29" rx="6" fill="none" stroke="#FFF6DC" stroke-width="1" opacity=".5"/>
            <text x="${keyX + keyW / 2}" y="${trayTop + 68}" font-size="12" font-weight="800" text-anchor="middle" fill="#3B2412">${esc(T('again', 'फिर से'))}</text></g>`;
        const head = S.fb ? S.fb : T('Tap a slip, then the place it belongs in.', 'एक पर्ची छुओ, फिर उसकी जगह।');
        const count = T(filled() + ' of ' + n + ' in place', filled() + ' / ' + n + ' जगहें भरीं');
        const edge = S.fbKind === 'good' ? '#0F766E' : S.fbKind === 'bad' ? '#B3261E' : '#7A5A12';
        const face = S.fbKind === 'good' ? '#0F766E' : S.fbKind === 'bad' ? '#B3261E' : '#3A2A05';
        const headLines = wrapLines(head, W - 34, 13, 2);
        const hy = headLines.length > 1 ? plateTop + 19 : plateTop + 24;
        const headSVG = headLines.map((ln, q) => `<text x="${W / 2}" y="${hy + q * 15}" font-size="13.5" font-weight="800" text-anchor="middle" fill="${face}">${esc(ln)}</text>`).join('');
        const cy = plateTop + (headLines.length > 1 ? 47 : 41);
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.innerHTML = `${woodDefs(u)}
          <rect x="6" y="${plateTop}" width="${W - 12}" height="${geo.plateH}" rx="10" fill="#FFF9EA" stroke="${edge}" stroke-width="1.8"/>
          <rect x="8" y="${plateTop + 2}" width="${W - 16}" height="${geo.plateH - 4}" rx="9" fill="none" stroke="#F3E4BE" stroke-width="1"/>
          ${headSVG}
          <text x="${W / 2}" y="${cy}" font-size="11" font-weight="700" text-anchor="middle" fill="#6B6152">${esc(count)}</text>
          ${rail}
          <rect x="6" y="${trayTop}" width="${W - 12}" height="${trayH}" rx="10" fill="#EFE3CC" stroke="#C9BFA8" stroke-width="1.4"/>
          <rect x="8" y="${trayTop + 2}" width="${W - 16}" height="${trayH - 4}" rx="9" fill="none" stroke="#FBF3E2" stroke-width="1" opacity=".8"/>
          ${trough}`;
      }

      function say(kind, en, hi) { S.fbKind = kind; S.fb = T(en, hi); }
      function place(id, i) {
        const at = S.slots.indexOf(id);
        if (at >= 0) S.slots[at] = null;
        const had = S.slots[i];
        S.slots[i] = id;
        if (had && at < 0) S.tray.push(had);
        if (had && at >= 0) S.tray.push(had);
        S.tray = S.tray.filter((x) => x !== id);
        S.sel = null; S.bad = -1; S.fresh = id;
        say('', 'Tap the next slip.', 'अगली पर्ची छुओ।');
        draw();
        api.record(T('Placed a step in place ', 'एक स्टेप जगह ') + (i + 1));
        api.emit('placed:' + id);
        // Same as sequence: the board says when the order is complete, so a guided step can name `item:*` and wait for
        // `ordered` instead of needing one named step per slip. `ordered` was reachable only through a Check press,
        // which the gate refuses at any step that names an item. (18 Dec 2026)
        if (filled() === n && correct() === n) api.emit('ordered');
        later(() => { if (S.fresh === id) { S.fresh = null; draw(); } }, 460);
      }
      function takeBack(i) {
        const id = S.slots[i];
        if (!id) return;
        S.slots[i] = null; S.tray.push(id); S.sel = id; S.bad = -1;
        say('', 'Now tap the place for it.', 'अब इसकी जगह छुओ।');
        draw();
      }
      function correct() {
        const got = S.slots.map((id) => (id ? idxOf(id) : -1));
        if (got.some((v) => v < 0)) return 0;
        let best = 0;
        for (let r = 0; r < (cyclic ? n : 1); r++) {
          let c = 0;
          for (let i = 0; i < n; i++) if (got[i] === (i + r) % n) c++;
          if (c > best) best = c;
        }
        return best;
      }
      function check() {
        if (!api.allowed('check')) { api.nudge(); return; }
        if (filled() < n) {
          say('bad', 'Fill every place first.', 'पहले सारी जगहें भरो।');
          draw();
          api.toast ? api.toast(T('Fill every place first.', 'पहले सारी जगहें भरो।')) : null;
          return;
        }
        const right = correct();
        if (right === n) {
          say('good', 'In order. Every step is in its place.', 'क्रम सही है। हर स्टेप अपनी जगह पर है।');
          draw(); api.emit('ordered'); api.celebrate(); api.speak(T('In order.', 'क्रम सही है।'));
          return;
        }
        // mark the first place that is out of line, without naming the right answer
        const got = S.slots.map((id) => idxOf(id));
        let bad = 0;
        for (let r = 0; r < (cyclic ? n : 1); r++) { let c = 0; for (let i = 0; i < n; i++) if (got[i] === (i + r) % n) c++; if (c >= right) { for (let i = 0; i < n; i++) if (got[i] !== (i + r) % n) { bad = i; break; } break; } }
        S.bad = bad;
        say('bad', right + ' of ' + n + ' places are right. Look at ' + (bad + 1) + '.', right + ' / ' + n + ' जगहें सही हैं। ' + (bad + 1) + ' देखो।');
        draw();
        api.record(T('Checked: ', 'जाँच: ') + right + '/' + n);
        api.emit('wrong-order');
        later(() => { S.bad = -1; draw(); }, 1400);
      }
      function reset() {
        if (!api.allowed('reset')) { api.nudge(); return; }
        S.slots = new Array(n).fill(null);
        S.tray = order.map((i) => items[i].id);
        S.sel = null; S.bad = -1; S.fb = null; S.fbKind = ''; S.fresh = null;
        draw();
        api.record(T('Started again', 'फिर से शुरू किया'));
      }
      function tap(key) {
        if (dead) return;
        if (key === 'check') { check(); return; }
        if (key === 'reset') { reset(); return; }
        const cut = key.indexOf(':'), side = key.slice(0, cut), val = key.slice(cut + 1);
        const slotStep = () => { for (let i = 1; i <= n; i++) if (api.allowed('slot:' + i)) return true; return false; };
        const partnerOk = (side === 'slot' && S.sel != null && api.allowed('item:' + S.sel)) || (side === 'item' && slotStep());
        if (!api.allowed(key) && !partnerOk) { api.nudge(); return; }
        if (side === 'item') {
          if (S.sel === val) { S.sel = null; draw(); return; }
          S.sel = val;
          api.emit('picked:' + val);
          S.fbKind = ''; S.fb = api.t(byId[val].text);
          draw();
          return;
        }
        const i = parseInt(val, 10) - 1;
        if (!(i >= 0 && i < n)) return;
        if (S.sel) { place(S.sel, i); return; }
        if (S.slots[i]) { takeBack(i); return; }
        say('', 'Tap a slip first, then its place.', 'पहले पर्ची छुओ, फिर उसकी जगह।');
        draw();
      }
      const keyOf = (ev) => { const el = ev.target && ev.target.closest ? ev.target.closest('[data-key]') : null; return el ? el.getAttribute('data-key') : null; };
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
