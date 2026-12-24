// Template: Operating system desk.
//   memory: open and close apps; the OS gives free RAM blocks to a process and takes them back.
//   cpu: three processes share one CPU, one time slice each in turn (round robin).
// Config: { mode: 'memory' } | { mode: 'cpu' }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const CSS = `
.csos { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.csos > * { flex: 0 0 auto; }
.csos button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 6px 14px; font: inherit; font-weight: 700; cursor: pointer; }
.csos button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.csos button:disabled { opacity: .45; }
.csos-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: center; }
.csos-box { background: #FFFDF9; color: #1C1B1A; border: 1.5px solid #E7E1D6; border-radius: 16px; padding: 10px; text-align: center; }
.csos-box h4 { margin: 0 0 6px; font-size: 14px; }
.csos-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.csos-note.ok { background: #E4F3EA; color: #1C1B1A; } .csos-note.no { background: #FBE6E3; color: #1C1B1A; }
.csos-chip { display: inline-block; min-width: 40px; padding: 6px 8px; border-radius: 10px; background: #E3EEF9; color: #1C1B1A; border: 1.5px solid #0369A1; font-weight: 800; }
.csos-in { animation: csos-in .3s ease-out; }
@keyframes csos-in { from { transform: translateY(-8px); opacity: .2; } }
@media (prefers-reduced-motion: reduce) { .csos * { animation: none !important; transition: none !important; } }

.csos-ram { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.csos-ram div { border: 1.5px solid #E7E1D6; border-radius: 10px; min-height: 48px; display: grid; place-items: center; font-weight: 700; font-size: 13px; }
.csos-row b { min-width: 92px; text-align: left; }`;

  const APPS = { browser: [3, t2('browser', 'ब्राउज़र'), '#E3EEF9'], music: [1, t2('music', 'संगीत'), '#FBF1D3'], editor: [2, t2('editor', 'एडिटर'), '#EFE9FB'], game: [4, t2('game', 'गेम'), '#FBE6E3'] };
  const JOBS = { print: [2, t2('print', 'प्रिंट')], music: [3, t2('music', 'संगीत')], scan: [1, t2('virus scan', 'वायरस स्कैन')] };
  function validate(c) {
    if (!c || !['memory', 'cpu'].includes(c.mode)) return ['mode must be memory or cpu'];
    return Object.keys(c).filter((k) => k !== 'mode').map((k) => 'unknown key: ' + k);
  }
  function keys(c) {
    if (c.mode === 'memory') return { targets: Object.keys(APPS).flatMap((a) => ['open:' + a, 'close:' + a]), events: [...Object.keys(APPS).flatMap((a) => ['opened:' + a, 'closed:' + a]), 'refused'] };
    return { targets: ['slice', 'reset'], events: ['slice', ...Object.keys(JOBS).map((j) => 'finished:' + j), 'all-done'] };
  }
  function view(c, api, t, T, btn) {
    if (c.mode === 'memory') {
      const ram = ['os', 'os', null, null, null, null, null, null]; let msg = null, cls = '';
      const has = (a) => ram.includes(a);
      return {
        act(k) {
          const [a, id] = k.split(':'), [need, name] = APPS[id];
          if (a === 'close') { if (!has(id)) return null; ram.forEach((x, i) => { if (x === id) ram[i] = null; }); msg = t('The OS took the memory back:', 'OS ने मेमोरी वापस ले ली:') + ' ' + T(name); cls = 'ok'; return ['closed:' + id]; }
          if (has(id)) return null;
          const free = ram.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0);
          if (free.length < need) { msg = t('Not enough free blocks. Close something first.', 'free ब्लॉक कम हैं। पहले कुछ बंद करो।') + ` (${need} > ${free.length})`; cls = 'no'; return ['refused']; }
          free.slice(0, need).forEach((i) => { ram[i] = id; }); msg = t('The OS loaded the program and allocated free blocks to it:', 'OS ने प्रोग्राम लोड किया और उसे free ब्लॉक दिए:') + ' ' + T(name); cls = ''; return ['opened:' + id];
        },
        html() {
          return `<div class="csos-box"><h4>RAM (8 ${t('blocks', 'ब्लॉक')})</h4><div class="csos-ram">${ram.map((x) => `<div class="csos-in" style="background:${!x ? '#FFFDF9' : x === 'os' ? '#E4F3EA' : APPS[x][2]}">${!x ? t('free', 'free') : x === 'os' ? 'OS' : T(APPS[x][1])}</div>`).join('')}</div></div>
            ${Object.entries(APPS).map(([id, [need, name]]) => `<div class="csos-row"><b>${T(name)} (${need})</b>${btn('open:' + id, t('Open', 'खोलो'), null, has(id))}${btn('close:' + id, t('Close', 'बंद करो'), null, !has(id))}</div>`).join('')}
            <p class="csos-note ${cls}" aria-live="polite">${msg || t('The OS itself already uses 2 blocks. Open the apps.', 'OS ख़ुद 2 ब्लॉक ले चुका है। अब apps खोलो।')}</p>`;
        },
      };
    }
    let S;
    const fresh = () => { S = { left: { print: 2, music: 3, scan: 1 }, turn: 0, log: [], msg: null }; };
    fresh();
    const ids = Object.keys(JOBS);
    return {
      act(k) {
        if (k === 'reset') { fresh(); return []; }
        if (!ids.some((i) => S.left[i])) return null;
        while (!S.left[ids[S.turn % 3]]) S.turn += 1;
        const id = ids[S.turn % 3]; S.turn += 1; S.left[id] -= 1; S.log.push(id);
        const out = ['slice'];
        S.msg = t('The CPU ran one time slice of:', 'CPU ने एक time slice इस process को दिया:') + ' ' + T(JOBS[id][1]);
        if (!S.left[id]) { out.push('finished:' + id); S.msg += '. ' + t('This process is finished.', 'यह process पूरा हुआ।'); }
        if (!ids.some((i) => S.left[i])) out.push('all-done');
        return out;
      },
      html() {
        const done = !ids.some((i) => S.left[i]);
        return `<div class="csos-box"><h4>${t('Processes waiting for one CPU', 'एक CPU का इंतज़ार करते process')}</h4>${ids.map((i) => `<div class="csos-row"><b>${T(JOBS[i][1])}</b><span>${'▇'.repeat(S.left[i]) || '✓'}</span><small>${t('slices left:', 'बचे slice:')} ${S.left[i]}</small></div>`).join('')}</div>
          <div class="csos-box"><h4>${t('CPU order so far', 'अब तक CPU का क्रम')}</h4><p>${S.log.map((i) => `<span class="csos-chip">${T(JOBS[i][1])}</span>`).join(' ') || '—'}</p></div>
          <div class="csos-row">${btn('slice', t('Give the next slice', 'अगला slice दो'), null, done)}${btn('reset', t('Start again', 'फिर से शुरू'))}</div>
          <p class="csos-note ${done ? 'ok' : ''}" aria-live="polite">${S.msg || t('Each press gives the CPU to the next process in turn.', 'हर बार दबाने पर CPU बारी-बारी से अगले process को मिलता है।')}</p>`;
      },
    };
  }

  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), T = (x) => esc(api.t(x));
    const btn = (key, html, on, off) => `<button type="button" data-key="${esc(key)}"${on == null ? '' : ` aria-pressed="${!!on}"`}${off ? ' disabled' : ''}>${html}</button>`;
    const V = view(c, api, t, T, btn);
    let dead = false;
    const draw = () => { root.innerHTML = `<div class="csos">${V.html()}</div>`; };
    const click = (ev) => {
      const b = ev.target.closest('button[data-key]'); if (!b || dead) return;
      const k = b.dataset.key;
      if (!api.allowed(k)) { api.nudge(k); return; }
      const out = V.act(k); if (!out) return;
      draw(); out.forEach((e) => api.emit(e));
      const f = [...root.querySelectorAll('button')].find((x) => x.dataset.key === k); if (f) f.focus({ preventScroll: true });
    };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'cs-os', css: CSS, validate, keys, mount,
    demo: { mode: 'memory' },
    meta: { id: 'cs-os', colour: '#0F766E', tier: 'medium', name: t2('Operating system desk', 'ऑपरेटिंग सिस्टम डेस्क'), about: t2('Be the operating system: give and take back memory, and share one CPU between processes.', 'ऑपरेटिंग सिस्टम बनो: मेमोरी दो और वापस लो, और एक CPU को कई process में बाँटो।'), subjects: 'computer science and informatics practices 11–12 (operating system functions)', config: "{ mode: 'memory' } | { mode: 'cpu' }", targets: ['open:<app>', 'close:<app>', 'slice', 'reset'], events: ['opened:<app>', 'closed:<app>', 'refused', 'slice', 'finished:<job>', 'all-done'], notes: 'A simple model: real operating systems divide memory into pages and use priorities.' },
  });
})();
