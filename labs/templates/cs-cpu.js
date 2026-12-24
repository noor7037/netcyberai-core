// Template: CPU bench. A toy computer, worked out step by step.
//   run: a four-instruction program in memory; each press does one of fetch, decode, execute, with CU, ALU and registers.
//   bus: eight memory locations; set an address and READ or WRITE, and watch the address, control and data buses.
// It is a model: real instruction sets differ. Config: { mode: 'run', op: 'add'|'subtract', a: 0-99, b: 0-99 } | { mode: 'bus' }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const CSS = `
.cscpu { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.cscpu > * { flex: 0 0 auto; }
.cscpu button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 6px 14px; font: inherit; font-weight: 700; cursor: pointer; }
.cscpu button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.cscpu button:disabled { opacity: .45; }
.cscpu-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: center; }
.cscpu-box { background: #FFFDF9; color: #1C1B1A; border: 1.5px solid #E7E1D6; border-radius: 16px; padding: 10px; text-align: center; }
.cscpu-box h4 { margin: 0 0 6px; font-size: 14px; }
.cscpu-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.cscpu-note.ok { background: #E4F3EA; color: #1C1B1A; } .cscpu-note.no { background: #FBE6E3; color: #1C1B1A; }
.cscpu-chip { display: inline-block; min-width: 40px; padding: 6px 8px; border-radius: 10px; background: #E3EEF9; color: #1C1B1A; border: 1.5px solid #0369A1; font-weight: 800; }
.cscpu-in { animation: cscpu-in .3s ease-out; }
@keyframes cscpu-in { from { transform: translateY(-8px); opacity: .2; } }
@media (prefers-reduced-motion: reduce) { .cscpu * { animation: none !important; transition: none !important; } }

.cscpu-two { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
.cscpu-unit { border: 1.5px solid #E7E1D6; border-radius: 12px; padding: 8px; margin-bottom: 6px; display: flex; flex-direction: column; font-size: 13px; }
.cscpu-unit.on { background: #FBF1D3; border-color: #C2410C; }
.cscpu-cell { display: flex; justify-content: space-between; gap: 8px; border: 1.5px solid #E7E1D6; border-radius: 8px; padding: 4px 8px; margin-bottom: 4px; }
.cscpu-cell i { color: #6D28D9; font-style: normal; font-weight: 800; }
.cscpu-cell.on { background: #E4F3EA; border-color: #0F766E; }
.cscpu-grid { display: grid; grid-template-columns: repeat(2, 1fr); column-gap: 8px; }
.cscpu-bus { display: grid; grid-template-columns: 1fr auto 1fr; gap: 6px; align-items: center; padding: 8px 10px; border-radius: 12px; color: #1C1B1A; border: 2px solid; font-size: 14px; }
.cscpu-bus span { font-weight: 800; font-size: 17px; } .cscpu-bus em { text-align: right; font-style: normal; }
.cscpu-bus.a { background: #E3EEF9; border-color: #0369A1; } .cscpu-bus.c { background: #EFE9FB; border-color: #6D28D9; } .cscpu-bus.d { background: #FBF1D3; border-color: #C2410C; }`;

  const num = (x) => Number.isInteger(x) && x >= 0 && x <= 99;
  function validate(c) {
    if (!c || !['run', 'bus'].includes(c.mode)) return ['mode must be run or bus'];
    const ok = c.mode === 'run' ? ['mode', 'op', 'a', 'b'] : ['mode'], e = Object.keys(c).filter((k) => !ok.includes(k)).map((k) => 'unknown key: ' + k);
    if (c.mode === 'run') {
      if (!['add', 'subtract'].includes(c.op)) e.push('op must be add or subtract');
      if (!num(c.a) || !num(c.b)) e.push('a and b must be whole numbers 0-99');
      else if (c.op === 'subtract' && c.b > c.a) e.push('subtract: b must not be larger than a');
    }
    return e;
  }
  function keys(c) {
    return c.mode === 'run' ? { targets: ['step', 'reset'], events: ['fetched', 'decoded', 'executed', 'done'] }
      : { targets: ['addr:up', 'addr:down', 'data:up', 'data:down', 'op:read', 'op:write', 'send'], events: ['set', 'chose:read', 'chose:write', 'read', 'written'] };
  }
  function view(c, api, t, T, btn) {
    if (c.mode === 'run') {
      const word = c.op === 'add' ? 'ADD' : 'SUB';
      const code = ['LOAD 4', word + ' 5', 'STORE 6', 'STOP'];
      let S;
      const fresh = () => { S = { pc: 0, ir: '—', acc: '—', out: '—', phase: 0, done: false, msg: t('Press Step. The CPU first fetches an instruction from memory.', 'स्टेप दबाओ। CPU सबसे पहले मेमोरी से एक instruction लाता (fetch) है।'), who: '' }; };
      fresh();
      const act = (k) => {
        if (k === 'reset') { fresh(); return []; }
        if (S.done) return null;
        if (S.phase === 0) { S.ir = code[S.pc]; S.phase = 1; S.who = 'cu'; S.msg = t('FETCH: the instruction moved from memory into the CPU.', 'FETCH: instruction मेमोरी से CPU में आ गया।') + ' [' + S.pc + '] ' + S.ir; S.pc += 1; return ['fetched']; }
        const [w, at] = S.ir.split(' ');
        if (S.phase === 1) { S.phase = 2; S.who = 'cu'; S.msg = { LOAD: t('DECODE: the control unit reads this as: copy a number from memory into the register.', 'DECODE: कंट्रोल यूनिट ने समझा: मेमोरी से एक संख्या रजिस्टर में लाओ।'), ADD: t('DECODE: the control unit reads this as: ask the ALU to add.', 'DECODE: कंट्रोल यूनिट ने समझा: ALU से जोड़ करवाओ।'), SUB: t('DECODE: the control unit reads this as: ask the ALU to subtract.', 'DECODE: कंट्रोल यूनिट ने समझा: ALU से घटाव करवाओ।'), STORE: t('DECODE: the control unit reads this as: write the register into memory.', 'DECODE: कंट्रोल यूनिट ने समझा: रजिस्टर की संख्या मेमोरी में लिखो।'), STOP: t('DECODE: this instruction ends the program.', 'DECODE: यह instruction प्रोग्राम ख़त्म करता है।') }[w]; return ['decoded']; }
        S.phase = 0;
        const val = at === '4' ? c.a : c.b;
        if (w === 'LOAD') { S.acc = c.a; S.msg = t('EXECUTE: the number is now in the register.', 'EXECUTE: संख्या अब रजिस्टर में है।') + ' ' + c.a; S.who = ''; }
        else if (w === 'ADD' || w === 'SUB') { const r = w === 'ADD' ? S.acc + val : S.acc - val; S.msg = t('EXECUTE: the ALU worked it out:', 'EXECUTE: ALU ने हिसाब किया:') + ` ${S.acc} ${w === 'ADD' ? '+' : '−'} ${val} = ${r}`; S.acc = r; S.who = 'alu'; }
        else if (w === 'STORE') { S.out = S.acc; S.who = ''; S.msg = t('EXECUTE: the result went back to memory location 6.', 'EXECUTE: नतीजा मेमोरी की जगह 6 में वापस लिखा गया।'); }
        else { S.done = true; S.who = ''; S.msg = t('STOP: the program is over. The result stays in memory location 6:', 'STOP: प्रोग्राम पूरा हुआ। नतीजा मेमोरी की जगह 6 में है:') + ' ' + S.out; return ['executed', 'done']; }
        return ['executed'];
      };
      const html = () => {
        const mem = [...code, c.a, c.b, S.out];
        const unit = (id, name, sub) => `<div class="cscpu-unit ${S.who === id ? 'on' : ''}"><b>${name}</b><span>${sub}</span></div>`;
        return `<div class="cscpu-two"><div class="cscpu-box"><h4>CPU</h4>${unit('cu', t('Control unit (CU)', 'कंट्रोल यूनिट (CU)'), t('directs each step', 'हर स्टेप चलाती है'))}${unit('alu', 'ALU', t('arithmetic and logic', 'गणित और लॉजिक'))}
          <h4>${t('Registers', 'रजिस्टर')}</h4><p>PC <span class="cscpu-chip">${S.pc}</span> IR <span class="cscpu-chip">${esc(S.ir)}</span> ACC <span class="cscpu-chip">${S.acc}</span></p></div>
          <div class="cscpu-box"><h4>${t('Memory', 'मेमोरी')}</h4>${mem.map((m, i) => `<div class="cscpu-cell ${S.phase === 1 && i === S.pc - 1 ? 'on' : ''}"><i>${i}</i><b>${esc(String(m))}</b></div>`).join('')}</div></div>
          <div class="cscpu-row">${btn('step', t('Step', 'स्टेप'), null, S.done)}${btn('reset', t('Start again', 'फिर से शुरू'))}</div>
          <p class="cscpu-note ${S.done ? 'ok' : ''}" aria-live="polite">${S.msg}</p>`;
      };
      return { html, act };
    }
    const mem = [12, 7, 45, 3, 90, 28, 64, 5];
    const S = { addr: 0, data: 33, op: null, got: null, msg: null, dir: '' };
    const act = (k) => {
      const [a, v] = k.split(':');
      if (a === 'addr') { S.addr = (S.addr + (v === 'up' ? 1 : 7)) % 8; S.dir = ''; S.got = null; return ['set']; }
      if (a === 'data') { S.data = Math.max(0, Math.min(99, S.data + (v === 'up' ? 1 : -1))); S.dir = ''; return ['set']; }
      if (a === 'op') { S.op = v; S.dir = ''; S.got = null; return ['chose:' + v]; }
      if (!S.op) { S.msg = t('Choose READ or WRITE first.', 'पहले READ या WRITE चुनो।'); return []; }
      if (S.op === 'read') { S.got = mem[S.addr]; S.dir = 'in'; S.msg = t('READ: memory put this value on the data bus, towards the CPU:', 'READ: मेमोरी ने डेटा बस पर यह मान CPU की तरफ़ भेजा:') + ' ' + S.got; api.record(`READ [${S.addr}] = ${S.got}`); return ['read']; }
      mem[S.addr] = S.data; S.dir = 'out'; S.msg = t('WRITE: the CPU put the value on the data bus, towards memory. It is now stored at address', 'WRITE: CPU ने मान डेटा बस पर मेमोरी की तरफ़ भेजा। अब वह इस address पर रखा है:') + ' ' + S.addr; api.record(`WRITE [${S.addr}] = ${S.data}`); return ['written'];
    };
    const html = () => {
      const bus = (name, body, arrow, cls) => `<div class="cscpu-bus ${cls}"><b>${name}</b><span>${body}</span><em aria-hidden="true">${arrow}</em></div>`;
      return `<div class="cscpu-box"><h4>CPU</h4><p>${t('Register', 'रजिस्टर')} <span class="cscpu-chip">${S.got == null ? '—' : S.got}</span></p></div>
        ${bus(t('Address bus', 'एड्रेस बस'), S.addr.toString(2).padStart(3, '0') + ' (= ' + S.addr + ')', t('CPU → memory', 'CPU → मेमोरी'), 'a')}
        ${bus(t('Control bus', 'कंट्रोल बस'), S.op ? S.op.toUpperCase() : '—', t('CPU → memory', 'CPU → मेमोरी'), 'c')}
        ${bus(t('Data bus', 'डेटा बस'), S.dir === 'in' ? S.got : S.dir === 'out' ? S.data : '—', S.dir === 'in' ? t('memory → CPU', 'मेमोरी → CPU') : S.dir === 'out' ? t('CPU → memory', 'CPU → मेमोरी') : t('both ways', 'दोनों तरफ़'), 'd')}
        <div class="cscpu-box"><h4>${t('Memory', 'मेमोरी')}</h4><div class="cscpu-grid">${mem.map((m, i) => `<div class="cscpu-cell ${i === S.addr ? 'on' : ''}"><i>${i}</i><b>${m}</b></div>`).join('')}</div></div>
        <div class="cscpu-row"><span>${t('Address', 'एड्रेस')}</span>${btn('addr:down', '−')}<b>${S.addr}</b>${btn('addr:up', '+')}<span>${t('Value', 'मान')}</span>${btn('data:down', '−')}<b>${S.data}</b>${btn('data:up', '+')}</div>
        <div class="cscpu-row">${btn('op:read', 'READ', S.op === 'read')}${btn('op:write', 'WRITE', S.op === 'write')}${btn('send', t('Send', 'भेजो'))}</div>
        <p class="cscpu-note" aria-live="polite">${S.msg || t('Set an address, choose READ or WRITE, then press Send.', 'एड्रेस सेट करो, READ या WRITE चुनो, फिर भेजो दबाओ।')}</p>`;
    };
    return { html, act };
  }

  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), T = (x) => esc(api.t(x));
    const btn = (key, html, on, off) => `<button type="button" data-key="${esc(key)}"${on == null ? '' : ` aria-pressed="${!!on}"`}${off ? ' disabled' : ''}>${html}</button>`;
    const V = view(c, api, t, T, btn);
    let dead = false;
    const draw = () => { root.innerHTML = `<div class="cscpu">${V.html()}</div>`; };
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
    id: 'cs-cpu', css: CSS, validate, keys, mount,
    demo: { mode: 'run', op: 'add', a: 25, b: 17 },
    meta: { id: 'cs-cpu', colour: '#6D28D9', tier: 'medium', name: t2('CPU bench', 'CPU बेंच'), about: t2('Step a tiny program through fetch, decode and execute, or read and write memory over the three buses.', 'एक छोटे प्रोग्राम को fetch, decode, execute से चलाओ, या तीन बसों से मेमोरी पढ़ो और लिखो।'), subjects: 'computer science and informatics practices 11–12 (CPU, system bus)', config: "{ mode: 'run', op: 'add'|'subtract', a: 0-99, b: 0-99 } | { mode: 'bus' }", targets: ['step', 'reset', 'addr:up', 'addr:down', 'data:up', 'data:down', 'op:read', 'op:write', 'send'], events: ['fetched', 'decoded', 'executed', 'done', 'set', 'chose:read', 'chose:write', 'read', 'written'], notes: 'A teaching model of a CPU and memory.' },
  });
})();
