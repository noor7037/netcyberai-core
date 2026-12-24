// Template: Unit ladder. Convert a size between bits, bytes, KB, MB, GB, TB and PB one rung at a time. The child
// chooses the operation; only the right one (×1024 or ×8 going down, ÷ going up) moves the value. Arithmetic is exact
// in JavaScript numbers for the allowed ranges. Config:
//   { tasks: [ { value: number 0.001-4096, from: unit, to: unit } × 1-6 ] }  units: bit, B, KB, MB, GB, TB, PB
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const U = ['bit', 'B', 'KB', 'MB', 'GB', 'TB', 'PB'];
  const factor = (i) => (i === 0 ? 8 : 1024); // between rung i and rung i + 1
  const fmt = (x) => x.toLocaleString('en-IN', { maximumFractionDigits: 6 });
  function validate(c) {
    if (!c || !Array.isArray(c.tasks) || !c.tasks.length || c.tasks.length > 6) return ['tasks: 1 to 6'];
    const e = [];
    c.tasks.forEach((x, i) => {
      if (!x || typeof x.value !== 'number' || !(x.value >= 0.001 && x.value <= 4096)) e.push(`task ${i}: value 0.001-4096`);
      if (!x || !U.includes(x.from) || !U.includes(x.to) || x.from === x.to) e.push(`task ${i}: from and to must be two different units of ${U.join(', ')}`);
    });
    return e;
  }
  function keys(c) {
    return { targets: [...c.tasks.map((_, i) => 'task:' + i), 'task:*', 'by:mul:1024', 'by:mul:1000', 'by:mul:8', 'by:div:1024', 'by:div:8', 'by:*', 'again'], events: [...c.tasks.map((_, i) => 'picked:' + i), ...c.tasks.map((_, i) => 'reached:' + i), 'stepped', 'wrong'] };
  }
  const css = `
.ipunits > * { flex: 0 0 auto; }
.ipunits { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.ipunits button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 6px 12px; font: inherit; font-weight: 700; cursor: pointer; }
.ipunits button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.ipunits-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; align-items: center; }
.ipunits-board { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 12px 10px; color: #1C1B1A; }
.ipunits-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.ipunits-note.ok { background: #E4F3EA; color: #1C1B1A; } .ipunits-note.no { background: #FBE6E3; color: #1C1B1A; }
@media (prefers-reduced-motion: reduce) { .ipunits * { animation: none !important; transition: none !important; } }
.ipunits-rungs { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; }
.ipunits-rung { padding: 6px 10px; border-radius: 10px; border: 2px solid #E7E1D6; font-weight: 800; background: #FFFDF9; }
.ipunits-rung.at { border-color: #E8702A; background: #FBF1D3; } .ipunits-rung.goal { border-color: #0F766E; border-style: dashed; }
.ipunits-val { text-align: center; font-size: 24px; font-weight: 800; margin: 10px 0 0; overflow-wrap: anywhere; }
.ipunits-work { margin: 8px 0 0; padding: 0; list-style: none; text-align: center; font-weight: 600; overflow-wrap: anywhere; }`;

  function mount(root, c, api) {
    let q = 0, at = U.indexOf(c.tasks[0].from), v = c.tasks[0].value, work = [];
    const reset = (i) => { q = i; at = U.indexOf(c.tasks[i].from); v = c.tasks[i].value; work = []; say(null); };
    function view() {
      const x = c.tasks[q], goal = U.indexOf(x.to), done = at === goal;
      const op = (k, label) => btn(k, label);
      return `<div class="ipunits"><div class="ipunits-row">${c.tasks.map((y, i) => btn('task:' + i, `${fmt(y.value)} ${y.from} → ${y.to}`, `aria-pressed="${i === q}"`)).join('')}</div>
        <div class="ipunits-board"><div class="ipunits-rungs">${U.map((u, i) => `<span class="ipunits-rung${i === at ? ' at' : ''}${i === goal ? ' goal' : ''}">${u}</span>`).join('')}</div>
        <p class="ipunits-val">${done && !Number.isInteger(v) ? '≈ ' : ''}${fmt(v)} ${U[at]}</p><ul class="ipunits-work">${work.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>
        <div class="ipunits-row">${op('by:mul:1024', '× 1024')}${op('by:mul:1000', '× 1000')}${op('by:mul:8', '× 8')}${op('by:div:1024', '÷ 1024')}${op('by:div:8', '÷ 8')}</div>
        <p class="ipunits-note ${done ? 'ok' : cls}" aria-live="polite">${t(done ? t2('You reached the unit you wanted. Read the working from the top.', 'मनचाही इकाई आ गई। हिसाब ऊपर से पढ़ो।') : note || t2('One rung at a time. Which operation takes you towards the dashed unit?', 'एक बार में एक सीढ़ी। कौन सा हिसाब तुम्हें डैश वाली इकाई की तरफ़ ले जाएगा?'))}</p>
        <div class="ipunits-row">${btn('again', t(t2('Start again', 'फिर से')))}</div></div>`;
    }
    function act(k) {
      if (k.startsWith('task:')) { reset(+k.slice(5)); return ['picked:' + q]; }
      if (k === 'again') { reset(q); return []; }
      const [, kind, num] = k.split(':'), f = +num, goal = U.indexOf(c.tasks[q].to);
      if (at === goal) return [];
      const down = goal < at, need = factor(down ? at - 1 : at);
      if (f === 1000) { say(t2('Computer memory units here grow by 1024, which is 2 multiplied by itself 10 times, not by 1000.', 'यहाँ मेमरी की इकाइयाँ 1024 से बढ़ती हैं, यानी 2 को 10 बार गुणा करके, 1000 से नहीं।'), 'no'); return ['wrong']; }
      if ((kind === 'mul') !== down) { say(down ? t2('A smaller unit needs a bigger number, so multiply.', 'छोटी इकाई में संख्या बड़ी होती है, इसलिए गुणा करो।') : t2('A bigger unit needs a smaller number, so divide.', 'बड़ी इकाई में संख्या छोटी होती है, इसलिए भाग दो।'), 'no'); return ['wrong']; }
      if (f !== need) { say(need === 8 ? t2('Between bits and bytes the number is 8.', 'बिट और बाइट के बीच संख्या 8 है।') : t2('Between these two units the number is 1024, not 8.', 'इन दो इकाइयों के बीच संख्या 1024 है, 8 नहीं।'), 'no'); return ['wrong']; }
      const nv = down ? v * f : v / f, next = down ? at - 1 : at + 1;
      work.push(`${fmt(v)} ${U[at]} ${down ? '×' : '÷'} ${f} = ${fmt(nv)} ${U[next]}`);
      v = nv; at = next; say(t2('Right. Next rung.', 'सही। अगली सीढ़ी।'), 'ok');
      if (at === goal) { api.record(work[work.length - 1]); api.celebrate(); return ['stepped', 'reached:' + q]; }
      return ['stepped'];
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
    id: 'ip-units', css, validate, keys, mount,
    demo: { tasks: [{ value: 2, from: 'MB', to: 'B' }, { value: 3, from: 'B', to: 'bit' }] },
    meta: {
      id: 'ip-units', colour: '#0369A1', tier: 'medium', name: t2('Unit ladder', 'इकाई की सीढ़ी'),
      about: t2('Convert between bits, bytes, KB, MB, GB and TB one rung at a time.', 'बिट, बाइट, KB, MB, GB और TB के बीच एक-एक सीढ़ी करके बदलो।'),
      subjects: 'informatics practices 11, computer science 11',
      config: '{ tasks: [{ value, from, to }] } units bit, B, KB, MB, GB, TB, PB',
      targets: ['task:<i>', 'by:*', 'by:mul:<n>', 'by:div:<n>', 'again'],
      events: ['picked:<i>', 'stepped', 'reached:<i>', 'wrong'],
      notes: 'Only the right operation moves the value; ×1000 explains why it is wrong.',
    },
  });
})();
