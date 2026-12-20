// Template: Read an instrument. One instrument per lab, drawn from the lab's own true value: a two-pan balance whose
// beam tilts by the real difference, a graduated cylinder whose meniscus stands at the poured volume, a tape that runs
// along the object, and a ruler the object is laid against. Every reading is taken off the instrument's own scale -
// the marks are computed from `value`, so a length like 4.2 cm falls on the second millimetre mark and nothing snaps
// to a round number. Each instrument has one set-up that must be right before it can be read: the object is put on the
// pan and weights added until the beam levels, the juice is poured and the eye brought to the liquid, the tape is
// chosen and pulled taut from the edge, the eraser is laid on the ruler with its end on the zero mark. Tapping Read
// before that gives the reason, not a dead key; once the set-up is right Read turns the picture into a reading, and the
// child taps it on three dealt wood plaques.
// Config: { instrument: 'balance' | 'cylinder' | 'tape' | 'ruler', value: 1000, units: 'g', object: 'sugar' }
(function () {
  const { esc } = window.NCA_LIB;

  const CSS = `
.ins { display: block; height: 100%; min-height: 0; }
.ins-svg { display: block; width: 100%; height: 100%; max-height: 100%; min-height: 0; touch-action: manipulation; }
.ins-svg text { font-family: var(--font-body, system-ui); }
.ins-tap { cursor: pointer; }
.ins-tap:focus-visible { outline: 3px solid #FF7A1A; outline-offset: 3px; border-radius: 10px; }
`;

  const INSTRS = ['balance', 'cylinder', 'tape', 'ruler'];
  const UNITS = { balance: 'g', cylinder: 'mL', tape: 'cm', ruler: 'cm' };
  const grp = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const r1 = (n) => Math.round(n * 10) / 10;
  const num = (n) => (Number.isInteger(n) ? grp(n) : String(r1(n)));
  const withUnits = (n, u) => num(n) + ' ' + u;

  // the weights that add up to the mass, at most two of each size, and two extra sizes that would overshoot
  function weighPlan(value) {
    const dens = [500, 200, 100, 50, 20, 10, 5, 2, 1];
    const target = [];
    let rest = value;
    dens.forEach((d) => {
      let k = 0;
      while (rest >= d && k < 2) { target.push(d); rest -= d; k++; }
    });
    const used = {};
    target.forEach((d) => { used[d] = (used[d] || 0) + 1; });
    const extra = [];
    [200, 100, 50, 20, 10].forEach((d) => {
      if (extra.length < 2 && (used[d] || 0) < 2 && d < value) extra.push(d);
    });
    return { target, extra, exact: rest === 0 };
  }

  function planOf(cfg) {
    const inst = cfg.instrument;
    const value = Number(cfg.value);
    const units = cfg.units || UNITS[inst];
    const P = { inst, value, units };
    if (inst === 'balance') {
      const w = weighPlan(value);
      P.weights = w.target.map((g) => ({ g, target: true })).concat(w.extra.map((g) => ({ g, target: false })));
      P.plaques = [value, r1(value / 10), r1(value * 10)];
    } else if (inst === 'cylinder') {
      P.max = Math.ceil((value * 1.35) / 10) * 10;
      P.plaques = [value, r1(value + 10), r1(value - 2)];
    } else if (inst === 'tape') {
      P.plaques = [value, r1(value - 20), r1(value - 2)];
    } else {
      P.plaques = [value, r1(value + 0.5), r1(value * 10)];
    }
    // no distractor may land on the true reading
    P.plaques = P.plaques.map((v, i) => (i > 0 && v === value ? r1(value + (i === 1 ? 1 : 10)) : v));
    return P;
  }

  NCA_T.register({
    meta: {
      colour: '#0E7490',
      tier: 'mid',
      name: { en: 'Read an instrument', hi: 'यंत्र से नापो' },
      about: { en: 'Put the thing on the balance, in the cylinder, under the tape or on the ruler, get the instrument set up right, then read the number off its own scale.', hi: 'चीज़ को तराज़ू पर, बेलन में, फ़ीते के नीचे या पैमाने पर रखो, यंत्र ठीक से जमाओ, और उसके अपने पैमाने से संख्या पढ़ो।' },
      subjects: 'maths 3-8 (measurement, reading instruments)',
      config: "{ instrument: 'cylinder', value: 62, units: 'mL' }",
      targets: ['answer', 'read', 'again', 'object:*', 'weight:*', 'eye', 'tape', 'eraser', 'slider:*'],
      events: ['placed', 'aligned', 'balanced', 'measured', 'answered:right', 'answered:wrong'],
      notes: 'The beam angle, the meniscus, the tape marks and the ruler marks are all computed from config.value, so the picture is the reading and cannot drift from the answer. The set-up is checked before Read: Read without it gives the reason.',
    },
    id: 'instrument',
    css: CSS,

    validate(c) {
      const e = [];
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
      Object.keys(c).forEach((k) => { if (!['instrument', 'value', 'units', 'object'].includes(k)) e.push('unknown key: ' + k); });
      if (!INSTRS.includes(c.instrument)) e.push("instrument: one of 'balance', 'cylinder', 'tape', 'ruler'");
      if (typeof c.value !== 'number' || !isFinite(c.value) || c.value <= 0) e.push('value must be a positive number');
      if (c.units != null && typeof c.units !== 'string') e.push('units must be a string');
      if (c.instrument === 'balance' && typeof c.value === 'number') {
        const w = weighPlan(c.value);
        if (!w.exact) e.push('value must be one the weights can make exactly (whole grams)');
        if (c.value < 10) e.push('value is too small for a balance lab');
      }
      if (c.instrument === 'cylinder' && typeof c.value === 'number' && (c.value > 950 || c.value < 4)) e.push('value must be between 4 and 950 mL');
      if ((c.instrument === 'tape' || c.instrument === 'ruler') && typeof c.value === 'number') {
        const lim = c.instrument === 'ruler' ? 10 : 300;
        if (c.value <= 0 || c.value > lim) e.push('value must be over 0 and at most ' + lim + ' cm');
        if (c.instrument === 'ruler' && Math.round(c.value * 10) !== r1(c.value) * 10) e.push('value must be a whole number of millimetres');
      }
      return e;
    },

    keys() {
      return { targets: ['answer', 'read', 'again', 'object:*', 'weight:*', 'eye', 'tape', 'eraser', 'slider:*'], events: ['placed', 'aligned', 'balanced', 'measured', 'answered:right', 'answered:wrong'] };
    },

    demo: { instrument: 'cylinder', value: 62, units: 'mL' },

    mount(root, config, api) {
      const t = (x) => api.t(x);
      const T = (en, hi) => t({ en, hi });
      const cfg = config || {};
      const P = planOf(cfg);
      const inst = P.inst;
      const value = P.value;
      const units = P.units;
      const S = {
        on: false, picked: [], eye: 0, taut: false, chosen: false, slid: false,
        stage: 'setup', opts: null, right: 0, bad: -1, fb: null, fbKind: '', done: false,
      };
      let H = 430, geo = null, dead = false;
      const timers = [];
      const later = (fn, ms) => { const id = setTimeout(() => { if (!dead) fn(); }, ms); timers.push(id); return id; };

      root.innerHTML = `<div class="ins"><svg class="ins-svg" role="group" aria-label="${esc(T('Read an instrument', 'यंत्र से नापो'))}"></svg></div>`;
      const svg = root.querySelector('svg');
      function stageBox() { const st = (root.closest && root.closest('#stage')) || root; return [st.clientWidth || 0, st.clientHeight || 0]; }
      function sceneH() { const [w, h] = stageBox(); if (w > 40 && h > 40) return Math.max(370, Math.min(720, Math.round((370 * h) / w))); return 430; }
      const wrap = (text, maxW, fs) => { const b2 = Math.max(6, Math.floor(maxW / (fs * 0.56))); const out = []; let cur = ''; String(text).split(/\s+/).forEach((w) => { const nx = cur ? cur + ' ' + w : w; if (nx.length > b2 && cur) { out.push(cur); cur = w; } else cur = nx; }); if (cur) out.push(cur); return out; };
      const defs = (u) => `<defs>
        <linearGradient id="${u}-wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2D3A6"/><stop offset=".6" stop-color="#D8A468"/><stop offset="1" stop-color="#B8814A"/></linearGradient>
        <linearGradient id="${u}-br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7DFA0"/><stop offset=".55" stop-color="#D9A441"/><stop offset="1" stop-color="#A9761F"/></linearGradient>
        <linearGradient id="${u}-glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E8F4F7"/><stop offset=".45" stop-color="#FBFDFE"/><stop offset="1" stop-color="#D7E9EE"/></linearGradient>
        <linearGradient id="${u}-juice" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7B24A"/><stop offset="1" stop-color="#E07C1A"/></linearGradient>
        <filter id="${u}-sh" x="-30%" y="-30%" width="170%" height="180%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#0F172A" flood-opacity=".2"/></filter>
      </defs>`;

      // dealt answer keys: shuffle, then force the right value to a slot from a hash of the item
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

      // --- the four instruments ---------------------------------------------------------------
      function sceneBalance(u, A) {
        const cx = A.x + A.w / 2;
        const arm = Math.min(122, A.w * 0.33);
        const py = A.y + Math.min(98, A.h * 0.28);
        const right = S.picked.reduce((s, i) => s + P.weights[i].g, 0);
        const left = S.on ? value : 0;
        const span = Math.max(400, value);
        const ang = Math.max(-1, Math.min(1, (left - right) / span)) * 0.17;
        const lx = cx - arm * Math.cos(ang), ly = py + arm * Math.sin(ang);
        const rx = cx + arm * Math.cos(ang), ry = py - arm * Math.sin(ang);
        const hang = Math.min(92, A.h * 0.28);
        const plY = ly + hang, prY = ry + hang;
        const baseY = A.y + A.h - 58;
        let out = '';
        // stand and beam
        out += `<path d="M${(cx - 34).toFixed(1)} ${baseY.toFixed(1)} L${cx.toFixed(1)} ${py.toFixed(1)} L${(cx + 34).toFixed(1)} ${baseY.toFixed(1)} Z" fill="#B9C6CC" stroke="#7C8B93" stroke-width="1.6"/>`;
        out += `<rect x="${(cx - 56).toFixed(1)}" y="${baseY.toFixed(1)}" width="112" height="9" rx="4" fill="#7C8B93"/>`;
        out += `<line x1="${lx.toFixed(1)}" y1="${ly.toFixed(1)}" x2="${rx.toFixed(1)}" y2="${ry.toFixed(1)}" stroke="#8A5A2B" stroke-width="6" stroke-linecap="round"/>`;
        out += `<circle cx="${cx.toFixed(1)}" cy="${py.toFixed(1)}" r="6" fill="url(#${u}-br)" stroke="#7A5A12" stroke-width="1.4"/>`;
        const nx = cx + 30 * Math.sin(ang), ny = py - 30 * Math.cos(ang);
        out += `<line x1="${cx.toFixed(1)}" y1="${py.toFixed(1)}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="#6B6152" stroke-width="2.2" stroke-linecap="round"/>
          <line x1="${(cx - 15).toFixed(1)}" y1="${(py - 34).toFixed(1)}" x2="${(cx + 15).toFixed(1)}" y2="${(py - 34).toFixed(1)}" stroke="${S.on && right === value ? '#0F766E' : '#B6C2C8'}" stroke-width="2.2"/>
          <text x="${(cx + 22).toFixed(1)}" y="${(py - 30).toFixed(1)}" font-size="8.5" font-weight="800" fill="${S.on && right === value ? '#0F766E' : '#8A9499'}">${esc(T('level', 'बराबर'))}</text>`;
        // a level mark on the stand, so the child can see the beam is level

        // pans
        const pan = (px, pY, topY) => `<line x1="${(px - 24).toFixed(1)}" y1="${topY.toFixed(1)}" x2="${px.toFixed(1)}" y2="${pY.toFixed(1)}" stroke="#6B6152" stroke-width="1.2"/>
          <line x1="${(px + 24).toFixed(1)}" y1="${topY.toFixed(1)}" x2="${px.toFixed(1)}" y2="${pY.toFixed(1)}" stroke="#6B6152" stroke-width="1.2"/>
          <path d="M${(px - 30).toFixed(1)} ${pY.toFixed(1)} Q${px.toFixed(1)} ${(pY + 15).toFixed(1)} ${(px + 30).toFixed(1)} ${pY.toFixed(1)}" fill="none" stroke="#6B6152" stroke-width="2.4" stroke-linecap="round"/>`;
        out += pan(lx, plY, ly) + pan(rx, prY, ry);
        // the sugar packet, on the pan or waiting beside it
        const sPkt = (px, pY, on) => `<g class="ins-tap" data-key="object:sugar" role="button" tabindex="0">
          <rect x="${(px - 23).toFixed(1)}" y="${(pY - 34).toFixed(1)}" width="46" height="32" rx="4" fill="${on ? '#FFF4E0' : '#F3EAD8'}" stroke="#B58B4A" stroke-width="1.6"/>
          <line x1="${(px - 23).toFixed(1)}" y1="${(pY - 27).toFixed(1)}" x2="${(px + 23).toFixed(1)}" y2="${(pY - 27).toFixed(1)}" stroke="#B58B4A" stroke-width="1.2"/>
          <text x="${px.toFixed(1)}" y="${(pY - 14).toFixed(1)}" font-size="10" font-weight="800" text-anchor="middle" fill="#6B4A1E">${esc(T('sugar', 'चीनी'))}</text></g>`;
        if (S.on) out += sPkt(lx, plY, true);
        // weights on the right pan, stacked
        let wy = prY;
        S.picked.forEach((i) => {
          out += `<rect x="${(rx - 21).toFixed(1)}" y="${(wy - 15).toFixed(1)}" width="42" height="14" rx="3" fill="url(#${u}-br)" stroke="#7A5A12" stroke-width="1.2"/>
            <text x="${rx.toFixed(1)}" y="${(wy - 4.5).toFixed(1)}" font-size="8.5" font-weight="800" text-anchor="middle" fill="#3A2A05">${esc(num(P.weights[i].g) + ' g')}</text>`;
          wy -= 16;
        });
        // the weight tray
        // the tray holds only the weights still off the pan: a weight on the pan is drawn there, not as a slot here
        const off = P.weights.map((w, i) => ({ w, i })).filter((x) => !S.picked.includes(x.i));
        const n = Math.max(1, off.length);
        const bw = Math.min(64, (A.w - 24) / n - 6), bh2 = 26;
        const trayY = A.y + A.h - 40;
        off.forEach((x2, q) => {
          const x = A.x + (A.w - (off.length * bw + (off.length - 1) * 6)) / 2 + q * (bw + 6);
          out += `<g class="ins-tap" data-key="weight:${x2.i}" role="button" tabindex="0" aria-label="${esc(T('weight', 'बाट') + ' ' + num(x2.w.g) + ' g')}">
            <rect x="${x.toFixed(1)}" y="${trayY.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh2}" rx="5" fill="url(#${u}-br)" stroke="#7A5A12" stroke-width="1.4"/>
            <text x="${(x + bw / 2).toFixed(1)}" y="${(trayY + 17).toFixed(1)}" font-size="11" font-weight="800" text-anchor="middle" fill="#3A2A05">${esc(num(x2.w.g) + ' g')}</text></g>`;
        });
        // the sugar waiting off the pan, at the left edge
        if (!S.on) out += sPkt(A.x + 30, baseY - 4, false);
        return out;
      }

      function sceneCylinder(u, A) {
        const cw = Math.min(78, A.w * 0.24);
        const cxc = A.x + A.w * 0.46;
        const top = A.y + 14;
        const ch = A.h - 84;
        const bot = top + ch;
        const maxV = P.max;
        const yOf = (v) => bot - (v / maxV) * ch;
        const lvl = yOf(value);
        let out = '';
        // the juice jug, tapped to pour
        const jx = A.x + 26, jy = bot - 54;
        out += `<g class="ins-tap" data-key="object:juice" role="button" tabindex="0">
          <path d="M${jx - 16} ${jy} l0 -34 q0 -6 8 -6 l16 0 q8 0 8 6 l0 34 z" fill="${S.on ? '#FBEAD2' : `url(#${u}-juice)`}" stroke="#C87A22" stroke-width="1.6"/>
          <rect x="${jx - 6}" y="${jy - 44}" width="12" height="6" rx="2" fill="#C87A22"/>
          <text x="${jx}" y="${jy + 16}" font-size="9.5" font-weight="800" text-anchor="middle" fill="#8A4B12">${esc(T('juice', 'जूस'))}</text></g>`;
        // the cylinder
        out += `<rect x="${(cxc - cw / 2).toFixed(1)}" y="${top}" width="${cw.toFixed(1)}" height="${ch}" rx="5" fill="url(#${u}-glass)" stroke="#8FB0BA" stroke-width="1.8"/>`;
        if (S.on) {
          const men = 5;
          out += `<path d="M${(cxc - cw / 2 + 2).toFixed(1)} ${bot} L${(cxc - cw / 2 + 2).toFixed(1)} ${(lvl - men).toFixed(1)} Q${cxc.toFixed(1)} ${(lvl + men).toFixed(1)} ${(cxc + cw / 2 - 2).toFixed(1)} ${(lvl - men).toFixed(1)} L${(cxc + cw / 2 - 2).toFixed(1)} ${bot} Z" fill="url(#${u}-juice)" opacity=".92"/>`;
          out += `<path d="M${(cxc - cw / 2 + 2).toFixed(1)} ${(lvl - men).toFixed(1)} Q${cxc.toFixed(1)} ${(lvl + men).toFixed(1)} ${(cxc + cw / 2 - 2).toFixed(1)} ${(lvl - men).toFixed(1)}" fill="none" stroke="#B4610F" stroke-width="1.8"/>`;
        }
        // scale: a number and a long tick every 10, a short tick every 2
        for (let v = 0; v <= maxV; v += 2) {
          const y = yOf(v);
          const major = v % 10 === 0;
          const x1 = cxc - cw / 2;
          out += `<line x1="${x1.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x1 + (major ? 15 : 7)).toFixed(1)}" y2="${y.toFixed(1)}" stroke="#5C7078" stroke-width="${major ? 1.4 : 1}"/>`;
          if (major && v % 20 === 0) out += `<text x="${(x1 - 6).toFixed(1)}" y="${(y + 3.5).toFixed(1)}" font-size="9" font-weight="800" text-anchor="end" fill="#3B4A50">${v}</text>`;
        }
        out += `<text x="${(cxc).toFixed(1)}" y="${(bot + 18).toFixed(1)}" font-size="10" font-weight="800" text-anchor="middle" fill="#3B4A50">${esc(T('millilitres', 'मिलीलीटर'))}</text>`;
        // the eye, at three heights
        const ex = cxc + cw / 2 + 52;
        const eyeY = [lvl - 40, lvl, lvl + 40][S.eye];
        const ok = S.eye === 1 && S.on;
        if (S.on && ok) out += `<line x1="${(ex - 14).toFixed(1)}" y1="${eyeY.toFixed(1)}" x2="${(cxc + cw / 2).toFixed(1)}" y2="${lvl.toFixed(1)}" stroke="#0F766E" stroke-width="1.4" stroke-dasharray="5 4"/>`;
        out += `<g class="ins-tap" data-key="eye" role="button" tabindex="0" aria-label="${esc(T('eye level', 'आँख की ऊँचाई'))}">
          <ellipse cx="${ex.toFixed(1)}" cy="${eyeY.toFixed(1)}" rx="15" ry="10" fill="#FFFFFF" stroke="${ok ? '#0F766E' : '#8A6A2B'}" stroke-width="2"/>
          <circle cx="${ex.toFixed(1)}" cy="${eyeY.toFixed(1)}" r="4.6" fill="${ok ? '#0F766E' : '#3B2412'}"/>
          <text x="${ex.toFixed(1)}" y="${(eyeY + 26).toFixed(1)}" font-size="9" font-weight="800" text-anchor="middle" fill="#6B6152">${esc(T('eye', 'आँख'))}</text></g>`;
        return out;
      }

      function sceneTape(u, A) {
        const x0base = A.x + 14, x1 = A.x + A.w - 14;
        const scale = (x1 - x0base) / value;         // the tape is exactly as long as the desk
        const insH2 = Math.min(72, A.h * 0.24);
        const deskTop = A.y + insH2 + 56;
        const shift = S.taut ? 0 : 3 * scale;        // a loose tape is not started at the edge
        const x0 = x0base + shift;
        const bow = S.taut ? 0 : 11;
        const len = value * scale;
        const tapeY = (x) => { const q = (x - x0) / len; return deskTop - 20 + bow * 4 * q * (1 - q); };
        let out = '';
        // the desk
        const legH = Math.min(96, Math.max(40, A.y + A.h - deskTop - 22));
        out += `<rect x="${x0base}" y="${deskTop}" width="${(x1 - x0base).toFixed(1)}" height="20" rx="3" fill="${S.chosen ? '#D8B98C' : '#E4D3B4'}" stroke="#A08050" stroke-width="1.6"/>
          <rect x="${(x0base + 12)}" y="${(deskTop + 20).toFixed(1)}" width="16" height="${legH.toFixed(1)}" fill="#A08050"/>
          <rect x="${(x1 - 28)}" y="${(deskTop + 20).toFixed(1)}" width="16" height="${legH.toFixed(1)}" fill="#A08050"/>
          <g class="ins-tap" data-key="object:desk" role="button" tabindex="0"><rect x="${x0base}" y="${deskTop}" width="${(x1 - x0base).toFixed(1)}" height="20" rx="3" fill="transparent"/>
          <text x="${((x0base + x1) / 2).toFixed(1)}" y="${(deskTop + 40).toFixed(1)}" font-size="10.5" font-weight="800" text-anchor="middle" fill="#6B4A1E">${esc(T('desk', 'डेस्क'))}</text></g>`;
        // the tape, marks following the sag
        const path = S.taut
          ? `M${x0.toFixed(1)} ${(deskTop - 18).toFixed(1)} L${(x0 + len).toFixed(1)} ${(deskTop - 18).toFixed(1)}`
          : `M${x0.toFixed(1)} ${(deskTop - 18).toFixed(1)} Q${(x0 + len / 2).toFixed(1)} ${(deskTop - 18 + bow * 2).toFixed(1)} ${(x0 + len).toFixed(1)} ${(deskTop - 18).toFixed(1)}`;
        out += `<g class="ins-tap" data-key="slider:taut" role="button" tabindex="0" aria-label="${esc(T('the tape', 'फ़ीता'))}">
          <path d="${path}" fill="none" stroke="#F7E9A8" stroke-width="15" stroke-linecap="round"/>
          <path d="${path}" fill="none" stroke="#C9A227" stroke-width="15" stroke-linecap="round" opacity=".35"/>
          <path d="${path}" fill="none" stroke="#A8842A" stroke-width="1" opacity=".7"/>`;
        const step = value >= 100 ? 2 : 1;
        for (let cm = 0; cm <= value; cm += step) {
          const x = x0 + cm * scale, y = tapeY(x);
          const major = cm % 10 === 0;
          out += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y - (major ? 10 : 5)).toFixed(1)}" stroke="#3B3418" stroke-width="${major ? 1.3 : 0.9}"/>`;
          if (major && cm % 20 === 0) out += `<text x="${x.toFixed(1)}" y="${(y - 12).toFixed(1)}" font-size="8" font-weight="800" text-anchor="middle" fill="#3B3418">${cm}</text>`;
        }
        out += `</g>`;
        // the far edge of the desk, where the tape should read
        out += `<line x1="${x1}" y1="${(deskTop - 30).toFixed(1)}" x2="${x1}" y2="${(deskTop + 10).toFixed(1)}" stroke="#B3261E" stroke-width="1.6" stroke-dasharray="4 3"/>`;
        // the callout at the far end, so the top of the band says where to read
        // the far end magnified, so the band above the tape shows what to read
        const mX0 = x0base + 8, mX1 = x1 - 8, mY = A.y + 4;
        const w0 = Math.max(0, value - 20);
        out += `<rect x="${mX0}" y="${mY}" width="${(mX1 - mX0).toFixed(1)}" height="${insH2.toFixed(1)}" rx="6" fill="#FFFDF7" stroke="#C9B48A" stroke-width="1.3"/>
          <text x="${((mX0 + mX1) / 2).toFixed(1)}" y="${(mY + 13).toFixed(1)}" font-size="9.5" font-weight="800" text-anchor="middle" fill="#6B6152">${esc(T('the far end, magnified: each small mark is 1 cm', 'दूसरा सिरा, बड़ा करके: हर छोटा निशान 1 सेमी'))}</text>`;
        const mBase = mY + insH2 - 14;
        const mScale = (mX1 - mX0 - 24) / 20;
        for (let cm = w0; cm <= value; cm++) {
          const x = mX0 + 12 + (cm - w0) * mScale;
          const big = cm % 10 === 0;
          out += `<line x1="${x.toFixed(1)}" y1="${mBase.toFixed(1)}" x2="${x.toFixed(1)}" y2="${(mBase - (big ? 18 : 10)).toFixed(1)}" stroke="#5B4A20" stroke-width="${big ? 1.4 : 0.9}"/>`;
          if (big) out += `<text x="${(cm === value ? mX1 - 16 : x).toFixed(1)}" y="${(mBase + 11).toFixed(1)}" font-size="9.5" font-weight="800" text-anchor="${cm === value ? 'end' : 'middle'}" fill="#5B4A20">${cm}</text>`;
        }
        out += `<line x1="${(mX1 - 12).toFixed(1)}" y1="${(mBase - 20).toFixed(1)}" x2="${(mX1 - 12).toFixed(1)}" y2="${(mBase + 4).toFixed(1)}" stroke="#B3261E" stroke-width="2"/>`;
        const callY = tapeY(x0 + len) - 34;
        out += `<path d="M${(x1 + 2).toFixed(1)} ${(callY + 14).toFixed(1)} l0 -12 l-9 6 z" fill="#B3261E"/>
          <text x="${(x0base + 4).toFixed(1)}" y="${(deskTop + 14).toFixed(1)}" font-size="9" font-weight="700" fill="#6B4A1E">${esc(T('the 0 sits at the near edge', '0 पास वाले किनारे पर है'))}</text>`;
        return out;
      }

      function sceneRuler(u, A) {
        const x0 = A.x + 14, x1 = A.x + A.w - 14;
        const scale = (x1 - x0) / 10;               // ten centimetres across the ruler
        const insH = Math.min(78, A.h * 0.26);
        const top = A.y + insH + 62, rh = Math.min(66, A.h * 0.24);
        const ex0 = x0 + (S.slid ? 0 : 1 * scale);
        const ew = value * scale;
        let out = '';
        // a magnified window on the one centimetre the end of the eraser falls in
        const whole = Math.floor(value);
        const frac = value - whole;
        const mX0 = x0 + 8, mX1 = x1 - 8;
        const mY = A.y + 4;
        out += `<rect x="${mX0}" y="${mY}" width="${(mX1 - mX0).toFixed(1)}" height="${insH.toFixed(1)}" rx="6" fill="#FFFDF7" stroke="#C9B48A" stroke-width="1.3"/>
          <text x="${((mX0 + mX1) / 2).toFixed(1)}" y="${(mY + 13).toFixed(1)}" font-size="9.5" font-weight="800" text-anchor="middle" fill="#6B6152">${esc(T('one centimetre, magnified: 1 cm = 10 mm', 'एक सेंटीमीटर, बड़ा करके: 1 सेमी = 10 मिमी'))}</text>`;
        const mBase = mY + insH - 14;
        for (let mm = 0; mm <= 10; mm++) {
          const x = mX0 + 12 + (mm / 10) * (mX1 - mX0 - 24);
          const big = mm === 0 || mm === 10;
          out += `<line x1="${x.toFixed(1)}" y1="${mBase.toFixed(1)}" x2="${x.toFixed(1)}" y2="${(mBase - (big ? 20 : 12)).toFixed(1)}" stroke="#5B4A20" stroke-width="${big ? 1.5 : 1}"/>`;
        }
        out += `<text x="${(mX0 + 12).toFixed(1)}" y="${(mBase + 11).toFixed(1)}" font-size="10" font-weight="800" text-anchor="middle" fill="#5B4A20">${whole}</text>
          <text x="${(mX1 - 12).toFixed(1)}" y="${(mBase + 11).toFixed(1)}" font-size="10" font-weight="800" text-anchor="middle" fill="#5B4A20">${whole + 1}</text>
          <line x1="${(mX0 + 12 + frac * (mX1 - mX0 - 24)).toFixed(1)}" y1="${(mBase - 22).toFixed(1)}" x2="${(mX0 + 12 + frac * (mX1 - mX0 - 24)).toFixed(1)}" y2="${(mBase + 4).toFixed(1)}" stroke="#0F766E" stroke-width="2"/>`;
        // the ruler
        out += `<rect x="${x0}" y="${top.toFixed(1)}" width="${(x1 - x0).toFixed(1)}" height="${rh}" rx="4" fill="#FBF3DC" stroke="#B08A4A" stroke-width="1.6"/>`;
        for (let mm = 0; mm <= 100; mm++) {
          const x = x0 + (mm / 10) * scale;
          const cm = mm % 10 === 0;
          out += `<line x1="${x.toFixed(1)}" y1="${top.toFixed(1)}" x2="${x.toFixed(1)}" y2="${(top + (cm ? 13 : 7)).toFixed(1)}" stroke="#5B4A20" stroke-width="${cm ? 1.4 : 0.9}"/>`;
          if (cm) out += `<text x="${x.toFixed(1)}" y="${(top + 26).toFixed(1)}" font-size="10" font-weight="800" text-anchor="middle" fill="#5B4A20">${mm / 10}</text>`;
        }
        out += `<text x="${((x0 + x1) / 2).toFixed(1)}" y="${(top + rh - 4).toFixed(1)}" font-size="8" font-weight="700" text-anchor="middle" fill="#8A7040">${esc(T('centimetres · each small mark is 1 mm', 'सेंटीमीटर · हर छोटा निशान 1 मिमी'))}</text>`;
        // the eraser, laid on the ruler
        const ey = top - 32;
        out += `<g class="ins-tap" data-key="${S.on ? 'slider:zero' : 'object:eraser'}" role="button" tabindex="0">
          <rect x="${ex0.toFixed(1)}" y="${ey.toFixed(1)}" width="${ew.toFixed(1)}" height="28" rx="4" fill="${S.on ? '#F3C7D6' : '#F7E4EA'}" stroke="#C2748F" stroke-width="1.6"/>
          <text x="${(ex0 + ew / 2).toFixed(1)}" y="${(ey + 18).toFixed(1)}" font-size="10" font-weight="800" text-anchor="middle" fill="#8A3D57">${esc(T('eraser', 'रबर'))}</text>
          <line x1="${ex0.toFixed(1)}" y1="${(ey + 28).toFixed(1)}" x2="${ex0.toFixed(1)}" y2="${(ey + 44).toFixed(1)}" stroke="#B3261E" stroke-width="1.6" stroke-dasharray="3 2"/>
          <line x1="${(ex0 + ew).toFixed(1)}" y1="${(ey + 28).toFixed(1)}" x2="${(ex0 + ew).toFixed(1)}" y2="${(ey + 44).toFixed(1)}" stroke="#0F766E" stroke-width="1.6" stroke-dasharray="3 2"/></g>`;
        out += `<path d="M${(ex0 + ew).toFixed(1)} ${(top + rh + 14).toFixed(1)} l-6 10 l12 0 z" fill="#0F766E"/>
          <text x="${(ex0 + ew).toFixed(1)}" y="${(top + rh + 40).toFixed(1)}" font-size="9.5" font-weight="800" text-anchor="middle" fill="#0F766E">${esc(T('read this mark', 'यह निशान पढ़ो'))}</text>`;
        return out;
      }

      function setupOk() {
        if (inst === 'balance') return S.on && S.picked.reduce((s, i) => s + P.weights[i].g, 0) === value;
        if (inst === 'cylinder') return S.on && S.eye === 1;
        if (inst === 'tape') return S.chosen && S.taut;
        return S.on && S.slid;
      }

      function headSub() {
        if (S.done) {
          const why = inst === 'balance'
            ? T(num(value) + ' g of weights balance the sugar. 1,000 g make 1 kg, so the packet is ' + r1(value / 1000) + ' kg.', num(value) + ' ग्राम बाट चीनी के बराबर है। 1,000 ग्राम मिलकर 1 किग्रा, इसलिए पैकेट ' + r1(value / 1000) + ' किग्रा है।')
            : inst === 'cylinder'
              ? T('The bottom of the curved surface is at ' + num(value) + ' on the scale. Read at eye level, or the reading looks higher or lower than it really is.', 'मुड़ी सतह का निचला भाग पैमाने पर ' + num(value) + ' पर है। आँख के बराबर से पढ़ो, वरना पढ़ाई असली से ऊँची या नीची दिखती है।')
              : inst === 'tape'
                ? (value >= 100
                  ? T('The far edge is at ' + num(value) + ' cm. 100 cm make 1 m, so ' + num(value) + ' cm = 1 m ' + num(value - 100) + ' cm.', 'दूसरा सिरा ' + num(value) + ' सेमी पर है। 100 सेमी मिलकर 1 मी, इसलिए ' + num(value) + ' सेमी = 1 मी ' + num(value - 100) + ' सेमी।')
                  : T('The far edge is at ' + num(value) + ' cm on the tape.', 'दूसरा सिरा फ़ीते पर ' + num(value) + ' सेमी पर है।'))
                : T('The end of the eraser is ' + num(r1((value % 1) * 10)) + ' small marks past ' + Math.floor(value) + ', and each small mark is 1 mm, so it is ' + num(value) + ' cm = ' + Math.floor(value) + ' cm ' + num(r1((value % 1) * 10)) + ' mm.', 'रबर का सिरा ' + Math.floor(value) + ' के बाद ' + num(r1((value % 1) * 10)) + ' छोटे निशान आगे है, और हर छोटा निशान 1 मिमी है, इसलिए वह ' + num(value) + ' सेमी = ' + Math.floor(value) + ' सेमी ' + num(r1((value % 1) * 10)) + ' मिमी है।');
          return { head: withUnits(value, units), sub: why };
        }
        if (S.stage === 'answer') {
          const sub = inst === 'balance'
            ? T('add up the weights on the pan', 'पलड़े पर रखे बाट जोड़ो')
            : inst === 'cylinder'
              ? T('read the mark at the bottom of the curve', 'मुड़ी सतह के नीचे का निशान पढ़ो')
              : inst === 'tape'
                ? T('read the mark at the far edge', 'दूसरे किनारे का निशान पढ़ो')
                : T('read the mark at the other end of the eraser', 'रबर के दूसरे सिरे का निशान पढ़ो');
          return { head: T('How much is it?', 'यह कितना है?'), sub };
        }
        if (inst === 'balance') {
          const right = S.picked.reduce((s, i) => s + P.weights[i].g, 0);
          if (!S.on) return { head: T('Put the sugar on the left pan', 'चीनी बाएँ पलड़े पर रखो'), sub: T('tap the sugar packet', 'चीनी के पैकेट पर टैप करो') };
          if (right < value) return { head: T('The sugar side is heavier', 'चीनी का पलड़ा भारी है'), sub: T('add weights until the beam is level', 'बाट डालो जब तक पलड़ा बराबर हो') };
          if (right > value) return { head: T('The weights are heavier now', 'अब बाट भारी हैं'), sub: T('take a weight off', 'एक बाट हटाओ') };
          return { head: T('The beam is level', 'पलड़ा बराबर है'), sub: T('now add up the weights', 'अब बाट जोड़ो') };
        }
        if (inst === 'cylinder') {
          if (!S.on) return { head: T('Pour the juice into the cylinder', 'जूस बेलन में डालो'), sub: T('tap the jug', 'जग पर टैप करो') };
          if (S.eye === 1) return { head: T('Your eye is level with the liquid', 'आँख तरल के बराबर है'), sub: T('read at the bottom of the curve', 'मुड़ी सतह के नीचे से पढ़ो') };
          return { head: S.eye === 0 ? T('Your eye is above the liquid', 'आँख तरल से ऊपर है') : T('Your eye is below the liquid', 'आँख तरल से नीचे है'), sub: T('tap the eye to bring it level', 'आँख पर टैप करके बराबर लाओ') };
        }
        if (inst === 'tape') {
          if (!S.chosen) return { head: T('Choose the desk to measure', 'नापने के लिए डेस्क चुनो'), sub: T('tap the desk', 'डेस्क पर टैप करो') };
          if (S.taut) return { head: T('The tape is taut from the edge', 'फ़ीता किनारे से तना है'), sub: T('read the mark at the far edge', 'दूसरे किनारे का निशान पढ़ो') };
          return { head: T('The tape is loose', 'फ़ीता ढीला है'), sub: T('tap the tape to start it at the edge and pull it taut', 'फ़ीते पर टैप करो ताकि वह किनारे से शुरू हो और तन जाए') };
        }
        if (!S.on) return { head: T('Lay the eraser on the ruler', 'रबर पैमाने पर रखो'), sub: T('tap the eraser', 'रबर पर टैप करो') };
        if (S.slid) return { head: T('The eraser starts at 0', 'रबर 0 से शुरू है'), sub: T('read the mark at its other end', 'दूसरे सिरे का निशान पढ़ो') };
        return { head: T('The eraser starts at 1, not at 0', 'रबर 1 से शुरू है, 0 से नहीं'), sub: T('tap it to slide its end onto the 0 mark', 'इस पर टैप करो ताकि इसका सिरा 0 पर आ जाए') };
      }

      function reason() {
        const right = S.picked.reduce((s, i) => s + P.weights[i].g, 0);
        if (inst === 'balance') {
          if (!S.on) return T('Nothing is on the left pan yet, so there is nothing to weigh.', 'अभी बाएँ पलड़े पर कुछ नहीं है, इसलिए तौलने को कुछ नहीं है।');
          if (right < value) return T('The beam still tips to the sugar side. Only a level beam gives a reading.', 'पलड़ा अभी चीनी की ओर झुका है। बराबर पलड़ा ही पढ़ाई देता है।');
          return T('The weights are heavier than the sugar, so the beam tips the other way. Take one off.', 'बाट चीनी से भारी हैं, इसलिए पलड़ा दूसरी ओर झुका है। एक बाट हटाओ।');
        }
        if (inst === 'cylinder') {
          if (!S.on) return T('The cylinder is empty. Pour the juice in first.', 'बेलन खाली है। पहले जूस डालो।');
          if (S.eye === 0) return T('Your eye is above the liquid, so the surface looks lower than it really is.', 'आँख तरल से ऊपर है, इसलिए सतह असली से नीची दिखती है।');
          return T('Your eye is below the liquid, so the surface looks higher than it really is.', 'आँख तरल से नीचे है, इसलिए सतह असली से ऊँची दिखती है।');
        }
        if (inst === 'tape') {
          if (!S.chosen) return T('Choose the desk first, so the tape is measuring it.', 'पहले डेस्क चुनो, ताकि फ़ीता उसे नापे।');
          return T('The tape is loose and its 0 is not at the edge, so the far end would read longer than the desk.', 'फ़ीता ढीला है और उसका 0 किनारे पर नहीं है, इसलिए दूसरा सिरा डेस्क से लंबा पढ़ा जाएगा।');
        }
        if (!S.on) return T('The eraser is not on the ruler yet.', 'रबर अभी पैमाने पर नहीं है।');
        return T('The eraser starts at 1, so every mark it reaches reads 1 cm too much. Slide its end onto the 0 mark.', 'रबर 1 से शुरू है, इसलिए हर निशान 1 सेमी ज़्यादा पढ़ा जाएगा। इसका सिरा 0 के निशान पर खिसकाओ।');
      }

      function draw() {
        if (dead) return;
        H = sceneH();
        const W = 370, plateTop = 4, plateH = 54, keyH = 46;
        geo = { W, H, plateTop, plateH, keyTop: H - keyH };
        const u = 'ins' + (draw.uid || (draw.uid = Math.floor(Math.random() * 1e6)));
        const optBand = S.opts ? 54 : 0;
        const y0 = plateTop + plateH + 8;
        const y1 = geo.keyTop - 8 - optBand;
        const A = { x: 8, y: y0, w: W - 16, h: Math.max(120, y1 - y0) };
        const scene = inst === 'balance' ? sceneBalance(u, A) : inst === 'cylinder' ? sceneCylinder(u, A) : inst === 'tape' ? sceneTape(u, A) : sceneRuler(u, A);
        let pl = '';
        if (S.opts) {
          const n = S.opts.length, pw = (W - 32) / n - 8, plY = geo.keyTop - 54;
          S.opts.forEach((v, i) => {
            const x = 12 + i * (pw + 8);
            pl += `<g class="ins-tap" data-key="answer:${i}" role="button" tabindex="0" filter="url(#${u}-sh)">
              <rect x="${x.toFixed(1)}" y="${(plY + 4).toFixed(1)}" width="${pw.toFixed(1)}" height="44" rx="9" fill="url(#${u}-wd)" stroke="${S.bad === i ? '#B3261E' : '#8A5A2B'}" stroke-width="1.8"/>
              <text x="${(x + pw / 2).toFixed(1)}" y="${(plY + 32).toFixed(1)}" font-size="16" font-weight="800" text-anchor="middle" fill="#3B2412">${esc(withUnits(v, units))}</text></g>`;
          });
        }
        const hs = headSub();
        const head = S.fb || hs.head;
        const sub = hs.sub;
        const edge = S.fbKind === 'good' || S.done ? '#0F766E' : S.fbKind === 'bad' ? '#B3261E' : '#0E7490';
        const face = S.fbKind === 'good' || S.done ? '#0F766E' : S.fbKind === 'bad' ? '#B3261E' : '#0B4F62';
        const hl = wrap(head, W - 34, 13);
        const sl = wrap(sub, W - 30, 11);
        const name = inst === 'balance' ? T('balance', 'तराज़ू') : inst === 'cylinder' ? T('cylinder', 'बेलन') : inst === 'tape' ? T('tape', 'फ़ीता') : T('ruler', 'पैमाना');
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.innerHTML = `${defs(u)}
          <rect x="6" y="${plateTop}" width="${W - 12}" height="${plateH}" rx="10" fill="#F2FAFB" stroke="${edge}" stroke-width="1.8"/>
          ${hl.slice(0, 2).map((ln, q) => `<text x="${W / 2}" y="${plateTop + (hl.length > 1 ? 19 : 24) + q * 15}" font-size="13.5" font-weight="800" text-anchor="middle" fill="${face}">${esc(ln)}</text>`).join('')}
          ${sl.slice(0, 2).map((ln, q) => `<text x="${W / 2}" y="${plateTop + (hl.length > 1 ? 47 : 41) + q * 12}" font-size="11" font-weight="700" text-anchor="middle" fill="#4B5A60">${esc(ln)}</text>`).join('')}
          ${scene}
          ${pl}
          <g class="ins-tap" data-key="read" role="button" tabindex="0">
            <rect x="12" y="${geo.keyTop + 6}" width="132" height="34" rx="8" fill="url(#${u}-br)" stroke="#7A5A12" stroke-width="1.8"/>
            <text x="78" y="${geo.keyTop + 29}" font-size="13.5" font-weight="800" text-anchor="middle" fill="#3A2A05">${esc(T('Read', 'पढ़ो'))}</text>
          </g>
          <text x="201" y="${geo.keyTop + 28}" font-size="10" font-weight="800" text-anchor="middle" fill="#6B6152">${esc(name)}</text>
          <g class="ins-tap" data-key="again" role="button" tabindex="0">
            <rect x="${W - 112}" y="${geo.keyTop + 6}" width="100" height="34" rx="8" fill="url(#${u}-wd)" stroke="#8A5A2B" stroke-width="1.6"/>
            <text x="${W - 62}" y="${geo.keyTop + 29}" font-size="13" font-weight="800" text-anchor="middle" fill="#3B2412">${esc(T('again', 'फिर'))}</text>
          </g>`;
      }

      function read() {
        if (!api.allowed('read')) { api.nudge(); return; }
        if (S.stage !== 'setup') return;
        if (!setupOk()) { S.fbKind = 'bad'; S.fb = reason(); draw(); return; }
        S.stage = 'answer';
        S.opts = deal(P.plaques, value, inst + value);
        S.right = value;
        S.bad = -1; S.fb = null; S.fbKind = '';
        api.record(T('Read the ' + (inst === 'balance' ? 'balance' : inst === 'cylinder' ? 'cylinder' : inst === 'tape' ? 'tape' : 'ruler'), 'यंत्र पढ़ा'));
        api.emit('measured');
        draw();
      }

      function answer(i) {
        if (!S.opts) return;
        if (!api.allowed('answer')) { api.nudge(); return; }
        const v = S.opts[i];
        if (v === value) {
          S.done = true; S.stage = 'done'; S.opts = null; S.fbKind = 'good'; S.fb = null;
          api.record(T('Gave the reading ' + withUnits(value, units), 'पढ़ाई ' + withUnits(value, units) + ' दी'));
          api.emit('answered:right');
          api.celebrate();
          draw();
          return;
        }
        S.bad = i; S.fbKind = 'bad';
        S.fb = inst === 'balance'
          ? T('Not that mass. Add up the numbers printed on the weights on the pan.', 'वह भार नहीं। पलड़े पर रखे बाटों पर लिखी संख्याएँ जोड़ो।')
          : inst === 'cylinder'
            ? T('Not that reading. The numbers on the cylinder go up by 10, and each small mark is 2 mL.', 'वह पढ़ाई नहीं। बेलन पर संख्याएँ 10-10 बढ़ती हैं, और हर छोटा निशान 2 मिली है।')
            : inst === 'tape'
              ? T('Not that length. Count the marks from the edge to the far end of the desk.', 'वह लंबाई नहीं। किनारे से डेस्क के दूसरे सिरे तक निशान गिनो।')
              : T('Not that length. Count whole centimetres first, then the small millimetre marks after the last number.', 'वह लंबाई नहीं। पहले पूरे सेंटीमीटर गिनो, फिर आख़िरी अंक के बाद के छोटे मिलीमीटर निशान।');
        draw(); api.emit('answered:wrong');
        later(() => { S.bad = -1; S.fb = null; S.fbKind = ''; draw(); }, 1600);
      }

      function again() {
        S.on = false; S.picked = []; S.eye = 0; S.taut = false; S.chosen = false; S.slid = false;
        S.stage = 'setup'; S.opts = null; S.done = false; S.bad = -1; S.fb = null; S.fbKind = '';
        draw();
      }

      const keyOf = (ev) => { const el = ev.target && ev.target.closest ? ev.target.closest('[data-key]') : null; return el ? el.getAttribute('data-key') : null; };
      const tap = (k) => {
        if (dead) return;
        if (k === 'again') { if (!api.allowed('again')) { api.nudge(); return; } again(); return; }
        if (k === 'read') { read(); return; }
        if (k.startsWith('answer:')) { answer(parseInt(k.slice(7), 10)); return; }
        if (S.stage !== 'setup') return;
        if (k === 'object:sugar') {
          if (!api.allowed('object:sugar')) { api.nudge(); return; }
          S.on = !S.on; S.fb = null; S.fbKind = '';
          if (S.on) { api.record(T('Put the sugar on the left pan', 'चीनी बाएँ पलड़े पर रखी')); api.emit('placed'); }
          draw(); return;
        }
        if (k === 'object:juice') {
          if (!api.allowed('object:juice')) { api.nudge(); return; }
          S.on = !S.on; S.fb = null; S.fbKind = '';
          if (S.on) { api.record(T('Poured the juice into the cylinder', 'जूस बेलन में डाला')); api.emit('placed'); }
          draw(); return;
        }
        if (k === 'object:desk') {
          if (!api.allowed('object:desk')) { api.nudge(); return; }
          S.chosen = true; S.fb = null; S.fbKind = '';
          api.record(T('Chose the desk', 'डेस्क चुना')); api.emit('placed'); draw(); return;
        }
        if (k === 'object:eraser') {
          if (!api.allowed('object:eraser')) { api.nudge(); return; }
          S.on = true; S.fb = null; S.fbKind = '';
          api.record(T('Laid the eraser on the ruler', 'रबर पैमाने पर रखा')); api.emit('placed'); draw(); return;
        }
        if (k.startsWith('weight:')) {
          if (!api.allowed('weight:*')) { api.nudge(); return; }
          const i = parseInt(k.slice(7), 10);
          const at = S.picked.indexOf(i);
          if (at >= 0) S.picked.splice(at, 1); else S.picked.push(i);
          S.fb = null; S.fbKind = '';
          const sum = S.picked.reduce((s, j) => s + P.weights[j].g, 0);
          if (S.on && sum === value) { api.record(T('The beam is level at ' + num(value) + ' g', 'पलड़ा ' + num(value) + ' ग्राम पर बराबर हुआ')); api.emit('balanced'); }
          draw(); return;
        }
        if (k === 'eye') {
          if (!api.allowed('eye')) { api.nudge(); return; }
          S.eye = (S.eye + 1) % 3; S.fb = null; S.fbKind = '';
          if (S.on && S.eye === 1) { api.record(T('Brought the eye level with the liquid', 'आँख तरल के बराबर की')); api.emit('aligned'); }
          draw(); return;
        }
        if (k === 'slider:taut' || k === 'tape') {
          if (!api.allowed('slider:taut')) { api.nudge(); return; }
          S.taut = true; S.fb = null; S.fbKind = '';
          api.record(T('Pulled the tape taut from the edge', 'फ़ीता किनारे से तान दिया')); api.emit('aligned'); draw(); return;
        }
        if (k === 'slider:zero') {
          if (!api.allowed('slider:zero')) { api.nudge(); return; }
          S.slid = true; S.fb = null; S.fbKind = '';
          api.record(T('Slid the eraser onto the 0 mark', 'रबर 0 के निशान पर खिसकाया')); api.emit('aligned'); draw(); return;
        }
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
