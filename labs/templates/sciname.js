// Template: Scientific name builder. The child puts the genus name and the specific epithet in order, sets each first
// letter, and marks the name as printed (italics) or handwritten (each word underlined separately). The judgement follows
// the binomial rules in code; a config only chooses the organisms. Config:
//   { names: [1-6 ids of NAMES] }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const NAMES = {
    mango: ['mangifera', 'indica', t2('Mango', 'आम')], human: ['homo', 'sapiens', t2('Human being', 'मनुष्य')], lion: ['panthera', 'leo', t2('Lion', 'शेर')],
    tiger: ['panthera', 'tigris', t2('Tiger', 'बाघ')], potato: ['solanum', 'tuberosum', t2('Potato', 'आलू')], brinjal: ['solanum', 'melongena', t2('Brinjal', 'बैंगन')],
    wheat: ['triticum', 'aestivum', t2('Wheat', 'गेहूँ')], housefly: ['musca', 'domestica', t2('Housefly', 'घरेलू मक्खी')],
  };
  const cap = (w) => w[0].toUpperCase() + w.slice(1);
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = Object.keys(c).filter((k) => k !== 'names').map((k) => 'unknown key: ' + k), a = c.names;
    if (!Array.isArray(a) || !a.length || a.length > 6) e.push('names: 1 to 6 ids');
    else a.forEach((x) => { if (!Object.prototype.hasOwnProperty.call(NAMES, x)) e.push(`names: "${x}" is not in the library (${Object.keys(NAMES).join(', ')})`); });
    return e;
  }
  const keys = (c) => ({ targets: [...c.names.map((n) => 'name:' + n), 'word:genus', 'word:epithet', 'cap:1', 'cap:2', 'write:print', 'write:hand', 'italic', 'under:separate', 'under:joined', 'check', 'clear'], events: [...c.names.map((n) => 'picked:' + n), 'placed:genus', 'placed:epithet', 'capped', 'wrote:print', 'wrote:hand', 'styled', 'right:print', 'right:hand', 'wrong', 'cleared'] });
  const css = `
.scn > * { flex: 0 0 auto; }
.scn { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.scn-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; align-items: center; }
.scn button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 14px; font: inherit; font-weight: 700; cursor: pointer; }
.scn button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.scn button:disabled { opacity: .45; }
.scn-card { background: #FFFDF9; color: #1C1B1A; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 16px 8px; text-align: center; }
.scn-card p { margin: 0 0 8px; font-weight: 700; }
.scn-name { display: flex; justify-content: center; gap: 12px; font-size: 26px; min-height: 40px; font-family: Georgia, serif; }
.scn-name span { min-width: 40px; padding-bottom: 2px; }
.scn-name.italic span { font-style: italic; }
.scn-name.hand { font-family: 'Comic Sans MS', 'Bradley Hand', cursive; }
.scn-name.separate span { border-bottom: 2px solid #1C1B1A; }
.scn-name.joined { gap: 0; } .scn-name.joined span { border-bottom: 2px solid #1C1B1A; padding: 0 6px 2px; }
.scn-rules { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; list-style: none; }
.scn-rules.ok { background: #E4F3EA; color: #1C1B1A; } .scn-rules.no { background: #FBE6E3; color: #1C1B1A; }`;
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi }));
    const S = { id: c.names[0], slots: [], up: [false, false], write: 'print', italic: false, under: '', msg: null };
    let dead = false;
    const btn = (key, html, on, off) => `<button type="button" data-key="${key}"${on == null ? '' : ` aria-pressed="${!!on}"`}${off ? ' disabled' : ''}>${html}</button>`;
    const reset = () => Object.assign(S, { slots: [], up: [false, false], italic: false, under: '', msg: null });
    function judge() {
      const n = NAMES[S.id], bad = [];
      if (S.slots.length < 2) bad.push(t('A binomial name needs two words.', 'द्विपद नाम में दो शब्द चाहिए।'));
      else {
        if (S.slots[0] !== 'genus') bad.push(t('The genus name comes first, then the specific epithet.', 'पहले वंश नाम आता है, फिर जाति संकेत पद।'));
        else {
          if (!S.up[0]) bad.push(t('The genus name starts with a capital letter.', 'वंश नाम कैपिटल अक्षर से शुरू होता है।'));
          if (S.up[1]) bad.push(t('The specific epithet starts with a small letter.', 'जाति संकेत पद छोटे अक्षर से शुरू होता है।'));
        }
      }
      if (S.write === 'print' && !S.italic) bad.push(t('A printed scientific name is in italics.', 'छपा हुआ वैज्ञानिक नाम इटैलिक में होता है।'));
      if (S.write === 'hand' && S.under !== 'separate') bad.push(t('By hand, underline the two words separately.', 'हाथ से लिखो तो दोनों शब्दों के नीचे अलग-अलग लाइन खींचो।'));
      return { bad, name: cap(n[0]) + ' ' + n[1] };
    }
    function draw() {
      const n = NAMES[S.id], word = (i) => { const k = S.slots[i]; if (!k) return '…'; const w = n[k === 'genus' ? 0 : 1]; return esc(S.up[i] ? cap(w) : w); };
      const cls = ['scn-name', S.write === 'hand' ? 'hand ' + S.under : S.italic ? 'italic' : ''].join(' ');
      root.innerHTML = `<div class="scn">
        <div class="scn-row" role="group" aria-label="${t('Organisms', 'जीव')}">${c.names.map((x) => btn('name:' + x, esc(api.t(NAMES[x][2])), x === S.id)).join('')}</div>
        <div class="scn-card"><p>${esc(api.t(n[2]))}</p><div class="${cls}" aria-live="polite"><span>${word(0)}</span><span>${word(1)}</span></div></div>
        <div class="scn-row">${btn('word:epithet', esc(n[1]) + '<br><small>' + t('specific epithet', 'जाति संकेत पद') + '</small>', null, S.slots.includes('epithet'))}${btn('word:genus', esc(n[0]) + '<br><small>' + t('genus name', 'वंश नाम') + '</small>', null, S.slots.includes('genus'))}</div>
        <div class="scn-row">${btn('cap:1', t('Capital: word 1', 'कैपिटल: शब्द 1'), S.up[0])}${btn('cap:2', t('Capital: word 2', 'कैपिटल: शब्द 2'), S.up[1])}</div>
        <div class="scn-row">${btn('write:print', t('Printed', 'छपा हुआ'), S.write === 'print')}${btn('write:hand', t('Handwritten', 'हाथ से'), S.write === 'hand')}</div>
        <div class="scn-row">${S.write === 'print' ? btn('italic', '<i>' + t('Italics', 'इटैलिक') + '</i>', S.italic) : btn('under:joined', t('One line under both', 'दोनों के नीचे एक लाइन'), S.under === 'joined') + btn('under:separate', t('A line under each', 'हर शब्द के नीचे अलग लाइन'), S.under === 'separate')}</div>
        <div class="scn-row">${btn('check', t('Check my name', 'मेरा नाम जाँचो'))}${btn('clear', t('Clear', 'साफ़ करो'))}</div>
        <ul class="scn-rules ${S.msg ? (S.msg.length ? 'no' : 'ok') : ''}" aria-live="polite">${!S.msg ? '<li>' + t('Build the name, then check it.', 'नाम बनाओ, फिर जाँचो।') + '</li>' : S.msg.length ? S.msg.map((m) => `<li>✗ ${m}</li>`).join('') : '<li>✓ ' + t('Written correctly:', 'सही लिखा:') + ' <i>' + esc(judge().name) + '</i></li>'}</ul></div>`;
    }
    function act(k) {
      const [a, v] = k.split(':'), out = [];
      if (a === 'name') { S.id = v; reset(); out.push('picked:' + v); }
      else if (a === 'word') { if (S.slots.includes(v) || S.slots.length > 1) return; S.slots.push(v); S.msg = null; out.push('placed:' + v); }
      else if (a === 'cap') { S.up[+v - 1] = !S.up[+v - 1]; S.msg = null; out.push('capped'); }
      else if (a === 'write') { S.write = v; S.msg = null; out.push('wrote:' + v); }
      else if (a === 'italic') { S.italic = !S.italic; S.msg = null; out.push('styled'); }
      else if (a === 'under') { S.under = v; S.msg = null; out.push('styled'); }
      else if (a === 'clear') { reset(); out.push('cleared'); }
      else if (a === 'check') { const r = judge(); S.msg = r.bad; if (r.bad.length) out.push('wrong'); else { out.push('right:' + S.write); api.record(r.name + ' ✓'); } }
      else return;
      draw(); out.forEach((e) => api.emit(e));
      const f = root.querySelector(`[data-key="${k}"]`); if (f && !f.disabled) f.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; if (!api.allowed(b.dataset.key)) { api.nudge(b.dataset.key); return; } act(b.dataset.key); };
    root.addEventListener('click', click); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'sciname', css, validate, keys, mount, demo: { names: ['mango', 'human', 'potato'] },
    meta: { id: 'sciname', colour: '#6D28D9', tier: 'medium', name: t2('Scientific name builder', 'वैज्ञानिक नाम बनाओ'), about: t2('Order the two words, set the capital letters, then italicise or underline: the binomial rules check the name.', 'दो शब्द क्रम में रखो, कैपिटल अक्षर तय करो, इटैलिक या लाइन लगाओ: द्विपद नियम नाम जाँचते हैं।'), subjects: 'biology 11, science 6–9 (binomial nomenclature)', config: '{ names: [id ×1–6] } ids: ' + Object.keys(NAMES).join(', '), targets: ['name:<id>', 'word:genus', 'word:epithet', 'cap:1', 'cap:2', 'write:print', 'write:hand', 'italic', 'under:separate', 'under:joined', 'check', 'clear'], events: ['picked:<id>', 'placed:genus', 'placed:epithet', 'capped', 'wrote:print', 'wrote:hand', 'styled', 'right:print', 'right:hand', 'wrong', 'cleared'], notes: 'Only library names, so no invented scientific name can appear.' },
  });
})();
