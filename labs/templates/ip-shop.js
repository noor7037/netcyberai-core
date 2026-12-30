// Template: Shop counter. Scanning captures an item into the open bill (held in main memory), saving stores the bill
// in the shop's records, a power cut loses an unsaved bill, and asking a question retrieves from the saved records only.
// Config: { items: [ { id, name: {en,hi}, price: whole rupees } × 2-4 ] }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const isText = (x) => x && x.en && x.hi;
  const isId = (x) => typeof x === 'string' && /^[a-z]+$/.test(x);
  function validate(c) {
    if (!c || !Array.isArray(c.items) || c.items.length < 2 || c.items.length > 4) return ['items: 2 to 4'];
    const e = [];
    c.items.forEach((x, i) => { if (!x || !isId(x.id) || !isText(x.name) || !Number.isInteger(x.price) || x.price < 1) e.push(`item ${i}: id, name {en,hi}, price`); });
    if (new Set(c.items.map((x) => x && x.id)).size !== c.items.length) e.push('items: ids must differ');
    return e;
  }
  function keys(c) {
    const ids = c.items.map((x) => x.id);
    return { targets: [...ids.flatMap((i) => ['scan:' + i, 'ask:' + i]), 'scan:*', 'ask:*', 'save', 'off', 'again'], events: [...ids.flatMap((i) => ['scanned:' + i, 'answered:' + i]), 'saved', 'lost', 'nothing'] };
  }
  const css = `
.ipshop > * { flex: 0 0 auto; }
.ipshop { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.ipshop button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 6px 12px; font: inherit; font-weight: 700; cursor: pointer; }
.ipshop button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.ipshop-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; align-items: center; }
.ipshop-board { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 12px 10px; color: #1C1B1A; overflow-wrap: anywhere; }
.ipshop-board p { margin: 4px 0; }
.ipshop-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.ipshop-note.ok { background: #E4F3EA; color: #1C1B1A; } .ipshop-note.no { background: #FBE6E3; color: #1C1B1A; }
.ipshop-bar { height: 14px; border-radius: 8px; transition: width .4s; min-width: 3px; }
@media (prefers-reduced-motion: reduce) { .ipshop * { animation: none !important; transition: none !important; } }`;

  function mount(root, c, api) {
    const t = (x) => esc(api.t(x));
    let dead = false, note = null, cls = '';
    const btn = (key, html, extra) => `<button type="button" data-key="${esc(key)}" ${extra || ''}>${html}</button>`;
    const say = (x, k) => { note = x; cls = k || ''; };
    const noteBox = (first) => `<p class="ipshop-note ${cls}" aria-live="polite">${t(note || first)}</p>`;
    let bill = [], saved = [], answer = null;
    const item = (id) => c.items.find((x) => x.id === id);
    const count = (list, id) => list.filter((x) => x === id).length;
    const lines = (list) => c.items.filter((x) => count(list, x.id)).map((x) => `<p>${t(x.name)} × ${count(list, x.id)} = ₹${x.price * count(list, x.id)}</p>`).join('') || `<p>${t(t2('empty', 'ख़ाली'))}</p>`;
    function view() {
      const total = bill.reduce((s, id) => s + item(id).price, 0);
      return `<div class="ipshop"><div class="ipshop-board"><p><b>${t(t2('Open bill (in RAM)', 'खुला बिल (RAM में)'))}</b></p>${lines(bill)}<p><b>${t(t2('Total', 'जोड़'))}: ₹${total}</b></p></div>
        <div class="ipshop-row">${c.items.map((x) => btn('scan:' + x.id, `${t(t2('Scan', 'स्कैन'))} ${t(x.name)}`)).join('')}</div>
        <div class="ipshop-row">${btn('save', t(t2('Save the sale', 'बिक्री सेव करो')))}${btn('off', t(t2('Power cut', 'बिजली गई')))}</div>
        <div class="ipshop-board"><p><b>${t(t2('Saved records (in storage)', 'सेव रिकॉर्ड (स्टोरेज में)'))}</b></p>${lines(saved)}${answer ? `<p><b>${t(answer)}</b></p>` : ''}</div>
        <div class="ipshop-row">${c.items.map((x) => btn('ask:' + x.id, `${t(t2('How many sold?', 'कितने बिके?'))} ${t(x.name)}`)).join('')}${btn('again', t(t2('Start again', 'फिर से')))}</div>
        ${noteBox(t2('Capture first. Then decide when to save and what to ask.', 'पहले डेटा पकड़ो। फिर तय करो कब सेव करना है और क्या पूछना है।'))}</div>`;
    }
    function act(k) {
      if (k === 'again') { bill = []; saved = []; answer = null; say(null); return []; }
      if (k === 'save') {
        if (!bill.length) { say(t2('There is nothing on the bill to save.', 'बिल में सेव करने को कुछ नहीं है।'), 'no'); return ['nothing']; }
        saved = saved.concat(bill); bill = []; answer = null; say(t2('Stored. The bill is now in the records and survives a power cut.', 'सेव हो गया। बिल अब रिकॉर्ड में है और बिजली जाने पर भी बचेगा।'), 'ok'); api.record('sale saved'); return ['saved'];
      }
      if (k === 'off') { const had = bill.length; bill = []; answer = null; say(had ? t2('Power cut: the unsaved bill in RAM is gone. The saved records are still there.', 'बिजली गई: RAM में बिना सेव किया बिल मिट गया। सेव रिकॉर्ड बचे हैं।') : t2('Power cut: nothing unsaved was lost.', 'बिजली गई: बिना सेव किया कुछ नहीं था।'), had ? 'no' : ''); return [had ? 'lost' : 'nothing']; }
      const [op, id] = k.split(':'), x = item(id);
      if (op === 'scan') { bill.push(id); answer = null; say(t2(`Captured: ${x.name.en} is now digital data on the bill.`, `पकड़ा गया: ${x.name.hi} अब बिल पर डिजिटल डेटा है।`)); api.record('scanned ' + id); return ['scanned:' + id]; }
      const n = count(saved, id);
      answer = t2(`${x.name.en} sold, from the records: ${n}`, `${x.name.hi}, रिकॉर्ड के हिसाब से बिके: ${n}`);
      say(count(bill, id) ? t2('Retrieval reads only saved records. The open bill is not counted yet.', 'रिट्रीवल सिर्फ़ सेव रिकॉर्ड पढ़ता है। खुला बिल अभी नहीं गिना गया।') : t2('Retrieved from storage and counted.', 'स्टोरेज से निकालकर गिना गया।'), count(bill, id) ? 'no' : 'ok'); api.record('asked ' + id + ' ' + n); return ['answered:' + id];
    }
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
    id: 'ip-shop', css, validate, keys, mount,
    demo: { items: [{ id: 'biscuit', name: { en: 'Biscuits', hi: 'बिस्कुट' }, price: 20 }, { id: 'soap', name: { en: 'Soap', hi: 'साबुन' }, price: 35 }] },
    meta: {
      id: 'ip-shop', colour: '#0369A1', tier: 'medium', name: t2('Capture, store, retrieve', 'कैप्चर, स्टोर, रिट्रीव'),
      about: t2('Scan items, save the sale, cut the power and ask the records a question.', 'सामान स्कैन करो, बिक्री सेव करो, बिजली काटो और रिकॉर्ड से सवाल पूछो।'),
      subjects: 'informatics practices 11, computer science 11 (data capture, storage, retrieval)',
      config: '{ items: [{ id, name, price }] (2-4) }',
      targets: ['scan:<id>', 'ask:<id>', 'save', 'off', 'again'],
      events: ['scanned:<id>', 'answered:<id>', 'saved', 'lost', 'nothing'],
      notes: 'Questions read saved records only. A power cut clears the unsaved bill.',
    },
  });
})();
