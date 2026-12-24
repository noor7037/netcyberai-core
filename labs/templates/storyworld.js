// Template: Story world. A drawn scene the child changes by tapping on it; a stated rule works out what happens.
// config.art picks the scene. All words come from config.words ({ key: { en, hi } }).
//  'ship'   each hour one job: pump, patch the hole, or tend the sail. Water rises by the leak; pumping takes some out;
//           each patch cuts the leak. Six hours. Targets job:pump|patch|sail, again. Events job:<id>, ship:patched, ship:safe, ship:sunk.
//  'tomb'   nested coffins. Tool 'scan' looks inside without touching; tool 'lift' removes the next layer; lifting the
//           body out of the hardened resin harms it. Targets tool:scan|lift, layer:outer|middle|inner|body, again.
//           Events tomb:scanned, tomb:opened, tomb:harmed.
//  'planet' four living systems; set how much is taken (1-5) from each, then let ten years pass. A system renews 3 parts;
//           taking more shrinks it. Targets use:<system>, run, again. Events planet:run, planet:sustained, planet:shrunk.
//  'fork'   a time line that splits at one event. Targets path:ours|other, sign:<id>. Events path:<id>, both-seen, sign:<id>.
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });
  const ARTS = ['ship', 'tomb', 'planet', 'fork'];
  const JOBS = ['pump', 'patch', 'sail'], LAYERS = ['outer', 'middle', 'inner', 'body'], SYS = ['forest', 'fish', 'grass', 'crop'];
  const isT = (v) => v && typeof v === 'object' && typeof v.en === 'string' && v.en.trim() && typeof v.hi === 'string' && v.hi.trim();
  const NEED = {
    ship: ['pump', 'patch', 'sail', 'start', 'water', 'leak', 'hour', 'safe', 'sunk', 'open', 'pumped', 'patched', 'sailed', 'rule'],
    tomb: ['scan', 'lift', 'outer', 'middle', 'inner', 'body', 'start', 'order', 'scanned', 'lifted', 'harmed', 'harm', 'rule'],
    planet: ['forest', 'fish', 'grass', 'crop', 'take', 'run', 'years', 'good', 'bad', 'start', 'rule'],
    fork: ['ours', 'other', 'event', 'start', 'rule'],
  };
  function validate(c) {
    if (!c || !ARTS.includes(c.art)) return ['art must be one of ' + ARTS.join(', ')];
    const e = NEED[c.art].filter((k) => !c.words || !isT(c.words[k])).map((k) => 'words.' + k + ': { en, hi }');
    if (c.art === 'fork') {
      if (!Array.isArray(c.signs) || c.signs.length < 2 || c.signs.length > 4) e.push('signs: 2 to 4');
      else c.signs.forEach((s, i) => { if (!/^[a-z][a-z0-9-]*$/.test(s.id || '') || !isT(s.label) || !isT(s.ours) || !isT(s.other)) e.push(`signs[${i}]: id, label, ours, other`); });
    }
    return e;
  }
  function keys(c) {
    const targets = ['*', 'again'], events = [];
    const add = (g, ids, ev) => { targets.push(g + ':*', ...ids.map((i) => `${g}:${i}`)); if (ev) events.push(...ids.map((i) => `${g}:${i}`)); };
    if (c.art === 'ship') { add('job', JOBS, true); events.push('ship:patched', 'ship:safe', 'ship:sunk'); }
    if (c.art === 'tomb') { add('tool', ['scan', 'lift'], true); add('layer', LAYERS, false); events.push('tomb:scanned', 'tomb:opened', 'tomb:harmed'); }
    if (c.art === 'planet') { add('use', SYS, true); targets.push('run'); events.push('planet:run', 'planet:sustained', 'planet:shrunk'); }
    if (c.art === 'fork') { add('path', ['ours', 'other'], true); add('sign', (c.signs || []).map((s) => s.id), true); events.push('both-seen'); }
    return { targets, events };
  }
  const css = `
.sw{display:grid;gap:10px;color:var(--ink);font-family:var(--font-body,system-ui,sans-serif);min-width:0;height:100%;max-height:100%;overflow-y:auto;overflow-x:hidden;align-content:start;padding:2px}
.sw>*{flex:0 0 auto}.sw *{box-sizing:border-box}
.sw svg{display:block;width:100%;max-width:420px;height:auto;margin:0 auto}
.sw [data-key]{cursor:pointer}.sw g[data-key]:focus-visible{outline:3px solid #6D28D9}
.sw-row{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.sw button{min-height:44px;padding:8px 14px;border-radius:12px;border:2px solid var(--line);background:var(--surface);color:var(--ink);font:700 .98rem/1.3 var(--font-body,inherit);cursor:pointer}
.sw button[aria-pressed="true"]{border-color:#C2410C;background:#FBF1D3;color:#1C1B1A}
.sw-out{border:2px solid #E7E1D6;border-radius:14px;background:#FFFDF9;color:#1C1B1A;padding:10px 12px;line-height:1.45}
.sw-out.ok{border-color:#0F766E;background:#E4F3EA}.sw-out.no{border-color:#B42318;background:#FBE6E3}.sw-out p{margin:4px 0}
.sw-wave{animation:sw-w 3s ease-in-out infinite}.sw-new{animation:sw-n .7s ease-out}
@keyframes sw-w{50%{transform:translateX(-14px)}}@keyframes sw-n{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.sw-wave,.sw-new{animation:none}}`;

  function mount(root, c, api) {
    const t = (x) => api.t(x);
    const w = (k) => t(c.words[k]);
    let S;
    const reset = () => { S = { hour: 0, water: 30, leak: 14, patches: 0, last: null, tool: 'scan', gone: 0, scanned: {}, harm: 0, use: { forest: 5, fish: 5, grass: 5, crop: 5 }, stock: { forest: 10, fish: 10, grass: 10, crop: 10 }, years: 0, path: 'ours', seen: new Set(['ours']), sign: null }; };
    reset();
    const tx = (x, y, s, size, fill, weight) => `<text x="${x}" y="${y}" font-size="${size || 14}" text-anchor="middle" font-weight="${weight || 700}" fill="${fill || '#1C1B1A'}">${esc(s)}</text>`;
    const hit = (key, label, inner, on) => `<g data-key="${key}" role="button" tabindex="0" aria-label="${esc(label)}" aria-pressed="${!!on}">${inner}</g>`;
    const box = (x, y, bw, bh, fill, stroke, sw) => `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="${sw || 2}"/>`;
    const btn = (key, label, on) => `<button type="button" data-key="${key}" aria-pressed="${!!on}">${esc(label)}</button>`;
    const out = (lines, cls) => `<div class="sw-out ${cls || ''}" aria-live="polite">${lines.filter(Boolean).map((l) => `<p>${esc(l)}</p>`).join('')}</div>`;

    const views = {
      ship() {
        const done = S.water >= 100 || S.hour >= 6, sunk = S.water >= 100, safe = done && !sunk && S.patches >= 2;
        const wy = 196 - Math.min(100, S.water) * 0.7;
        const tile = (id, x, icon) => hit('job:' + id, w(id), box(x, 232, 108, 66, S.last === id ? '#FBF1D3' : '#FFFDF9', S.last === id ? '#C2410C' : '#E7E1D6') + icon + tx(x + 54, 290, w(id), 13), S.last === id);
        return `<svg viewBox="0 0 360 304">${box(2, 2, 356, 222, '#E3EEF9', '#0369A1')}`
          + `<path d="M178 24V112" stroke="#1C1B1A" stroke-width="4"/><path d="M180 30L${180 + (S.last === 'sail' ? 62 : 34)} 100H180z" fill="#FFFDF9" stroke="#C2410C" stroke-width="2"/>`
          + `<path d="M50 112H310L272 200H90z" fill="#FBF1D3" stroke="#1C1B1A" stroke-width="3"/>`
          + `<path d="M${50 + (196 - wy) * 0 + Math.max(0, (wy - 112) * 0.455)} ${Math.max(116, wy)}H${310 - Math.max(0, (wy - 112) * 0.432)}L272 200H90z" fill="#0369A1" opacity="0.55"/>`
          + (S.patches >= 3 ? '' : `<circle cx="284" cy="150" r="${11 - S.patches * 3}" fill="#1C1B1A"/>`)
          + Array.from({ length: S.patches }, (_, i) => `<rect class="${i === S.patches - 1 ? 'sw-new' : ''}" x="${272 + i * 3}" y="${138 + i * 8}" width="24" height="10" rx="2" fill="#E8702A" stroke="#1C1B1A"/>`).join('')
          + `<path class="sw-wave" d="M16 208q15-12 30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0" fill="none" stroke="#0369A1" stroke-width="4"/>`
          + tx(72, 34, `${w('water')} ${Math.min(100, S.water)}%`, 14, S.water > 70 ? '#B42318' : '#1C1B1A') + tx(72, 56, `${w('leak')} +${S.leak}`, 13) + tx(296, 34, `${w('hour')} ${S.hour}/6`, 14)
          + tile('pump', 6, '<path d="M48 262h24M60 262v-18h16" fill="none" stroke="#0F766E" stroke-width="5"/>') + tile('patch', 126, '<rect x="166" y="244" width="28" height="22" rx="3" fill="#E8702A" stroke="#1C1B1A"/>') + tile('sail', 246, '<path d="M298 240v26h-18zM302 246l14 20h-14z" fill="#6D28D9"/>') + '</svg>'
          + out([!S.hour ? w('start') : sunk ? w('sunk') : safe ? w('safe') : done ? w('open') : w(S.last === 'pump' ? 'pumped' : S.last === 'patch' ? 'patched' : 'sailed'), w('rule')], sunk || (done && !safe) ? 'no' : safe ? 'ok' : '')
          + (done ? `<div class="sw-row">${btn('again', t(T('Try again', 'फिर से')))}</div>` : '');
      },
      tomb() {
        const shape = [['outer', 180, 148, 150, 270, '#FBF1D3'], ['middle', 180, 148, 118, 226, '#FBE6E3'], ['inner', 180, 148, 86, 180, '#E8702A'], ['body', 180, 148, 50, 130, '#FFFDF9']];
        const layers = shape.map(([id, cx, cy, bw, bh, fill], i) => {
          if (i < S.gone) return '';
          const open = i === S.gone, seen = S.scanned[id];
          const d = `M${cx - bw / 2} ${cy - bh / 2 + 30}Q${cx} ${cy - bh / 2 - 18} ${cx + bw / 2} ${cy - bh / 2 + 30}L${cx + bw * 0.34} ${cy + bh / 2}H${cx - bw * 0.34}z`;
          return hit('layer:' + id, w(id), `<path d="${d}" fill="${seen ? '#E3EEF9' : fill}" stroke="${open ? '#C2410C' : '#1C1B1A'}" stroke-width="${open ? 4 : 2}"${seen ? ' stroke-dasharray="6 4"' : ''}/>`);
        }).join('');
        const bones = S.scanned.body ? `<g pointer-events="none" stroke="#0369A1" stroke-width="4" fill="none"><circle cx="180" cy="112" r="11"/><path d="M180 124v52M168 138h24M168 150h24M168 162h24M180 176l-10 28M180 176l10 28"/></g>` : '';
        const marks = S.harm ? `<path class="sw-new" d="M168 130l22 18-14 10 20 22" fill="none" stroke="#B42318" stroke-width="5" pointer-events="none"/>` : '';
        const top = S.gone < 4 ? LAYERS[S.gone] : null;
        return `<div class="sw-row">${btn('tool:scan', w('scan'), S.tool === 'scan')}${btn('tool:lift', w('lift'), S.tool === 'lift')}</div>`
          + `<svg viewBox="0 0 360 300">${box(2, 2, 356, 296, '#FFFDF9', '#E7E1D6')}${layers}${bones}${marks}`
          + tx(52, 24, `${w('harm')} ${S.harm}`, 14, S.harm ? '#B42318' : '#0F766E') + (top ? tx(304, 24, w(top), 13) : '') + '</svg>'
          + out([S.harm ? w('harmed') : S.scanned.body ? w('scanned') : S.last === 'order' ? w('order') : S.gone ? w('lifted') : w('start'), w('rule')], S.harm ? 'no' : S.scanned.body ? 'ok' : '')
          + `<div class="sw-row">${btn('again', t(T('Close all', 'सब बंद करो')))}</div>`;
      },
      planet() {
        const pos = { forest: [8, 8], fish: [184, 8], grass: [8, 150], crop: [184, 150] };
        const tree = (x, y) => `<path d="M${x} ${y}v-8" stroke="#1C1B1A" stroke-width="3"/><circle cx="${x}" cy="${y - 15}" r="9" fill="#0F766E"/>`;
        const icon = { forest: tree, fish: (x, y) => `<path d="M${x - 9} ${y - 10}q9-9 18 0q-9 9-18 0l-7-6v12z" fill="#0369A1"/>`, grass: (x, y) => `<path d="M${x - 7} ${y}l2-16 5 12 4-18 4 22" fill="none" stroke="#0F766E" stroke-width="3"/>`, crop: (x, y) => `<path d="M${x} ${y}v-20M${x} ${y - 14}l-7-6M${x} ${y - 14}l7-6M${x} ${y - 7}l-7-6M${x} ${y - 7}l7-6" fill="none" stroke="#C2410C" stroke-width="3"/>` };
        const fill = { forest: '#E4F3EA', fish: '#E3EEF9', grass: '#FBF1D3', crop: '#FBE6E3' };
        const tiles = SYS.map((id) => {
          const [x, y] = pos[id];
          return hit('use:' + id, `${w(id)}: ${w('take')} ${S.use[id]}`, box(x, y, 168, 134, fill[id], S.use[id] > 3 ? '#B42318' : '#0F766E', 3) + tx(x + 84, y + 22, w(id), 14)
            + Array.from({ length: S.stock[id] }, (_, i) => icon[id](x + 22 + (i % 5) * 31, y + 62 + Math.floor(i / 5) * 32)).join('')
            + tx(x + 84, y + 122, `${w('take')} ${S.use[id]}/5`, 13, S.use[id] > 3 ? '#B42318' : '#0F766E'));
        }).join('');
        const bad = SYS.filter((id) => S.stock[id] < 10);
        return `<svg viewBox="0 0 360 292">${tiles}</svg><div class="sw-row">${btn('run', w('run'))}${btn('again', t(T('Start again', 'दोबारा')))}</div>`
          + out([S.years ? `${w('years')}: ${S.years}` : w('start'), S.years ? (bad.length ? `${w('bad')} ${bad.map(w).join(', ')}` : w('good')) : '', w('rule')], S.years ? (bad.length ? 'no' : 'ok') : '');
      },
      fork() {
        const other = S.path === 'other';
        const br = (on, d) => `<path d="${d}" fill="none" stroke="${on ? '#C2410C' : '#E7E1D6'}" stroke-width="${on ? 8 : 5}" stroke-linecap="round"/>`;
        const node = (id, y) => hit('path:' + id, w(id), box(188, y - 24, 164, 48, S.path === id ? '#FBF1D3' : '#FFFDF9', S.path === id ? '#C2410C' : '#E7E1D6') + tx(270, y + 5, w(id), 13), S.path === id);
        const sign = c.signs.map((s, i) => {
          const n = c.signs.length, bw = 344 / n, x = 8 + i * bw;
          return hit('sign:' + s.id, t(s.label), box(x + 3, 150, bw - 6, 92, other ? '#EFE9FB' : '#E4F3EA', S.sign === s.id ? '#C2410C' : '#E7E1D6', 3)
            + `<circle cx="${x + bw / 2}" cy="182" r="18" fill="#FFFDF9" stroke="${other ? '#6D28D9' : '#0F766E'}" stroke-width="3"/>` + tx(x + bw / 2, 188, '?', 18, other ? '#6D28D9' : '#0F766E', 800) + tx(x + bw / 2, 228, t(s.label), 12), S.sign === s.id);
        }).join('');
        const cur = c.signs.find((s) => s.id === S.sign);
        return `<svg viewBox="0 0 360 248">${br(true, 'M12 70H100')}${br(!other, 'M100 70C140 70 140 36 188 36')}${br(other, 'M100 70C140 70 140 108 188 108')}<circle cx="100" cy="70" r="13" fill="#6D28D9"/>${tx(78, 108, w('event'), 12)}${node('ours', 36)}${node('other', 108)}${sign}</svg>`
          + out([cur ? `${t(cur.label)}: ${t(other ? cur.other : cur.ours)}` : w('start'), w('rule')], cur ? 'ok' : '');
      },
    };

    const el = document.createElement('div');
    el.className = 'sw';
    root.appendChild(el);
    function render(focus) {
      const top = el.scrollTop;
      el.innerHTML = views[c.art]();
      el.scrollTop = top;
      if (focus) { const b = el.querySelector(`[data-key="${focus}"]`); if (b && b.focus) b.focus({ preventScroll: true }); }
    }
    function act(key) {
      if (!api.allowed(key)) { api.nudge(key); return; }
      const [g, id] = key.split(':');
      const events = [];
      if (g === 'again') reset();
      if (g === 'job' && S.water < 100 && S.hour < 6) {
        S.hour++; S.last = id;
        if (id === 'patch') { S.patches = Math.min(3, S.patches + 1); S.leak = [14, 8, 4, 2][S.patches]; }
        if (id === 'pump') S.water = Math.max(0, S.water - 18);
        S.water += S.leak + (id === 'sail' ? 0 : 3);
        events.push('job:' + id);
        if (S.patches >= 2) events.push('ship:patched');
        if (S.water >= 100) events.push('ship:sunk'); else if (S.hour === 6 && S.patches >= 2) events.push('ship:safe');
        api.record(`${w(id)}: ${w('water')} ${Math.min(100, S.water)}%`);
      }
      if (g === 'tool') { S.tool = id; events.push('tool:' + id); }
      if (g === 'layer') {
        const i = LAYERS.indexOf(id);
        if (S.tool === 'scan') { LAYERS.slice(i).forEach((x) => { S.scanned[x] = true; }); if (S.scanned.body) events.push('tomb:scanned'); api.record(w('scan')); }
        else if (i !== S.gone) S.last = 'order';
        else if (id === 'body') { S.harm++; events.push('tomb:harmed'); api.record(w('harmed')); }
        else { S.gone++; S.last = 'lift'; events.push('tomb:opened'); api.record(w(id)); }
      }
      if (g === 'use') { S.use[id] = (S.use[id] % 5) + 1; events.push('use:' + id); }
      if (g === 'run') {
        S.years += 10; SYS.forEach((x) => { S.stock[x] = Math.max(0, Math.min(10, S.stock[x] - 2 * Math.max(0, S.use[x] - 3))); });
        const shrunk = SYS.some((x) => S.stock[x] < 10);
        events.push('planet:run', shrunk ? 'planet:shrunk' : 'planet:sustained'); api.record(`${w('years')} ${S.years}`);
      }
      if (g === 'path') { S.path = id; S.sign = null; S.seen.add(id); events.push('path:' + id); if (S.seen.size === 2) events.push('both-seen'); api.record(w(id)); }
      if (g === 'sign') { S.sign = id; events.push('sign:' + id); api.record(t(c.signs.find((s) => s.id === id).label)); }
      render(key);
      events.forEach((e) => api.emit(e));
      if (events.includes('ship:safe') || events.includes('planet:sustained') || events.includes('tomb:scanned')) api.celebrate();
    }
    const onClick = (ev) => { const b = ev.target.closest('[data-key]'); if (b) act(b.getAttribute('data-key')); };
    const onKey = (ev) => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.tagName === 'g') { ev.preventDefault(); act(ev.target.getAttribute('data-key')); } };
    el.addEventListener('click', onClick); el.addEventListener('keydown', onKey);
    render();
    return { destroy() { el.remove(); } };
  }

  const W = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, T(v[0], v[1])]));
  NCA_T.register({
    id: 'storyworld', css, validate, keys, mount,
    demo: { art: 'planet', words: W({ forest: ['Forests', 'जंगल'], fish: ['Fisheries', 'मछलियाँ'], grass: ['Grasslands', 'घास के मैदान'], crop: ['Croplands', 'खेत'], take: ['take', 'लेना'], run: ['Let 10 years pass', '10 साल बीतने दो'], years: ['Years passed', 'बीते साल'], good: ['All four renew as fast as you take.', 'चारों उतनी तेज़ी से भरते हैं जितना तुम लेते हो।'], bad: ['Shrinking:', 'घट रहे:'], start: ['Tap a box to change how much you take.', 'डिब्बा दबाकर बदलो कि कितना लेना है।'], rule: ['Each renews 3 parts. Take more and it shrinks.', 'हर एक 3 हिस्से भरता है। ज़्यादा लो तो घटता है।'] }) },
    meta: {
      id: 'storyworld', colour: '#0369A1', tier: 'medium', name: T('Story world', 'कहानी की दुनिया'),
      about: T('Change a drawn scene (a ship in a storm, nested coffins, living systems, a split time line) and see what the rule makes of it.', 'बने हुए दृश्य (तूफ़ान में जहाज़, परतदार ताबूत, जीवित तंत्र, बँटती समय-रेखा) को बदलो और देखो नियम क्या नतीजा देता है।'),
      subjects: 'english, history, environment 6–12', config: "{ art: 'ship'|'tomb'|'planet'|'fork', words, signs? }. See the head of the file.",
      targets: ['job:*', 'tool:*', 'layer:*', 'use:*', 'run', 'path:*', 'sign:*', 'again', '*'], events: ['job:<id>', 'ship:safe', 'ship:sunk', 'tomb:scanned', 'tomb:opened', 'tomb:harmed', 'planet:sustained', 'planet:shrunk', 'path:<id>', 'sign:<id>'],
      notes: 'Outcomes come from the rule of each art; no right answer is stored in the config.',
    },
  });
})();
