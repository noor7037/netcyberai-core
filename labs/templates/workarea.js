// Template: Work and power bench. One idea, three honest settings.
//   ramp:   a force that grows in a straight line from f0 to f1 over a distance d. The shaded area under the
//           F–x graph is the work, and the block leaves with exactly that kinetic energy.
//   spring: a spring of constant k stretched to xm. F = k x, so the graph is a triangle and the work is ½ k xm².
//   power:  a steady force pulling at a steady speed. P = F v, and the energy delivered grows with time.
// Everything is computed from the stated rule; nothing is drawn that the numbers do not give.
// Config:
//   { mode: 'ramp', f0: 0..200 N, f1: 0..400 N, d: 1..40 m, mass: 0.5..10 kg }
//   { mode: 'spring', k: 20..800 N/m, xm: 0.05..0.5 m, mass: 0.2..5 kg }
//   { mode: 'power', force: 50..2000 N, speed: 0.5..15 m/s }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  const clampN = (v, lo, hi, d) => Math.min(hi, Math.max(lo, num(v, d)));

  const css = `
.wa-wrap{display:flex;flex-direction:column;gap:10px}
.wa-stage{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:6px}
.wa-stage svg{width:100%;height:auto;display:block}
.wa-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.wa-ctl{display:flex;flex-direction:column;gap:2px;min-width:132px;flex:1 1 132px}
.wa-ctl label{font-size:13px;color:var(--ink-2)}
.wa-ctl input[type=range]{width:100%;height:32px}
.wa-ctl output{font-size:13px;font-weight:700;color:var(--ink)}
.wa-btn{min-height:44px;padding:0 16px;border-radius:12px;border:1px solid var(--line);background:var(--action);color:#fff;font:inherit;font-weight:700;cursor:pointer}
.wa-btn.ghost{background:var(--surface);color:var(--ink)}
.wa-read{display:flex;flex-wrap:wrap;gap:8px}
.wa-chip{background:var(--sunk);border:1px solid var(--line);border-radius:10px;padding:6px 10px;font-size:13px}
.wa-chip b{font-size:15px}
.wa-note{font-size:13px;color:var(--ink-2)}
@media (prefers-reduced-motion: reduce){.wa-block{transition:none !important}}
`;

  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [];
    const ok = { ramp: ['mode', 'f0', 'f1', 'd', 'mass'], spring: ['mode', 'k', 'xm', 'mass'], power: ['mode', 'force', 'speed'] }[c.mode];
    if (!ok) return ['mode must be ramp, spring or power'];
    Object.keys(c).forEach((k) => { if (!ok.includes(k)) e.push('unknown key: ' + k); });
    if (c.mode === 'ramp') {
      if (!(num(c.f0, 0) >= 0 && num(c.f0, 0) <= 200)) e.push('f0 must be 0 to 200 N');
      if (!(num(c.f1, 0) > 0 && num(c.f1, 0) <= 400)) e.push('f1 must be above 0 and at most 400 N');
      if (!(num(c.d, 0) > 0 && num(c.d, 0) <= 40)) e.push('d must be above 0 and at most 40 m');
      if (!(num(c.mass, 0) > 0 && num(c.mass, 0) <= 10)) e.push('mass must be above 0 and at most 10 kg');
    }
    if (c.mode === 'spring') {
      if (!(num(c.k, 0) >= 20 && num(c.k, 0) <= 800)) e.push('k must be 20 to 800 N/m');
      if (!(num(c.xm, 0) > 0 && num(c.xm, 0) <= 0.5)) e.push('xm must be above 0 and at most 0.5 m');
      if (!(num(c.mass, 0) > 0 && num(c.mass, 0) <= 5)) e.push('mass must be above 0 and at most 5 kg');
    }
    if (c.mode === 'power') {
      if (!(num(c.force, 0) >= 50 && num(c.force, 0) <= 2000)) e.push('force must be 50 to 2000 N');
      if (!(num(c.speed, 0) >= 0.5 && num(c.speed, 0) <= 15)) e.push('speed must be 0.5 to 15 m/s');
    }
    return e;
  }

  function keys(c) {
    const sliders = c.mode === 'ramp' ? ['f1', 'd', 'mass'] : c.mode === 'spring' ? ['k', 'xm', 'mass'] : ['force', 'speed'];
    return {
      targets: [...sliders.map((s) => 'slider:' + s), 'slider:*', 'play', 'reset'],
      events: [...sliders.map((s) => 'changed:' + s), 'played', 'reset'],
    };
  }

  function numbers(c) {
    if (c.mode === 'ramp') {
      const f0 = clampN(c.f0, 0, 200, 0), f1 = clampN(c.f1, 0, 400, 100), d = clampN(c.d, 0.5, 40, 20), mass = clampN(c.mass, 0.1, 10, 2);
      const work = 0.5 * (f0 + f1) * d;
      return { f0, f1, d, mass, work, v: Math.sqrt(2 * work / mass) };
    }
    if (c.mode === 'spring') {
      const k = clampN(c.k, 20, 800, 200), xm = clampN(c.xm, 0.02, 0.5, 0.2), mass = clampN(c.mass, 0.1, 5, 1);
      const fmax = k * xm, work = 0.5 * k * xm * xm;
      return { k, xm, mass, fmax, work, v: Math.sqrt(2 * work / mass) };
    }
    const force = clampN(c.force, 50, 2000, 400), speed = clampN(c.speed, 0.5, 15, 2);
    return { force, speed, power: force * speed };
  }

  function mount(root, config, api) {
    const cfg = Object.assign({}, config);
    const mode = cfg.mode;
    let out = '';
    let raf = null, pos = 0, running = false;

    const wrap = document.createElement('div');
    wrap.className = 'wa-wrap';
    wrap.innerHTML = `
      <div class="wa-stage"><svg viewBox="0 0 360 230" role="img" aria-label="${esc(api.t(t2('Work and power bench', 'कार्य और शक्ति बेंच')))}"><g class="wa-art"></g></svg></div>
      <div class="wa-read" aria-live="polite"></div>
      <div class="wa-row wa-controls"></div>
      <div class="wa-row"><button class="wa-btn" data-key="play" type="button"></button><button class="wa-btn ghost" data-key="reset" type="button"></button></div>
      <p class="wa-note"></p>`;
    root.appendChild(wrap);
    const art = wrap.querySelector('.wa-art');
    const read = wrap.querySelector('.wa-read');
    const controls = wrap.querySelector('.wa-controls');
    const note = wrap.querySelector('.wa-note');
    const playBtn = wrap.querySelector('[data-key="play"]');
    const resetBtn = wrap.querySelector('[data-key="reset"]');
    playBtn.textContent = api.t(t2('Play', 'चलाओ'));
    resetBtn.textContent = api.t(t2('Reset', 'रीसेट'));

    const SL = {
      ramp: [['f1', t2('Final force (N)', 'आख़िरी बल (N)'), 10, 400, 5], ['d', t2('Distance (m)', 'दूरी (m)'), 1, 40, 1], ['mass', t2('Mass (kg)', 'द्रव्यमान (kg)'), 0.5, 10, 0.5]],
      spring: [['k', t2('Spring constant (N/m)', 'स्प्रिंग नियतांक (N/m)'), 20, 800, 10], ['xm', t2('Stretch (m)', 'खिंचाव (m)'), 0.05, 0.5, 0.01], ['mass', t2('Mass (kg)', 'द्रव्यमान (kg)'), 0.2, 5, 0.1]],
      power: [['force', t2('Force (N)', 'बल (N)'), 50, 2000, 50], ['speed', t2('Speed (m/s)', 'चाल (m/s)'), 0.5, 15, 0.5]],
    }[mode];

    SL.forEach(([key, label, min, max, step]) => {
      const box = document.createElement('div');
      box.className = 'wa-ctl';
      box.innerHTML = `<label for="wa-${key}">${esc(api.t(label))}</label>
        <input id="wa-${key}" type="range" data-key="slider:${key}" min="${min}" max="${max}" step="${step}" value="${cfg[key]}">
        <output>${esc(String(cfg[key]))}</output>`;
      controls.appendChild(box);
      const input = box.querySelector('input');
      input.addEventListener('input', () => {
        if (!api.allowed('slider:' + key)) { api.nudge('slider:' + key); input.value = cfg[key]; return; }
        cfg[key] = Number(input.value);
        box.querySelector('output').textContent = input.value;
        draw();
        api.emit('changed:' + key);
      });
    });

    function chip(label, value, unit) {
      return `<span class="wa-chip">${esc(api.t(label))} <b>${esc(value)}</b>${unit ? ' ' + esc(unit) : ''}</span>`;
    }
    function fmt(v, n) { return (Math.round(v * Math.pow(10, n)) / Math.pow(10, n)).toFixed(n); }

    function graph(x, y, w, h, fMax, dMax, pts, fill) {
      const X = (v) => x + (v / dMax) * w;
      const Y = (v) => y + h - (v / fMax) * h;
      let g = `<line x1="${x}" y1="${y + h}" x2="${x + w}" y2="${y + h}" stroke="var(--line)" stroke-width="2"/>`;
      g += `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + h}" stroke="var(--line)" stroke-width="2"/>`;
      g += `<polygon points="${X(0)},${Y(0)} ${pts.map((p) => X(p[0]) + ',' + Y(p[1])).join(' ')} ${X(dMax)},${Y(0)}" fill="${fill}" opacity="0.55"/>`;
      g += `<polyline points="${pts.map((p) => X(p[0]) + ',' + Y(p[1])).join(' ')}" fill="none" stroke="var(--action)" stroke-width="3"/>`;
      return g;
    }

    function draw() {
      const n = numbers(cfg);
      let svg = '';
      if (mode === 'ramp') {
        svg += graph(46, 26, 292, 148, Math.max(n.f1, 1) * 1.1, n.d, [[0, n.f0], [n.d, n.f1]], 'var(--sun-t)');
        svg += `<text x="186" y="16" text-anchor="middle" font-size="13" fill="var(--ink)">${esc(api.t(t2('force (N) against distance (m)', 'बल (N) बनाम दूरी (m)')))}</text>`;
        svg += `<text x="52" y="${26 + 148 - (n.f1 / (Math.max(n.f1, 1) * 1.1)) * 148 - 6}" font-size="12" fill="var(--ink-2)">${esc(fmt(n.f1, 0))}</text>`;
        svg += `<text x="330" y="192" text-anchor="end" font-size="12" fill="var(--ink-2)">${esc(fmt(n.d, 1))} m</text>`;
        svg += `<rect class="wa-block" x="${46 + Math.min(pos, 1) * 260}" y="196" width="26" height="20" rx="4" fill="var(--sun)" stroke="var(--ink)" stroke-width="1.5"/>`;
        read.innerHTML = chip(t2('Work = area', 'कार्य = क्षेत्रफल'), fmt(n.work, 0), 'J') + chip(t2('Final speed', 'आख़िरी चाल'), fmt(n.v, 2), 'm/s');
        note.textContent = api.t(t2('The area is a trapezium: half of (first force + final force) times the distance.', 'क्षेत्रफल समलंब है: (पहला बल + आख़िरी बल) का आधा, दूरी से गुणा।'));
      } else if (mode === 'spring') {
        const fMax = Math.max(n.fmax, 1) * 1.1;
        svg += graph(46, 26, 292, 148, fMax, n.xm, [[0, 0], [n.xm, n.fmax]], 'var(--grape-t)');
        svg += `<text x="186" y="16" text-anchor="middle" font-size="13" fill="var(--ink)">${esc(api.t(t2('spring force k x against stretch x', 'स्प्रिंग बल k x बनाम खिंचाव x')))}</text>`;
        svg += `<text x="330" y="192" text-anchor="end" font-size="12" fill="var(--ink-2)">${esc(fmt(n.xm, 2))} m</text>`;
        svg += `<rect class="wa-block" x="${46 + Math.min(pos, 1) * 260}" y="196" width="26" height="20" rx="4" fill="var(--grape)" stroke="var(--ink)" stroke-width="1.5"/>`;
        read.innerHTML = chip(t2('Stored energy ½ k x²', 'जमा ऊर्जा ½ k x²'), fmt(n.work, 2), 'J') + chip(t2('Speed released', 'छोड़ने पर चाल'), fmt(n.v, 2), 'm/s');
        note.textContent = api.t(t2('The graph is a triangle from zero, so the area is half of k times the stretch squared.', 'ग्राफ़ शून्य से त्रिभुज है, इसलिए क्षेत्रफल k गुणा खिंचाव के वर्ग का आधा है।'));
      } else {
        const bx = 40 + pos * 230;
        svg += `<line x1="20" y1="150" x2="340" y2="150" stroke="var(--line)" stroke-width="2"/>`;
        svg += `<rect x="${bx}" y="112" width="42" height="38" rx="5" fill="var(--sun)" stroke="var(--ink)" stroke-width="1.5"/>`;
        svg += `<line x1="${bx + 44}" y1="131" x2="${bx + 96}" y2="131" stroke="var(--action)" stroke-width="3"/>`;
        svg += `<polygon points="${bx + 96},131 ${bx + 86},126 ${bx + 86},136" fill="var(--action)"/>`;
        svg += `<text x="${bx + 60}" y="118" font-size="12" fill="var(--ink-2)">${esc(fmt(n.force, 0))} N</text>`;
        svg += `<text x="186" y="30" text-anchor="middle" font-size="13" fill="var(--ink)">${esc(api.t(t2('steady pull at a steady speed', 'एकसमान चाल पर स्थिर खिंचाव')))}</text>`;
        svg += `<text x="186" y="186" text-anchor="middle" font-size="12" fill="var(--ink-2)">${esc(fmt(n.speed, 1))} m/s</text>`;
        read.innerHTML = chip(t2('Power P = F v', 'शक्ति P = F v'), fmt(n.power, 0), 'W') + chip(t2('Energy in 10 s', '10 s में ऊर्जा'), fmt(n.power * 10, 0), 'J');
        note.textContent = api.t(t2('The same force at twice the speed needs twice the power, because it moves twice as much energy every second.', 'वही बल दोगुनी चाल पर दोगुनी शक्ति माँगता है, क्योंकि हर सेकंड दोगुनी ऊर्जा खिसकती है।'));
      }
      art.innerHTML = svg;
    }

    function step() {
      pos = Math.min(1, pos + 0.02);
      draw();
      if (pos < 1) raf = window.requestAnimationFrame(step);
      else { running = false; api.record(api.t(t2('Played to the end', 'अंत तक चलाया'))); }
    }

    playBtn.addEventListener('click', () => {
      if (!api.allowed('play')) { api.nudge('play'); return; }
      if (running) return;
      running = true; pos = 0;
      api.emit('played');
      if (window.NCA_LIB.reducedMotion()) { pos = 1; draw(); running = false; return; }
      raf = window.requestAnimationFrame(step);
    });
    resetBtn.addEventListener('click', () => {
      if (raf) window.cancelAnimationFrame(raf);
      raf = null; running = false; pos = 0; draw();
    });

    draw();
    return {
      destroy() { if (raf) window.cancelAnimationFrame(raf); root.innerHTML = ''; },
    };
  }

  NCA_T.register({
    id: 'workarea',
    css, validate, keys, mount,
    demo: { mode: 'ramp', f0: 0, f1: 100, d: 20, mass: 2 },
    meta: {
      id: 'workarea', colour: '#C2410C', tier: 'medium',
      name: t2('Work and power bench', 'कार्य और शक्ति बेंच'),
      about: t2('Shade the area under a force graph to read the work, and set a force and a speed to read the power.', 'बल-ग्राफ़ के नीचे का क्षेत्रफल रंगकर कार्य पढ़ो, और बल तथा चाल सेट करके शक्ति पढ़ो।'),
      subjects: 'physics 11–12 (work, energy, power, springs)',
      config: "{ mode: 'ramp', f0, f1, d, mass } | { mode: 'spring', k, xm, mass } | { mode: 'power', force, speed }",
      targets: ['slider:f1', 'slider:d', 'slider:mass', 'slider:k', 'slider:xm', 'slider:force', 'slider:speed', 'play', 'reset'],
      events: ['changed:f1', 'changed:d', 'changed:mass', 'changed:k', 'changed:xm', 'changed:force', 'changed:speed', 'played', 'reset'],
      notes: 'Work and energy are computed from the stated rule; the block moves only after Play. Sliders change the numbers and the shaded area together.',
    },
  });
})();
