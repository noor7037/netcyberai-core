// Template: Delete and recover. A small disk of 12 blocks. Deleting a file only marks its blocks free; the data stays.
// Recovery works while no block has been overwritten. A new file is written into the first free blocks (this model's
// rule) and destroys what was there. Shredding overwrites a deleted file's blocks so that it cannot come back.
// Config: { files: [ { id, name: {en,hi}, blocks: 1-4 } × 1-3 ] (already saved), extra: { id, name, blocks: 1-6 } }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const N = 12;
  const ok = (f, max) => f && typeof f.id === 'string' && /^[a-z]+$/.test(f.id) && f.name && f.name.en && f.name.hi && Number.isInteger(f.blocks) && f.blocks >= 1 && f.blocks <= max;
  function validate(c) {
    if (!c || !Array.isArray(c.files) || !c.files.length || c.files.length > 3) return ['files: 1 to 3'];
    const e = [];
    c.files.forEach((f, i) => { if (!ok(f, 4)) e.push(`file ${i}: id, name {en,hi}, blocks 1-4`); });
    if (!ok(c.extra, 6)) e.push('extra: id, name {en,hi}, blocks 1-6');
    else if (c.files.some((f) => f.id === c.extra.id)) e.push('extra: its id is already used');
    return e;
  }
  function keys(c) {
    const ids = c.files.map((f) => f.id);
    return { targets: [...ids.flatMap((i) => ['delete:' + i, 'recover:' + i, 'shred:' + i]), 'write', 'again'], events: [...ids.flatMap((i) => ['deleted:' + i, 'recovered:' + i, 'shredded:' + i, 'failed:' + i]), 'written', 'refused'] };
  }
  const css = `
.ipdisk > * { flex: 0 0 auto; }
.ipdisk { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.ipdisk button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 6px 12px; font: inherit; font-weight: 700; cursor: pointer; }
.ipdisk button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.ipdisk-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; align-items: center; }
.ipdisk-board { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 12px 10px; color: #1C1B1A; }
.ipdisk-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.ipdisk-note.ok { background: #E4F3EA; color: #1C1B1A; } .ipdisk-note.no { background: #FBE6E3; color: #1C1B1A; }
@media (prefers-reduced-motion: reduce) { .ipdisk * { animation: none !important; transition: none !important; } }
.ipdisk-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.ipdisk-b { min-height: 58px; border-radius: 10px; border: 2px solid #E7E1D6; display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 13px; font-weight: 700; text-align: center; background: #FFFDF9; }
.ipdisk-b.used { border-color: #0369A1; background: #E3EEF9; } .ipdisk-b.old { border-color: #C2410C; border-style: dashed; background: #FBF1D3; animation: ipdisk .4s ease-out; } .ipdisk-b.zero { border-color: #6D28D9; background: #EFE9FB; }
.ipdisk-b small { font-weight: 600; font-size: 12px; }
@keyframes ipdisk { from { transform: scale(.9); opacity: .3; } }`;

  function mount(root, c, api) {
    const all = [...c.files, c.extra], name = (id) => api.t(all.find((f) => f.id === id).name);
    let disk, state;
    // a block: { owner, live, part } or null (never written); owner 'zero' after shredding
    const reset = () => {
      disk = []; state = {};
      c.files.forEach((f) => { state[f.id] = 'saved'; for (let p = 1; p <= f.blocks; p++) disk.push({ owner: f.id, live: true, part: p }); });
      while (disk.length < N) disk.push(null);
    };
    reset();
    const mine = (id) => disk.filter((b) => b && b.owner === id);
    function view() {
      const cell = (b, i) => {
        if (!b) return `<div class="ipdisk-b"><span>${i + 1}</span><small>${t(t2('free', 'ख़ाली'))}</small></div>`;
        if (b.owner === 'zero') return `<div class="ipdisk-b zero"><span>0000</span><small>${t(t2('free', 'ख़ाली'))}</small></div>`;
        return `<div class="ipdisk-b ${b.live ? 'used' : 'old'}"><span>${esc(name(b.owner))} ${b.part}</span><small>${t(b.live ? t2('in use', 'इस्तेमाल में') : t2('marked free, data still here', 'ख़ाली मार्क, डेटा मौजूद'))}</small></div>`;
      };
      return `<div class="ipdisk"><div class="ipdisk-board"><div class="ipdisk-grid">${disk.map(cell).join('')}</div></div>
        ${c.files.map((f) => `<div class="ipdisk-row"><b>${t(f.name)}</b>${btn('delete:' + f.id, t(t2('Shift+Delete', 'Shift+Delete')), `aria-label="Shift+Delete ${t(f.name)}"`)}${btn('recover:' + f.id, t(t2('Recover', 'वापस लाओ')), `aria-label="${t(t2('Recover', 'वापस लाओ'))} ${t(f.name)}"`)}${btn('shred:' + f.id, t(t2('Shred', 'श्रेड करो')), `aria-label="${t(t2('Shred', 'श्रेड करो'))} ${t(f.name)}"`)}</div>`).join('')}
        <div class="ipdisk-row">${btn('write', t(t2('Save new file:', 'नई फ़ाइल सेव करो:')) + ' ' + t(c.extra.name))}${btn('again', t(t2('Start again', 'फिर से')))}</div>
        <p class="ipdisk-note ${cls}" aria-live="polite">${t(note || t2('Each file sits in blocks on the disk.', 'हर फ़ाइल डिस्क के ब्लॉकों में रखी है।'))}</p></div>`;
    }
    function act(k) {
      if (k === 'again') { reset(); say(null); return []; }
      if (k === 'write') {
        const x = c.extra, free = disk.map((b, i) => (!b || !b.live ? i : -1)).filter((i) => i >= 0);
        if (state[x.id]) { say(t2('That file is already saved.', 'वह फ़ाइल पहले ही सेव है।'), 'no'); return ['refused']; }
        if (free.length < x.blocks) { say(t2('Not enough free blocks.', 'ख़ाली ब्लॉक कम हैं।'), 'no'); return ['refused']; }
        free.slice(0, x.blocks).forEach((i, p) => { disk[i] = { owner: x.id, live: true, part: p + 1 }; });
        state[x.id] = 'saved'; say(t2('The new file went into the first free blocks. Any old data there is gone.', 'नई फ़ाइल पहले ख़ाली ब्लॉकों में गई। वहाँ का पुराना डेटा मिट गया।')); api.record('new file written'); return ['written'];
      }
      const [op, id] = k.split(':'), f = c.files.find((y) => y.id === id);
      if (op === 'delete') {
        if (state[id] !== 'saved') { say(t2('That file is not on the list of saved files now.', 'वह फ़ाइल अब सेव फ़ाइलों में नहीं है।'), 'no'); return ['refused']; }
        state[id] = 'deleted'; mine(id).forEach((b) => { b.live = false; });
        say(t2('Deleted. Only the address entry is marked free. The data is still in the blocks.', 'डिलीट हुई। सिर्फ़ पते की एंट्री ख़ाली मार्क हुई। डेटा अभी ब्लॉकों में है।'), 'ok'); api.record('deleted ' + id); return ['deleted:' + id];
      }
      if (state[id] === 'saved') { say(t2('That file is not deleted. Delete it first.', 'वह फ़ाइल डिलीट नहीं हुई है। पहले डिलीट करो।'), 'no'); return ['refused']; }
      if (op === 'recover') {
        const left = mine(id).length;
        if (left === f.blocks) { state[id] = 'saved'; mine(id).forEach((b) => { b.live = true; }); say(t2('Recovered. No block had been overwritten.', 'फ़ाइल वापस आ गई। कोई ब्लॉक ओवरराइट नहीं हुआ था।'), 'ok'); api.record('recovered ' + id); return ['recovered:' + id]; }
        say(left ? t2('Recovery failed: some blocks now hold other data, so the file is incomplete.', 'रिकवरी नहीं हुई: कुछ ब्लॉकों में अब दूसरा डेटा है, फ़ाइल अधूरी है।') : t2('Recovery failed: every block of this file has been overwritten.', 'रिकवरी नहीं हुई: इस फ़ाइल का हर ब्लॉक ओवरराइट हो चुका है।'), 'no'); api.record('recovery failed ' + id); return ['failed:' + id];
      }
      disk = disk.map((b) => (b && b.owner === id ? { owner: 'zero', live: false, part: 0 } : b));
      state[id] = 'shredded'; say(t2('Shredded. Zeros were written over the old data, so recovery cannot bring it back.', 'श्रेड हो गई। पुराने डेटा पर शून्य लिख दिए गए, अब रिकवरी उसे नहीं ला सकती।'), 'ok'); api.record('shredded ' + id); return ['shredded:' + id];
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
    id: 'ip-disk', css, validate, keys, mount,
    demo: { files: [{ id: 'project', name: { en: 'Project', hi: 'प्रोजेक्ट' }, blocks: 3 }, { id: 'photo', name: { en: 'Photo', hi: 'फ़ोटो' }, blocks: 3 }], extra: { id: 'video', name: { en: 'Video', hi: 'वीडियो' }, blocks: 4 } },
    meta: {
      id: 'ip-disk', colour: '#6D28D9', tier: 'medium', name: t2('Delete and recover', 'डिलीट और रिकवर'),
      about: t2('Delete files on a disk, recover them, overwrite them and shred them, block by block.', 'डिस्क की फ़ाइलें डिलीट करो, वापस लाओ, ओवरराइट करो और श्रेड करो, ब्लॉक-दर-ब्लॉक।'),
      subjects: 'informatics practices 11, computer science 11 (data deletion, recovery, security)',
      config: '{ files: [{ id, name, blocks }] (1-3), extra: { id, name, blocks } }',
      targets: ['delete:<id>', 'recover:<id>', 'shred:<id>', 'write', 'again'],
      events: ['deleted:<id>', 'recovered:<id>', 'shredded:<id>', 'failed:<id>', 'written', 'refused'],
      notes: 'Model rule: a new file fills the first free blocks. Recovery needs every block of the file intact.',
    },
  });
})();
