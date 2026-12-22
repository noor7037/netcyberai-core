// Template: Fork in the road. A child steps into a situation as someone - a score keeper, a farm manager, a camp
// leader - and chooses what to do. Each choice says what it leads to, and the next scene follows from it; the path ends
// with a recap of the decisions taken. The branching graph is checked in code: every "next" is a real scene or 'end',
// every scene is reachable, no scene loops, and every scene offers at least one choice that is not marked wrong.
// Config: { setting, role: {en,hi}, scenes: [{ id, text: {en,hi}, choices: [{ id, text: {en,hi}, next, feedback, good? }] }] }
(function () {
  const { esc } = window.NCA_LIB;
  const T2 = (en, hi) => ({ en, hi });
  // ---------------------------------------------------------------- words
  const W = {
    you: T2('You are', 'आप हैं'),
    step: T2('Decision', 'निर्णय'),
    next: T2('Next', 'आगे'),
    finish: T2('See what happened', 'देखो क्या हुआ'),
    again: T2('Play again', 'फिर से खेलो'),
    listen: T2('Listen', 'सुनो'),
    pick: T2('What will you do? Choose one.', 'आप क्या करेंगे? एक चुनो।'),
    wise: T2('Wise choice', 'समझदारी भरा चुनाव'),
    rethink: T2('Think again', 'फिर सोचो'),
    okay: T2('It depends', 'यह स्थिति पर निर्भर है'),
    story: T2('Your story', 'आपकी कहानी'),
    allwise: T2('Well done! You chose wisely every time.', 'शाबाश! आपने हर बार समझदारी से चुना।'),
    mostwise: T2('A good effort. Look at the choices marked "Think again" and try another path.', 'अच्छा प्रयास। "फिर सोचो" वाले चुनाव देखो और दूसरा रास्ता आज़माओ।'),
    fewwise: T2('Not every choice helped. Play again and try a different path.', 'हर चुनाव मददगार नहीं रहा। फिर से खेलो और दूसरा रास्ता आज़माओ।'),
    neutral: T2('The story is over. Play again to see what other choices lead to.', 'कहानी पूरी हुई। फिर खेलो और देखो दूसरे चुनाव कहाँ ले जाते हैं।'),
    score: T2('wise choices', 'समझदारी भरे चुनाव'),
    of: T2('of', 'में से'),
    the_end: T2('The end', 'कहानी का अंत'),
  };

  // backdrop kinds: [id, keywords, label]
  const KINDS = [
    ['village', /panchayat|village|gram|rural|farm|well/, T2('Village', 'गाँव')],
    ['booth', /booth|poll|elect|vote|voter|ballot/, T2('Polling booth', 'मतदान केंद्र')],
    ['school', /school|class|college|student/, T2('School', 'स्कूल')],
    ['market', /market|shop|bazaar|bazar|store|consumer|mall/, T2('Market', 'बाज़ार')],
    ['court', /court|judge|law|justice|tribunal/, T2('Court', 'न्यायालय')],
    ['hospital', /hospital|clinic|doctor|health|medic/, T2('Hospital', 'अस्पताल')],
    ['online', /online|internet|phone|cyber|web|app|chat|social/, T2('Online', 'ऑनलाइन')],
    ['road', /road|traffic|street|safety|bus|crossing/, T2('Road', 'सड़क')],
    ['office', /office|company|factory|business|manager|bank|firm/, T2('Office', 'कार्यालय')],
    ['home', /home|house|family|kitchen|neighbour|neighbor/, T2('Home', 'घर')],
  ];
  const kindOf = (setting) => {
    const s = String(setting || '').toLowerCase();
    const k = KINDS.find((x) => x[1].test(s));
    return k ? k[0] : 'town';
  };
  const kindLabel = (id) => (KINDS.find((x) => x[0] === id) || [0, 0, T2('Town', 'कस्बा')])[2];

  // names of living politicians and parties are not allowed in scenarios
  const BANNED = /\b(bjp|aap|tmc|bsp|dmk|aiadmk|shiv sena|bharatiya janata|aam aadmi|trinamool|modi|rahul gandhi|kejriwal|mamata|adityanath|amit shah|stalin|yogi)\b/i;
  const ID_RE = /^[a-z0-9][a-z0-9-]*$/;

  // ---------------------------------------------------------------- the story graph (pure)
  function analyse(c) {
    const by = {};
    c.scenes.forEach((s) => { by[s.id] = s; });
    // can a wise ending be reached: some path with no good:false and a last choice with good:true
    const memo = {};
    const wisePath = (id) => {
      if (id in memo) return memo[id];
      memo[id] = false;
      const ok = by[id].choices.some((ch) => ch.good !== false && (ch.next === 'end' ? ch.good === true : by[ch.next] && wisePath(ch.next)));
      memo[id] = ok;
      return ok;
    };
    return { by, wiseEnd: wisePath(c.scenes[0].id) };
  }

  function bi(x) { return x && typeof x === 'object' && typeof x.en === 'string' && typeof x.hi === 'string' && x.en.trim() && x.hi.trim(); }

  function validate(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    Object.keys(c).forEach((k) => { if (!['setting', 'role', 'scenes'].includes(k)) e.push('unknown key: ' + k); });
    if (typeof c.setting !== 'string' || !c.setting.trim()) e.push('setting: a short word such as "village", "polling booth", "market"');
    if (!bi(c.role)) e.push('role: needs {en, hi}');
    else if (c.role.en.length > 60 || c.role.hi.length > 60) e.push('role: at most 60 characters');
    if (!Array.isArray(c.scenes) || c.scenes.length < 2 || c.scenes.length > 8) { e.push('scenes: 2 to 8 scenes'); return e; }
    const ids = new Set();
    const choiceIds = new Set();
    const noBanned = (x, where) => { if (bi(x) && (BANNED.test(x.en) || BANNED.test(x.hi))) e.push(where + ': no living politicians or parties'); };
    c.scenes.forEach((s, i) => {
      const w = 'scene ' + (i + 1);
      if (!s || typeof s !== 'object') { e.push(w + ': must be an object'); return; }
      Object.keys(s).forEach((k) => { if (!['id', 'text', 'image', 'choices'].includes(k)) e.push(w + ': unknown key ' + k); });
      if (typeof s.id !== 'string' || !ID_RE.test(s.id)) e.push(w + ': id must be lower-case letters, digits and "-"');
      else if (ids.has(s.id)) e.push(w + ': duplicate id ' + s.id);
      else ids.add(s.id);
      if (s.id === 'end') e.push(w + ': "end" is reserved');
      if (!bi(s.text)) e.push(w + ': text needs {en, hi}');
      else { if (s.text.en.length > 420 || s.text.hi.length > 520) e.push(w + ': text too long for a child to read (420 characters)'); noBanned(s.text, w); }
      if (s.image != null && (typeof s.image !== 'string' || !/^[A-Za-z0-9._-]+$/.test(s.image))) e.push(w + ': image must be an asset id');
      if (!Array.isArray(s.choices) || s.choices.length < 2 || s.choices.length > 4) { e.push(w + ': 2 to 4 choices'); return; }
      s.choices.forEach((ch, j) => {
        const cw = w + ' choice ' + (j + 1);
        if (!ch || typeof ch !== 'object') { e.push(cw + ': must be an object'); return; }
        Object.keys(ch).forEach((k) => { if (!['id', 'text', 'next', 'feedback', 'good'].includes(k)) e.push(cw + ': unknown key ' + k); });
        if (typeof ch.id !== 'string' || !ID_RE.test(ch.id)) e.push(cw + ': id must be lower-case letters, digits and "-"');
        else if (choiceIds.has(ch.id)) e.push(cw + ': choice id ' + ch.id + ' is used twice (ids must be unique in the whole lab)');
        else choiceIds.add(ch.id);
        if (!bi(ch.text)) e.push(cw + ': text needs {en, hi}');
        else { if (ch.text.en.length > 180) e.push(cw + ': text too long (180 characters)'); noBanned(ch.text, cw); }
        if (!bi(ch.feedback)) e.push(cw + ': feedback needs {en, hi}');
        else { if (ch.feedback.en.length > 360) e.push(cw + ': feedback too long (360 characters)'); noBanned(ch.feedback, cw); }
        if (typeof ch.next !== 'string' || !ch.next) e.push(cw + ': next must be a scene id or "end"');
        if (ch.good != null && typeof ch.good !== 'boolean') e.push(cw + ': good must be true or false');
      });
      if (s.choices.every((ch) => ch && ch.good === false)) e.push(w + ': at least one choice must not be marked wrong');
    });
    if (e.length) return e;
    // graph checks (only when the shape is sound)
    c.scenes.forEach((s, i) => s.choices.forEach((ch, j) => {
      if (ch.next !== 'end' && !ids.has(ch.next)) e.push(`scene ${i + 1} choice ${j + 1}: next "${ch.next}" is not a scene`);
      if (ch.next === s.id) e.push(`scene ${i + 1} choice ${j + 1}: a choice cannot lead back to its own scene`);
    }));
    if (e.length) return e;
    const by = {};
    c.scenes.forEach((s) => { by[s.id] = s; });
    const state = {};
    let cyc = null;
    const dfs = (id, trail) => {
      if (cyc) return;
      if (state[id] === 1) { cyc = trail.concat(id).join(' > '); return; }
      if (state[id] === 2) return;
      state[id] = 1;
      by[id].choices.forEach((ch) => { if (ch.next !== 'end') dfs(ch.next, trail.concat(id)); });
      state[id] = 2;
    };
    dfs(c.scenes[0].id, []);
    if (cyc) e.push('the story loops (' + cyc + '); every path must end');
    c.scenes.forEach((s) => { if (state[s.id] !== 2) e.push('scene "' + s.id + '" can never be reached from the first scene'); });
    if (!e.length && !analyse(c).wiseEnd) e.push('no path of wise choices reaches an ending: mark at least one full path good (the last choice good:true, none good:false)');
    return e;
  }

  function keys(c) {
    const scenes = c && Array.isArray(c.scenes) ? c.scenes.filter((s) => s && s.id && Array.isArray(s.choices)) : [];
    const targets = [];
    const events = [];
    scenes.forEach((s) => s.choices.forEach((ch) => {
      if (!ch || !ch.id) return;
      targets.push('choice:' + s.id + ':' + ch.id);
      events.push('chose:' + ch.id);
    }));
    targets.push('next', 'restart', 'listen');
    // A scene change is a board event: without it a def cannot name the `next` control in a step,
    // because advance() emits nothing and the gate refuses `next` at any step that names a choice
    // in the scene being moved to. Additive: no existing def expects scene:*, so no step can start
    // matching that did not already. (18 Dec 2026)
    events.push('ended');
    scenes.forEach((s) => { if (s && s.id) events.push('scene:' + s.id); });
    let wise = true;
    try { wise = !validate(c).length ? analyse(c).wiseEnd : true; } catch (err) { wise = true; }
    if (wise) events.push('ended:good');
    return { targets, events };
  }

  const CSS = `
.fk { display: block; height: 100%; min-height: 0; }
.fk-svg { display: block; width: 100%; height: 100%; max-height: 100%; min-height: 0; touch-action: manipulation; }
.fk-svg text { font-family: var(--font-body, system-ui); }
.fk-tile { cursor: pointer; }
.fk-tile:focus-visible, .fk-hit:focus-visible { outline: 3px solid #FF7A1A; outline-offset: 3px; border-radius: 10px; }
.fk-pop { animation: fk-pop .45s ease; }
@keyframes fk-pop { 0% { transform: scale(.94); } 60% { transform: scale(1.03); } 100% { transform: scale(1); } }
@media (prefers-reduced-motion: reduce) { .fk-pop { animation: none; } }
`;

  NCA_T.register({
    meta: {"colour": "#E8702A", "tier": "mid", "name": {"en": "Fork in the road", "hi": "रास्ते का मोड़"}, "about": {"en": "Step into a situation as someone and choose what to do. Each choice says where it leads, and the path ends with a recap of the decisions you took.", "hi": "किसी की भूमिका में स्थिति में उतरो और तय करो कि क्या करना है। हर चुनाव बताता है कि वह कहाँ ले जाता है, और अंत में अपने फैसलों का सार मिलता है।"}, "subjects": "any subject 4–8 (decisions, civics, science choices, word problems)", "config": "{ setting, role, scenes: 2–8 of { id, text, choices } }", "targets": ["choice:*", "next", "restart"], "events": ["chose:*", "ended", "ended:good"], "notes": "The graph is validated: reachable, acyclic, every next a real scene or end, every scene has a choice not marked wrong."},
    id: 'fork',
    css: CSS,
    validate,
    keys,
    demo: {
      setting: 'market',
      role: T2('Market helper', 'बाज़ार में मददगार'),
      scenes: [
        { id: 'start', text: T2('A customer buys 3 kg of rice at ₹40 a kg. What do you ask for?', 'एक ग्राहक 40 रुपये किलो के हिसाब से 3 किलो चावल लेता है। आप कितने पैसे माँगेंगे?'), choices: [
          { id: 'ok', text: T2('₹120', '₹120'), next: 'second', feedback: T2('Right: 3 × 40 = 120.', 'सही: 3 × 40 = 120।'), good: true },
          { id: 'bad', text: T2('₹70', '₹70'), next: 'end', feedback: T2('That is 40 + 30, not 3 groups of 40.', 'यह 40 + 30 है, 40 के तीन समूह नहीं।') },
        ] },
        { id: 'second', text: T2('The customer gives ₹200. How much change?', 'ग्राहक ₹200 देता है। कितने पैसे लौटाएँगे?'), choices: [
          { id: 'chg', text: T2('₹80', '₹80'), next: 'end', feedback: T2('200 − 120 = 80.', '200 − 120 = 80।'), good: true },
          { id: 'chg2', text: T2('₹120', '₹120'), next: 'end', feedback: T2('That is the price, not the change.', 'यह कीमत है, बाकी पैसे नहीं।') },
        ] },
      ],
    },

    mount(root, config, api) {
      const t = (x) => api.t(x);
      const T = (en, hi) => t({ en, hi });
      const scenes = config.scenes;
      const byId = Object.fromEntries(scenes.map((s) => [s.id, s]));
      const S = { at: scenes[0].id, chosen: null, path: [], ended: false, good: 0, bad: 0 };
      let H = 430, geo = null, dead = false;
      const timers = [];
      const later = (fn, ms) => { const id = setTimeout(() => { if (!dead) fn(); }, ms); timers.push(id); return id; };
      root.innerHTML = `<div class="fk"><svg class="fk-svg" role="group" aria-label="${esc(t(config.role))}"></svg></div>`;
      const svg = root.querySelector('svg');

      function stageBox() { const st = (root.closest && root.closest('#stage')) || root; return [st.clientWidth || 0, st.clientHeight || 0]; }
      function sceneH() { const [w, h] = stageBox(); if (w > 40 && h > 40) return Math.max(360, Math.min(700, Math.round((370 * h) / w))); return 430; }
      function wrapLines(text, maxW, fs, maxLines) {
        const budget = Math.max(5, Math.floor(maxW / (fs * 0.55)));
        const words = String(text).split(/\s+/), lines = [];
        let cur = '';
        words.forEach((w) => { const nx = cur ? cur + ' ' + w : w; if (nx.length > budget && cur) { lines.push(cur); cur = w; } else cur = nx; });
        if (cur) lines.push(cur);
        if (lines.length > maxLines) { const keep = lines.slice(0, maxLines); keep[maxLines - 1] = keep[maxLines - 1].replace(/.{2}$/, '…'); return keep; }
        return lines;
      }
      const defs = (u) => `<defs>
        <linearGradient id="${u}-wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2D3A6"/><stop offset=".6" stop-color="#D8A468"/><stop offset="1" stop-color="#B8814A"/></linearGradient>
        <linearGradient id="${u}-pp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFDF7"/><stop offset="1" stop-color="#F6EDDC"/></linearGradient>
        <linearGradient id="${u}-br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7DFA0"/><stop offset=".55" stop-color="#D9A441"/><stop offset="1" stop-color="#A9761F"/></linearGradient>
        <filter id="${u}-sh" x="-30%" y="-30%" width="170%" height="180%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#0F172A" flood-opacity=".22"/></filter>
      </defs>`;
      const linesSVG = (lines, x, y0, fs, fill, anchor) => lines.map((ln, k) => `<text x="${x}" y="${y0 + k * (fs + 4)}" font-size="${fs}" font-weight="700" text-anchor="${anchor || 'start'}" fill="${fill}">${esc(ln)}</text>`).join('');

      function draw() {
        if (dead) return;
        H = sceneH();
        const W = 370, plateTop = 4, plateH = 50, keyH = 48;
        const u = 'fk' + (draw.uid || (draw.uid = Math.floor(Math.random() * 1e6)));
        const scene = byId[S.at];
        const cardTop = plateTop + plateH + 10;
        const bodyText = S.chosen ? api.t(S.chosen.feedback) : api.t(scene.text);
        let bodyFs = 14, bodyLines = wrapLines(bodyText, W - 44, 14, 10), cardH = 0;
        for (const fs of [14, 13.5, 13, 12.5, 12, 11.5, 11]) {
          bodyFs = fs;
          bodyLines = wrapLines(bodyText, W - 44, fs, 12);
          cardH = Math.max(74, bodyLines.length * (fs + 5) + 26);
          const roomForChoices = (S.chosen || S.ended) ? 60 : 3 * 60;
          if (cardTop + cardH + 12 + roomForChoices <= H - keyH - 6) break;
        }
        const choices = S.chosen ? [] : dealChoices(scene);
        const listTop = cardTop + cardH + 12;
        const listBot = H - keyH - 10;
        const n = Math.max(1, choices.length);
        const itemH = Math.min(58, (listBot - listTop - (n - 1) * 8) / n);
        const spare = Math.max(0, listBot - listTop - (n * itemH + (n - 1) * 8));
        const gapExtra = Math.min(14, spare / Math.max(1, n));
        let list = '';
        choices.forEach((c, i) => {
          const y = listTop + i * (itemH + 8 + gapExtra);
          const cl = wrapLines(api.t(c.text), W - 78, 13, 2);
          list += `<g class="fk-tile" data-key="choice:${esc(scene.id)}:${esc(c.id)}" role="button" tabindex="0" filter="url(#${u}-sh)">
            <rect x="10" y="${y}" width="${W - 20}" height="${itemH}" rx="9" fill="url(#${u}-wd)" stroke="#8A5A2B" stroke-width="1.8"/>
            <rect x="12" y="${y + 2}" width="${W - 24}" height="${itemH - 5}" rx="7" fill="none" stroke="#FFF6DC" stroke-width="1" opacity=".45"/>
            ${linesSVG(cl, 24, y + itemH / 2 - ((cl.length - 1) * 17) / 2 + 5, 13, '#3B2412')}
            <path d="M${W - 30} ${y + itemH / 2 - 6} L${W - 22} ${y + itemH / 2} L${W - 30} ${y + itemH / 2 + 6}" fill="none" stroke="#5B3A1C" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
          </g>`;
        });
        const edge = S.chosen ? (S.chosen.good === true ? '#0F766E' : S.chosen.good === false ? '#B3261E' : '#7A5A12') : '#7A5A12';
        const head = T('You are ', 'आप हैं ') + api.t(config.role);
        const sub = S.ended ? T('The path you took', 'आपका रास्ता') : S.chosen ? T('What that leads to', 'इसका नतीजा') : T('Decision ' + (S.path.length + 1), 'निर्णय ' + (S.path.length + 1));
        let key = '';
        if (S.chosen || S.ended) {
          const label = S.ended ? T('again', 'फिर से') : S.chosen.next === 'end' ? T('finish', 'ख़त्म') : T('next', 'आगे');
          const dkey = S.ended ? 'restart' : 'next';
          const ky = cardTop + cardH + 18;
          key = `<g class="fk-hit" data-key="${dkey}" role="button" tabindex="0"><rect x="${W - 118}" y="${ky}" width="108" height="36" rx="8" fill="url(#${u}-br)" stroke="#7A5A12" stroke-width="1.6"/><text x="${W - 64}" y="${ky + 23}" font-size="13" font-weight="800" text-anchor="middle" fill="#3A2A05">${esc(label)}</text></g>`;
        }
        let recap = '';
        if (S.ended) {
          const lines = S.path.slice(-3).map((p) => '• ' + api.t(p.text));
          recap = linesSVG(lines.map((l) => (l.length > 44 ? l.slice(0, 43) + '…' : l)), 20, cardTop + 22, 12.5, '#3A2A05');
        }
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.innerHTML = `${defs(u)}
          <rect x="6" y="${plateTop}" width="${W - 12}" height="${plateH}" rx="10" fill="#FFF9EA" stroke="${edge}" stroke-width="1.8"/>
          <text x="${W / 2}" y="${plateTop + 20}" font-size="13.5" font-weight="800" text-anchor="middle" fill="#3A2A05">${esc(head.length > 40 ? head.slice(0, 39) + '…' : head)}</text>
          <text x="${W / 2}" y="${plateTop + 37}" font-size="11" font-weight="700" text-anchor="middle" fill="#6B6152">${esc(sub)}</text>
          <rect x="10" y="${cardTop}" width="${W - 20}" height="${cardH}" rx="10" fill="url(#${u}-pp)" stroke="${edge}" stroke-width="1.8" filter="url(#${u}-sh)"/>
          ${S.ended ? recap : linesSVG(bodyLines, 22, cardTop + 26, bodyFs, '#2A1B08')}
          ${list}${key}`;
      }

      // The defs author the wise choice first. Deal the choices per scene, seeded by the scene id, so the position of a
      // choice carries no information and the order is stable across runs. Guided targets go by choice id.
      function dealChoices(scene) {
        const arr = scene.choices.slice();
        let h = 2166136261;
        const key = scene.id + '|' + arr.map((c) => c.id).join(',');
        for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
        let a = h >>> 0;
        const rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let x = a; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
        for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
        // place the wise choice at a position chosen from a second hash, so it is spread evenly instead of never first
        const gi = arr.findIndex((c) => c.good === true);
        if (gi >= 0) {
          let k = (h ^ 0x9E3779B9) >>> 0;
          k = Math.imul(k ^ (k >>> 16), 2246822507) >>> 0;
          const target = k % arr.length;
          if (target !== gi) { [arr[gi], arr[target]] = [arr[target], arr[gi]]; }
        }
        return arr;
      }
      function choose(cid) {
        const scene = byId[S.at];
        const c = scene.choices.find((x) => x.id === cid);
        if (!c) return;
        S.chosen = c;
        S.path.push(c);
        if (c.good === true) S.good++; else if (c.good === false) S.bad++;
        draw();
        api.record(T('Chose: ', 'चुना: ') + api.t(c.text));
        api.emit('chose:' + c.id);
      }
      function advance() {
        if (!S.chosen) return;
        const nx = S.chosen.next;
        S.chosen = null;
        if (nx === 'end' || !byId[nx]) { S.ended = true; draw(); api.emit('ended'); if (S.bad === 0) api.emit('ended:good'); api.celebrate(); return; }
        S.at = nx; draw();
        api.emit('scene:' + S.at);
      }
      function restart() {
        S.at = scenes[0].id; S.chosen = null; S.path = []; S.ended = false; S.good = 0; S.bad = 0;
        draw();
        api.record(T('Started again', 'फिर से शुरू किया'));
      }
      function tap(key) {
        if (dead) return;
        if (key === 'restart') { restart(); return; }
        if (key === 'next') { if (!api.allowed('next')) { api.nudge(); return; } advance(); return; }
        if (key.startsWith('choice:')) {
          if (!api.allowed(key)) { api.nudge(); return; }
          choose(key.split(':')[2]);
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
