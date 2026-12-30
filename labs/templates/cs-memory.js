// Template: Memory bench. Every number is computed from powers of 2.
//   units: pick a unit (B to YB) and an amount; see it in the next smaller unit, in bytes and as a power of 2.
//   address: change the number of address lines n; n lines can name 2^n byte locations.
//   hierarchy: ask for data and watch cache, RAM and disk; type and save work, then cut the power.
// Config: { mode: 'units' } | { mode: 'address' } | { mode: 'hierarchy' }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const CSS = `
.csmem { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.csmem > * { flex: 0 0 auto; }
.csmem button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 6px 14px; font: inherit; font-weight: 700; cursor: pointer; }
.csmem button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.csmem button:disabled { opacity: .45; }
.csmem-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: center; }
.csmem-box { background: #FFFDF9; color: #1C1B1A; border: 1.5px solid #E7E1D6; border-radius: 16px; padding: 10px; text-align: center; }
.csmem-box h4 { margin: 0 0 6px; font-size: 14px; }
.csmem-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.csmem-note.ok { background: #E4F3EA; color: #1C1B1A; } .csmem-note.no { background: #FBE6E3; color: #1C1B1A; }
.csmem-chip { display: inline-block; min-width: 40px; padding: 6px 8px; border-radius: 10px; background: #E3EEF9; color: #1C1B1A; border: 1.5px solid #0369A1; font-weight: 800; }
.csmem-in { animation: csmem-in .3s ease-out; }
@keyframes csmem-in { from { transform: translateY(-8px); opacity: .2; } }
@media (prefers-reduced-motion: reduce) { .csmem * { animation: none !important; transition: none !important; } }

.csmem-big { font-size: 20px; font-weight: 800; } .csmem-small { font-size: 13px; margin: 2px 0 6px; overflow-wrap: anywhere; }
.csmem-lines { display: flex; flex-wrap: wrap; justify-content: center; gap: 3px; margin: 0 0 6px; }
.csmem-lines i { width: 5px; height: 22px; border-radius: 3px; background: #0369A1; }`;

  const U = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
  const AMT = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512];
  const PRE = [16, 20, 32, 36, 64];
  function validate(c) {
    if (!c || !['units', 'address', 'hierarchy'].includes(c.mode)) return ['mode must be units, address or hierarchy'];
    return Object.keys(c).filter((k) => k !== 'mode').map((k) => 'unknown key: ' + k);
  }
  function keys(c) {
    if (c.mode === 'units') return { targets: [...U.map((u) => 'unit:' + u), 'unit:*', 'amount:up', 'amount:down'], events: [...U.map((u) => 'picked:' + u), 'changed'] };
    if (c.mode === 'address') return { targets: ['lines:up', 'lines:down', ...PRE.map((n) => 'preset:' + n)], events: ['changed', ...PRE.map((n) => 'size:' + n)] };
    return { targets: ['ask:maths', 'ask:notes', 'ask:photo', 'type', 'save', 'power'], events: ['hit', 'miss', 'loaded', 'typed', 'saved', 'off', 'on', 'refused'] };
  }
  // 2 to the power e, written in the largest unit that keeps a whole number.
  const size = (e) => { const p = Math.min(8, Math.floor(e / 10)); return (2n ** BigInt(e - 10 * p)).toString() + ' ' + U[p]; };
  const sup = (e) => `2<sup>${e}</sup>`;
  const big = (e) => (2n ** BigInt(e)).toLocaleString('en-US');
  function view(c, api, t, T, btn) {
    if (c.mode === 'units') {
      const S = { u: 1, i: 0 };
      return {
        act(k) {
          const [a, v] = k.split(':');
          if (a === 'unit') { S.u = U.indexOf(v); return ['picked:' + v]; }
          S.i = Math.max(0, Math.min(AMT.length - 1, S.i + (v === 'up' ? 1 : -1))); return ['changed'];
        },
        html() {
          const n = AMT[S.i], e = S.i + 10 * S.u, u = U[S.u];
          return `<div class="csmem-row">${U.map((x, i) => btn('unit:' + x, x, i === S.u)).join('')}</div>
            <div class="csmem-row">${btn('amount:down', '÷ 2')}<b class="csmem-big">${n} ${u}</b>${btn('amount:up', '× 2')}</div>
            <div class="csmem-box csmem-in">${S.u ? `<p>= ${n} × 1024 ${U[S.u - 1]} = <b>${(n * 1024).toLocaleString('en-US')} ${U[S.u - 1]}</b></p>` : `<p>= <b>${n * 8}</b> ${t('bits (0s and 1s)', 'बिट (0 और 1)')} = <b>${n * 2}</b> ${t('nibbles', 'निबल')}</p>`}<p>= ${sup(e)} ${t('bytes', 'बाइट')}</p><p class="csmem-small">= ${big(e)} ${t('bytes', 'बाइट')}</p></div>
            <p class="csmem-note">${t('1 nibble = 4 bits, 1 byte = 8 bits, and every step up the units is 1024 = 2 to the power 10 times bigger.', '1 निबल = 4 बिट, 1 बाइट = 8 बिट, और इकाई का हर अगला क़दम 1024 = 2 की घात 10 गुना बड़ा है।')}</p>`;
        },
      };
    }
    if (c.mode === 'address') {
      const S = { n: 4 };
      return {
        act(k) {
          const [a, v] = k.split(':');
          if (a === 'preset') S.n = +v; else S.n = Math.max(1, Math.min(64, S.n + (v === 'up' ? 1 : -1)));
          return PRE.includes(S.n) ? ['changed', 'size:' + S.n] : ['changed'];
        },
        html() {
          const n = S.n;
          return `<div class="csmem-row">${btn('lines:down', '−')}<b class="csmem-big">${n} ${t('address lines', 'address लाइनें')}</b>${btn('lines:up', '+')}</div>
            <div class="csmem-row">${PRE.map((p) => btn('preset:' + p, String(p), p === n)).join('')}</div>
            <div class="csmem-box csmem-in"><p class="csmem-lines" aria-hidden="true">${'<i></i>'.repeat(n)}</p><p>${sup(n)} = <b>${big(n)}</b> ${t('byte locations', 'बाइट की जगहें')}</p><p class="csmem-big">= ${size(n)}</p></div>
            <p class="csmem-note">${t('Each new line doubles the number of addresses, if each address names one byte.', 'हर नई लाइन address की गिनती दोगुनी कर देती है, जब हर address एक बाइट का हो।')}</p>`;
        },
      };
    }
    const NAME = { maths: t2('maths file', 'गणित की फ़ाइल'), notes: t2('notes file', 'नोट्स की फ़ाइल'), photo: t2('photo', 'फ़ोटो'), essay: t2('your essay', 'तुम्हारा निबंध') };
    const S = { on: true, cache: [], ram: ['maths'], disk: ['maths', 'notes', 'photo'], msg: null, cls: '' };
    const put = (x) => { S.cache = [x, ...S.cache.filter((y) => y !== x)].slice(0, 2); };
    const say = (en, hi, cls) => { S.msg = t(en, hi); S.cls = cls || ''; };
    return {
      act(k) {
        const [a, v] = k.split(':');
        if (a === 'power') {
          S.on = !S.on;
          if (!S.on) { S.cache = []; S.ram = []; say('Power off. RAM and cache are empty now. ROM and the disk kept everything.', 'बिजली बंद। RAM और cache अब ख़ाली हैं। ROM और डिस्क में सब कुछ बचा है।', 'no'); return ['off']; }
          say('Power on. The boot program in ROM brought the operating system from the disk into RAM.', 'बिजली चालू। ROM के boot प्रोग्राम ने ऑपरेटिंग सिस्टम को डिस्क से RAM में पहुँचाया।', 'ok'); return ['on'];
        }
        if (!S.on) { say('The computer is off. Switch the power on first.', 'कंप्यूटर बंद है। पहले बिजली चालू करो।', 'no'); return ['refused']; }
        if (a === 'type') { if (!S.ram.includes('essay')) S.ram.push('essay'); say('You typed an essay. It is only in RAM so far.', 'तुमने निबंध टाइप किया। अभी वह सिर्फ़ RAM में है।'); return ['typed']; }
        if (a === 'save') { if (!S.ram.includes('essay')) { say('There is no essay in RAM to save.', 'RAM में सेव करने के लिए कोई निबंध नहीं है।', 'no'); return ['refused']; } if (!S.disk.includes('essay')) S.disk.push('essay'); say('Saved: a copy went from RAM to the disk.', 'सेव हो गया: RAM से एक कॉपी डिस्क पर गई।', 'ok'); return ['saved']; }
        if (S.cache.includes(v)) { put(v); say('Cache hit: the CPU found it in the cache, the fastest place.', 'Cache hit: CPU को यह cache में ही मिल गया, जो सबसे तेज़ जगह है।', 'ok'); return ['hit']; }
        if (S.ram.includes(v)) { put(v); say('Cache miss: it was not in the cache, so it came from RAM, and a copy stayed in the cache.', 'Cache miss: cache में नहीं था, इसलिए RAM से आया, और एक कॉपी cache में रह गई।'); return ['miss']; }
        if (S.disk.includes(v)) { S.ram.push(v); put(v); say('The CPU cannot read the disk directly. The data was first copied from the disk into RAM, then used.', 'CPU डिस्क को सीधे नहीं पढ़ सकता। डेटा पहले डिस्क से RAM में आया, फिर इस्तेमाल हुआ।'); return ['loaded']; }
        say('It is nowhere: it was lost when the power went off.', 'यह कहीं नहीं है: बिजली जाते ही खो गया।', 'no'); return ['refused'];
      },
      html() {
        const box = (title, sub, list) => `<div class="csmem-box"><h4>${title}</h4><p class="csmem-small">${sub}</p>${list.map((x) => `<span class="csmem-chip csmem-in">${T(NAME[x] || x)}</span> `).join('') || '—'}</div>`;
        return `${box(t('Cache', 'Cache'), t('very fast, very small', 'बहुत तेज़, बहुत छोटी'), S.cache)}${box('RAM', t('volatile: needs power', 'volatile: बिजली चाहिए'), S.ram)}${box('ROM', t('non-volatile: boot program', 'non-volatile: boot प्रोग्राम'), [t2('boot program', 'boot प्रोग्राम')])}${box(t('Disk (secondary)', 'डिस्क (secondary)'), t('slowest, large, keeps data', 'सबसे धीमी, बड़ी, डेटा बचाती है'), S.disk)}
          <div class="csmem-row">${['maths', 'notes', 'photo'].map((x) => btn('ask:' + x, t('Open', 'खोलो') + ' ' + T(NAME[x]))).join('')}</div>
          <div class="csmem-row">${btn('type', t('Type an essay', 'निबंध टाइप करो'))}${btn('save', t('Save', 'सेव करो'))}${btn('power', S.on ? t('Power off', 'बिजली बंद') : t('Power on', 'बिजली चालू'))}</div>
          <p class="csmem-note ${S.cls}" aria-live="polite">${S.msg || t('Open a file and watch where it comes from.', 'कोई फ़ाइल खोलो और देखो वह कहाँ से आती है।')}</p>`;
      },
    };
  }

  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), T = (x) => esc(api.t(x));
    const btn = (key, html, on, off) => `<button type="button" data-key="${esc(key)}"${on == null ? '' : ` aria-pressed="${!!on}"`}${off ? ' disabled' : ''}>${html}</button>`;
    const V = view(c, api, t, T, btn);
    let dead = false;
    const draw = () => { root.innerHTML = `<div class="csmem">${V.html()}</div>`; };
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
    id: 'cs-memory', css: CSS, validate, keys, mount,
    demo: { mode: 'units' },
    meta: { id: 'cs-memory', colour: '#0369A1', tier: 'medium', name: t2('Memory bench', 'मेमोरी बेंच'), about: t2('Climb the units of memory, count addresses, or follow data through cache, RAM, ROM and disk.', 'मेमोरी की इकाइयाँ चढ़ो, address गिनो, या डेटा को cache, RAM, ROM और डिस्क में देखो।'), subjects: 'computer science and informatics practices 11–12 (memory)', config: "{ mode: 'units' } | { mode: 'address' } | { mode: 'hierarchy' }", targets: ['unit:<id>', 'amount:up', 'amount:down', 'lines:up', 'lines:down', 'preset:<n>', 'ask:<file>', 'type', 'save', 'power'], events: ['picked:<id>', 'changed', 'size:<n>', 'hit', 'miss', 'loaded', 'typed', 'saved', 'off', 'on', 'refused'], notes: 'Units use 1024 = 2^10. The hierarchy is a simple model.' },
  });
})();
