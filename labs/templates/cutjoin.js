// Template: Cut and join DNA by hand. A drawn DNA strand holds a wanted gene; a drawn ring (vector) waits below.
// The child picks a cutting enzyme, taps the strand and the ring to cut them, taps the join tool and then the
// bacterium. Two stated rules work out the result: a cutter cuts only at its own marks, and pieces join only when
// their cut ends have the same shape. A cutter with a mark inside the gene gives only half a gene. Config:
//   { rule: {en,hi}, strand: {en,hi}, gene: {from, to, label}, ring: {en,hi}, host: {en,hi}, product: {en,hi},
//     cutters: [{ id, label, end: 'step'|'slant', sites: [positions 0–100 on the strand] }] (exactly 2) }
(function () {
  const { esc } = window.NCA_LIB;
  const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/;
  const DEV = /[\u0900-\u097F]/;
  const isBi = (x) => !!x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && !!x.en.trim() && DEV.test(x.hi);
  const arr = (x) => (Array.isArray(x) ? x : []);
  const COL = ['#0F766E', '#6D28D9'];
  // The piece a cutter frees from the strand: between the two marks that hold the gene's start.
  const piece = (c, cutter) => {
    const s = cutter.sites.slice().sort((a, b) => a - b);
    const left = s.filter((x) => x <= c.gene.from).pop();
    const right = s.find((x) => x > c.gene.from);
    return { left, right, whole: right >= c.gene.to };
  };

  function validate(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    Object.keys(c).forEach((k) => { if (!['rule', 'strand', 'gene', 'ring', 'host', 'product', 'cutters'].includes(k)) e.push('unknown key: ' + k); });
    ['rule', 'strand', 'ring', 'host', 'product'].forEach((k) => { if (!isBi(c[k])) e.push(k + ': {en, hi} needed'); });
    const g = c.gene || {};
    if (!(g.from > 0 && g.to > g.from && g.to < 100) || !isBi(g.label)) e.push('gene: { from, to, label } inside 0–100');
    if (arr(c.cutters).length !== 2) e.push('cutters: exactly 2');
    arr(c.cutters).forEach((x, i) => {
      const w = 'cutters[' + i + ']';
      if (!x || !ID.test(x.id || '') || !isBi(x.label) || !['step', 'slant'].includes(x.end)) { e.push(w + ': needs id, label and end step|slant'); return; }
      const s = arr(x.sites);
      if (s.length !== 2 || s.some((v) => !(v >= 5 && v <= 95))) e.push(w + ': sites are 2 positions between 5 and 95');
      else if (!e.length) { const p = piece(c, x); if (p.left === undefined || p.right === undefined) e.push(w + ': one site at or before the gene start and one after it'); }
    });
    if (e.length) return e;
    if (c.cutters[0].end === c.cutters[1].end) e.push('cutters: the two ends must differ');
    if (!c.cutters.some((x) => piece(c, x).whole)) e.push('no cutter frees the whole gene');
    return e;
  }

  function keys(c) {
    const ids = arr(c && c.cutters).map((x) => x.id);
    return {
      targets: ['tool:*', ...ids.map((i) => 'tool:' + i), 'strand', 'ring', 'join', 'host', 'reset'],
      events: [...ids.flatMap((i) => ['tool:' + i, 'cut:strand:' + i, 'cut:ring:' + i]), 'join:ok', 'join:half', 'join:mismatch', 'join:early', 'host:early', 'protein', 'noprotein', 'reset'],
    };
  }

  const css = `
.cj-wrap { display: flex; flex-direction: column; gap: 10px; padding: 10px; color: var(--ink, #1C1B1A); }
.cj-wrap > * { flex: 0 0 auto; }
.cj-rule { margin: 0; padding: 10px 12px; border-radius: 12px; background: #E3EEF9; color: #1C1B1A; font-weight: 600; line-height: 1.5; }
.cj-svg { width: 100%; max-width: 560px; height: auto; margin: 0 auto; display: block; background: #FFFDF9; border-radius: 16px; touch-action: manipulation; }
.cj-svg text { fill: #1C1B1A; font-weight: 700; text-anchor: middle; }
.cj-hit { cursor: pointer; }
.cj-hit:focus-visible .cj-box, .cj-hit:hover .cj-box { stroke: #E8702A; stroke-width: 3; }
.cj-out { margin: 0; padding: 12px; border-radius: 12px; background: var(--sunk, #F4EFE7); font-weight: 700; line-height: 1.55; }
.cj-wrap button { min-height: 44px; align-self: flex-start; border-radius: 14px; border: 2px solid var(--line, #E7E1D6); background: var(--surface, #FFFDF9); color: var(--ink, #1C1B1A); padding: 6px 14px; font: inherit; font-weight: 700; cursor: pointer; }
.cj-pop { animation: cj-pop .5s ease both; transform-box: fill-box; transform-origin: center; }
@keyframes cj-pop { from { transform: scale(.5); opacity: 0; } to { transform: scale(1); opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .cj-pop { animation: none; } }
`;

  function mount(root, config, api) {
    const t = (en, hi) => api.t({ en, hi });
    const X = (v) => 20 + v * 3.2;
    let st, dead = false;
    const fresh = () => ({ tool: null, strand: null, ring: null, joined: null, inHost: false, msg: null });
    st = fresh();
    const cutter = (id) => config.cutters.find((x) => x.id === id);
    const mark = (x, y, i) => (i === 0 ? `<path d="M${x - 7} ${y - 12}h14l-7 12z" fill="${COL[0]}"/>` : `<path d="M${x} ${y - 14}l7 7l-7 7l-7 -7z" fill="${COL[1]}"/>`);
    // A cut end: a stair step or a slant, so that matching ends can be seen to fit.
    const end = (x, y, shape) => (shape === 'step' ? `M${x - 6} ${y}h6v16h6` : `M${x - 7} ${y}l14 16`);
    const hit = (key, label, inner) => `<g class="cj-hit" role="button" tabindex="0" data-key="${key}" aria-label="${esc(label)}">${inner}</g>`;

    function strandSVG() {
      const y = 62, g = config.gene;
      const cuts = st.strand ? cutter(st.strand).sites.slice().sort((a, b) => a - b) : [];
      const edges = [0, ...cuts, 100];
      let s = `<rect class="cj-box" x="6" y="30" width="348" height="78" rx="12" fill="#FFF6EC" stroke="#E7E1D6"/>`;
      for (let i = 0; i < edges.length - 1; i++) {
        const a = edges[i], b = edges[i + 1], dx = st.strand ? (i - (edges.length - 2) / 2) * 7 : 0;
        const x1 = X(a) + dx, x2 = X(b) + dx;
        s += `<path d="M${x1} ${y}H${x2}M${x1} ${y + 16}H${x2}" stroke="#0369A1" stroke-width="5" fill="none"/>`;
        for (let r = x1 + 7; r < x2 - 3; r += 12) s += `<path d="M${r} ${y + 2}v12" stroke="#9DB8CC" stroke-width="3"/>`;
        const ga = Math.max(a, g.from), gb = Math.min(b, g.to);
        if (gb > ga) s += `<path d="M${X(ga) + dx} ${y}H${X(gb) + dx}M${X(ga) + dx} ${y + 16}H${X(gb) + dx}" stroke="#E8702A" stroke-width="7" fill="none"/>`;
        if (st.strand) [i > 0 ? x1 : null, i < edges.length - 2 ? x2 : null].forEach((x) => { if (x !== null) s += `<path d="${end(x, y, cutter(st.strand).end)}" stroke="#1C1B1A" stroke-width="2.5" fill="none"/>`; });
      }
      config.cutters.forEach((c, i) => c.sites.forEach((v) => { if (!st.strand) s += mark(X(v), y - 5, i); }));
      s += `<text x="${X((g.from + g.to) / 2)}" y="100" font-size="13">${esc(api.t(g.label))}</text>`;
      return hit('strand', api.t(config.strand), s);
    }

    function ringSVG() {
      const cx = 180, cy = 255, r = 52;
      let s = `<rect class="cj-box" x="108" y="182" width="144" height="146" rx="14" fill="#F6F2FE" stroke="#E7E1D6"/>`;
      if (st.inHost) return `<g><text x="180" y="256" font-size="13">${esc(t('ring moved', 'रिंग चली गई'))}</text></g>`;
      const pt = (deg, rr = r) => [cx + rr * Math.sin(deg * Math.PI / 180), cy - rr * Math.cos(deg * Math.PI / 180)];
      const arc = (a, b, col, w) => { const [x1, y1] = pt(a), [x2, y2] = pt(b); return `<path d="M${x1} ${y1}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${x2} ${y2}" fill="none" stroke="${col}" stroke-width="10"/>`; };
      if (st.joined) {
        const whole = piece(config, cutter(st.ring)).whole;
        s += arc(40, 320, '#6D28D9') + `<g class="cj-pop">${arc(320, whole ? 400 : 362, '#E8702A')}${whole ? '' : arc(362, 400, '#0369A1')}</g>`;
      } else if (st.ring) {
        s += arc(32, 328, '#6D28D9');
        [32, 328].forEach((a) => { const [x, y] = pt(a); s += `<path d="${end(x, y - 8, cutter(st.ring).end)}" stroke="#1C1B1A" stroke-width="2.5" fill="none"/>`; });
      } else {
        s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#6D28D9" stroke-width="10"/>`;
        config.cutters.forEach((c, i) => { const [x, y] = pt(i === 0 ? -14 : 14, r + 6); s += mark(x, y, i); });
      }
      s += `<text x="180" y="${cy + 5}" font-size="13">${esc(api.t(config.ring))}</text>`;
      return hit('ring', api.t(config.ring), s);
    }

    function toolSVG(c, i) {
      const x = i === 0 ? 52 : 308, on = st.tool === c.id;
      return hit('tool:' + c.id, api.t(c.label), `<rect class="cj-box" x="${x - 44}" y="190" width="88" height="112" rx="14" fill="${on ? '#E4F3EA' : '#FFFDF9'}" stroke="${on ? '#0F766E' : '#E7E1D6'}" stroke-width="${on ? 4 : 2}"/>
<g stroke="${COL[i]}" stroke-width="4" fill="none" stroke-linecap="round"><path d="M${x - 14} 202l24 36M${x + 14} 202l-24 36"/><circle cx="${x - 16}" cy="247" r="8"/><circle cx="${x + 16}" cy="247" r="8"/></g>
${mark(x, 279, i)}<text x="${x}" y="295" font-size="13">${esc(api.t(c.label))}</text>`);
    }

    function hostSVG() {
      const whole = st.joined && piece(config, cutter(st.ring)).whole;
      let s = `<rect class="cj-box" x="6" y="388" width="348" height="104" rx="14" fill="#F1F8F4" stroke="#E7E1D6"/>
<rect x="34" y="408" width="190" height="56" rx="28" fill="#E4F3EA" stroke="#0F766E" stroke-width="3"/><path d="M66 438q10 -14 20 0t20 0t20 0" stroke="#0F766E" stroke-width="3" fill="none"/>`;
      if (st.inHost) {
        s += `<g class="cj-pop"><circle cx="176" cy="436" r="17" fill="none" stroke="#6D28D9" stroke-width="5"/><path d="M167 422a17 17 0 0 1 18 0" stroke="#E8702A" stroke-width="7" fill="none"/></g>`;
        if (whole) s += [[248, 418], [274, 438], [250, 458], [300, 420], [306, 456], [328, 440]].map(([x, y]) => `<circle class="cj-pop" cx="${x}" cy="${y}" r="8" fill="#FBF1D3" stroke="#C2410C" stroke-width="2.5"/>`).join('');
      }
      s += `<text x="129" y="483" font-size="13">${esc(api.t(config.host))}</text>`;
      if (st.inHost) s += `<text x="286" y="483" font-size="13">${esc(whole ? api.t(config.product) : t('no protein', 'कोई प्रोटीन नहीं'))}</text>`;
      return hit('host', api.t(config.host), s);
    }

    function render() {
      const active = root.contains(document.activeElement) ? document.activeElement.getAttribute('data-key') : null;
      const join = hit('join', t('Join the pieces', 'टुकड़े जोड़ो'), `<rect class="cj-box" x="108" y="336" width="144" height="44" rx="22" fill="#C2410C" stroke="#C2410C"/><text x="180" y="363" font-size="14" style="fill:#fff">${esc(t('Join', 'जोड़ो'))}</text>`);
      root.innerHTML = `<div class="cj-wrap"><p class="cj-rule">${esc(api.t(config.rule))}</p>
<svg class="cj-svg" viewBox="0 0 360 440" role="group" aria-label="${esc(api.t(config.strand))}"><text x="180" y="20" font-size="13">${esc(api.t(config.strand))}</text>
${strandSVG()}<g transform="translate(0 -60)">${config.cutters.map(toolSVG).join('')}${ringSVG()}${join}${hostSVG()}</g></svg>
<p class="cj-out" aria-live="polite">${esc(st.msg ? t(st.msg[0], st.msg[1]) : t('Pick a cutter, then tap what you want to cut.', 'एक कटर चुनो, फिर जिसे काटना है उसे दबाओ।'))}</p>
<button type="button" data-key="reset">${esc(t('Start again', 'फिर से शुरू करो'))}</button></div>`;
      if (active) { const el = root.querySelector('[data-key="' + active + '"]'); if (el) el.focus({ preventScroll: true }); }
    }

    function act(k) {
      if (dead) return;
      if (!api.allowed(k)) { api.nudge(k); return; }
      let ev = [];
      if (k === 'reset') { st = fresh(); ev = ['reset']; }
      else if (k.startsWith('tool:')) { st.tool = k.slice(5); st.msg = ['Cutter picked. Now tap the DNA strand or the ring.', 'कटर चुन लिया। अब DNA की लड़ी या रिंग दबाओ।']; ev = [k]; }
      else if (k === 'strand' || k === 'ring') {
        if (!st.tool) st.msg = ['First pick a cutter.', 'पहले एक कटर चुनो।'];
        else {
          st[k] = st.tool; st.joined = null; st.inHost = false;
          st.msg = k === 'strand' ? ['The strand is cut at this cutter\'s marks. Look at the shape of the ends.', 'लड़ी इस कटर के निशानों पर कट गई। सिरों का आकार देखो।'] : ['The ring is now open. Look at the shape of its ends.', 'रिंग खुल गई। इसके सिरों का आकार देखो।'];
          ev = ['cut:' + k + ':' + st.tool];
        }
      } else if (k === 'join') {
        if (!st.strand || !st.ring) { st.msg = ['Cut both the strand and the ring first.', 'पहले लड़ी और रिंग, दोनों काटो।']; ev = ['join:early']; }
        else if (st.strand !== st.ring) { st.joined = null; st.msg = ['The ends do not match: the two cuts have different shapes, so nothing joins.', 'सिरे मेल नहीं खाते: दोनों कट का आकार अलग है, इसलिए कुछ नहीं जुड़ा।']; ev = ['join:mismatch']; }
        else {
          st.joined = true;
          const whole = piece(config, cutter(st.ring)).whole;
          st.msg = whole ? ['The ends match. The whole gene is now part of the ring: recombinant DNA. Now tap the bacterium.', 'सिरे मेल खाते हैं। पूरा जीन अब रिंग का हिस्सा है: रिकॉम्बिनेंट DNA। अब बैक्टीरिया को दबाओ।']
            : ['The ends match, but this cutter also cut inside the gene. Only a part of the gene is in the ring.', 'सिरे मेल खाते हैं, पर इस कटर ने जीन के अंदर भी काट दिया। रिंग में जीन का सिर्फ़ एक हिस्सा है।'];
          ev = [whole ? 'join:ok' : 'join:half'];
        }
      } else if (k === 'host') {
        if (!st.joined) { st.msg = ['Join the gene into the ring first.', 'पहले जीन को रिंग में जोड़ो।']; ev = ['host:early']; }
        else {
          st.inHost = true;
          const whole = piece(config, cutter(st.ring)).whole;
          st.msg = whole ? ['The bacterium has the whole gene and makes the protein.', 'बैक्टीरिया के पास पूरा जीन है और वह प्रोटीन बनाता है।'] : ['The bacterium has only part of the gene, so it cannot make the protein.', 'बैक्टीरिया के पास जीन का सिर्फ़ हिस्सा है, इसलिए प्रोटीन नहीं बनता।'];
          ev = [whole ? 'protein' : 'noprotein'];
        }
      }
      render();
      if (k !== 'reset') api.record(k);
      ev.forEach((x) => api.emit(x));
      if (ev[0] === 'protein' && api.celebrate) api.celebrate();
    }
    const onClick = (ev) => { const b = ev.target.closest('[data-key]'); if (b) act(b.getAttribute('data-key')); };
    const onKey = (ev) => { const g = ev.target.closest('g[data-key]'); if (g && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); act(g.getAttribute('data-key')); } };
    root.addEventListener('click', onClick);
    root.addEventListener('keydown', onKey);
    render();
    return { destroy() { dead = true; root.removeEventListener('click', onClick); root.removeEventListener('keydown', onKey); root.innerHTML = ''; } };
  }

  const b = (en, hi) => ({ en, hi });
  NCA_T.register({
    id: 'cutjoin',
    meta: { colour: '#6D28D9', tier: 'mid', name: b('Cut and join DNA', 'DNA काटो और जोड़ो'), about: b('Pick a cutting enzyme, cut a gene out, join it into a ring and give it to a bacterium.', 'काटने वाला एंज़ाइम चुनो, जीन काटो, रिंग में जोड़ो और बैक्टीरिया को दो।'), subjects: 'biotechnology 11-12, biology 12 (recombinant DNA)', config: '{ rule, strand, gene: {from,to,label}, ring, host, product, cutters: [{id,label,end,sites}] }', targets: ['tool:<id>', 'strand', 'ring', 'join', 'host', 'reset'], events: ['cut:strand:<id>', 'cut:ring:<id>', 'join:ok', 'join:half', 'join:mismatch', 'protein', 'noprotein'], notes: 'Each cutter has two marks on the strand; one with a mark inside the gene gives half a gene.' },
    css, validate, keys, mount,
    demo: {
      rule: b('A cutter cuts only at its own marks. Two pieces join only if their cut ends have the same shape.', 'कटर सिर्फ़ अपने निशान पर काटता है। दो टुकड़े तभी जुड़ते हैं जब उनके कटे सिरों का आकार एक जैसा हो।'),
      strand: b('DNA with the wanted gene', 'चाहे हुए जीन वाला DNA'), gene: { from: 38, to: 66, label: b('wanted gene', 'चाहा हुआ जीन') },
      ring: b('vector', 'वेक्टर'), host: b('bacterium', 'बैक्टीरिया'), product: b('protein', 'प्रोटीन'),
      cutters: [{ id: 'one', label: b('Cutter 1', 'कटर 1'), end: 'step', sites: [28, 76] }, { id: 'two', label: b('Cutter 2', 'कटर 2'), end: 'slant', sites: [14, 52] }],
    },
  });
})();
