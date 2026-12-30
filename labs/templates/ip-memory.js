// Template: Memory levels. ROM, cache, RAM and secondary storage around a CPU. The child switches the power on (the
// start-up program in ROM loads the operating system into RAM), opens a program (copied from storage to RAM), asks the
// CPU for data (a miss reads RAM and keeps a copy in cache; the next request is a hit), types work, saves it, and
// switches off: RAM and cache are wiped, ROM and storage keep their contents. Config: {}
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const OS = t2('operating system', 'ऑपरेटिंग सिस्टम'), APP = t2('marks program', 'मार्क्स प्रोग्राम'), BOOT = t2('start-up program', 'स्टार्ट-अप प्रोग्राम'), FILE = t2('saved report', 'सेव की गई रिपोर्ट'), WORK = t2('typed report', 'टाइप की गई रिपोर्ट');
  const DATA = { x: t2('Asha’s marks', 'आशा के मार्क्स'), y: t2('Ravi’s marks', 'रवि के मार्क्स') };
  function validate(c) { return c && typeof c === 'object' && !Object.keys(c).length ? [] : ['config must be {}']; }
  function keys() { return { targets: ['power', 'open', 'read:x', 'read:y', 'read:*', 'type', 'save'], events: ['booted', 'off', 'opened', 'miss', 'hit', 'typed', 'saved', 'lost', 'refused'] }; }
  const css = `
.ipmemory > * { flex: 0 0 auto; }
.ipmemory { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.ipmemory button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 6px 12px; font: inherit; font-weight: 700; cursor: pointer; }
.ipmemory button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.ipmemory-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; align-items: center; }
.ipmemory-board { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 12px 10px; color: #1C1B1A; }
.ipmemory-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.ipmemory-note.ok { background: #E4F3EA; color: #1C1B1A; } .ipmemory-note.no { background: #FBE6E3; color: #1C1B1A; }
@media (prefers-reduced-motion: reduce) { .ipmemory * { animation: none !important; transition: none !important; } }
.ipmemory-level { border: 2px solid; border-radius: 14px; padding: 8px 10px; margin-bottom: 8px; min-height: 62px; }
.ipmemory-level h4 { margin: 0 0 4px; font-size: 15px; } .ipmemory-level p { margin: 0; font-size: 14px; }
.ipmemory-chip { display: inline-block; background: #FFFDF9; border: 1.5px solid #1C1B1A; border-radius: 8px; padding: 1px 8px; margin: 2px 4px 2px 0; font-weight: 700; animation: ipmem .3s ease-out; }
.ipmemory-level.cpu { background: #EFE9FB; border-color: #6D28D9; } .ipmemory-level.cache { background: #FBE6E3; border-color: #B42318; } .ipmemory-level.ram { background: #FBF1D3; border-color: #C2410C; } .ipmemory-level.disk { background: #E3EEF9; border-color: #0369A1; } .ipmemory-level.rom { background: #E4F3EA; border-color: #0F766E; }
@keyframes ipmem { from { transform: translateY(8px); opacity: .2; } }`;

  function mount(root, c, api) {
    let on = false, app = false, cache = [], ram = [], disk = false, work = false;
    const chip = (x) => `<span class="ipmemory-chip">${t(x)}</span>`;
    const none = () => `<p>${t(t2('empty', 'ख़ाली'))}</p>`;
    const level = (c2, name, about, items) => `<div class="ipmemory-level ${c2}"><h4>${t(name)}</h4><p>${t(about)}</p><div>${items.length ? items.map(chip).join('') : none()}</div></div>`;
    function view() {
      return `<div class="ipmemory"><div class="ipmemory-row">${btn('power', t(on ? t2('Switch power off', 'बिजली बंद करो') : t2('Switch power on', 'बिजली चालू करो')), `aria-pressed="${on}"`)}${btn('open', t(t2('Open marks program', 'मार्क्स प्रोग्राम खोलो')))}</div>
        <div class="ipmemory-row">${Object.keys(DATA).map((k) => btn('read:' + k, t(t2('CPU reads:', 'CPU पढ़े:')) + ' ' + t(DATA[k]))).join('')}</div>
        <div class="ipmemory-row">${btn('type', t(t2('Type a report', 'रिपोर्ट टाइप करो')))}${btn('save', t(t2('Save it', 'सेव करो')))}</div>
        <div class="ipmemory-board">${level('cache', t2('Cache', 'कैश'), t2('very fast, very small, close to the CPU', 'बहुत तेज़, बहुत छोटी, CPU के पास'), cache.map((k) => DATA[k]))}
        ${level('ram', t2('RAM (main memory)', 'RAM (मेन मेमरी)'), t2('fast, volatile', 'तेज़, वोलाटाइल'), [...ram, ...(work ? [WORK] : [])])}
        ${level('rom', t2('ROM', 'ROM'), t2('small, non-volatile, rarely changed', 'छोटी, नॉन-वोलाटाइल, शायद ही बदलती'), [BOOT])}
        ${level('disk', t2('Secondary storage (hard disk or SSD)', 'सेकेंडरी स्टोरेज (हार्ड डिस्क या SSD)'), t2('large, slower, non-volatile', 'बड़ी, धीमी, नॉन-वोलाटाइल'), [OS, APP, ...(disk ? [FILE] : [])])}</div>
        <p class="ipmemory-note ${cls}" aria-live="polite">${t(note || t2('The power is off. RAM is empty.', 'बिजली बंद है। RAM ख़ाली है।'))}</p></div>`;
    }
    function act(k) {
      if (k === 'power') {
        if (!on) { on = true; ram = [OS]; say(t2('The start-up program in ROM loaded the operating system from storage into RAM.', 'ROM के स्टार्ट-अप प्रोग्राम ने ऑपरेटिंग सिस्टम को स्टोरेज से RAM में लोड कर दिया।'), 'ok'); return ['booted']; }
        const lost = work && !disk; on = false; app = false; ram = []; cache = []; work = false;
        say(lost ? t2('Power off. RAM and cache are wiped, and the unsaved report is gone. ROM and storage still hold theirs.', 'बिजली बंद। RAM और कैश साफ़ हो गईं और बिना सेव की रिपोर्ट चली गई। ROM और स्टोरेज का सामान बचा है।') : t2('Power off. RAM and cache are wiped. ROM and storage still hold their contents.', 'बिजली बंद। RAM और कैश साफ़ हो गईं। ROM और स्टोरेज का सामान बचा है।'), lost ? 'no' : 'ok');
        api.record(lost ? 'power off: unsaved work lost' : 'power off'); return lost ? ['off', 'lost'] : ['off'];
      }
      if (!on) { say(t2('Nothing runs without power. Switch it on first.', 'बिजली के बिना कुछ नहीं चलता। पहले चालू करो।'), 'no'); return ['refused']; }
      if (k === 'open') { if (!app) { app = true; ram.push(APP); } say(t2('The program was copied from storage into RAM. The CPU cannot run it straight from storage.', 'प्रोग्राम स्टोरेज से RAM में कॉपी हुआ। CPU उसे सीधे स्टोरेज से नहीं चला सकता।'), 'ok'); return ['opened']; }
      if (!app) { say(t2('Open the program first, so that it and its data are in RAM.', 'पहले प्रोग्राम खोलो, ताकि वह और उसका डेटा RAM में आए।'), 'no'); return ['refused']; }
      if (k.startsWith('read:')) {
        const d = k.slice(5);
        if (cache.includes(d)) { say(t2('Found in cache. The CPU did not have to go to RAM.', 'कैश में मिल गया। CPU को RAM तक नहीं जाना पड़ा।'), 'ok'); return ['hit']; }
        cache.push(d); say(t2('Not in cache. The CPU read it from RAM and kept a copy in cache.', 'कैश में नहीं था। CPU ने RAM से पढ़ा और एक कॉपी कैश में रख ली।'), ''); return ['miss'];
      }
      if (k === 'type') { work = true; disk = false; say(t2('What you type is only in RAM until you save it.', 'टाइप किया हुआ सेव करने तक सिर्फ़ RAM में है।')); return ['typed']; }
      if (!work) { say(t2('There is nothing new to save. Type a report first.', 'सेव करने को कुछ नया नहीं है। पहले रिपोर्ट टाइप करो।'), 'no'); return ['refused']; }
      disk = true; say(t2('A copy is now on secondary storage. It will stay without power.', 'अब एक कॉपी सेकेंडरी स्टोरेज पर है। बिजली के बिना भी रहेगी।'), 'ok'); return ['saved'];
    }

    const t = (x) => esc(api.t(x));
    let dead = false, note = null, cls = '';
    const btn = (key, html, extra) => `<button type="button" data-key="${esc(key)}" ${extra || ''}>${html}</button>`;
    const say = (x, c) => { note = x; cls = c || ''; };
    const draw = () => { root.innerHTML = view(); };
    const click = (ev) => {
      const b = ev.target.closest('button[data-key]'); if (!b || dead) return;
      const k = b.dataset.key;
      if (!api.allowed(k)) { api.nudge(k); return; }
      const out = act(k) || []; draw(); out.forEach((e) => api.emit(e));
      const f = [...root.querySelectorAll('button')].find((x) => x.dataset.key === k); if (f) f.focus({ preventScroll: true });
    };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'ip-memory', css, validate, keys, mount,
    demo: {},
    meta: {
      id: 'ip-memory', colour: '#C2410C', tier: 'medium', name: t2('Memory levels', 'मेमरी के स्तर'),
      about: t2('Switch a computer on, run a program, watch cache hits and see what survives switching off.', 'कंप्यूटर चालू करो, प्रोग्राम चलाओ, कैश हिट देखो और देखो कि बंद करने पर क्या बचता है।'),
      subjects: 'informatics practices 11, computer science 11',
      config: '{}',
      targets: ['power', 'open', 'read:x', 'read:y', 'read:*', 'type', 'save'],
      events: ['booted', 'off', 'opened', 'miss', 'hit', 'typed', 'saved', 'lost', 'refused'],
      notes: 'A first read is a miss and fills the cache; a repeat is a hit. Power off wipes RAM and cache only.',
    },
  });
})();
