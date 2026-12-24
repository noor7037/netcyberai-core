// Template: Compiler or interpreter. A five-line program in a made-up language with one spelling mistake. The compiler
// checks and translates the whole program before anything runs; the interpreter translates and runs one line at a time.
// A model of the textbook idea: some real languages (Python among them) report syntax errors before running any line.
// Config: {}
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const CSS = `
.cstr { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.cstr > * { flex: 0 0 auto; }
.cstr button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 6px 14px; font: inherit; font-weight: 700; cursor: pointer; }
.cstr button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.cstr button:disabled { opacity: .45; }
.cstr-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: center; }
.cstr-box { background: #FFFDF9; color: #1C1B1A; border: 1.5px solid #E7E1D6; border-radius: 16px; padding: 10px; text-align: center; }
.cstr-box h4 { margin: 0 0 6px; font-size: 14px; }
.cstr-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.cstr-note.ok { background: #E4F3EA; color: #1C1B1A; } .cstr-note.no { background: #FBE6E3; color: #1C1B1A; }
.cstr-chip { display: inline-block; min-width: 40px; padding: 6px 8px; border-radius: 10px; background: #E3EEF9; color: #1C1B1A; border: 1.5px solid #0369A1; font-weight: 800; }
.cstr-in { animation: cstr-in .3s ease-out; }
@keyframes cstr-in { from { transform: translateY(-8px); opacity: .2; } }
@media (prefers-reduced-motion: reduce) { .cstr * { animation: none !important; transition: none !important; } }

.cstr-code { display: flex; gap: 10px; text-align: left; border-radius: 8px; padding: 4px 8px; }
.cstr-code i { font-style: normal; color: #6D28D9; font-weight: 800; } .cstr-code.ran { background: #E4F3EA; }
.cstr-out { font-family: monospace; font-size: 18px; min-height: 66px; margin: 4px 0; }`;

  const GOOD = ['SET price 40', 'SET qty 3', 'SHOW price', 'SHOW price x qty', 'SHOW qty'];
  const BAD = 'SHWO price x qty';
  const OUT = [null, null, '40', '120', '3'];
  function validate(c) { return c && typeof c === 'object' && !Object.keys(c).length ? [] : ['config must be {}']; }
  function keys() { return { targets: ['tool:compiler', 'tool:interpreter', 'run', 'fix', 'reset'], events: ['picked:compiler', 'picked:interpreter', 'ran:compiler', 'ran:interpreter', 'fixed'] }; }
  function view(c, api, t, T, btn) {
    let S;
    const fresh = () => { S = { tool: null, fixed: false, out: [], done: 0, object: false, count: 0, msg: null, cls: '' }; };
    fresh();
    const say = (s, cls) => { S.msg = s; S.cls = cls || ''; };
    return {
      act(k) {
        const [a, v] = k.split(':');
        if (a === 'reset') { fresh(); return []; }
        if (a === 'tool') { S.tool = v; S.out = []; S.done = 0; S.object = false; S.count = 0; say(null); return ['picked:' + v]; }
        if (a === 'fix') { S.fixed = true; S.out = []; S.done = 0; S.object = false; say(t('Line 4 is corrected. The source code changed, so run it again.', 'लाइन 4 ठीक हो गई। source code बदल गया, इसलिए दोबारा चलाओ।')); return ['fixed']; }
        if (!S.tool) { say(t('Choose a translator first.', 'पहले एक translator चुनो।'), 'no'); return []; }
        S.out = []; S.done = 0;
        if (S.tool === 'compiler') {
          if (!S.object) {
            S.count += GOOD.length;
            if (!S.fixed) { say(t('The compiler checked the whole program and found an error on line 4. No object code was made, so nothing ran.', 'compiler ने पूरा प्रोग्राम जाँचा और लाइन 4 पर error पाया। object code नहीं बना, इसलिए कुछ नहीं चला।'), 'no'); return ['ran:compiler']; }
            S.object = true; say(t('The whole program was translated into object code, and the object code ran.', 'पूरा प्रोग्राम object code में बदला, और object code चला।'), 'ok');
          } else say(t('The object code ran again. No translation was needed this time.', 'object code फिर चला। इस बार translation की ज़रूरत नहीं पड़ी।'), 'ok');
          S.out = OUT.filter(Boolean); S.done = GOOD.length;
        } else {
          for (let i = 0; i < GOOD.length; i++) {
            S.count += 1;
            if (i === 3 && !S.fixed) { say(t('The interpreter ran lines 1 to 3, then stopped at the error on line 4. Line 5 never ran.', 'interpreter ने लाइन 1 से 3 चलाईं, फिर लाइन 4 के error पर रुक गया। लाइन 5 चली ही नहीं।'), 'no'); return ['ran:interpreter']; }
            if (OUT[i]) S.out.push(OUT[i]); S.done = i + 1;
          }
          say(t('All lines ran. The interpreter translated every line again this time, one by one.', 'सारी लाइनें चलीं। interpreter ने इस बार भी हर लाइन को एक-एक करके translate किया।'), 'ok');
        }
        return ['ran:' + S.tool];
      },
      html() {
        return `<div class="cstr-row">${btn('tool:compiler', t('Compiler', 'Compiler'), S.tool === 'compiler')}${btn('tool:interpreter', t('Interpreter', 'Interpreter'), S.tool === 'interpreter')}</div>
          <div class="cstr-box"><h4>${t('Source code (practice language)', 'Source code (अभ्यास की भाषा)')}</h4>${GOOD.map((l, i) => { const x = i === 3 && !S.fixed ? BAD : l; return `<div class="cstr-code ${i < S.done ? 'ran' : ''}"><i>${i + 1}</i><code>${esc(x)}</code></div>`; }).join('')}</div>
          <div class="cstr-row">${btn('run', t('Run', 'चलाओ'))}${btn('fix', t('Fix line 4', 'लाइन 4 ठीक करो'), null, S.fixed)}${btn('reset', t('Start again', 'फिर से शुरू'))}</div>
          <div class="cstr-box"><h4>${t('Output', 'Output')}</h4><p class="cstr-out">${S.out.map(esc).join('<br>') || '—'}</p><p>${t('Object code:', 'Object code:')} <b>${S.object ? t('saved', 'बना हुआ है') : t('none', 'नहीं है')}</b> · ${t('line translations so far:', 'अब तक translate हुई लाइनें:')} <b>${S.count}</b></p></div>
          <p class="cstr-note ${S.cls}" aria-live="polite">${S.msg || t('Pick a translator and press Run.', 'एक translator चुनो और चलाओ दबाओ।')}</p>`;
      },
    };
  }

  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), T = (x) => esc(api.t(x));
    const btn = (key, html, on, off) => `<button type="button" data-key="${esc(key)}"${on == null ? '' : ` aria-pressed="${!!on}"`}${off ? ' disabled' : ''}>${html}</button>`;
    const V = view(c, api, t, T, btn);
    let dead = false;
    const draw = () => { root.innerHTML = `<div class="cstr">${V.html()}</div>`; };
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
    id: 'cs-translate', css: CSS, validate, keys, mount,
    demo: {},
    meta: { id: 'cs-translate', colour: '#C2410C', tier: 'medium', name: t2('Compiler or interpreter', 'Compiler या interpreter'), about: t2('Run a program with a mistake through each translator and compare what happens.', 'गलती वाले प्रोग्राम को दोनों translator से चलाकर फ़र्क़ देखो।'), subjects: 'computer science and informatics practices 11–12 (language translators)', config: '{}', targets: ['tool:compiler', 'tool:interpreter', 'run', 'fix', 'reset'], events: ['picked:compiler', 'picked:interpreter', 'ran:compiler', 'ran:interpreter', 'fixed'], notes: 'A made-up practice language, not Python.' },
  });
})();
