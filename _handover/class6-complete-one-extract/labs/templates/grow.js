// Template: Grow the pattern. A rail of terms with the next place left open, and a row of drawn candidates. Tap the
// one that comes next; a right term locks into the rail and the rail grows, a wrong one shakes and nothing is lost.
// A brass Rule key says the rule in words, and a wood Again key restarts. Exact arithmetic is carried over from the
// old pattern template (BigInt fractions), so every term shown is true.
// Config: { kind: 'shapes'|'colours'|'numbers'|'ap'|'gp'|'figurate', seed, rule?, show? } - the same keys as before.
(function () {
  const L = window.NCA_LIB;
  const { esc, mixHex } = L;
  const T = (en, hi) => ({ en, hi });

  // ---------------------------------------------------------------- exact fractions (BigInt)
  const gcdB = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) { const t = a % b; a = b; b = t; } return a; };
  const R = (n, d = 1n) => { n = BigInt(n); d = BigInt(d); if (d < 0n) { n = -n; d = -d; } const g = gcdB(n, d) || 1n; return { n: n / g, d: d / g }; };
  const radd = (x, y) => R(x.n * y.d + y.n * x.d, x.d * y.d);
  const rsub = (x, y) => R(x.n * y.d - y.n * x.d, x.d * y.d);
  const rmul = (x, y) => R(x.n * y.n, x.d * y.d);
  const rdiv = (x, y) => R(x.n * y.d, x.d * y.n);
  const rneg = (x) => R(-x.n, x.d);
  const req = (x, y) => x.n === y.n && x.d === y.d;
  const rpow = (x, e) => { let r = R(1); for (let i = 0; i < e; i++) r = rmul(r, x); return r; };
  const rsgn = (x) => (x.n < 0n ? -1 : x.n > 0n ? 1 : 0);
  const rabs = (x) => (x.n < 0n ? rneg(x) : x);
  const rnum = (x) => Number(x.n) / Number(x.d);
  const ZERO = R(0), ONE = R(1);
  function parseR(s) {
    if (typeof s === 'number') { if (!isFinite(s)) return null; s = String(s); }
    s = String(s).trim().replace(/[−–]/g, '-');
    const m = s.match(/^(-?)(\d+)(?:\.(\d{1,4}))?(?:\/(\d+))?$/);
    if (!m || (m[3] && m[4])) return null;
    let n, d = 1n;
    if (m[3]) { n = BigInt(m[2] + m[3]); d = 10n ** BigInt(m[3].length); } else n = BigInt(m[2]);
    if (m[4]) { d = BigInt(m[4]); if (d === 0n) return null; }
    if (m[1]) n = -n;
    return R(n, d);
  }
  function fmt(x) {
    const neg = x.n < 0n, n = neg ? -x.n : x.n, d = x.d;
    let s;
    if (d === 1n) s = n.toString();
    else {
      let dd = d, k2 = 0, k5 = 0;
      while (dd % 2n === 0n) { dd /= 2n; k2++; }
      while (dd % 5n === 0n) { dd /= 5n; k5++; }
      if (dd === 1n) {
        const k = Math.max(k2, k5);
        const str = ((10n ** BigInt(k)) / d * n).toString().padStart(k + 1, '0');
        s = str.slice(0, -k) + '.' + str.slice(-k);
      } else s = n + '/' + d;
    }
    return (neg ? '−' : '') + s;
  }
  const paren = (x) => (rsgn(x) < 0 ? '(' + fmt(x) + ')' : fmt(x));
  const BIG = 10n ** 14n, BIGD = 10n ** 6n;

  // ---------------------------------------------------------------- items: shapes and colours
  const SHAPES = {
    circle: { n: T('circle', 'वृत्त'), c: '#FF6B57' },
    square: { n: T('square', 'वर्ग'), c: '#2563EB' },
    triangle: { n: T('triangle', 'त्रिभुज'), c: '#22C55E' },
    star: { n: T('star', 'तारा'), c: '#F5B90A' },
    heart: { n: T('heart', 'दिल'), c: '#F43F8E' },
    diamond: { n: T('diamond', 'समचतुर्भुज'), c: '#8B3DFF' },
    hexagon: { n: T('hexagon', 'षट्भुज'), c: '#14B8A6' },
    pentagon: { n: T('pentagon', 'पंचभुज'), c: '#FF7A1A' },
    cross: { n: T('plus sign', 'जोड़ का चिह्न'), c: '#0F766E' },
    moon: { n: T('moon', 'चाँद'), c: '#4400F0' },
  };
  const COLOURS = {
    red: { n: T('red', 'लाल'), c: '#E5383B' },
    orange: { n: T('orange', 'नारंगी'), c: '#FF7A1A' },
    yellow: { n: T('yellow', 'पीला'), c: '#FFD23F' },
    green: { n: T('green', 'हरा'), c: '#22C55E' },
    blue: { n: T('blue', 'नीला'), c: '#2563EB' },
    purple: { n: T('purple', 'बैंगनी'), c: '#8B3DFF' },
    pink: { n: T('pink', 'गुलाबी'), c: '#F472B6' },
    brown: { n: T('brown', 'भूरा'), c: '#92400E' },
  };
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function parseItem(kind, s) {
    if (typeof s !== 'string') return null;
    if (kind === 'colours') return has(COLOURS, s) ? { colour: s } : null;
    const m = s.match(/^([a-z]+)(?::([a-z]+))?$/);
    if (!m || !has(SHAPES, m[1]) || (m[2] && !has(COLOURS, m[2]))) return null;
    return { shape: m[1], colour: m[2] || null };
  }
  function itemName(kind, s) {
    const it = parseItem(kind, s);
    if (kind === 'colours') return COLOURS[it.colour].n;
    const sn = SHAPES[it.shape].n;
    if (!it.colour) return sn;
    const cn = COLOURS[it.colour].n;
    return T(cn.en + ' ' + sn.en, cn.hi + ' ' + sn.hi);
  }
  const poly = (n, r, rot, cx = 20, cy = 20) => Array.from({ length: n }, (_, i) => { const a = rot + (i * 2 * Math.PI) / n; return (cx + r * Math.cos(a)).toFixed(2) + ',' + (cy + r * Math.sin(a)).toFixed(2); }).join(' ');
  const starPts = () => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 7.5 : 18; return (20 + r * Math.cos(a)).toFixed(2) + ',' + (21 + r * Math.sin(a)).toFixed(2); }).join(' ');
  function glyph(kind, s, size) {
    const it = parseItem(kind, s);
    const fill = kind === 'colours' ? COLOURS[it.colour].c : it.colour ? COLOURS[it.colour].c : SHAPES[it.shape].c;
    const edge = mixHex(fill, '#061233', 0.35);
    const st = `fill="${fill}" stroke="${edge}" stroke-width="2" stroke-linejoin="round"`;
    let body;
    if (kind === 'colours') body = `<circle cx="20" cy="20" r="16" ${st}/>`;
    else {
      const sh = it.shape;
      if (sh === 'circle') body = `<circle cx="20" cy="20" r="16" ${st}/>`;
      else if (sh === 'square') body = `<rect x="5" y="5" width="30" height="30" rx="5" ${st}/>`;
      else if (sh === 'triangle') body = `<polygon points="20,4 37,35 3,35" ${st}/>`;
      else if (sh === 'star') body = `<polygon points="${starPts()}" ${st}/>`;
      else if (sh === 'heart') body = `<path d="M20 35 C4 24 3 12 11 8 C16 6 20 10 20 13 C20 10 24 6 29 8 C37 12 36 24 20 35Z" ${st}/>`;
      else if (sh === 'diamond') body = `<polygon points="20,3 36,20 20,37 4,20" ${st}/>`;
      else if (sh === 'hexagon') body = `<polygon points="${poly(6, 17, 0)}" ${st}/>`;
      else if (sh === 'pentagon') body = `<polygon points="${poly(5, 17, -Math.PI / 2, 20, 21)}" ${st}/>`;
      else if (sh === 'cross') body = `<path d="M15 4h10v11h11v10H25v11H15V25H4V15h11z" ${st}/>`;
      else body = `<path d="M26 4 A16 16 0 1 0 36 27 A13 13 0 1 1 26 4Z" ${st}/>`;
    }
    const shine = `<ellipse cx="14" cy="13" rx="4.5" ry="2.4" fill="#fff" opacity=".38" transform="rotate(-30 14 13)"/>`;
    return `<svg viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true" focusable="false">${body}${kind === 'colours' || (it.shape !== 'moon' && it.shape !== 'cross') ? shine : ''}</svg>`;
  }

  // ---------------------------------------------------------------- number rules
  const RULE_RE = {
    add: /^\+(\d+(?:\.\d{1,3})?)$/, sub: /^-(\d+(?:\.\d{1,3})?)$/, mul: /^×(-?\d+(?:\.\d{1,3})?)$/, div: /^÷(\d+(?:\.\d{1,3})?)$/,
    lin: /^×(-?\d+(?:\.\d{1,3})?)([+-]\d+(?:\.\d{1,3})?)$/,
  };
  function parseRule(str) {
    if (typeof str !== 'string') return null;
    const s = str.trim().replace(/[−–]/g, '-').replace(/[x*]/gi, '×').replace(/\//g, '÷').replace(/\s+/g, '');
    if (s.toLowerCase() === 'fib') return { t: 'fib' };
    let m;
    if ((m = s.match(RULE_RE.add))) return { t: 'add', k: parseR(m[1]) };
    if ((m = s.match(RULE_RE.sub))) return { t: 'add', k: rneg(parseR(m[1])) };
    if ((m = s.match(RULE_RE.lin))) { const k = parseR(m[1]); return rsgn(k) === 0 ? null : { t: 'lin', m: k, c: parseR(m[2].replace('+', '')) }; }
    if ((m = s.match(RULE_RE.mul))) { const k = parseR(m[1]); return rsgn(k) === 0 ? null : { t: 'mul', k }; }
    if ((m = s.match(RULE_RE.div))) { const k = parseR(m[1]); return rsgn(k) === 0 ? null : { t: 'mul', k: rdiv(ONE, k) }; }
    return null;
  }
  function applyRule(r, prev, prev2) {
    if (r.t === 'add') return radd(prev, r.k);
    if (r.t === 'mul') return rmul(prev, r.k);
    if (r.t === 'lin') return radd(rmul(prev, r.m), r.c);
    return radd(prev, prev2);
  }
  function genTerms(r, seed, len) {
    const out = seed.slice(0, r.t === 'fib' ? 2 : 1);
    while (out.length < len) out.push(applyRule(r, out[out.length - 1], out[out.length - 2]));
    return out.slice(0, len);
  }
  const tooBig = (v) => v.some((x) => (x.n < 0n ? -x.n : x.n) > BIG || x.d > BIGD);
  // Find the single rule a list of at least 4 terms follows (or null).
  function inferRule(t) {
    if (t.length < 4) return null;
    const d = rsub(t[1], t[0]);
    if (t.every((x, i) => i === 0 || req(rsub(x, t[i - 1]), d))) return { t: 'add', k: d };
    if (t.every((x) => rsgn(x) !== 0)) {
      const q = rdiv(t[1], t[0]);
      if (t.every((x, i) => i === 0 || req(rdiv(x, t[i - 1]), q))) return { t: 'mul', k: q };
    }
    if (t.every((x, i) => i < 2 || req(x, radd(t[i - 1], t[i - 2])))) return { t: 'fib' };
    const dd = rsub(t[1], t[0]);
    if (rsgn(dd) !== 0) {
      const m = rdiv(rsub(t[2], t[1]), dd), c = rsub(t[1], rmul(m, t[0]));
      if (rsgn(m) !== 0 && t.every((x, i) => i === 0 || req(x, radd(rmul(m, t[i - 1]), c)))) return { t: 'lin', m, c };
    }
    return null;
  }

  // ---------------------------------------------------------------- figurate numbers
  const FAMS = {
    triangular: { n: T('Triangular numbers', 'त्रिकोणीय संख्याएँ'), one: T('triangular', 'त्रिकोणीय'), max: 8, f: (n) => (n * (n + 1)) / 2, form: 'n(n+1)/2' },
    square: { n: T('Square numbers', 'वर्ग संख्याएँ'), one: T('square', 'वर्ग'), max: 8, f: (n) => n * n, form: 'n × n' },
    oblong: { n: T('Oblong numbers', 'आयताकार संख्याएँ'), one: T('oblong', 'आयताकार'), max: 8, f: (n) => n * (n + 1), form: 'n(n+1)' },
    pentagonal: { n: T('Pentagonal numbers', 'पंचकोणीय संख्याएँ'), one: T('pentagonal', 'पंचकोणीय'), max: 8, f: (n) => (n * (3 * n - 1)) / 2, form: 'n(3n−1)/2' },
    hexagonal: { n: T('Hexagonal numbers', 'षट्कोणीय संख्याएँ'), one: T('hexagonal', 'षट्कोणीय'), max: 8, f: (n) => n * (2 * n - 1), form: 'n(2n−1)' },
    cubic: { n: T('Cube numbers', 'घन संख्याएँ'), one: T('cube', 'घन'), max: 6, f: (n) => n * n * n, form: 'n × n × n' },
  };
  const FAM_LIST = ['triangular', 'square', 'oblong', 'pentagonal', 'hexagonal', 'cubic'];
  const LAYER_COL = ['#2563EB', '#FF7A1A', '#22C55E', '#8B3DFF', '#F5B90A', '#FF6B57', '#14B8A6', '#F472B6'];
  // Dots of the n-th figure, in screen coordinates (y down), each with the layer it was added in.
  function figPoints(fam, n) {
    const pts = [];
    if (fam === 'triangular') { for (let r = 1; r <= n; r++) for (let c = 0; c < r; c++) pts.push({ x: c - (r - 1) / 2, y: (r - 1) * 0.866, l: r }); }
    else if (fam === 'square') { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) pts.push({ x: i, y: j, l: Math.max(i, j) + 1 }); }
    else if (fam === 'oblong') { for (let i = 0; i <= n; i++) for (let j = 0; j < n; j++) pts.push({ x: i, y: j, l: Math.max(i, j + 1) }); }
    else if (fam === 'pentagonal' || fam === 'hexagonal') {
      const s = fam === 'pentagonal' ? 5 : 6, seen = new Set();
      const add = (x, y, l) => { const k = Math.round(x * 1e4) + ',' + Math.round(y * 1e4); if (!seen.has(k)) { seen.add(k); pts.push({ x, y: -y, l }); } };
      for (let k = 1; k <= n; k++) {
        let x = 0, y = 0;
        add(0, 0, k);
        for (let e = 0; e < s; e++) { const a = (e * 2 * Math.PI) / s; for (let t = 1; t < k; t++) { x += Math.cos(a); y += Math.sin(a); add(x, y, k); } }
      }
    }
    return pts;
  }
  function figBounds(fam, n) {
    if (fam === 'cubic') return { x0: 0, y0: 0, w: 1.5 * n, h: 1.5 * n, cx: 0.75 * n, cy: 0.75 * n };
    const p = figPoints(fam, n);
    const xs = p.map((q) => q.x), ys = p.map((q) => q.y);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    return { x0, y0, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  }
  // The n-th figure as an SVG sized to the frame of the largest figure (nMax) so growth is visible.
  function figSVG(fam, n, nMax, px, layered) {
    const B = figBounds(fam, nMax);
    const span = Math.max(B.w, B.h, 1);
    if (fam === 'cubic') {
      const s = 88 / (1.5 * nMax), ox = 6, oy = 94, d = s * 0.5;
      let g = '';
      const cell = (pts, fill) => `<polygon points="${pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}" fill="${fill}" stroke="#fff" stroke-width="${Math.max(0.5, s * 0.06).toFixed(2)}" stroke-linejoin="round"/>`;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const x = ox + i * s, y = oy - (j + 1) * s;
        g += cell([[x, y], [x + s, y], [x + s, y + s], [x, y + s]], '#2563EB');
      }
      for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) {
        const x = ox + i * s + k * d, y = oy - n * s - k * d;
        g += cell([[x, y], [x + s, y], [x + s + d, y - d], [x + d, y - d]], '#8EA9FF');
      }
      for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
        const x = ox + n * s + k * d, y = oy - (j + 1) * s - k * d;
        g += cell([[x, y], [x + d, y - d], [x + d, y - d + s], [x, y + s]], '#1E3FA0');
      }
      return `<svg viewBox="0 0 100 100" width="${px}" height="${px}" aria-hidden="true" focusable="false">${g}</svg>`;
    }
    const sc = 84 / span;
    const r = Math.max(1.3, Math.min(7.5, sc * 0.36));
    const dots = figPoints(fam, n).map((p) => `<circle cx="${(50 + (p.x - B.cx) * sc).toFixed(1)}" cy="${(50 + (p.y - B.cy) * sc).toFixed(1)}" r="${r.toFixed(2)}" fill="${layered ? LAYER_COL[(p.l - 1) % LAYER_COL.length] : '#2563EB'}"/>`).join('');
    return `<svg viewBox="0 0 100 100" width="${px}" height="${px}" aria-hidden="true" focusable="false">${dots}</svg>`;
  }

  // ---------------------------------------------------------------- config analysis (pure)
  const KINDS = ['shapes', 'colours', 'numbers', 'ap', 'gp', 'figurate'];
  const GP_R = [];
  for (let v = -8; v <= 8; v++) if (v !== 0) GP_R.push(R(v, 2));
  const isHalf = (x) => x.d === 1n || x.d === 2n;
  const MAXT = { shapes: 14, colours: 14, numbers: 14, ap: 12, gp: 12 };
  function analyse(c) {
    const err = [];
    const fail = () => ({ errors: err, m: null });
    if (!c || typeof c !== 'object' || Array.isArray(c)) { err.push('config must be an object'); return fail(); }
    Object.keys(c).forEach((k) => { if (!['kind', 'seed', 'rule', 'show'].includes(k)) err.push('unknown key: ' + k); });
    if (!KINDS.includes(c.kind)) { err.push('kind must be one of ' + KINDS.join(', ')); return fail(); }
    const kind = c.kind;
    if (c.show != null && !Number.isInteger(c.show)) err.push('show must be a whole number');
    const seed = c.seed;
    if (kind === 'figurate') {
      if (seed != null && !(Array.isArray(seed) && seed.length === 0)) err.push("figurate: seed must be empty or left out (the 'rule' names the family)");
      if (!has(FAMS, c.rule)) { err.push('figurate: rule must be one of ' + FAM_LIST.join(', ')); return fail(); }
      const F = FAMS[c.rule], max = F.max;
      const show = c.show == null ? Math.min(4, max) : c.show;
      if (Number.isInteger(show) && (show < 3 || show > max)) err.push(`show must be from 3 to ${max} for ${c.rule} numbers`);
      if (err.length) return fail();
      const vals = Array.from({ length: max }, (_, i) => R(F.f(i + 1)));
      return { errors: err, m: { kind, maxT: max, show, fam: c.rule, vals, sumable: null } };
    }
    if (!Array.isArray(seed)) { err.push('seed must be an array'); return fail(); }
    if (kind === 'shapes' || kind === 'colours') {
      const items = seed.map((s) => parseItem(kind, s));
      seed.forEach((s, i) => { if (!items[i]) err.push(`seed[${i}]: '${s}' is not a ${kind === 'colours' ? 'colour (' + Object.keys(COLOURS).join(', ') + ')' : 'shape (' + Object.keys(SHAPES).join(', ') + ', optionally shape:colour)'}`); });
      if (err.length) return fail();
      let unit;
      if (c.rule != null) {
        if (typeof c.rule !== 'string' || !/^[a-f]{2,6}$/.test(c.rule)) { err.push("rule must be letters like 'abb' (2 to 6 letters, a to f)"); return fail(); }
        const top = Math.max(...c.rule.split('').map((ch) => ch.charCodeAt(0) - 96));
        for (let i = 1; i <= top; i++) if (!c.rule.includes(String.fromCharCode(96 + i))) { err.push(`rule '${c.rule}' skips the letter '${String.fromCharCode(96 + i)}'`); break; }
        if (seed.length !== top) err.push(`seed must list exactly ${top} items for rule '${c.rule}' (a to ${String.fromCharCode(96 + top)})`);
        if (new Set(seed).size !== seed.length) err.push('with a rule, the seed items must all be different');
        if (top < 2) err.push('the rule needs at least two different letters');
        if (err.length) return fail();
        unit = c.rule.split('').map((ch) => seed[ch.charCodeAt(0) - 97]);
      } else {
        if (seed.length < 2 || seed.length > 6) { err.push('without a rule the seed is the repeating part: 2 to 6 items'); return fail(); }
        if (new Set(seed).size < 2) { err.push('the repeating part needs at least two different items'); return fail(); }
        unit = seed.slice();
      }
      const len = unit.length;
      const show = c.show == null ? Math.min(12, Math.max(5, 2 * len + 1)) : c.show;
      if (Number.isInteger(show)) {
        if (show < 2 * len) err.push(`show must be at least ${2 * len} so the repeating part is seen twice`);
        if (show > 12) err.push('show can be at most 12');
      }
      if (err.length) return fail();
      const MX = MAXT[kind];
      return { errors: err, m: { kind, maxT: MX, show, unit, items: Array.from({ length: MX }, (_, i) => unit[i % len]), sumable: null } };
    }
    // numbers, ap, gp
    let rule, vals, show;
    if (kind === 'ap' || kind === 'gp') {
      if (seed.length !== 2) { err.push(kind === 'ap' ? 'ap: seed is [a, d] (first term, common difference)' : 'gp: seed is [a, r] (first term, common ratio)'); return fail(); }
      const a = typeof seed[0] === 'number' ? seed[0] : NaN, x = typeof seed[1] === 'number' ? seed[1] : NaN;
      if (!Number.isInteger(a) || a < -50 || a > 50) err.push('a must be a whole number from -50 to 50');
      if (kind === 'ap') { if (!Number.isInteger(x) || x < -20 || x > 20) err.push('d must be a whole number from -20 to 20'); }
      else {
        if (a === 0) err.push('gp: a cannot be 0');
        const r = Number.isFinite(x) ? parseR(x) : null;
        if (!r || !GP_R.some((g) => req(g, r))) err.push('r must be a multiple of 0.5 from -4 to 4, not 0');
      }
      if (err.length) return fail();
      rule = kind === 'ap' ? { t: 'add', k: R(seed[1]) } : { t: 'mul', k: parseR(seed[1]) };
      if (c.rule != null) {
        const given = parseRule(c.rule);
        if (!given || given.t !== rule.t || !req(given.k, rule.k)) err.push(`rule '${c.rule}' does not match the seed (${kind === 'ap' ? '+' + seed[1] : '×' + seed[1]})`);
      }
      show = c.show == null ? 6 : c.show;
      if (Number.isInteger(show) && (show < 3 || show > 12)) err.push('show must be from 3 to 12');
      if (err.length) return fail();
      vals = genTerms(rule, [R(seed[0])], MAXT[kind]);
    } else {
      const sv = seed.map((s) => (typeof s === 'number' && Number.isFinite(s) ? parseR(s) : null));
      seed.forEach((s, i) => { if (!sv[i]) err.push(`seed[${i}] must be a number with at most 4 decimals`); });
      if (seed.length < 1 || seed.length > 14) err.push('seed: 1 to 14 numbers');
      if (err.length) return fail();
      if (c.rule != null) {
        rule = parseRule(c.rule);
        if (!rule) { err.push("rule must look like '+3', '-2', '×2', '÷2', '×2+1' or 'fib'"); return fail(); }
        const need = rule.t === 'fib' ? 2 : 1;
        if (sv.length < need) { err.push(`rule '${c.rule}' needs at least ${need} seed term${need > 1 ? 's' : ''}`); return fail(); }
        const gen = genTerms(rule, sv, sv.length);
        if (sv.some((x, i) => !req(x, gen[i]))) { err.push(`the seed does not follow the rule '${c.rule}'`); return fail(); }
      } else {
        rule = inferRule(sv);
        if (!rule) { err.push('without a rule the seed needs 4 or more terms that follow one rule (add, subtract, multiply, divide, multiply-then-add, or Fibonacci)'); return fail(); }
      }
      const minShow = rule.t === 'fib' ? 4 : 3;
      show = c.show == null ? Math.min(12, Math.max(rule.t === 'fib' ? 6 : 5, c.rule == null ? sv.length : sv.length)) : c.show;
      if (Number.isInteger(show) && (show < minShow || show > 12)) err.push(`show must be from ${minShow} to 12`);
      if (Number.isInteger(show) && show < sv.length) err.push('show cannot be smaller than the number of seed terms');
      if (err.length) return fail();
      vals = genTerms(rule, sv, MAXT.numbers);
    }
    if (tooBig(vals)) { err.push('the numbers grow too big (or too fine) to show'); return fail(); }
    const sumable = rule.t === 'add' ? 'ap' : rule.t === 'mul' ? 'gp' : null;
    return { errors: err, m: { kind, maxT: MAXT[kind], show, rule, vals, sumable } };
  }
  function validate(c) { return analyse(c).errors; }
  function keys(c) {
    const m = analyse(c).m;
    const kind = c && c.kind;
    const targets = ['tile:*', 'answer', 'next', 'rule'];
    const events = ['extended', 'rule-found', 'answered:right', 'answered:wrong'];
    const sumable = m ? m.sumable : kind === 'ap' || kind === 'gp' ? kind : null;
    if (sumable) { targets.push('sum'); events.push('sum'); }
    if (kind === 'ap') targets.push('slider:a', 'slider:d', 'slider:n');
    else if (kind === 'gp') targets.push('slider:a', 'slider:r', 'slider:n');
    else if (kind === 'figurate') targets.push('slider:n');
    return { targets, events };
  }

  const CSS = `
.gr { display: block; height: 100%; min-height: 0; }
.gr-svg { display: block; width: 100%; height: 100%; max-height: 100%; min-height: 0; touch-action: manipulation; }
.gr-svg text { font-family: var(--font-body, system-ui); }
.gr-tile { cursor: pointer; }
.gr-tile:focus-visible, .gr-hit:focus-visible { outline: 3px solid #FF7A1A; outline-offset: 3px; border-radius: 10px; }
.gr-shake { animation: gr-shake .42s ease; }
.gr-pop { animation: gr-pop .45s ease; }
@keyframes gr-shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-6px); } 45% { transform: translateX(5px); } 70% { transform: translateX(-3px); } }
@keyframes gr-pop { 0% { transform: scale(.9); } 60% { transform: scale(1.05); } 100% { transform: scale(1); } }
@media (prefers-reduced-motion: reduce) { .gr-shake, .gr-pop { animation: none; } }
`;

  NCA_T.register({
    meta: {"colour": "#8B3DFF", "tier": "mid", "name": {"en": "Grow the pattern", "hi": "पैटर्न बढ़ाओ"}, "about": {"en": "A rail of shapes, colours or numbers with the next place open. Tap the candidate that comes next and the rail grows; the brass Rule key says the rule in words.", "hi": "आकृतियों, रंगों या संख्याओं की कतार, अगली जगह खाली। जो आगे आए वह विकल्प छुओ और कतार बढ़ती जाती है; पीतल की नियम कुंजी नियम शब्दों में बताती है।"}, "subjects": "maths 3–8 (patterns, sequences, figurate numbers)", "config": "{ kind, seed, rule?, show? }", "targets": ["tile:*", "answer", "rule", "next"], "events": ["extended", "rule-found", "answered:right", "answered:wrong"], "notes": "Candidates always include the true next term; the rail shows the rule doing its work rather than stating it."},
    id: 'grow',
    css: CSS,
    validate,
    keys,
    demo: { kind: 'numbers', seed: [6, 9, 12, 15], rule: '+3', show: 4 },

    mount(root, config, api) {
      const t = (x) => api.t(x);
      const T = (en, hi) => t({ en, hi });
      const m = analyse(config).m;
      const kind = m.kind;
      const isNum = kind === 'numbers' || kind === 'ap' || kind === 'gp' || kind === 'figurate';
      const terms = m.vals || m.items || [];
      const maxShow = Math.min(terms.length, 8);
      const S = { shown: Math.max(2, Math.min(m.show, maxShow - 1)), fb: null, fbKind: '', bad: null, fresh: null, said: false };
      let H = 430, geo = null, dead = false;
      const timers = [];
      const later = (fn, ms) => { const id = setTimeout(() => { if (!dead) fn(); }, ms); timers.push(id); return id; };

      root.innerHTML = `<div class="gr"><svg class="gr-svg" role="group" aria-label="${esc(T('Grow the pattern', 'पैटर्न बढ़ाओ'))}"></svg></div>`;
      const svg = root.querySelector('svg');

      function stageBox() { const st = (root.closest && root.closest('#stage')) || root; return [st.clientWidth || 0, st.clientHeight || 0]; }
      function sceneH() { const [w, h] = stageBox(); if (w > 40 && h > 40) return Math.max(360, Math.min(700, Math.round((370 * h) / w))); return 430; }
      const val = (x) => (isNum ? fmt(x) : x);
      const maxIdx = Math.min(maxShow, 10);
      const ruleText = () => {
        const r = m.rule;
        if (kind === 'figurate') return T('Each term adds one more layer than the last.', 'हर पद पिछले से एक परत ज़्यादा जोड़ता है।');
        if (!r) return T('The pattern repeats.', 'पैटर्न दोहराता है।');
        if (r.t === 'add') return T('Add ' + fmt(r.k) + ' each time.', 'हर बार ' + fmt(r.k) + ' जोड़ो।');
        if (r.t === 'sub') return T('Take away ' + fmt(r.k) + ' each time.', 'हर बार ' + fmt(r.k) + ' घटाओ।');
        if (r.t === 'mul') return T('Multiply by ' + fmt(r.k) + ' each time.', 'हर बार ' + fmt(r.k) + ' से गुणा करो।');
        if (r.t === 'div') return T('Divide by ' + fmt(r.k) + ' each time.', 'हर बार ' + fmt(r.k) + ' से भाग दो।');
        if (r.t === 'fib') return T('Add the last two terms.', 'पिछले दो पद जोड़ो।');
        return T('The rule repeats.', 'नियम दोहराता है।');
      };
      function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
      function options() {
        const right = terms[S.shown];
        if (isNum) {
          const base = rNumOf(right);
          const cands = [right];
          const near = [base + 1, base - 1, base + 2, base - 2, base + 3].filter((v) => v !== base);
          for (const v of near) { if (cands.length >= 4) break; if (!cands.some((c) => rNumOf(c) === v)) cands.push(parseR(v)); }
          return shuffle(cands);
        }
        const extra = kind === 'colours' ? Object.keys(COLOURS) : Object.keys(SHAPES);
        const pool = (m.items || []).concat(extra).filter((v, i, a) => a.indexOf(v) === i);
        const cands = [right];
        for (let i = 0; i < pool.length && cands.length < 4; i++) if (pool[i] !== right && !cands.includes(pool[i])) cands.push(pool[i]);
        return shuffle(cands);
      }
      const rNumOf = (r) => (r && typeof r === 'object' ? Number(r.n) / Number(r.d) : Number(r));
      function shuffle(a) {
        let s = hash(a.map((x) => String(isNum ? rNumOf(x) : x)).join('|')) >>> 0;
        const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let x = s; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
        for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
        return a;
      }
      const woodDefs = (u) => `<defs>
        <linearGradient id="${u}-wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2D3A6"/><stop offset=".6" stop-color="#D8A468"/><stop offset="1" stop-color="#B8814A"/></linearGradient>
        <linearGradient id="${u}-pp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFDF7"/><stop offset="1" stop-color="#F1E8D7"/></linearGradient>
        <linearGradient id="${u}-br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7DFA0"/><stop offset=".55" stop-color="#D9A441"/><stop offset="1" stop-color="#A9761F"/></linearGradient>
        <filter id="${u}-sh" x="-30%" y="-30%" width="170%" height="180%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#0F172A" flood-opacity=".22"/></filter>
      </defs>`;
      function cellSVG(u, x, y, size, content, opts) {
        const o = opts || {};
        return `<g class="gr-tile${o.cls || ''}" ${o.attrs || ''} role="button" tabindex="0" filter="url(#${u}-sh)">
          <rect x="${x}" y="${y}" width="${size}" height="${size}" rx="10" fill="${o.empty ? '#F6F1E7' : `url(#${u}-pp)`}" stroke="${o.stroke || '#B9AE96'}" stroke-width="${o.sw || 1.8}" ${o.empty ? 'stroke-dasharray="5 4"' : ''}/>
          ${content}
        </g>`;
      }
      function tileContent(x, y, size, v, big, idx) {
        const cx = x + size / 2, cy = y + size / 2;
        if (kind === 'shapes' || kind === 'colours') {
          const g = glyph(kind, v, Math.round(size * 0.72));
          return `<g transform="translate(${(x + size * 0.14).toFixed(1)},${(y + size * 0.14).toFixed(1)})">${g}</g>`;
        }
        if (kind === 'figurate') {
          const n = Number(rNumOf(v));
          const pic = (idx != null)
            ? figSVG(m.fam, idx, maxIdx, Math.round(size * 0.5), false).replace('<svg ', `<svg x="${(x + size * 0.25).toFixed(1)}" y="${(y + size * 0.05).toFixed(1)}" `)
            : dotsSVG(n, size * 0.52, x + size * 0.24, y + size * 0.05);
          return pic + `<text x="${cx}" y="${y + size - 6}" font-size="12" font-weight="800" text-anchor="middle" fill="#2A1B08">${esc(fmt(v))}</text>`;
        }
        return `<text x="${cx}" y="${cy + (big ? 7 : 5)}" font-size="${big ? 20 : 16}" font-weight="800" text-anchor="middle" fill="#2A1B08">${esc(fmt(v))}</text>`;
      }

      // A count drawn exactly: n dots in a near-square grid, so no two different numbers can look the same.
      function dotsSVG(n, box, ox, oy) {
        n = Math.max(1, Math.round(n));
        const cols = Math.ceil(Math.sqrt(n));
        const rows = Math.ceil(n / cols);
        const step = Math.min(box / cols, box / rows);
        const r = Math.max(1.2, Math.min(4.6, step * 0.34));
        const w = cols * step, h = rows * step;
        let out = '';
        for (let k = 0; k < n; k++) {
          const c = k % cols, row = Math.floor(k / cols);
          const px = ox + (box - w) / 2 + c * step + step / 2;
          const py = oy + (box - h) / 2 + row * step + step / 2;
          out += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${r.toFixed(2)}" fill="#2563EB"/>`;
        }
        return out;
      }
      function layout() {
        H = sceneH();
        const W = 370, plateTop = 4, plateH = 54;
        const railTop = plateTop + plateH + 10;
        const candH = 76, keyH = 50;
        const railBot = H - candH - keyH - 12;
        geo = { W, H, plateTop, plateH, railTop, railBot, candTop: railBot + 8, keyTop: H - keyH };
      }
      function draw() {
        if (dead) return;
        layout();
        const { W, plateTop, railTop, railBot, candTop, keyTop } = geo;
        const u = 'gr' + (draw.uid || (draw.uid = Math.floor(Math.random() * 1e6)));
        const perRow = 5;
        const size = Math.min(58, (W - 24 - (perRow - 1) * 6) / perRow);
        const gap = 6;
        const totalW = perRow * size + (perRow - 1) * gap;
        const x0 = (W - totalW) / 2;
        const rows = Math.ceil((S.shown + 1) / perRow);
        const rowH = size + gap;
        const railH = rows * rowH - gap;
        const osize = 68;
        const blockH = railH + 30 + osize;
        const spare = Math.max(0, keyTop - 6 - railTop - blockH);
        const y0 = railTop + spare * 0.45;
        let rail = '';
        for (let i = 0; i < S.shown + 1; i++) {
          const r = Math.floor(i / perRow), c = i % perRow;
          const x = x0 + c * (size + gap), y = y0 + r * rowH;
          if (i < S.shown) {
            rail += cellSVG(u, x, y, size, tileContent(x, y, size, terms[i], false, i + 1), { stroke: '#8A5A2B', cls: S.fresh === i ? ' gr-pop' : '', attrs: `data-key="term:${i}"` });
          } else {
            rail += cellSVG(u, x, y, size, `<text x="${x + size / 2}" y="${y + size / 2 + 7}" font-size="20" font-weight="800" text-anchor="middle" fill="#B0A791">?</text>`, { empty: true, stroke: '#B8860B', sw: 2.2, attrs: 'data-key="next"' });
          }
        }
        const opts = options();
        const candY = y0 + railH + 30;
        const ogap = 10;
        const ow = opts.length * osize + (opts.length - 1) * ogap;
        let cands = '';
        opts.forEach((v, i) => {
          const x = (W - ow) / 2 + i * (osize + ogap), y = candY;
          cands += cellSVG(u, x, y, osize, tileContent(x, y, osize, v, true), { stroke: S.bad === i ? '#B3261E' : '#8C8474', sw: S.bad === i ? 2.8 : 1.8, cls: S.bad === i ? ' gr-shake' : '', attrs: `data-key="tile:${i}"` });
        });
        const kw = 104, kh = 36;
        const keys = `<g class="gr-hit" data-key="rule" role="button" tabindex="0"><rect x="10" y="${keyTop + 4}" width="${kw}" height="${kh}" rx="8" fill="url(#${u}-br)" stroke="#7A5A12" stroke-width="1.6"/><text x="${10 + kw / 2}" y="${keyTop + 27}" font-size="13" font-weight="800" text-anchor="middle" fill="#3A2A05">${esc(T('the rule', 'नियम'))}</text></g>
          <g class="gr-hit" data-key="again" role="button" tabindex="0"><rect x="${W - kw - 10}" y="${keyTop + 4}" width="${kw}" height="${kh}" rx="8" fill="url(#${u}-wd)" stroke="#8A5A2B" stroke-width="1.6"/><text x="${W - kw / 2 - 10}" y="${keyTop + 27}" font-size="13" font-weight="800" text-anchor="middle" fill="#3B2412">${esc(T('again', 'फिर से'))}</text></g>`;
        const head = S.fb ? S.fb : T('Which one comes next?', 'अगला कौन-सा आएगा?');
        const count = T(S.shown + ' shown', S.shown + ' दिखाए');
        const edge = S.fbKind === 'good' ? '#0F766E' : S.fbKind === 'bad' ? '#B3261E' : '#7A5A12';
        const face = S.fbKind === 'good' ? '#0F766E' : S.fbKind === 'bad' ? '#B3261E' : '#3A2A05';
        const hl = wrapText(head, W - 34, 13);
        const hy = hl.length > 1 ? plateTop + 19 : plateTop + 24;
        const headSVG = hl.slice(0, 2).map((ln, q) => `<text x="${W / 2}" y="${hy + q * 15}" font-size="13.5" font-weight="800" text-anchor="middle" fill="${face}">${esc(ln)}</text>`).join('');
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.innerHTML = `${woodDefs(u)}
          <rect x="6" y="${plateTop}" width="${W - 12}" height="${geo.plateH}" rx="10" fill="#FFF9EA" stroke="${edge}" stroke-width="1.8"/>
          <rect x="8" y="${plateTop + 2}" width="${W - 16}" height="${geo.plateH - 4}" rx="9" fill="none" stroke="#F3E4BE" stroke-width="1"/>
          ${headSVG}
          <text x="${W / 2}" y="${plateTop + (hl.length > 1 ? 47 : 41)}" font-size="11" font-weight="700" text-anchor="middle" fill="#6B6152">${esc(count)}</text>
          ${rail}${cands}${keys}`;
      }
      function wrapText(text, maxW, fs) {
        const budget = Math.max(6, Math.floor(maxW / (fs * 0.56)));
        const words = String(text).split(/\s+/), lines = [];
        let cur = '';
        words.forEach((w) => { const nx = cur ? cur + ' ' + w : w; if (nx.length > budget && cur) { lines.push(cur); cur = w; } else cur = nx; });
        if (cur) lines.push(cur);
        return lines;
      }
      function answer(i) {
        const opts = options();
        const v = opts[i];
        const right = terms[S.shown];
        const same = isNum ? rNumOf(v) === rNumOf(right) : v === right;
        if (same) {
          S.shown = Math.min(maxShow, S.shown + 1);
          S.fresh = S.shown - 1; S.bad = null;
          S.fbKind = 'good'; S.fb = T('Yes. ' + val(right) + ' comes next.', 'हाँ। अगला ' + val(right) + ' है।');
          draw();
          api.record(T('Next term: ', 'अगला पद: ') + val(right));
          api.emit('answered:right');
          api.emit('extended');
          if (S.shown >= maxShow) { api.celebrate(); api.speak(T('The rail is full.', 'कतार पूरी हो गई।')); }
          later(() => { if (S.fresh != null) { S.fresh = null; draw(); } }, 420);
        } else {
          S.bad = i;
          S.fbKind = 'bad'; S.fb = T('Not that one. Look at the step from term to term.', 'वह नहीं। एक पद से अगले तक का अंतर देखो।');
          draw();
          api.record(T('Tried ', 'कोशिश ') + val(v));
          api.emit('answered:wrong');
          later(() => { S.bad = null; draw(); }, 520);
        }
      }
      function tap(key) {
        if (dead) return;
        if (key === 'again') { if (!api.allowed('again') && !api.allowed('next')) { /* reset is always safe */ } S.shown = Math.max(2, Math.min(m.show, maxShow - 1)); S.fb = null; S.fbKind = ''; S.bad = null; S.fresh = null; S.said = false; draw(); return; }
        if (key === 'rule') {
          if (!api.allowed('rule')) { api.nudge(); return; }
          S.fbKind = 'good'; S.fb = ruleText(); S.said = true; draw();
          api.record(T('Said the rule', 'नियम बताया'));
          api.emit('rule-found');
          return;
        }
        if (key.startsWith('tile:')) {
          const i = parseInt(key.slice(5), 10);
          if (!api.allowed(key) && !api.allowed('answer')) { api.nudge(); return; }
          answer(i);
        }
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
