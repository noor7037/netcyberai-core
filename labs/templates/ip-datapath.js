// Template: Data path. A simple computer drawn as its block diagram. The child moves the data through the units in the
// order a stored program really works: input, main memory, control unit, ALU, main memory, output, then (to keep it)
// secondary storage. The ALU does the real sum on the numbers the child chose. Config:
//   { a: 1-99, b: 1-99, op: 'add'|'subtract'|'multiply' }   starting numbers and operation (the child can change them)
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const OPS = { add: ['+', (a, b) => a + b, t2('add', 'जोड़ो')], subtract: ['−', (a, b) => a - b, t2('subtract', 'घटाओ')], multiply: ['×', (a, b) => a * b, t2('multiply', 'गुणा करो')] };
  const NODES = { input: [t2('Input unit', 'इनपुट यूनिट'), t2('keyboard', 'कीबोर्ड')], ram: [t2('Main memory (RAM)', 'मेन मेमरी (RAM)'), t2('data and program', 'डेटा और प्रोग्राम')], cu: [t2('Control Unit (CU)', 'कंट्रोल यूनिट (CU)'), t2('reads the instruction', 'निर्देश पढ़ती है')], alu: [t2('ALU', 'ALU'), t2('calculates', 'गणना करती है')], output: [t2('Output unit', 'आउटपुट यूनिट'), t2('monitor', 'मॉनिटर')], storage: [t2('Secondary storage', 'सेकेंडरी स्टोरेज'), t2('keeps it', 'बचाकर रखता है')] };
  const PATH = ['input', 'ram', 'cu', 'alu', 'ram', 'output', 'storage'];
  const WHY = [
    t2('The numbers start outside the computer. They must first come in through the input unit.', 'संख्याएँ अभी कंप्यूटर के बाहर हैं। पहले इन्हें इनपुट यूनिट से अंदर आना है।'),
    t2('Data from an input device waits in main memory before the CPU uses it.', 'इनपुट से आया डेटा CPU के इस्तेमाल से पहले मेन मेमरी में रखा जाता है।'),
    t2('Before any sum, the control unit must fetch the instruction and understand it.', 'गणना से पहले कंट्रोल यूनिट को निर्देश लाकर समझना होता है।'),
    t2('The instruction is understood. Now the data goes to the unit that calculates.', 'निर्देश समझ लिया गया। अब डेटा गणना करने वाली यूनिट में जाएगा।'),
    t2('The answer is still inside the CPU. It goes back to main memory first.', 'जवाब अभी CPU के अंदर है। पहले वह वापस मेन मेमरी में जाता है।'),
    t2('The answer is in memory. Now a person needs to see it.', 'जवाब मेमरी में है। अब इंसान को उसे देखना है।'),
    t2('RAM forgets when the power goes off. Keep the answer somewhere permanent.', 'बिजली जाते ही RAM भूल जाती है। जवाब को किसी स्थायी जगह पर रखो।')];
  const DONE = [
    t2('The numbers came in through the input unit.', 'संख्याएँ इनपुट यूनिट से अंदर आ गईं।'),
    t2('Numbers and instruction now wait in main memory.', 'संख्याएँ और निर्देश अब मेन मेमरी में हैं।'),
    t2('The control unit fetched and understood the instruction.', 'कंट्रोल यूनिट ने निर्देश लाकर समझ लिया।'),
    t2('The ALU calculated, holding the numbers in registers.', 'ALU ने संख्याओं को रजिस्टर में रखकर गणना की।'),
    t2('The result is written back to main memory.', 'नतीजा वापस मेन मेमरी में लिख दिया गया।'),
    t2('The monitor shows the result.', 'मॉनिटर ने नतीजा दिखा दिया।'),
    t2('Saved. This copy stays even without power.', 'सेव हो गया। यह कॉपी बिजली के बिना भी रहेगी।')];
  function validate(c) {
    if (!c || typeof c !== 'object') return ['config must be an object'];
    const e = [];
    Object.keys(c).forEach((k) => { if (!['a', 'b', 'op'].includes(k)) e.push('unknown key: ' + k); });
    ['a', 'b'].forEach((k) => { if (!Number.isInteger(c[k]) || c[k] < 1 || c[k] > 99) e.push(k + ': a whole number 1-99'); });
    if (!OPS[c.op]) e.push('op must be add, subtract or multiply');
    return e;
  }
  function keys() {
    return { targets: [...Object.keys(NODES).map((n) => 'node:' + n), 'node:*', 'up:a', 'up:b', 'down:a', 'down:b', 'op:add', 'op:subtract', 'op:multiply', 'again'], events: [...Object.keys(NODES).map((n) => 'at:' + n), 'changed', 'wrong', 'done'] };
  }
  const css = `
.ipdatapath > * { flex: 0 0 auto; }
.ipdatapath { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.ipdatapath button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 6px 12px; font: inherit; font-weight: 700; cursor: pointer; }
.ipdatapath button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.ipdatapath-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; align-items: center; }
.ipdatapath-board { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 12px 10px; color: #1C1B1A; }
.ipdatapath-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.ipdatapath-note.ok { background: #E4F3EA; color: #1C1B1A; } .ipdatapath-note.no { background: #FBE6E3; color: #1C1B1A; }
@media (prefers-reduced-motion: reduce) { .ipdatapath * { animation: none !important; transition: none !important; } }
.ipdatapath-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.ipdatapath-grid button { min-height: 76px; display: flex; flex-direction: column; justify-content: center; align-items: center; line-height: 1.25; background: #FFFDF9; color: #1C1B1A; border-width: 2px; }
.ipdatapath-grid small { font-weight: 600; font-size: 13px; }
.ipdatapath-grid button.here { background: #FBF1D3; border-color: #E8702A; animation: ipdp 1.2s ease-in-out infinite alternate; }
.ipdatapath-grid button b.v { font-size: 17px; color: #0F766E; }
@keyframes ipdp { from { box-shadow: 0 0 0 0 #E8702A; } to { box-shadow: 0 0 0 4px #FBE6E3; } }`;

  function mount(root, c, api) {
    let a = c.a, b = c.b, op = c.op, n = 0;
    function view() {
      const [sym, f] = OPS[op], r = f(a, b), here = n ? PATH[n - 1] : null;
      const holds = { input: n >= 1 ? `${a}, ${b}` : '', ram: n >= 5 ? `${a} ${sym} ${b} = ${r}` : n >= 2 ? `${a}, ${b}, “${sym}”` : '', cu: n >= 3 ? `“${sym}”` : '', alu: n >= 4 ? `${a} ${sym} ${b} = ${r}` : '', output: n >= 6 ? String(r) : '', storage: n >= 7 ? String(r) : '' };
      const node = (id) => btn('node:' + id, `<span>${t(NODES[id][0])}</span><small>${t(NODES[id][1])}</small><b class="v">${esc(holds[id])}</b>`, here === id ? 'class="here"' : '');
      const num = (k, v) => `<span class="ipdatapath-row">${btn('down:' + k, '−', `aria-label="${k} −"`)}<b style="font-size:20px">${v}</b>${btn('up:' + k, '+', `aria-label="${k} +"`)}</span>`;
      return `<div class="ipdatapath"><div class="ipdatapath-row">${num('a', a)}<b style="font-size:20px">${sym}</b>${num('b', b)}</div>
        <div class="ipdatapath-row">${Object.keys(OPS).map((k) => btn('op:' + k, t(OPS[k][2]), `aria-pressed="${k === op}"`)).join('')}</div>
        <div class="ipdatapath-board"><div class="ipdatapath-grid">${['input', 'output', 'cu', 'alu', 'ram', 'storage'].map(node).join('')}</div></div>
        <p class="ipdatapath-note ${cls}" aria-live="polite">${t(note || t2('Where do the numbers go first? Tap a unit.', 'संख्याएँ सबसे पहले कहाँ जाएँगी? किसी यूनिट पर टैप करो।'))}</p>
        <div class="ipdatapath-row">${btn('again', t(t2('Start again', 'फिर से')))}</div></div>`;
    }
    function act(k) {
      const [x, v] = k.split(':');
      if (x === 'up' || x === 'down') { const d = x === 'up' ? 1 : -1; if (v === 'a') a = Math.min(99, Math.max(1, a + d)); else b = Math.min(99, Math.max(1, b + d)); n = 0; say(null); return ['changed']; }
      if (x === 'op') { op = v; n = 0; say(null); return ['changed']; }
      if (x === 'again') { n = 0; say(null); return ['changed']; }
      if (n >= PATH.length) return [];
      if (v !== PATH[n]) { say(WHY[n], 'no'); return ['wrong']; }
      say(DONE[n], 'ok'); n++;
      const out = ['at:' + v];
      if (n === PATH.length) { out.push('done'); api.record(`${a} ${OPS[op][0]} ${b} = ${OPS[op][1](a, b)}`); api.celebrate(); }
      return out;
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
    id: 'ip-datapath', css, validate, keys, mount,
    demo: { a: 12, b: 5, op: 'add' },
    meta: {
      id: 'ip-datapath', colour: '#E8702A', tier: 'medium', name: t2('Data path', 'डेटा का रास्ता'),
      about: t2('Move two numbers through the block diagram of a computer and watch the ALU do the sum.', 'दो संख्याओं को कंप्यूटर के ब्लॉक डायग्राम से गुज़ारो और ALU को गणना करते देखो।'),
      subjects: 'informatics practices 11, computer science 11, science (computer basics)',
      config: "{ a: 1-99, b: 1-99, op: 'add'|'subtract'|'multiply' }",
      targets: ['node:input|ram|cu|alu|output|storage', 'node:*', 'up:a', 'up:b', 'down:a', 'down:b', 'op:<op>', 'again'],
      events: ['at:<node>', 'changed', 'wrong', 'done'],
      notes: 'The order is input, RAM, CU, ALU, RAM, output, storage. A wrong unit explains why and does not move.',
    },
  });
})();
