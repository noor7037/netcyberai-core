// Template: Delete and recover. A disk of eight blocks and a file list. Delete only removes the list entry and marks the
// blocks free; recovery works while those blocks are not written over; shredding writes over them. A simple model.
// Config: {}
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const CSS = `
.csfil { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.csfil > * { flex: 0 0 auto; }
.csfil button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 6px 14px; font: inherit; font-weight: 700; cursor: pointer; }
.csfil button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.csfil button:disabled { opacity: .45; }
.csfil-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: center; }
.csfil-box { background: #FFFDF9; color: #1C1B1A; border: 1.5px solid #E7E1D6; border-radius: 16px; padding: 10px; text-align: center; }
.csfil-box h4 { margin: 0 0 6px; font-size: 14px; }
.csfil-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.csfil-note.ok { background: #E4F3EA; color: #1C1B1A; } .csfil-note.no { background: #FBE6E3; color: #1C1B1A; }
.csfil-chip { display: inline-block; min-width: 40px; padding: 6px 8px; border-radius: 10px; background: #E3EEF9; color: #1C1B1A; border: 1.5px solid #0369A1; font-weight: 800; }
.csfil-in { animation: csfil-in .3s ease-out; }
@keyframes csfil-in { from { transform: translateY(-8px); opacity: .2; } }
@media (prefers-reduced-motion: reduce) { .csfil * { animation: none !important; transition: none !important; } }

.csfil-line { justify-content: flex-start; padding: 4px 0; } .csfil-line b { border-radius: 8px; padding: 4px 8px; min-width: 96px; } .csfil-line span { font-size: 13px; }
.csfil-disk { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.csfil-disk div { border: 1.5px solid #E7E1D6; border-radius: 10px; min-height: 66px; padding: 4px; font-size: 13px; font-weight: 700; }
.csfil-disk i { font-style: normal; color: #6D28D9; }`;

  const START = { photo: [0, 1], marks: [2, 3], letter: [4] };
  const NAME = { photo: t2('photo', 'फ़ोटो'), marks: t2('marks list', 'मार्क्स लिस्ट'), letter: t2('letter', 'चिट्ठी'), video: t2('new video', 'नया वीडियो') };
  const COL = { photo: '#E3EEF9', marks: '#FBF1D3', letter: '#EFE9FB', video: '#FBE6E3' };
  function validate(c) { return c && typeof c === 'object' && !Object.keys(c).length ? [] : ['config must be {}']; }
  function keys() {
    const f = Object.keys(START);
    return { targets: [...f.flatMap((x) => ['delete:' + x, 'recover:' + x, 'shred:' + x]), 'save', 'reset'], events: [...f.flatMap((x) => ['deleted:' + x, 'recovered:' + x, 'shredded:' + x]), 'saved', 'lost'] };
  }
  function view(c, api, t, T, btn) {
    let S;
    const fresh = () => { S = { blocks: [...Array(8)].map(() => null), live: { photo: true, marks: true, letter: true }, gone: {}, saved: false, msg: null, cls: '' }; Object.entries(START).forEach(([f, b]) => b.forEach((i) => { S.blocks[i] = f; })); };
    fresh();
    const say = (en, hi, cls) => { S.msg = t(en, hi); S.cls = cls || ''; };
    return {
      act(k) {
        const [a, f] = k.split(':');
        if (a === 'reset') { fresh(); return []; }
        if (a === 'save') {
          if (S.saved) return null;
          const free = [...Array(8).keys()].filter((i) => !S.blocks[i] || !S.live[S.blocks[i]]).slice(0, 4);
          free.forEach((i) => { S.blocks[i] = 'video'; }); S.saved = true;
          say('A new video took the first four free blocks. Anything that was there has been written over.', 'नए वीडियो ने पहले चार free ब्लॉक ले लिए। वहाँ जो भी था, उसके ऊपर लिख दिया गया।'); return ['saved'];
        }
        if (a === 'delete') { if (!S.live[f]) return null; S.live[f] = false; say('Deleted: only the entry in the file list was marked free. The bytes are still in the blocks.', 'Delete हुआ: सिर्फ़ फ़ाइल लिस्ट की entry free मार्क हुई। डेटा अभी भी ब्लॉक में पड़ा है।'); return ['deleted:' + f]; }
        if (a === 'shred') { if (S.gone[f]) return null; S.blocks = S.blocks.map((x) => (x === f ? null : x)); S.live[f] = false; S.gone[f] = true; say('Shredded: the blocks were written over with zeros before being freed. Recovery cannot bring it back.', 'Shred हुआ: free करने से पहले ब्लॉक पर शून्य लिख दिए गए। अब रिकवरी इसे वापस नहीं ला सकती।', 'no'); return ['shredded:' + f]; }
        if (S.live[f]) return null;
        if (START[f].every((i) => S.blocks[i] === f)) { S.live[f] = true; say('Recovered: the blocks had not been written over.', 'रिकवर हो गई: ब्लॉक के ऊपर कुछ नहीं लिखा गया था।', 'ok'); return ['recovered:' + f]; }
        say('Cannot recover: its blocks now hold something else, or zeros.', 'रिकवर नहीं हो सकती: उसके ब्लॉक में अब कुछ और है, या शून्य।', 'no'); return ['lost'];
      },
      html() {
        return `<div class="csfil-box"><h4>${t('File list', 'फ़ाइल लिस्ट')}</h4>${Object.keys(START).map((f) => `<div class="csfil-row csfil-line"><b style="background:${COL[f]}">${T(NAME[f])}</b><span>${S.live[f] ? t('in the list', 'लिस्ट में है') : t('not in the list', 'लिस्ट में नहीं')}</span>${btn('delete:' + f, t('Delete', 'Delete'), null, !S.live[f])}${btn('recover:' + f, t('Recover', 'रिकवर'), null, S.live[f])}${btn('shred:' + f, t('Shred', 'Shred'), null, S.gone[f])}</div>`).join('')}</div>
          <div class="csfil-box"><h4>${t('Disk blocks', 'डिस्क के ब्लॉक')}</h4><div class="csfil-disk">${S.blocks.map((f, i) => `<div style="background:${f ? COL[f] : '#FFFDF9'}" class="csfil-in"><i>${i}</i><br>${f ? T(NAME[f]) : '0000'}${f && f !== 'video' && !S.live[f] ? `<br><small>${t('free', 'free')}</small>` : ''}</div>`).join('')}</div></div>
          <div class="csfil-row">${btn('save', t('Save a new video', 'नया वीडियो सेव करो'), null, S.saved)}${btn('reset', t('Start again', 'फिर से शुरू'))}</div>
          <p class="csfil-note ${S.cls}" aria-live="polite">${S.msg || t('Delete a file and watch the disk blocks.', 'कोई फ़ाइल delete करो और डिस्क के ब्लॉक देखो।')}</p>`;
      },
    };
  }

  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), T = (x) => esc(api.t(x));
    const btn = (key, html, on, off) => `<button type="button" data-key="${esc(key)}"${on == null ? '' : ` aria-pressed="${!!on}"`}${off ? ' disabled' : ''}>${html}</button>`;
    const V = view(c, api, t, T, btn);
    let dead = false;
    const draw = () => { root.innerHTML = `<div class="csfil">${V.html()}</div>`; };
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
    id: 'cs-files', css: CSS, validate, keys, mount,
    demo: {},
    meta: { id: 'cs-files', colour: '#B42318', tier: 'medium', name: t2('Delete and recover', 'Delete और रिकवरी'), about: t2('Delete, recover, overwrite and shred files on a small disk and see what really happens to the data.', 'एक छोटी डिस्क पर फ़ाइलें delete, रिकवर, overwrite और shred करके देखो कि डेटा के साथ सचमुच क्या होता है।'), subjects: 'computer science and informatics practices 11–12 (data deletion and recovery, cyber safety)', config: '{}', targets: ['delete:<file>', 'recover:<file>', 'shred:<file>', 'save', 'reset'], events: ['deleted:<file>', 'recovered:<file>', 'shredded:<file>', 'saved', 'lost'], notes: 'A simple model: real file systems and SSDs can behave differently.' },
  });
})();
