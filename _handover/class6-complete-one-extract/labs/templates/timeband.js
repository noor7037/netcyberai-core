// Template: Time band. A band of years with no year zero: 3 BCE, 2 BCE, 1 BCE, then 1 CE, 2 CE. Tap a slip and it
// lands on the band at the year written on it, so the picture is the year. The plate under the band works out which
// century that year falls in, and how many years it is before or after 1 CE. Nothing on the band is typed by hand:
// the slots come from the span, and each slip sits in the slot its own year names.
// Config: { events: [{ id, year, label:{en,hi} }], from?: year, to?: year }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['events', 'from', 'to'].includes(k)) e.push('unknown key: ' + k); });
    const ev = c.events;
    if (!Array.isArray(ev) || ev.length < 3 || ev.length > 7) { e.push('events: 3 to 7 events'); return { errors: e, m: null }; }
    const ids = new Set(), years = new Set();
    ev.forEach((x, i) => {
      if (!/^[a-z][a-z0-9-]{1,20}$/.test(String(x.id || ''))) e.push(`event ${i + 1}: id must be lowercase letters, digits or -`);
      else if (ids.has(x.id)) e.push(`event ${i + 1}: duplicate id ${x.id}`);
      else ids.add(x.id);
      if (!Number.isInteger(x.year) || x.year === 0 || x.year < -8000 || x.year > 2100) e.push(`event ${i + 1}: year must be a whole number, not 0, from -8000 to 2100`);
      else if (years.has(x.year)) e.push(`event ${i + 1}: two events in the year ${x.year}`);
      else years.add(x.year);
      if (!x.label || !x.label.en || !x.label.hi) e.push(`event ${i + 1}: label needs en and hi`);
    });
    const ys = ev.map((x) => x.year).filter((y) => Number.isInteger(y) && y !== 0);
    const from = c.from == null ? Math.min.apply(null, ys) : c.from;
    const to = c.to == null ? Math.max.apply(null, ys) : c.to;
    if (!Number.isInteger(from) || !Number.isInteger(to) || from >= to) e.push('from and to must be whole years with from before to');
    else {
      if (to - from > 10000) e.push('from and to are more than 10000 years apart');
      ys.forEach((y) => { if (y < from || y > to) e.push(`event year ${y} is outside the band ${from} to ${to}`); });
    }
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { events: ev, from, to } };
  }

  // The slots: one per year, and no slot for the year 0.
  function slots(from, to) {
    const out = [];
    for (let y = from; y <= to; y++) if (y !== 0) out.push(y);
    return out;
  }
  const yearText = (y) => (y < 0 ? T(`${-y} BCE`, `${-y} ई.पू.`) : T(`${y} CE`, `${y} ई.`));
  function century(y) {
    const a = Math.abs(y);
    const n = Math.floor((a - 1) / 100) + 1;
    const suffix = n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th';
    return y < 0 ? T(`${n}${suffix} century BCE`, `${n}वीं सदी ई.पू.`) : T(`${n}${suffix} century CE`, `${n}वीं सदी ई.`);
  }

  const CSS = `.tb{display:block;width:100%;height:100%;min-height:0}
.tb-svg{display:block;width:100%;height:auto;touch-action:manipulation}
.tb-svg text{font-family:var(--font-body,system-ui)}
.tb-tap{cursor:pointer}
.tb-tap:focus-visible{outline:3px solid #FF7A1A;outline-offset:2px;border-radius:10px}`;

  NCA_T.register({
    meta: {
      colour: '#7C2D12',
      tier: 'mid',
      name: { en: 'Time band', hi: 'समय पट्टी' },
      about: { en: 'A band of years with no year zero: 3 BCE, 2 BCE, 1 BCE, then 1 CE. Tap a slip and it lands on its own year; the plate says which century that is and how far it is from 1 CE.', hi: 'सालों की पट्टी जिसमें शून्य साल नहीं है: 3 ई.पू., 2 ई.पू., 1 ई.पू., फिर 1 ई.। परची दबाओ और वह अपने साल पर बैठ जाएगी; नीचे की पट्टी बताएगी वह कौन-सी सदी है और 1 ई. से कितना दूर है।' },
      subjects: 'social science 6-8 (timelines, BCE and CE, centuries)',
      config: "{ events: [{ id: 'ashoka', year: -261, label: { en: 'Ashoka', hi: 'अशोक' } }], from: -300, to: 100 }",
      targets: ['slip:*'],
      events: ['placed:*'],
      notes: 'The band has one slot per year and no slot for 0, so 1 BCE is followed by 1 CE. Each slip sits in the slot named by its own year, and the century is worked out from the year with the BCE and CE rule.',
    },
    id: 'timeband',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys() { return { targets: ['slip:*'], events: ['placed:*'] }; },
    demo: { from: -300, to: 500, events: [
      { id: 'ashoka', year: -261, label: { en: 'Ashoka', hi: 'अशोक' } },
      { id: 'kalidasa', year: 400, label: { en: 'Kalidasa', hi: 'कालिदास' } },
      { id: 'aryabhata', year: 499, label: { en: 'Aryabhata', hi: 'आर्यभट' } } ] },

    mount(root, config, api) {
      const t = (x) => api.t(x);
      const m = analyse(config).m;
      const placed = new Set();
      let picked = null, lastPlaced = null, dead = false;
      root.innerHTML = '<div class="tb"><svg class="tb-svg" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet" role="group"></svg></div>';
      const wrap = root.querySelector('.tb');
      const svg = root.querySelector('svg');

      function draw() {
        if (dead || !m) return;
        // a fixed-aspect design window: the drawing keeps its own proportions at every stage size
        const W = 370, H = 421;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('width', '100%');
        const list = slots(m.from, m.to);
        let b = `<rect width="${W}" height="${H}" fill="#FFFDF7"/>`;
        const axisY = Math.round(H * 0.24), pad = 16;
        const step = (W - pad * 2) / Math.max(1, list.length - 1);
        const xOf = (y) => pad + list.indexOf(y) * step;
        b += `<line x1="${pad}" y1="${axisY}" x2="${(W - pad).toFixed(1)}" y2="${axisY}" stroke="#7C2D12" stroke-width="2.4"/>`;
        // the year ticks; labels only where they fit, but every slot is drawn
        list.forEach((y) => {
          const x = xOf(y);
          const dense = step < 3;
          const big = (y === 1 || y === -1) ? (!dense) : (y === m.from || y === m.to || list.length <= 9);
          // on a long band the year ticks would overlap into a solid bar, so only the named years get a tick
          if (big || step >= 3) b += `<line x1="${x.toFixed(1)}" y1="${axisY - 5}" x2="${x.toFixed(1)}" y2="${axisY + 5}" stroke="#7C2D12" stroke-width="1.6"/>`;
          if (big) {
            // the two end years sit at the edge of the band, so they anchor inwards instead of overflowing the window
            const anch = y === m.from ? 'start' : y === m.to ? 'end' : 'middle';
            b += `<text x="${x.toFixed(1)}" y="${axisY + 19}" font-size="10" font-weight="700" fill="#7C2D12" text-anchor="${anch}">${esc(t(yearText(y)))}</text>`;
          }
        });
        // the year 1 CE divider between the two eras
        if (list.includes(-1) && list.includes(1)) {
          const x0 = (xOf(-1) + xOf(1)) / 2;
          b += `<line x1="${x0.toFixed(1)}" y1="${axisY - 44}" x2="${x0.toFixed(1)}" y2="${axisY + 26}" stroke="#B3261E" stroke-width="1.2" stroke-dasharray="4 4"/>`;
          b += `<text x="${x0.toFixed(1)}" y="${axisY + 34}" font-size="10" font-weight="800" fill="#B3261E" text-anchor="middle">${esc(t(T('no year 0', 'शून्य साल नहीं')))}</text>`;
        }
        // placed events as flags on the band. On a band thousands of years long, two flags can stand a few pixels
        // apart, so the labels are stacked into rows by where they actually land rather than all on one line: a label
        // goes into the first row where it does not overlap one already there.
        const flags = m.events.filter((ev) => placed.has(ev.id)).map((ev) => ({ ev, x: xOf(ev.year) }))
          .sort((a, c) => a.x - c.x);
        const rows = [];
        flags.forEach((f) => {
          let r = 0;
          while (rows[r] != null && f.x - rows[r] < 74) r++;
          // two label rows fit above the band at the pinned window; a flag that cannot get one keeps its mark and
          // its year goes on the plate when it is tapped, rather than pushing a label off the top of the stage
          if (r > 1) { f.row = null; return; }
          rows[r] = f.x;
          f.row = r;
        });
        const rowMax = flags.reduce((mx, f) => (f.row == null ? mx : Math.max(mx, f.row)), 0);
        flags.forEach((f) => {
          const top = f.row == null ? axisY - 30 : axisY - 34 - (rowMax - f.row) * 26;
          // a flag is a control, not decoration: an unlabelled flag still has its year to tell, and the band has to be
          // reachable by keyboard and screen reader, so every flag carries a key and a label like a slip does
          b += `<g class="tb-tap" data-key="flag:${f.ev.id}" role="button" tabindex="0" aria-label="${esc(t(f.ev.label))}">`;
          b += `<line x1="${f.x.toFixed(1)}" y1="${axisY}" x2="${f.x.toFixed(1)}" y2="${(top + 4).toFixed(1)}" stroke="#0F766E" stroke-width="2"/>`;
          b += `<rect x="${(f.x - 14).toFixed(1)}" y="${(top - 14).toFixed(1)}" width="28" height="28" rx="14" fill="transparent"/>`;
          b += `<circle cx="${f.x.toFixed(1)}" cy="${top.toFixed(1)}" r="5" fill="#0F766E"/>`;
          const words = String(t(f.ev.label)).split(' ');
          const lines = [];
          let cur = '';
          words.forEach((w) => { const nx = cur ? cur + ' ' + w : w; if (nx.length > 10 && cur) { lines.push(cur); cur = w; } else cur = nx; });
          if (cur) lines.push(cur);
          if (f.row != null) {
            lines.slice(0, 3).forEach((ln, i) => { b += `<text x="${f.x.toFixed(1)}" y="${(top - 10 - (lines.length - 1 - i) * 12).toFixed(1)}" font-size="10" font-weight="800" fill="#0F766E" text-anchor="middle">${esc(ln)}</text>`; });
          }
          b += '</g>';
        });
        // the slips, one per event not yet placed
        const rest = m.events.filter((ev) => !placed.has(ev.id));
        // the slips and the plate have to fit the window together, so the slip height comes from what is left
        const sy = axisY + 44;
        const sh = Math.max(16, Math.min(34, (H - 70 - sy) / Math.max(1, rest.length) - 8));
        rest.forEach((ev, i) => {
          const y = sy + i * (sh + 8);
          const on = picked === ev.id;
          b += `<g class="tb-tap" data-key="slip:${ev.id}" role="button" tabindex="0" aria-label="${esc(t(ev.label))}">`;
          b += `<rect x="16" y="${y.toFixed(1)}" width="${W - 32}" height="${sh.toFixed(1)}" rx="7" fill="${on ? '#FDE68A' : '#FFFDF7'}" stroke="#B08A4F" stroke-width="1.4"/>`;
          b += `<rect x="16" y="${y.toFixed(1)}" width="6" height="${sh.toFixed(1)}" rx="3" fill="#B08A4F" opacity=".4"/>`;
          b += `<text x="30" y="${(y + sh / 2 + 4).toFixed(1)}" font-size="12" font-weight="800" fill="#1C1B1A">${esc(t(ev.label))}</text>`;
          b += `<text x="${W - 26}" y="${(y + sh / 2 + 4).toFixed(1)}" font-size="12" font-weight="800" fill="#7C2D12" text-anchor="end">${esc(t(yearText(ev.year)))}</text></g>`;
        });
        // the plate
        // no phantom slip row: with every slip placed the plate comes up to the band instead of leaving a dead band
        const py = sy + rest.length * (sh + 8) + 4, ph = H - py - 8;
        b += `<rect x="12" y="${py}" width="${W - 24}" height="${Math.max(34, ph)}" rx="10" fill="#FEF3E2" stroke="#E3C9A6"/>`;
        let line1, line2 = '';
        if (lastPlaced) {
          const ev = m.events.find((x) => x.id === lastPlaced);
          line1 = `${t(ev.label)} — ${t(yearText(ev.year))} — ${t(century(ev.year))}`;
          line2 = ev.year < 0 ? t(T(`${-ev.year - 1} years before 1 CE`, `1 ई. से ${-ev.year - 1} साल पहले`)) : t(T(`${ev.year - 1} years after 1 CE`, `1 ई. के ${ev.year - 1} साल बाद`));
        } else {
          line1 = t(T('tap a slip to place it on its year', 'परची दबाओ और उसे उसके साल पर रखो'));
        }
        b += `<text x="${W / 2}" y="${py + 18}" font-size="12" font-weight="800" fill="#7C2D12" text-anchor="middle">${esc(line1)}</text>`;
        if (line2) b += `<text x="${W / 2}" y="${py + 34}" font-size="11" font-weight="700" fill="#8A5A38" text-anchor="middle">${esc(line2)}</text>`;
        svg.innerHTML = b;
      }

      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const key = g.getAttribute('data-key');
        // a flag tap reads that event out on the plate and leaves any slip already placed alone
        if (key.startsWith('flag:')) { lastPlaced = key.slice(5); picked = null; draw(); return; }
        const id = key.slice(5);
        const ev = m.events.find((x) => x.id === id);
        if (!ev) return;
        picked = id; placed.add(id); lastPlaced = id;
        api.record(T('Placed: ', 'रखा: ') + t(ev.label) + ' ' + ev.year);
        api.emit('placed:' + id);
        draw();
      }
      svg.addEventListener('click', tap);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } });
      const ro = new ResizeObserver(() => draw());
      ro.observe(wrap);
      draw();
      return { destroy() { dead = true; ro.disconnect(); svg.removeEventListener('click', tap); }, state() { return { placed: [...placed] }; } };
    },
  });
})();
