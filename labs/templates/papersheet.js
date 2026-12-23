// Template: Paper sheet. A piece of writing is a sheet with named parts, and each part has a job. One line at a time
// arrives on a slip; the child taps the part it belongs in, and the line is written there, so the sheet fills into the
// real thing: a description with a part for taste, colour and smell, or a letter with a greeting, a body and a
// signature. The drawing at the top is the subject being described.
// Config: { mode: 'describe'|'frame', kind?: 'letter'|'diary'|'article'|'notice'|'script',
//           subject: {en,hi}, art?: 'banana'|'kite'|'tree'|'pot'|'face'|'none',
//           parts: [{ id, label:{en,hi}, hint:{en,hi} }] (3-6),
//           lines: [{ id, text:{en,hi}, part: <part id>, note:{en,hi} }] (3-9) }
//           MEASURE NOTE: a part's tap target is a <g> that wraps the label plaque AND the wide blank
//           line it is written on, so the group's own box is much wider than the label. Read
//           ratiosChild for a part's honest ratio; the group ratio describes the whole row, not the part.
(function () {
  const { esc } = window.NCA_LIB;
  const T = (en, hi) => ({ en, hi });
  const isText = (x) => x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() && x.hi.trim();
  const ID_RE = /^[A-Za-z0-9_-]{1,32}$/;
  const MODES = ['describe', 'frame'];
  const ARTS = ['banana', 'kite', 'tree', 'pot', 'face', 'none'];
  const KINDS = ['letter', 'diary', 'article', 'notice', 'script'];

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['mode', 'kind', 'subject', 'art', 'parts', 'lines'].includes(k)) e.push('unknown key: ' + k); });
    if (!MODES.includes(c.mode)) e.push("mode: 'describe' or 'frame'");
    if (c.mode === 'frame' && !KINDS.includes(c.kind)) e.push("kind: one of " + KINDS.join(', '));
    if (!isText(c.subject)) e.push('subject: needs {en, hi}');
    const art = c.art || 'none';
    if (!ARTS.includes(art)) e.push('art: one of ' + ARTS.join(', '));
    const parts = c.parts;
    if (!Array.isArray(parts) || parts.length < 3 || parts.length > 6) { e.push('parts: 3 to 6'); return { errors: e, m: null }; }
    const pids = new Set();
    parts.forEach((p, i) => {
      const w = 'parts[' + i + ']';
      if (!p || typeof p !== 'object') { e.push(w + ': an object'); return; }
      Object.keys(p).forEach((k) => { if (!['id', 'label', 'hint'].includes(k)) e.push(w + ': unknown key ' + k); });
      if (typeof p.id !== 'string' || !ID_RE.test(p.id)) e.push(w + ': id must be letters, digits, - or _');
      else if (pids.has(p.id)) e.push(w + ': duplicate id ' + p.id);
      else pids.add(p.id);
      if (!isText(p.label)) e.push(w + '.label: needs {en, hi}');
      if (p.hint != null && !isText(p.hint)) e.push(w + '.hint: needs {en, hi} when given');
    });
    const lines = c.lines;
    if (!Array.isArray(lines) || lines.length < 3 || lines.length > 9) { e.push('lines: 3 to 9'); return { errors: e, m: null }; }
    const lids = new Set();
    const per = {};
    lines.forEach((l, i) => {
      const w = 'lines[' + i + ']';
      if (!l || typeof l !== 'object') { e.push(w + ': an object'); return; }
      Object.keys(l).forEach((k) => { if (!['id', 'text', 'part', 'note'].includes(k)) e.push(w + ': unknown key ' + k); });
      if (typeof l.id !== 'string' || !ID_RE.test(l.id)) e.push(w + ': id must be letters, digits, - or _');
      else if (lids.has(l.id)) e.push(w + ': duplicate id ' + l.id);
      else lids.add(l.id);
      if (!isText(l.text)) e.push(w + '.text: needs {en, hi}');
      if (!pids.has(l.part)) e.push(w + ': part must name one of the parts');
      else per[l.part] = (per[l.part] || 0) + 1;
      if (!isText(l.note)) e.push(w + '.note: needs {en, hi} saying why it goes there');
    });
    if (pids.size && Object.keys(per).length < pids.size) e.push('every part needs at least one line');
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { mode: c.mode, kind: c.kind, subject: c.subject, art, parts, lines } };
  }

  function wrap(text, max) {
    const out = [];
    String(text).split(/\s+/).filter(Boolean).forEach((w) => {
      if (!out.length) { out.push(w); return; }
      const last = out[out.length - 1];
      if ((last + ' ' + w).length <= max) out[out.length - 1] = last + ' ' + w;
      else out.push(w);
    });
    return out;
  }

  // The subject of a description, drawn from its own name in config. A shape a child can name, not a photo stand-in.
  function art(kind, cx, cy, s) {
    if (kind === 'banana') {
      return `<path d="M${cx - 34 * s} ${cy - 6 * s} q${6 * s} ${34 * s} ${44 * s} ${30 * s} q${16 * s} ${-2 * s} ${22 * s} ${-16 * s} q${-10 * s} ${10 * s} ${-24 * s} ${8 * s} q${-28 * s} ${-4 * s} ${-32 * s} ${-26 * s} z" fill="#FDE047" stroke="#A16207" stroke-width="1.6"/>`
        + `<path d="M${cx - 34 * s} ${cy - 6 * s} l${-4 * s} ${-10 * s}" stroke="#4D7C0F" stroke-width="3" stroke-linecap="round"/>`
        + `<path d="M${cx - 18 * s} ${cy + 8 * s} q${14 * s} ${10 * s} ${30 * s} ${4 * s}" fill="none" stroke="#EAB308" stroke-width="1.6"/>`;
    }
    if (kind === 'kite') {
      return `<path d="M${cx} ${cy - 26 * s} L${cx + 22 * s} ${cy} L${cx} ${cy + 26 * s} L${cx - 22 * s} ${cy} Z" fill="#F97316" stroke="#9A3412" stroke-width="1.6"/>`
        + `<path d="M${cx} ${cy - 26 * s} V${cy + 26 * s} M${cx - 22 * s} ${cy} H${cx + 22 * s}" stroke="#9A3412" stroke-width="1.2"/>`
        + `<path d="M${cx} ${cy + 26 * s} q${10 * s} ${12 * s} ${-6 * s} ${20 * s} q${16 * s} ${6 * s} ${4 * s} ${18 * s}" fill="none" stroke="#9A3412" stroke-width="1.4"/>`;
    }
    if (kind === 'tree') {
      return `<rect x="${cx - 4 * s}" y="${cy + 2 * s}" width="${8 * s}" height="${24 * s}" fill="#7C4A1E"/>`
        + `<circle cx="${cx}" cy="${cy - 6 * s}" r="${22 * s}" fill="#15803D"/><circle cx="${cx - 16 * s}" cy="${cy + 6 * s}" r="${14 * s}" fill="#166534"/><circle cx="${cx + 16 * s}" cy="${cy + 6 * s}" r="${14 * s}" fill="#166534"/>`;
    }
    if (kind === 'pot') {
      return `<path d="M${cx - 20 * s} ${cy - 8 * s} h${40 * s} l${-6 * s} ${30 * s} h${-28 * s} z" fill="#B45309" stroke="#7C2D12" stroke-width="1.6"/>`
        + `<rect x="${cx - 24 * s}" y="${cy - 14 * s}" width="${48 * s}" height="${8 * s}" rx="3" fill="#9A3412"/>`;
    }
    if (kind === 'face') {
      return `<circle cx="${cx}" cy="${cy}" r="${24 * s}" fill="#FDE68A" stroke="#B45309" stroke-width="1.6"/>`
        + `<circle cx="${cx - 8 * s}" cy="${cy - 5 * s}" r="${2.4 * s}" fill="#3B2A12"/><circle cx="${cx + 8 * s}" cy="${cy - 5 * s}" r="${2.4 * s}" fill="#3B2A12"/>`
        + `<path d="M${cx - 9 * s} ${cy + 8 * s} q${9 * s} ${8 * s} ${18 * s} 0" fill="none" stroke="#3B2A12" stroke-width="2" stroke-linecap="round"/>`;
    }
    return '';
  }

  const CSS = `
.ps-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.ps-stage { width: 100%; flex: 1 1 0; height: 0; min-height: 0; display: block; }
.ps-tap { cursor: pointer; }
/* no pointer-events:none on the tap children: the handler resolves with closest([data-key]), and
   making the children transparent left the <g> with no painted area, so every tap fell through to the root svg. */
.ps-bad { animation: ps-bad .4s ease-in-out 1; transform-box: fill-box; transform-origin: center; }
@keyframes ps-bad { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
@media (prefers-reduced-motion: reduce) { .ps-bad { animation: none; } }
`;

  NCA_T.register({
    id: 'papersheet',
    meta: {
      colour: '#1D4ED8',
      tier: 'medium',
      name: { en: 'Paper sheet', hi: 'काग़ज़ की शीट' },
      about: { en: 'A piece of writing has named parts. One line arrives at a time; tap the part it belongs in and it is written there, until the sheet holds a real description or a real letter.', hi: 'हर लिखे हुए टुकड़े के कुछ हिस्से होते हैं। एक बार में एक पंक्ति आती है; जिस हिस्से में वह जाती है उसे छुओ और वह वहीं लिखी जाती है, जब तक शीट पर सचमुच एक विवरण या सचमुच एक पत्र तैयार न हो जाए।' },
      subjects: 'english 4-8 (describing, letter, diary, article, script)',
      config: "{ mode:'describe'|'frame', kind?, subject, art?, parts:[{id,label,hint}], lines:[{id,text,part,note}] }",
      targets: ['part:<id>'],
      events: ['put:<lineId>', 'wrong', 'all-put'],
      notes: 'Every line is written into the part its config names, so the sheet always shows a line under the heading it belongs to.',
    },
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys(c) {
      const parts = ((c && Array.isArray(c.parts)) ? c.parts : []).filter((p) => p && typeof p.id === 'string').map((p) => p.id);
      const lines = ((c && Array.isArray(c.lines)) ? c.lines : []).filter((l) => l && typeof l.id === 'string').map((l) => l.id);
      return { targets: parts.map((id) => 'part:' + id), events: lines.map((id) => 'put:' + id).concat(['wrong', 'all-put']) };
    },
    demo: {
      mode: 'describe',
      subject: T('a banana', 'एक केला'),
      art: 'banana',
      parts: [
        { id: 'why', label: T('healthy because', 'स्वस्थ क्योंकि'), hint: T('what it does for the body', 'शरीर के लिए क्या करता है') },
        { id: 'taste', label: T('taste', 'स्वाद'), hint: T('sweet, sour, salty', 'मीठा, खट्टा, नमकीन') },
        { id: 'colour', label: T('colour', 'रंग'), hint: T('outside and inside', 'बाहर और अंदर') },
      ],
      lines: [
        { id: 'l1', text: T('it gives energy and is rich in vitamins', 'यह ऊर्जा देता है और विटामिन से भरपूर है'), part: 'why', note: T('A reason it is healthy belongs under healthy because.', 'स्वस्थ होने की वजह "स्वस्थ क्योंकि" के नीचे जाती है।') },
        { id: 'l2', text: T('sweet and creamy', 'मीठा और मलाईदार'), part: 'taste', note: T('How it tastes belongs under taste.', 'कैसा लगता है, यह स्वाद के नीचे जाता है।') },
        { id: 'l3', text: T('yellow outside and white inside', 'बाहर पीला और अंदर सफ़ेद'), part: 'colour', note: T('Colours belong under colour.', 'रंग, रंग के नीचे जाते हैं।') },
      ],
    },
    mount(root, config, api) {
      const t = (x) => api.t(x);
      const m = analyse(config).m;
      const placed = {};             // part id -> [line ids]
      const queue = m.lines.map((l) => l.id);
      const byId = {};
      m.lines.forEach((l) => { byId[l.id] = l; });
      let bad = '';
      let note = '';
      let dead = false;
      let timer = 0;
      const cur = () => (queue.length ? byId[queue[0]] : null);

      root.innerHTML = '<div class="ps-wrap"><svg class="ps-stage" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg></div>';
      const wrapEl = root.querySelector('.ps-wrap');
      const svg = root.querySelector('svg');

      function draw() {
        if (dead) return;
        const W = 370, H = 421;   // fixed design window: the embed's phone stage, never the measured box
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        const trayH = 70, fbH = 26;
        const sheetTop = 6, sheetBot = H - trayH - fbH;
        const artH = m.mode === 'describe' ? Math.min(96, (sheetBot - sheetTop) * 0.28) : 34;
        const rowsTop = sheetTop + artH + 10;
        const n = m.parts.length;
        const slot = (sheetBot - rowsTop - 8) / n;
        const rowH = Math.min(slot, 34);
        const rowGap = (slot - rowH) / 2;
        const card = cur();

        let body = '';
        // the sheet itself, with a shadow and a ruled margin
        body += `<rect x="10" y="${sheetTop + 3}" width="${W - 20}" height="${sheetBot - sheetTop}" rx="4" fill="#D9CBB2"/>`;
        body += `<rect x="8" y="${sheetTop}" width="${W - 20}" height="${sheetBot - sheetTop}" rx="4" fill="#FFFDF7" stroke="#D9CBB2" stroke-width="1"/>`;
        body += `<line x1="26" y1="${sheetTop + 4}" x2="26" y2="${sheetBot - 4}" stroke="#F0A6A6" stroke-width="1.2"/>`;

        // heading: the subject being written about
        if (m.mode === 'describe') {
          // the drawing sits in the right of the heading band, clear of the subject line and its caption
          body += art(m.art, W - 54, sheetTop + 18, Math.min(1.35, artH / 64));
          body += `<text x="34" y="${sheetTop + 22}" font-size="13" font-weight="800" fill="#1C1B1A">${esc(t(m.subject))}</text>`;
          if (m.art !== 'none') body += `<text x="34" y="${sheetTop + 38}" font-size="9" font-weight="700" fill="#8A6A38">${esc(t(T('drawn from what you write', 'जो लिखोगे, वही चित्र')))}</text>`;
        } else {
          const kindWord = { letter: T('A letter', 'एक पत्र'), diary: T('A diary page', 'डायरी का पन्ना'), article: T('An article', 'एक लेख'), notice: T('A notice', 'एक सूचना'), script: T('A script', 'एक स्क्रिप्ट') }[m.kind];
          body += `<text x="34" y="${sheetTop + 20}" font-size="12" font-weight="800" fill="#1C1B1A">${esc(t(kindWord))}</text>`;
          body += `<text x="34" y="${sheetTop + 34}" font-size="10" font-weight="700" fill="#8A6A38">${esc(t(m.subject))}</text>`;
        }

        // one row per part: a plaque with its label, then the lines written under it
        m.parts.forEach((p, i) => {
          const y = rowsTop + i * slot + rowGap;
          const held = placed[p.id] || [];
          const cls = 'ps-tap' + (bad === p.id ? ' ps-bad' : '');
          body += `<g class="${cls}" data-key="part:${p.id}" role="button" tabindex="0" aria-label="${esc(t(p.label))}">`;
          body += `<rect x="30" y="${y}" width="94" height="${Math.min(24, rowH - 4)}" rx="4" fill="${held.length ? '#DCFCE7' : '#EEF2FF'}" stroke="${held.length ? '#16A34A' : '#94A3B8'}" stroke-width="1.1"/>`;
          // the plaque is 94px wide: shrink a long label instead of letting it run into the writing column
          const lab = t(p.label);
          const labFs = lab.length > 16 ? 8.6 : lab.length > 13 ? 9.6 : 11;
          body += `<text x="34" y="${y + 12}" font-size="${labFs}" font-weight="800" fill="${held.length ? '#14532D' : '#334155'}">${esc(lab)}</text>`;
          if (p.hint) { const all = wrap(t(p.hint), 18); let hint = all[0] || '';
            if (all.length > 1) hint = hint.replace(/\s+$/, '') + '…';
            const hFs = hint.length > 16 ? 8.2 : 9.2;
            body += `<text x="34" y="${y + 24}" font-size="${hFs}" font-weight="600" fill="#64748B">${esc(hint)}</text>`; }
          body += `<rect x="128" y="${y}" width="${W - 142}" height="${Math.min(24, rowH - 4)}" rx="3" fill="#FFFFFF" stroke="#E5E0D3" stroke-width="1"/>`;
          body += '</g>';
          // The row is 24px tall and the written line can be longer than one wrapped line, so draw up to two
          // of them at a smaller size instead of dropping the rest of the sentence on the floor.
          const wrapN = Math.max(14, Math.floor((W - 156) / 4.9));
          held.forEach((lid, j) => {
            const lines = wrap(t(byId[lid].text), wrapN).slice(0, 2);
            lines.forEach((ln, k) => {
              const ly = y + 10 + k * 9;
              if (ly > y + rowH - 1) return;
              body += `<text x="132" y="${ly}" font-size="8.8" font-weight="700" fill="#1C1B1A">${esc(ln)}</text>`;
            });
          });
        });

        // the slip in hand
        const ty = H - trayH - fbH + 4;
        body += `<rect x="8" y="${ty}" width="${W - 16}" height="${trayH - 8}" rx="8" fill="#EEF2FF" stroke="#BFDBFE" stroke-width="1.2"/>`;
        if (card) {
          body += `<text x="16" y="${ty + 15}" font-size="8.6" font-weight="800" fill="#1E3A8A">${esc(t(T('THIS LINE', 'यह पंक्ति')))}</text>`;
          wrap(t(card.text), 44).slice(0, 3).forEach((ln, i) => {
            body += `<text x="16" y="${ty + 29 + i * 12}" font-size="10.5" font-weight="700" fill="#1C1B1A">${esc(ln)}</text>`;
          });
          body += `<text x="${W - 16}" y="${ty + trayH - 16}" font-size="9" font-weight="700" text-anchor="end" fill="#1E3A8A">${esc(t(T('tap the part it belongs in', 'जिस हिस्से में यह जाता है उसे छुओ')))}</text>`;
        } else {
          body += `<text x="${W / 2}" y="${ty + trayH / 2 - 2}" font-size="12.5" font-weight="800" text-anchor="middle" fill="#0F766E">${esc(t(T('the sheet is written', 'शीट पूरी लिखी गई')))}</text>`;
        }

        if (note) {
          wrap(note, 56).slice(0, 2).forEach((ln, i) => {
            body += `<text x="${W / 2}" y="${H - 14 + i * 11}" font-size="9.6" font-weight="700" text-anchor="middle" fill="#0F766E">${esc(ln)}</text>`;
          });
        }
        svg.innerHTML = body;
        // decoration must never swallow a tap: a stage-level rect or text painted after a control sits on top of it
        // and elementFromPoint returns the decoration, so a correct answer has no reachable target. The control's own
        // painted children stay hittable; only shapes outside every [data-key] group are made transparent to the pointer.
        svg.querySelectorAll('rect,text,circle,path,ellipse,line,polygon').forEach((el) => {
          if (!el.closest('[data-key]')) el.setAttribute('pointer-events', 'none');
        });
      }

      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const pid = g.getAttribute('data-key').slice('part:'.length);
        const line = cur();
        if (!line) return;
        if (pid === line.part) {
          placed[pid] = (placed[pid] || []).concat([line.id]);
          queue.shift();
          bad = '';
          note = t(line.note);
          api.record(T('Wrote: ', 'लिखा: ') + t(line.text));
          api.emit('put:' + line.id);
          draw();
          if (!queue.length) { api.emit('all-put'); api.celebrate(); }
        } else {
          bad = pid;
          note = t(line.note);
          api.emit('wrong');
          api.nudge('part:' + pid);
          draw();
          clearTimeout(timer);
          timer = setTimeout(() => { if (!dead) { bad = ''; draw(); } }, 500);
        }
      }

      svg.addEventListener('click', tap);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } });
      const ro = new ResizeObserver(() => draw());
      ro.observe(wrapEl);
      draw();

      return {
        destroy() { dead = true; clearTimeout(timer); ro.disconnect(); svg.removeEventListener('click', tap); },
        state() { return { placed: Object.assign({}, placed), left: queue.slice() }; },
      };
    },
  });
})();
