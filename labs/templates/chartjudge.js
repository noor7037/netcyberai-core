// Template: two charts of the same numbers, one honest and one misleading. The honest chart starts its scale at
// zero, so bar heights are proportional to the values. The misleading one starts at a value near the smallest
// number, so a small difference looks enormous. Both are drawn from the same data, and the difference the child
// is asked to notice is the scale, not the numbers.
// Config: { values: [4, 5, 6], labels?: ['a','b','c'], broken: 'b' }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (['values', 'labels', 'broken'].indexOf(k) < 0) e.push('unknown key: ' + k); });
    const values = c.values;
    if (!Array.isArray(values) || values.length < 2 || values.length > 5) e.push('values: an array of 2 to 5 whole numbers');
    else values.forEach((v, i) => { if (!Number.isInteger(v) || v < 1 || v > 40) e.push('values[' + i + ']: a whole number from 1 to 40'); });
    if (c.labels != null && (!Array.isArray(c.labels) || c.labels.length !== (values || []).length)) e.push('labels: one label for each value');
    const broken = c.broken == null ? 'b' : c.broken;
    if (broken !== 'a' && broken !== 'b') e.push("broken: 'a' or 'b'");
    if (e.length) return { errors: e, m: null };
    const labels = c.labels || (values || []).map((_, i) => String.fromCharCode(97 + i));
    return { errors: e, m: { values: values.slice(), labels: labels.slice(), broken } };
  }

  const CSS = `.cj{display:block;height:100%;min-height:0}.cj-svg{display:block;width:100%;height:100%;max-height:100%;min-height:0;touch-action:manipulation}.cj-svg text{font-family:var(--font-body,system-ui)}.cj-k{cursor:pointer}.cj-k:focus-visible{outline:3px solid #FF7A1A;outline-offset:3px;border-radius:12px}`;

  NCA_T.register({
    meta: {
      colour: '#0E7490',
      tier: 'mid',
      name: { en: 'Two charts, one honest', hi: 'दो चार्ट, एक ईमानदार' },
      about: { en: 'The same numbers drawn twice. One chart starts its scale at zero, so the bars show the real sizes; the other starts near the smallest number, so a small difference looks huge. Pick the honest one.', hi: 'वही संख्याएँ दो बार बनी हैं। एक चार्ट का पैमाना शून्य से शुरू होता है, इसलिए डंडे असली आकार दिखाते हैं; दूसरा सबसे छोटी संख्या के पास से शुरू होता है, इसलिए छोटा अंतर बहुत बड़ा दिखता है। ईमानदार चार्ट चुनो।' },
      subjects: 'maths 5-7 (data handling, bar graphs, honest scales)',
      config: "{ values: [4, 5, 6], broken: 'b' }",
      targets: ['pick:a', 'pick:b', 'again'],
      events: ['picked:a', 'picked:b', 'right', 'wrong', 'reset'],
      notes: 'Both charts are computed from the same values; only the scale differs, and the answer is computed from which chart carries the broken scale, so the words and the picture cannot disagree.',
    },
    id: 'chartjudge',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys() { return { targets: ['pick:a', 'pick:b', 'again'], events: ['picked:a', 'picked:b', 'right', 'wrong', 'reset'] }; },
    demo: { values: [4, 5, 6], broken: 'b' },

    mount(root, config, api) {
      const dv = (s) => String(s).replace(/[0-9]/g, (d) => '\u0966\u0967\u0968\u0969\u096a\u096b\u096c\u096d\u096e\u096f'[+d]);
      const t = (x) => { const s = api.t(x); return api.lang() === 'hi' ? dv(s) : s; };
      const m = analyse(config).m;
      const WIN = { w: 370, h: 421 };
      let dead = false, picked = null;
      root.innerHTML = `<div class="cj"><svg class="cj-svg" role="group" aria-label="${esc(t(T('Two charts, one honest', 'दो चार्ट, एक ईमानदार')))}"></svg></div>`;
      const svg = root.querySelector('svg');

      function chart(bx, by, bw, bh, which) {
        const broken = which === m.broken;
        const max = Math.max.apply(null, m.values);
        const base = broken ? Math.min.apply(null, m.values) - 1 : 0;
        const span = Math.max(1, max - base);
        const slot = bw / m.values.length;
        let out = `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="8" fill="#FFFFFF" stroke="${picked === which ? (which === m.broken ? '#DC2626' : '#0F766E') : '#CBD5E1'}" stroke-width="${picked === which ? 2.6 : 1.4}"/>`;
        out += `<text x="${bx + bw / 2}" y="${by + 15}" font-size="11" font-weight="800" text-anchor="middle" fill="#0E7490">${esc(t(T('CHART ' + which.toUpperCase(), 'चार्ट ' + which.toUpperCase())))}</text>`;
        const innerH = bh - 62, zeroY = by + bh - 16;
        m.values.forEach((v, i) => {
          const h = Math.max(3, ((v - base) / span) * innerH);
          const x = bx + 8 + i * slot, w = slot - 12;
          out += `<rect x="${x.toFixed(1)}" y="${(zeroY - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${broken ? '#F97316' : '#0F766E'}" opacity=".92"/>`;
          out += `<text x="${(x + w / 2).toFixed(1)}" y="${zeroY + 11}" font-size="9.5" font-weight="700" text-anchor="middle" fill="#475569">${esc(m.labels[i])}</text>`;
          out += `<text x="${(x + w / 2).toFixed(1)}" y="${(zeroY - h - 3).toFixed(1)}" font-size="9.5" font-weight="800" text-anchor="middle" fill="#1C1B1A">${esc(String(v))}</text>`;
        });
        out += `<line x1="${bx + 6}" y1="${zeroY}" x2="${bx + bw - 6}" y2="${zeroY}" stroke="#334155" stroke-width="1.6"/>`;
        if (broken) out += `<text x="${bx + bw / 2}" y="${by + 30}" font-size="8.5" font-weight="800" text-anchor="middle" fill="#B91C1C">${esc(t(T('scale starts at ' + base + ', not 0', 'पैमाना ' + base + ' से शुरू, 0 से नहीं')))}</text>`;
        else out += `<text x="${bx + bw / 2}" y="${by + 30}" font-size="8.5" font-weight="800" text-anchor="middle" fill="#0F766E">${esc(t(T('scale starts at 0', 'पैमाना 0 से शुरू')))}</text>`;
        return out;
      }

      function wrap(text, maxW, fs) {
        const budget = Math.max(8, Math.floor(maxW / (fs * 0.55)));
        const words = String(text).split(/\s+/), lines = [];
        let cur = '';
        words.forEach((w) => { const nx = cur ? cur + ' ' + w : w; if (nx.length > budget && cur) { lines.push(cur); cur = w; } else cur = nx; });
        if (cur) lines.push(cur);
        return lines;
      }
      function draw() {
        if (dead) return;
        const W = WIN.w, H = WIN.h;
        const headH = 54, keyH = 48, bandH = 76;
        const top = headH + 8, bot = H - keyH - bandH - 8;
        const chartH = bot - top, chartW = (W - 34) / 2;
        const ky = H - keyH;
        const bandY = H - keyH - bandH;
        const fb = picked == null ? T('Tap the chart you would trust.', 'जिस चार्ट पर भरोसा करो उसे दबाओ।')
          : (picked === m.broken
            ? T('That one starts its scale at ' + (Math.min.apply(null, m.values) - 1) + ', so the smallest bar is cut off and a difference of 1 looks huge. Not honest.', 'उसका पैमाना ' + (Math.min.apply(null, m.values) - 1) + ' से शुरू होता है, इसलिए सबसे छोटा डंडा कट जाता है और 1 का अंतर बहुत बड़ा दिखता है। यह ईमानदार नहीं है।')
            : T('Yes: from zero, the bars are as tall as the numbers say. A chart is honest when its scale starts at 0.', 'हाँ: शून्य से शुरू होने पर डंडे उतने ही ऊँचे हैं जितनी संख्याएँ कहती हैं। चार्ट तभी ईमानदार है जब उसका पैमाना 0 से शुरू हो।'));
        const keys = [['pick:a', T('chart A', 'चार्ट A'), '#0E7490'], ['pick:b', T('chart B', 'चार्ट B'), '#0E7490'], ['again', T('again', 'फिर से'), '#F2D3A6']];
        const kw = (W - 20 - (keys.length - 1) * 6) / keys.length;
        const keySVG = keys.map(([k, label, col], i) => {
          const x = 10 + i * (kw + 6), brass = k === 'again';
          return `<g class="cj-k" data-key="${k}" role="button" tabindex="0" aria-label="${esc(t(label))}"><rect x="${x.toFixed(1)}" y="${ky}" width="${kw.toFixed(1)}" height="${keyH - 10}" rx="11" fill="${brass ? col : '#0E7490'}" stroke="${brass ? '#8A5A2B' : '#0B4F60'}" stroke-width="1.5"/><text x="${(x + kw / 2).toFixed(1)}" y="${(ky + 26).toFixed(1)}" font-size="12.5" font-weight="800" text-anchor="middle" fill="${brass ? '#3B2412' : '#FFFFFF'}">${esc(t(label))}</text></g>`;
        }).join('');
        const head = T('Same numbers, two charts. Which one tells the truth?', 'वही संख्याएँ, दो चार्ट। कौन-सा सच बताता है?');
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.innerHTML = `<rect x="8" y="6" width="${W - 16}" height="${headH - 6}" rx="10" fill="#FFFFFF" stroke="#BFE3EA" stroke-width="1.4"/>
          <text x="${W / 2}" y="26" font-size="12" font-weight="800" text-anchor="middle" fill="#0B4F60">${esc(t(head))}</text>
          <text x="${W / 2}" y="44" font-size="10.5" font-weight="700" text-anchor="middle" fill="#5C7C85">${esc(t(T('the numbers are the same in both', 'दोनों में संख्याएँ एक ही हैं')))}</text>
          ${chart(10, top, chartW, chartH, 'a')}
          ${chart(24 + chartW, top, chartW, chartH, 'b')}
          <rect x="8" y="${bandY}" width="${W - 16}" height="${bandH - 12}" rx="10" fill="#F0F9FB" stroke="#BFE3EA" stroke-width="1.2"/>
          ${wrap(t(fb), W - 34, 10.5).slice(0, 3).map((ln, q) => `<text x="${W / 2}" y="${bandY + 26 + q * 15}" font-size="10.5" font-weight="800" text-anchor="middle" fill="${picked == null ? '#5C7C85' : picked === m.broken ? '#B91C1C' : '#0F766E'}">${esc(ln)}</text>`).join('')}
          ${keySVG}`;
      }

      function tap(key) {
        if (dead) return;
        if (key === 'again') { picked = null; draw(); api.emit('reset'); return; }
        if (key === 'pick:a' || key === 'pick:b') {
          const which = key.slice(5);
          picked = which;
          draw();
          api.emit('picked:' + which);
          if (which === m.broken) { api.emit('wrong'); api.record(T('Picked the chart with the cut scale', 'कटे पैमाने वाला चार्ट चुना')); }
          else { api.emit('right'); api.celebrate(); api.record(T('Picked the honest chart', 'ईमानदार चार्ट चुना')); }
        }
      }
      const keyOf = (ev) => { const el = ev.target && ev.target.closest ? ev.target.closest('[data-key]') : null; return el ? el.getAttribute('data-key') : null; };
      const onDown = (ev) => { const k = keyOf(ev); if (!k) return; ev.preventDefault(); tap(k); };
      const onKey = (ev) => { if (ev.key !== 'Enter' && ev.key !== ' ' && ev.key !== 'Spacebar') return; const k = keyOf(ev); if (!k) return; ev.preventDefault(); tap(k); };
      svg.addEventListener('pointerdown', onDown);
      svg.addEventListener('keydown', onKey);
      draw();
      return { destroy() { dead = true; svg.removeEventListener('pointerdown', onDown); svg.removeEventListener('keydown', onKey); }, state() { return { picked }; } };
    },
  });
})();
