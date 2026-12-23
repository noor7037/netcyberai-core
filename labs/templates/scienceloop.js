// Template: Science loop. A ring of steps a scientist goes round: notice, ask, guess, test, look at the result.
// The ring is drawn from config.nodes; the path already walked is solid, the path still to come is dotted, and the
// marker sits on the step the child has reached. Each node carries its own icon by position, so the ring reads at a
// glance, and the middle of the ring shows what the reached step means for this example.
// Config: { mode: 'cycle'|'steps', frame: {en,hi}, nodes: [{ id, label:{en,hi}, note:{en,hi} }], start: '<id>' }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const SLUG = /^[a-z][a-z0-9-]{1,23}$/;
  const ICON = ['eye', 'ask', 'bulb', 'flask', 'chart', 'arrow'];

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['mode', 'frame', 'nodes', 'start'].includes(k)) e.push('unknown key: ' + k); });
    if (!['cycle', 'steps'].includes(c.mode)) e.push("mode must be 'cycle' or 'steps'");
    if (!c.frame || !c.frame.en || !c.frame.hi) e.push('frame needs en and hi');
    const nodes = Array.isArray(c.nodes) ? c.nodes : [];
    if (nodes.length < 3 || nodes.length > 6) e.push('nodes: 3 to 6 steps');
    const seen = new Set();
    nodes.forEach((n, i) => {
      if (!n || typeof n !== 'object') { e.push('node ' + (i + 1) + ': must be an object'); return; }
      if (!SLUG.test(String(n.id || ''))) e.push('node ' + (i + 1) + ': id must be lowercase letters, digits, hyphens');
      if (seen.has(n.id)) e.push('node ' + (i + 1) + ': duplicate id ' + n.id); else seen.add(n.id);
      if (!n.label || !n.label.en || !n.label.hi) e.push('node ' + (i + 1) + ': label needs en and hi');
      if (!n.note || !n.note.en || !n.note.hi) e.push('node ' + (i + 1) + ': note needs en and hi');
    });
    if (!seen.has(c.start)) e.push('start must be one of the node ids');
    return { errors: e, m: e.length ? null : { mode: c.mode, frame: c.frame, nodes: nodes, start: c.start } };
  }

  const CSS = '.sl-wrap{display:flex;flex-direction:column;height:100%;min-height:0}' +
    '.sl-stage{width:100%;flex:1 1 0;height:0;min-height:0;display:block}.sl-node{cursor:pointer}';

  function lines(str, max) {
    const out = []; let cur = '';
    String(str).split(/\s+/).forEach((w) => {
      if (!cur) { cur = w; return; }
      if ((cur + ' ' + w).length <= max) cur += ' ' + w; else { out.push(cur); cur = w; }
    });
    if (cur) out.push(cur);
    return out;
  }

  function icon(kind, x, y) {
    const s = 'stroke="#7A5A2A" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"';
    const g = (body) => '<g transform="translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ')" ' + s + '>' + body + '</g>';
    if (kind === 'eye') return g('<path d="M-9 0c4-5.5 14-5.5 18 0-4 5.5-14 5.5-18 0z"/><circle r="3"/>');
    if (kind === 'ask') return g('<path d="M-4-5a4.4 4.4 0 1 1 5 4.4v2.2"/><circle cx="1" cy="6.5" r="1.3" fill="#7A5A2A"/>');
    if (kind === 'bulb') return g('<path d="M0-8a6.5 6.5 0 0 1 3.6 11.9v1.6h-7.2v-1.6A6.5 6.5 0 0 1 0-8z"/><path d="M-3 8h6"/>');
    if (kind === 'flask') return g('<path d="M-2.6-8h5.2v5.4l5.4 8.6a2.6 2.6 0 0 1-2.2 4h-11.6a2.6 2.6 0 0 1-2.2-4L-2.6-2.6z"/>');
    if (kind === 'chart') return g('<path d="M-8 8h16M-5 8V0M0 8V-4M5 8V3"/>');
    return g('<path d="M-7-3a7 7 0 1 1 2 7"/><path d="M-9 0l2 4 4-2"/>');
  }

  NCA_T.register({
    meta: {
      colour: '#14B8A6',
      tier: 'easy',
      name: { en: 'Science loop', hi: 'विज्ञान का चक्र' },
      about: { en: 'A scientist goes round a ring of steps: notice something, ask why, make a guess, test it, look at what happened, and then ask again. Walk the ring one step at a time and read what each step means for the example.', hi: 'वैज्ञानिक चरणों के एक चक्र में चलता है: कुछ देखता है, क्यों पूछता है, अनुमान लगाता है, जाँचता है, देखता है क्या हुआ, और फिर दोबारा पूछता है। चक्र पर एक-एक कदम चलो और पढ़ो कि इस उदाहरण में हर चरण का क्या मतलब है।' },
      subjects: 'science 4-8 (scientific method, cycles, processes)',
      config: "{ mode: 'cycle', frame: { en: 'The pen has stopped writing', hi: 'पेन लिखना बंद हो गया' }, nodes: [{ id: 'observe', label: { en: 'Notice', hi: 'देखो' }, note: { en: 'The pen leaves no line.', hi: 'पेन से लकीर नहीं बनती।' } }], start: 'observe' }",
      targets: ['node:*', 'again'],
      events: ['at:<node id>', 'wrongstep', 'restart'],
      notes: 'The walked part of the ring is solid and the part still to come is dotted, both computed from the nodes the child has reached, so the drawing and the step count cannot disagree. The ring is never shuffled: its order is the cycle itself, and the template refuses a step that is out of order rather than reordering the ring to suit it.',
    },
    id: 'scienceloop',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys(c) {
      const m = analyse(c).m;
      return { targets: ['node:*', 'again'], events: (m ? m.nodes.map((n) => 'at:' + n.id) : []).concat(['wrongstep', 'restart']) };
    },
    demo: {
      mode: 'cycle',
      frame: { en: 'The pen has stopped writing', hi: 'पेन लिखना बंद हो गया' },
      nodes: [
        { id: 'observe', label: { en: 'Notice', hi: 'देखो' }, note: { en: 'The pen leaves no line on the page.', hi: 'पेन से पन्ने पर लकीर नहीं बनती।' } },
        { id: 'ask', label: { en: 'Ask why', hi: 'क्यों पूछो' }, note: { en: 'Why did it stop? Ink finished, or dried?', hi: 'क्यों रुका? स्याही ख़त्म, या सूख गई?' } },
        { id: 'guess', label: { en: 'Guess', hi: 'अनुमान' }, note: { en: 'Maybe the refill is empty.', hi: 'शायद रिफ़िल खाली है।' } },
        { id: 'test', label: { en: 'Test', hi: 'जाँचो' }, note: { en: 'Open the pen and look at the refill.', hi: 'पेन खोलकर रिफ़िल देखो।' } },
        { id: 'look', label: { en: 'Look again', hi: 'फिर देखो' }, note: { en: 'Full? Then the guess was wrong. Ask again.', hi: 'भरी है? तो अनुमान ग़लत था। फिर पूछो।' } },
      ],
      start: 'observe',
    },
    mount(root, config, api) {
      const t = (x) => api.t(x);
      const m = analyse(config).m;
      const order = m.nodes.map((n) => n.id);
      const at = (id) => order.indexOf(id);
      let reached = [m.start];
      let dead = false;

      root.innerHTML = '<div class="sl-wrap"><svg class="sl-stage" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg></div>';
      const wrap = root.querySelector('.sl-wrap');
      const svg = root.querySelector('svg');
      const cur = () => reached[reached.length - 1];
      const next = () => order[(at(cur()) + 1) % order.length];

      function draw() {
        if (dead) return;
        // The design window is pinned to the box the player gives a lab at phone size, 370x421, and the svg
        // scales it uniformly. Nothing in this drawing reads the stage, so no stage can change its proportions.
        const W = 370, H = 421;
        svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
        const topH = 44, footH = 42;
        const mid = H - topH - footH;
        const cx = W / 2, cy = topH + mid / 2;
        const n = m.nodes.length;
        // The ring answers the stage: round on a wide stage, a tall oval on a phone, so the ring uses the room it is
        // given. The nodes stay circles of one fixed size, so only the ring's outline changes, never the art's own shape.
        const rx = Math.max(58, Math.min((W / 2) - 74, (mid / 2) - 30));
        const ry = Math.max(58, Math.min(rx * 2.1, (mid / 2) - 30));
        const pos = m.nodes.map((_, i) => {
          const a = (-90 + (360 / n) * i) * Math.PI / 180;
          return { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a), a: a };
        });

        let b = '<rect width="' + W + '" height="' + H + '" fill="#F7FBFA"/>';
        lines(t(m.frame), 34).slice(0, 2).forEach((ln, i) => {
          b += '<text x="' + (W / 2) + '" y="' + (18 + i * 15) + '" font-size="11.5" font-weight="800" text-anchor="middle" fill="#0F3D3A">' + esc(ln) + '</text>';
        });

        // The ring: walked arcs solid, arcs still to come dotted. A cycle closes, a chain does not.
        const walked = new Set(reached);
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          if (m.mode === 'steps' && j === 0) continue;
          const p = pos[i], q = pos[j];
          const solid = walked.has(order[i]) && walked.has(order[j]);
          const d = 'M' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ' A' + rx.toFixed(1) + ' ' + ry.toFixed(1) + ' 0 0 1 ' + q.x.toFixed(1) + ' ' + q.y.toFixed(1);
          b += '<path d="' + d + '" fill="none" stroke="' + (solid ? '#14B8A6' : '#BFD8D4') + '" stroke-width="' + (solid ? 3.4 : 2.2) + '"' + (solid ? '' : ' stroke-dasharray="5 4"') + '/>';
        }
        m.nodes.forEach((nd, i) => {
          const p = pos[i];
          const on = cur() === nd.id;
          const done = walked.has(nd.id) && !on;
          b += '<g class="sl-node" data-key="node:' + esc(nd.id) + '" role="button" tabindex="0" aria-label="' + esc(t(nd.label)) + '">';
          b += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (on ? 19 : 16) + '" fill="' + (on ? '#FFFFFF' : done ? '#E7F5F2' : '#F3EADB') + '" stroke="' + (on ? '#0F766E' : done ? '#14B8A6' : '#B08A4F') + '" stroke-width="' + (on ? 3 : 1.8) + '"/>';
          b += icon(ICON[i % ICON.length], p.x, p.y);
          b += '</g>';
          const out = 1.06;
          const lx = cx + (rx + 30) * Math.cos(p.a), ly = cy + (ry + 30) * Math.sin(p.a);
          const anchor = Math.abs(Math.cos(p.a)) < 0.35 ? 'middle' : Math.cos(p.a) > 0 ? 'start' : 'end';
          const ls = lines(t(nd.label), anchor === 'middle' ? 12 : 11).slice(0, 2);
          ls.forEach((ln, k) => {
            b += '<text x="' + lx.toFixed(1) + '" y="' + (ly + k * 11 - (ls.length - 1) * 5 + 3).toFixed(1) + '" font-size="9.5" font-weight="800" text-anchor="' + anchor + '" fill="#33514D">' + esc(ln) + '</text>';
          });
        });

        // Middle: what the reached step means for this example, and how far round the ring we are.
        const noteW = Math.max(78, Math.min(W - 60, rx * 1.55));
        const nl = lines(t(m.nodes[at(cur())].note), Math.round(noteW / 5.6)).slice(0, 4);
        const boxH = 18 + nl.length * 12;
        b += '<rect x="' + (cx - noteW / 2).toFixed(1) + '" y="' + (cy - boxH / 2).toFixed(1) + '" width="' + noteW.toFixed(1) + '" height="' + boxH + '" rx="9" fill="#FFFFFF" stroke="#CFE7E3"/>';
        nl.forEach((ln, i) => {
          b += '<text x="' + cx + '" y="' + (cy - boxH / 2 + 14 + i * 12).toFixed(1) + '" font-size="9.5" font-weight="600" text-anchor="middle" fill="#1C1B1A">' + esc(ln) + '</text>';
        });

        // Foot: the one key that starts the ring again.
        const fy = H - footH + 4;
        b += '<g data-key="again" role="button" tabindex="0" aria-label="' + esc(t({ en: 'Start again', hi: 'फिर से शुरू' })) + '">';
        b += '<rect x="' + (W / 2 - 62) + '" y="' + fy + '" width="124" height="30" rx="15" fill="#F5B90A" stroke="#C99400"/>';
        b += '<text x="' + (W / 2) + '" y="' + (fy + 20) + '" font-size="11" font-weight="800" text-anchor="middle" fill="#1E293B">' + esc(t({ en: 'Start again', hi: 'फिर से शुरू' })) + '</text></g>';
        svg.innerHTML = b;
      }

      function act(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const key = g.getAttribute('data-key');
        if (key === 'again') {
          if (!api.allowed('again')) return api.nudge('again');
          reached = [m.start]; api.emit('restart'); draw(); return;
        }
        const id = key.slice(5);
        if (!api.allowed(key)) return api.nudge(key);
        if (id !== next()) { api.emit('wrongstep'); api.toast(t({ en: 'Not that step next. Follow the arrows.', hi: 'अगला चरण यह नहीं है। तीर के साथ चलो।' })); return; }
        reached = reached.concat([id]);
        api.record(t({ en: 'Reached: ', hi: 'पहुँचे: ' }) + t(m.nodes[at(id)].label));
        api.emit('at:' + id);
        draw();
      }

      svg.addEventListener('click', act);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(e); } });
      const ro = new ResizeObserver(() => draw());
      ro.observe(wrap);
      draw();
      return { destroy() { dead = true; ro.disconnect(); svg.removeEventListener('click', act); }, state() { return { reached: reached }; } };
    },
  });
})();
