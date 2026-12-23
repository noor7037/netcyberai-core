// Template: Pair up. One rail of wooden name tags and one rail of paper slips. The child taps a tag, then the slip
// that belongs with it (either order, mouse, touch or keyboard). The two are joined by a coloured cord and the slip
// says why they belong together. A wrong pair shakes and nothing is lost. The slips are dealt in a code-made order
// that never sets a slip level with its own tag, so the layout cannot give an answer away.
// Config: { pairs: [{ id, left: {en,hi}, right: {en,hi}, why?: {en,hi} }] (3-8) }
(function () {
  const { esc } = window.NCA_LIB;
  const ID_RE = /^[A-Za-z0-9_-]{1,32}$/;
  const isText = (x) => x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() && x.hi.trim();
  const norm = (s) => String(s).trim().replace(/\s+/g, ' ').toLowerCase();
  const DEV = /[\u0900-\u097F]/;
  const PAL = ['#1D4ED8', '#0F766E', '#8B3DFF', '#E8702A', '#C2410C', '#0E7490', '#B45309', '#4338CA'];
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  // Deterministic deal with the rule that matters: every slip sits a different distance from its own tag, and never
  // level with it. One shared offset would let a child read the answer off the diagonal instead of the content.
  function deal(n, seed) {
    let a = seed >>> 0;
    const rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let x = a; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    const p = new Array(n).fill(-1);
    const usedRow = new Array(n).fill(false), usedOff = {};
    const offKey = (off) => String(off);
    function solve(i) {
      if (i === n) return true;
      const cand = [];
      for (let j = 0; j < n; j++) if (!usedRow[j] && j !== i && !usedOff[offKey(j - i)]) cand.push(j);
      for (let k = cand.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [cand[k], cand[j]] = [cand[j], cand[k]]; }
      for (const j of cand) {
        p[i] = j; usedRow[j] = true; usedOff[offKey(j - i)] = true;
        if (solve(i + 1)) return true;
        usedRow[j] = false; delete usedOff[offKey(j - i)];
      }
      return false;
    }
    if (solve(0)) return p;
    // n = 3 is the one size where no arrangement gives three different offsets, so take the best of the six:
    // most distinct offsets first, then no slip level with its tag.
    let best = null, bestScore = -1;
    const all = [], cur = [], used = new Array(n).fill(false);
    (function permute() {
      if (cur.length === n) { all.push(cur.slice()); return; }
      for (let j = 0; j < n; j++) if (!used[j]) { used[j] = true; cur.push(j); permute(); cur.pop(); used[j] = false; }
    })();
    all.forEach((q) => {
      const offs = q.map((v, i) => v - i);
      const score = (offs.includes(0) ? 0 : 20) + new Set(offs).size;
      if (score > bestScore) { bestScore = score; best = q; }
    });
    return best || p.map((_, i) => (i + 1) % n);
  }

  const CSS = `
.pu { display: block; height: 100%; min-height: 0; }
.pu-svg { display: block; width: 100%; height: 100%; max-height: 100%; min-height: 0; touch-action: manipulation; }
.pu-svg text { font-family: var(--font-body, system-ui); }
.pu-tile { cursor: pointer; }
.pu-tile:focus-visible, .pu-hit:focus-visible { outline: 3px solid #FF7A1A; outline-offset: 3px; border-radius: 10px; }
.pu-shake { animation: pu-shake .42s ease; }
.pu-pop { animation: pu-pop .5s ease; }
.pu-cord { stroke-linecap: round; fill: none; }
@keyframes pu-shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-6px); } 45% { transform: translateX(5px); } 70% { transform: translateX(-3px); } }
@keyframes pu-pop { 0% { transform: scale(.9); } 60% { transform: scale(1.05); } 100% { transform: scale(1); } }
@media (prefers-reduced-motion: reduce) { .pu-shake, .pu-pop { animation: none; } }
`;

  NCA_T.register({
    meta: {"colour": "#1D4ED8", "tier": "mid", "name": {"en": "Pair up", "hi": "जोड़ी मिलाओ"}, "about": {"en": "A rail of wooden name tags and a rail of paper slips. Tap a tag, then the slip that belongs with it, and a cord ties the two together.", "hi": "लकड़ी के नाम के टैग और कागज़ की पर्चियाँ, दो अलग तारों पर। एक टैग छुओ, फिर उससे जुड़ी पर्ची, और एक डोरी दोनों को बाँध देती है।"}, "subjects": "any subject 3-8 (a term and its partner)", "config": "{ pairs: 3-8 of { id, left, right, why? } }", "targets": ["left:*", "right:*", "reset"], "events": ["matched:*", "mismatch", "all-matched"], "notes": "Slips are dealt in a fixed order that never sets a slip level with its own tag, so the layout never gives an answer away."},
    id: 'pairup',
    css: CSS,

    validate(c) {
      const e = [];
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object { pairs }'];
      Object.keys(c).forEach((k) => { if (k !== 'pairs') e.push('unknown key: ' + k + ' (use pairs)'); });
      if (!Array.isArray(c.pairs) || c.pairs.length < 3 || c.pairs.length > 8) { e.push('pairs: 3 to 8 pairs'); return e; }
      const ids = new Set(), lefts = new Set(), rights = new Set(), all = [];
      c.pairs.forEach((p, i) => {
        const w = 'pairs[' + i + ']';
        if (!p || typeof p !== 'object') { e.push(w + ': an object { id, left, right }'); return; }
        Object.keys(p).forEach((k) => { if (!['id', 'left', 'right', 'why'].includes(k)) e.push(w + ': unknown key ' + k); });
        if (typeof p.id !== 'string' || !ID_RE.test(p.id)) e.push(w + ': id must be letters, digits, - or _ (1 to 32)');
        else if (ids.has(p.id)) e.push(w + ': duplicate id ' + p.id);
        else ids.add(p.id);
        ['left', 'right'].forEach((s) => {
          if (!isText(p[s])) e.push(w + '.' + s + ': needs {en, hi}, both non-empty');
          else if (p[s].en.length > 90 || p[s].hi.length > 90) e.push(w + '.' + s + ': at most 90 characters');
          else if (p[s].hi !== p[s].en && !DEV.test(p[s].hi) && /[A-Za-z]/.test(p[s].hi)) e.push(w + '.' + s + ': the hi text must be in Devanagari');
        });
        if (p.why != null) {
          if (!isText(p.why)) e.push(w + '.why: needs {en, hi}, both non-empty');
          else if (p.why.en.length > 200 || p.why.hi.length > 220) e.push(w + '.why: at most 200 characters in English');
        }
        if (isText(p.left) && isText(p.right)) {
          const l = norm(p.left.en), r = norm(p.right.en);
          if (lefts.has(l)) e.push(w + '.left: the same left text appears twice');
          if (rights.has(r)) e.push(w + '.right: the same right text appears twice (a slip must have exactly one partner)');
          if (l === r) e.push(w + ': left and right are the same text');
          lefts.add(l); rights.add(r); all.push([l, r, i]);
        }
      });
      all.forEach(([l, , i]) => all.forEach(([, r, j]) => { if (i !== j && l === r) e.push('pairs[' + i + '].left equals pairs[' + j + '].right: the child could not tell which is which'); }));
      return e;
    },

    keys(c) {
      const ids = ((c && Array.isArray(c.pairs) && c.pairs) || []).map((p) => p && p.id).filter((x) => typeof x === 'string');
      return { targets: ['left:*', 'right:*'].concat(ids.map((id) => 'left:' + id), ids.map((id) => 'right:' + id), ['reset']), events: ids.map((id) => 'matched:' + id).concat(ids.map((id) => 'picked:' + id), ['mismatch', 'all-matched']) };
    },

    demo: {
      pairs: [
        { id: 'p1', left: { en: '35 + 20 = 55', hi: '35 + 20 = 55' }, right: { en: '55 − 20 = 35', hi: '55 − 20 = 35' }, why: { en: 'Take away the number you added and you are back at 35.', hi: 'जो संख्या जोड़ी थी उसे घटाओ तो वापस 35 मिल जाता है।' } },
        { id: 'p2', left: { en: '48 + 17 = 65', hi: '48 + 17 = 65' }, right: { en: '65 − 48 = 17', hi: '65 − 48 = 17' }, why: { en: 'Taking away one of the two parts leaves the other part.', hi: 'दो भागों में से एक घटाने पर दूसरा भाग बचता है।' } },
        { id: 'p3', left: { en: '98 + 102 = 200', hi: '98 + 102 = 200' }, right: { en: '200 − 98 = 102', hi: '200 − 98 = 102' }, why: { en: 'The total minus one part gives the other part.', hi: 'कुल में से एक भाग घटाओ तो दूसरा भाग मिलता है।' } },
        { id: 'p4', left: { en: '250 + 150 = 400', hi: '250 + 150 = 400' }, right: { en: '400 − 150 = 250', hi: '400 − 150 = 250' }, why: { en: '400 take away 150 leaves 250.', hi: '400 में से 150 घटाने पर 250 बचते हैं।' } },
      ],
    },

    mount(root, config, api) {
      const t = (x) => api.t(x);
      const T = (en, hi) => t({ en, hi });
      const pairs = config.pairs;
      const n = pairs.length;
      const byId = Object.fromEntries(pairs.map((p) => [p.id, p]));
      const perm = deal(n, hash(pairs.map((p) => p.id).join('|')));
      const S = { selL: null, selR: null, matched: {}, fb: null, fbKind: '', bad: null, fresh: null };
      let H = 430, geo = null, plan = null, dead = false;
      const timers = [];
      const later = (fn, ms) => { const id = setTimeout(() => { if (!dead) fn(); }, ms); timers.push(id); return id; };

      root.innerHTML = `<div class="pu"><svg class="pu-svg" role="group" aria-label="${esc(T('Match each name with its partner', 'हर नाम को उसके जोड़ीदार से मिलाओ'))}"></svg></div>`;
      const svg = root.querySelector('svg');
      const doneCount = () => Object.keys(S.matched).length;
      const colourOf = (id) => PAL[S.matched[id] % PAL.length];

      function sceneH() {
        const st = (root.closest && root.closest('#stage')) || root;
        const w = st.clientWidth || 0, h = st.clientHeight || 0;
        if (w > 40 && h > 40) return Math.max(360, Math.min(700, Math.round((370 * h) / w)));
        return 430;
      }
      function wrapLines(text, maxW, fs) {
        const budget = Math.max(5, Math.floor(maxW / (fs * 0.56)));
        const words = String(text).split(/\s+/), lines = [];
        let cur = '';
        words.forEach((w) => { const nx = cur ? cur + ' ' + w : w; if (nx.length > budget && cur) { lines.push(cur); cur = w; } else cur = nx; });
        if (cur) lines.push(cur);
        return lines.slice(0, 3);
      }
      function planFor(fs, W, boardTop) {
        const padX = 12, eye = 9, gapY = 8, colW = (W - 18) / 2, rows = [];
        const maxTextW = colW - padX * 2 - eye;
        const wOf = (lines) => Math.min(colW, Math.max.apply(null, lines.map((s) => s.length)) * fs * 0.56 + padX * 2 + eye);
        const hOf = (lines) => Math.max(30, lines.length * (fs + 4) + 10);
        // Every slip is measured up front and the right column is one uniform width and height, so a slip can move
        // into its tag's row when the pair is joined without the board's geometry changing under the child.
        const rLines = {}, rwMax = Math.max.apply(null, pairs.map((p) => wOf(wrapLines(api.t(p.right), maxTextW, fs))));
        const rhMax = Math.max.apply(null, pairs.map((p) => hOf(wrapLines(api.t(p.right), maxTextW, fs))));
        pairs.forEach((p) => { rLines[p.id] = wrapLines(api.t(p.right), maxTextW, fs); });
        let y = boardTop;
        for (let i = 0; i < n; i++) {
          const L = byId[pairs[i].id].left, R = byId[pairs[perm[i]].id].right;
          const lL = wrapLines(api.t(L), maxTextW, fs), rL = wrapLines(api.t(R), maxTextW, fs);
          const lw = wOf(lL), rw = rwMax;
          const lh = hOf(lL), rh = rhMax;
          rows.push({ i, y, h: Math.max(lh, rh), lh, rh, lw, rw, lL, rL });
          y += Math.max(lh, rh) + gapY;
        }
        return { rows, fs, rLines, totalH: y - gapY - boardTop };
      }
      function layout() {
        const W = 370;
        H = sceneH();
        const plateTop = 4, plateH = 56, footH = 46;
        const boardTop = plateTop + plateH + 10, boardBot = H - footH - 8;
        const avail = boardBot - boardTop;
        let best = null;
        for (let fs = 15; fs >= 9; fs -= 0.5) { best = planFor(fs, W, boardTop); if (best.totalH <= avail) break; }
        plan = best;
        const spare = Math.max(0, avail - plan.totalH);
        const perGap = Math.min(26, spare / Math.max(1, n - 1));
        let y = boardTop + (spare - perGap * (n - 1)) / 2;
        plan.rows.forEach((r) => { r.y = y; y += r.h + 8 + perGap; });
        geo = { W, H, plateTop, plateH, footH, boardTop, boardBot };
      }

      const woodDefs = (u) => `<defs>
        <linearGradient id="${u}-wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2D3A6"/><stop offset=".6" stop-color="#D8A468"/><stop offset="1" stop-color="#B8814A"/></linearGradient>
        <linearGradient id="${u}-pp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFDF7"/><stop offset="1" stop-color="#F1E8D7"/></linearGradient>
        <linearGradient id="${u}-br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7DFA0"/><stop offset=".55" stop-color="#D9A441"/><stop offset="1" stop-color="#A9761F"/></linearGradient>
        <filter id="${u}-sh" x="-30%" y="-30%" width="170%" height="180%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#0F172A" flood-opacity=".22"/></filter>
      </defs>`;
      const tagPath = (x, y, w, h) => { const tip = h / 2; return `M${x + 7} ${y} H${x + w - 13} L${x + w} ${y + tip} L${x + w - 13} ${y + h} H${x + 7} Q${x} ${y + h} ${x} ${y + h - 7} V${y + 7} Q${x} ${y} ${x + 7} ${y} Z`; };
      const slipPath = (x, y, w, h) => { const tip = h / 2; return `M${x + 13} ${y} H${x + w - 7} Q${x + w} ${y} ${x + w} ${y + 7} V${y + h - 7} Q${x + w} ${y + h} ${x + w - 7} ${y + h} H${x + 13} L${x} ${y + tip} Z`; };
      const linesSVG = (lines, cx, y0, fs, fill) => lines.map((ln, k) => `<text x="${cx}" y="${y0 + k * (fs + 4)}" font-size="${fs}" font-weight="700" text-anchor="middle" fill="${fill}">${esc(ln)}</text>`).join('');

      function draw() {
        if (dead) return;
        layout();
        const { W, plateTop, plateH } = geo;
        const u = 'pu' + (draw.uid || (draw.uid = Math.floor(Math.random() * 1e6)));
        const ink = '#2A1B08';
        let cord = '', tiles = '', dots = '';
        const cells = [], rowOf = {};
        plan.rows.forEach((r) => {
          const stagger = r.i % 2 ? 7 : 0;
          cells.push({ i: r.i, lx: 9 + stagger, ly: r.y + (r.h - r.lh) / 2, lw: r.lw, lh: r.lh, rx: W - 9 - stagger - r.rw, ry: r.y + (r.h - r.rh) / 2, rw: r.rw, rh: r.rh });
        });
        // A joined slip moves into its own tag's row, so the finished board reads true line by line;
        // only the slips still waiting keep the dealt order. Nothing already joined ever moves again.
        const order = new Array(n).fill(null);
        for (let i = 0; i < n; i++) { const p = pairs[i]; if (p && S.matched[p.id] != null) order[i] = p; }
        const free = [];
        for (const idx of perm) { const p = pairs[idx]; if (p && S.matched[p.id] == null) free.push(p); }
        let fi = 0;
        for (let i = 0; i < n; i++) if (!order[i] && fi < free.length) order[i] = free[fi++];
        order.forEach((p, i) => { if (p) rowOf[p.id] = i; });
        plan.rows.forEach((r) => {
          const pL = pairs[r.i], pR = order[r.i] || pairs[perm[r.i]];
          const mL = S.matched[pL.id] != null, mR = S.matched[pR.id] != null;
          const stagger = r.i % 2 ? 7 : 0;
          const lx = 9 + stagger, ly = r.y + (r.h - r.lh) / 2;
          const rx = W - 9 - stagger - r.rw, ry = r.y + (r.h - r.rh) / 2;
          const colL = mL ? colourOf(pL.id) : '#8A5A2B';
          const colR = mR ? colourOf(pR.id) : '#8C8474';
          const selL = S.selL === pL.id, selR = S.selR === pR.id;
          if (mL) {
            const c = colourOf(pL.id);
            const home = cells[rowOf[pL.id] != null ? rowOf[pL.id] : r.i];
            const x1 = lx + r.lw, y1 = ly + r.lh / 2, x2 = home.rx, y2 = home.ry + home.rh / 2;
            const dx = Math.max(22, (x2 - x1) * 0.45);
            cord += `<path class="pu-cord${S.fresh === pL.id ? ' pu-pop' : ''}" d="M${x1} ${y1} C${x1 + dx} ${y1} ${x2 - dx} ${y2} ${x2} ${y2}" stroke="${c}" stroke-width="3.2" opacity=".92"/><circle cx="${x2}" cy="${y2}" r="4" fill="${c}" stroke="#FFFDF7" stroke-width="1.2"/>`;
          }
          tiles += `<g class="pu-tile${S.fresh === pL.id ? ' pu-pop' : ''}${S.bad === pL.id ? ' pu-shake' : ''}" data-key="left:${esc(pL.id)}" role="button" tabindex="0" aria-pressed="${selL}" filter="url(#${u}-sh)">
            <path d="${tagPath(lx, ly, r.lw, r.lh)}" fill="${mL ? colL : `url(#${u}-wd)`}" fill-opacity="${mL ? '.2' : '1'}" stroke="${selL ? '#B8860B' : colL}" stroke-width="${selL ? 3.2 : 2}"/>
            <circle cx="${lx + r.lw - 8}" cy="${ly + r.lh / 2}" r="3.6" fill="#FFFDF7" stroke="${mL ? colL : '#7A5A12'}" stroke-width="1.6"/>
            ${linesSVG(r.lL, lx + (r.lw - 16) / 2 + 2, ly + r.lh / 2 - ((r.lL.length - 1) * (plan.fs + 4)) / 2 + plan.fs * 0.35, plan.fs, ink)}
          </g>`;
          tiles += `<g class="pu-tile${S.fresh === pR.id ? ' pu-pop' : ''}${S.bad === pR.id ? ' pu-shake' : ''}" data-key="right:${esc(pR.id)}" role="button" tabindex="0" aria-pressed="${selR}" filter="url(#${u}-sh)">
            <path d="${slipPath(rx, ry, r.rw, r.rh)}" fill="${mR ? colR : `url(#${u}-pp)`}" fill-opacity="${mR ? '.18' : '1'}" stroke="${selR ? '#B8860B' : colR}" stroke-width="${selR ? 3.2 : 2}"/>
            <circle cx="${rx + 8}" cy="${ry + r.rh / 2}" r="3.6" fill="#FFFDF7" stroke="${mR ? colR : '#8C8474'}" stroke-width="1.6"/>
            ${linesSVG(plan.rLines[pR.id] || r.rL, rx + 14 + (r.rw - 22) / 2, ry + r.rh / 2 - (((plan.rLines[pR.id] || r.rL).length - 1) * (plan.fs + 4)) / 2 + plan.fs * 0.35, plan.fs, ink)}
          </g>`;
        });
        const total = doneCount();
        for (let i = 0; i < n; i++) {
          const c = i < total ? PAL[i % PAL.length] : '#D9D2C4';
          dots += `<circle cx="${geo.W - 18 - (n - 1 - i) * 13}" cy="${H - geo.footH / 2 - 4}" r="4.6" fill="${c}" stroke="#FFFDF7" stroke-width="1.2"/>`;
        }
        const head = S.fb ? S.fb : T('Tap a name, then its partner.', 'एक नाम छुओ, फिर उसका जोड़ीदार।');
        const count = T(total + ' of ' + n + ' joined', total + ' / ' + n + ' जुड़े');
        const edge = S.fbKind === 'good' ? '#0F766E' : S.fbKind === 'bad' ? '#B3261E' : '#7A5A12';
        const face = S.fbKind === 'good' ? '#0F766E' : S.fbKind === 'bad' ? '#B3261E' : '#3A2A05';
        const headLines = wrapLines(head, geo.W - 34, 13).slice(0, 2);
        const hy = headLines.length > 1 ? plateTop + 19 : plateTop + 25;
        const headSVG = headLines.map((ln, k) => `<text x="${geo.W / 2}" y="${hy + k * 15}" font-size="13.5" font-weight="800" text-anchor="middle" fill="${face}">${esc(ln)}</text>`).join('');
        const cy = plateTop + (headLines.length > 1 ? 48 : 42);
        svg.setAttribute('viewBox', `0 0 ${geo.W} ${H}`);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.innerHTML = `${woodDefs(u)}
          <rect x="6" y="${plateTop}" width="${geo.W - 12}" height="${plateH}" rx="10" fill="#FFF9EA" stroke="${edge}" stroke-width="1.8"/>
          <rect x="8" y="${plateTop + 2}" width="${geo.W - 16}" height="${plateH - 4}" rx="9" fill="none" stroke="#F3E4BE" stroke-width="1"/>
          ${headSVG}
          <text x="${geo.W / 2}" y="${cy}" font-size="11" font-weight="700" text-anchor="middle" fill="#6B6152">${esc(count)}</text>
          <rect x="6" y="${H - geo.footH - 2}" width="${geo.W - 12}" height="1.4" fill="#E2D8C4"/>
          ${cord}${tiles}${dots}
          <g class="pu-hit" data-key="reset" role="button" tabindex="0" aria-label="${esc(T('Start again', 'फिर से शुरू'))}">
            <rect x="9" y="${H - geo.footH + 4}" width="104" height="34" rx="8" fill="url(#${u}-wd)" stroke="#8A5A2B" stroke-width="1.6"/>
            <rect x="11" y="${H - geo.footH + 6}" width="100" height="29" rx="6" fill="none" stroke="#FFF6DC" stroke-width="1" opacity=".5"/>
            <text x="61" y="${H - geo.footH + 26}" font-size="13" font-weight="800" text-anchor="middle" fill="#3B2412">${esc(T('start again', 'फिर से'))}</text>
          </g>`;
      }

      function say(kind, en, hi) { S.fbKind = kind; S.fb = T(en, hi); }
      function clearAnim() { if (S.bad || S.fresh) { S.bad = null; S.fresh = null; draw(); } }
      function rightPair(id) {
        S.matched[id] = Object.keys(S.matched).length;
        S.fresh = id; S.bad = null; S.selL = null; S.selR = null;
        const p = byId[id];
        say('good', p.why ? api.t(p.why) : api.t(p.left) + ' ↔ ' + api.t(p.right));
        draw();
        api.record(T('Joined: ', 'जोड़ा: ') + api.t(p.left) + ' ↔ ' + api.t(p.right));
        api.emit('matched:' + id);
        later(clearAnim, 520);
        if (doneCount() === n) {
          say('good', 'All ' + n + ' joined. Every pair is right.', 'सारी ' + n + ' जोड़ियाँ जुड़ गईं।');
          later(() => { draw(); api.emit('all-matched'); api.celebrate(); api.speak(T('All pairs joined.', 'सारी जोड़ियाँ जुड़ गईं।')); }, 200);
        }
      }
      function wrongPair(l, r) {
        S.bad = l; S.selL = null; S.selR = null;
        say('bad', 'Not those two. Look again.', 'ये दोनों नहीं। फिर से देखो।');
        draw();
        api.record(T('Wrong pair: ', 'गलत जोड़ी: ') + api.t(byId[l].left) + ' / ' + api.t(byId[r].right));
        api.emit('mismatch');
        later(() => { S.bad = null; draw(); }, 480);
      }
      function tap(key) {
        if (dead) return;
        if (key === 'reset') { reset(); return; }
        const cut = key.indexOf(':');
        const side = key.slice(0, cut), id = key.slice(cut + 1);
        if (!byId[id] || S.matched[id] != null) return;
        const partnerOk = (side === 'right' && S.selL != null && api.allowed('left:' + S.selL)) || (side === 'left' && S.selR != null && api.allowed('right:' + S.selR));
        if (!api.allowed(key) && !partnerOk) { api.nudge(); return; }
        if (side === 'left') {
          if (S.selL === id) { S.selL = null; draw(); return; }
          S.selL = id;
          api.emit('picked:' + id);
          if (S.selR != null) { const r = S.selR; if (r === id) rightPair(id); else wrongPair(id, r); return; }
          say('', 'Now tap its partner on the right.', 'अब दाईं ओर उसका जोड़ीदार छुओ।');
          draw();
          return;
        }
        if (S.selR === id) { S.selR = null; draw(); return; }
        S.selR = id;
        api.emit('picked:' + id);
        if (S.selL != null) { const l = S.selL; if (l === id) rightPair(id); else wrongPair(l, id); return; }
        say('', 'Now tap its partner on the left.', 'अब बाईं ओर उसका जोड़ीदार छुओ।');
        draw();
      }
      function reset() {
        if (!api.allowed('reset')) { api.nudge(); return; }
        S.matched = {}; S.selL = null; S.selR = null; S.fb = null; S.fbKind = ''; S.bad = null; S.fresh = null;
        draw();
        api.record(T('Started again', 'फिर से शुरू किया'));
      }
      function keyOf(ev) {
        const el = ev.target && ev.target.closest ? ev.target.closest('[data-key]') : null;
        return el ? el.getAttribute('data-key') : null;
      }
      function onDown(ev) {
        const k = keyOf(ev);
        if (!k) return;
        ev.preventDefault();
        tap(k);
      }
      function onKey(ev) {
        if (ev.key !== 'Enter' && ev.key !== ' ' && ev.key !== 'Spacebar') return;
        const k = keyOf(ev);
        if (!k) return;
        ev.preventDefault();
        tap(k);
      }
      svg.addEventListener('pointerdown', onDown);
      svg.addEventListener('keydown', onKey);

      let ro = null, lastW = 0, timer = null;
      const stageBox = () => { const st = (root.closest && root.closest('#stage')) || root; return [st.clientWidth || 0, st.clientHeight || 0]; };
      let lastH = 0;
      const reflow = () => { if (dead) return; const [w, h] = stageBox(); if (Math.abs(w - lastW) > 6 || Math.abs(h - lastH) > 6) { lastW = w; lastH = h; draw(); } };
      if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(reflow, 60); }); ro.observe(root); }
      const b0 = stageBox(); lastW = b0[0]; lastH = b0[1];
      draw();
      later(draw, 140);
      later(draw, 420);

      return {
        destroy() {
          dead = true;
          timers.forEach(clearTimeout);
          clearTimeout(timer);
          if (ro) ro.disconnect();
          svg.removeEventListener('pointerdown', onDown);
          svg.removeEventListener('keydown', onKey);
        },
      };
    },
  });
})();
