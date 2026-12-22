// NetCyberAI Labs: मुहावरा मंच, the idiom bench. A मुहावरा is shown as its words; press "देखो" and the words light
// one after another (these are only words), the panel of what they say on the surface slides in, a connector
// grows down, and the real meaning rises into place under it. Then the child picks the situation where the idiom
// fits. The motion is the lesson: the same words mean something different from their word-for-word sense.
// Config: { idioms: [{ id, words, literal: {en,hi}, meaning: {en,hi}, fits: {en,hi}, notFits: [{en,hi}] (1–2),
//           why: {en,hi} }] (1–4) }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const W = 360, H = 330;
  const calm = () => reducedMotion();

  NCA_T.register({
    id: 'muhavara',
    meta: {
      colour: '#6D28D9',
      tier: 'easy',
      name: { en: 'Idiom bench', hi: 'मुहावरा मंच' },
      about: { en: 'An idiom is only words until you see what it means. Then pick where it fits.', hi: 'मुहावरे के शब्द अलग हैं और मतलब अलग। देखो, फिर चुनो कि यह कहाँ बैठता है।' },
      subjects: 'hindi',
      config: '{ idioms: [{ id, words, literal: {en,hi}, meaning: {en,hi}, fits: {en,hi}, notFits: [{en,hi}] (1-2), why: {en,hi} }] (1-4) }',
      targets: ['reveal', 'reset', 'idiom:*', 'pick:*'],
      events: ['revealed', 'reset', 'idiom:*', 'picked:right', 'picked:wrong'],
      notes: 'The words light one after another, the surface sense slides in, then the real meaning rises under it. Then the child picks the situation where the idiom fits.',
    },
    css: `
.mh-wrap { display: flex; flex-direction: column; gap: 10px; }
.mh-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.mh-chip { min-height: 44px; padding: 0 14px; border-radius: 999px; border: 2px solid #E7E1D6; background: #FFFDF9; color: #1C1B1A; font: 700 15px/1 var(--font-display, system-ui); cursor: pointer; }
.mh-chip[aria-pressed="true"] { border-color: #6D28D9; background: #EFE9FB; color: #4C1D95; }
.mh-stage { width: 100%; display: block; border-radius: 16px; background: linear-gradient(180deg, #FFFDF9, #F6F1E7); box-shadow: inset 0 1px 0 #fff, 0 2px 10px rgba(6,18,51,.07); }
.mh-btns { display: flex; gap: 10px; flex-wrap: wrap; }
.mh-btn { min-height: 46px; padding: 0 18px; border-radius: 13px; border: 0; font: 800 16px/1 var(--font-display, system-ui); color: #fff; background: linear-gradient(160deg, #8B3DFF, #6D28D9); box-shadow: 0 3px 0 #4c1d95; cursor: pointer; }
.mh-btn.mh-reset { background: linear-gradient(160deg, #64748B, #475569); box-shadow: 0 3px 0 #334155; }
.mh-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 #4c1d95; }
.mh-cards { display: grid; gap: 8px; }
.mh-card { min-height: 48px; text-align: left; padding: 10px 12px; border-radius: 12px; border: 2px solid #E7E1D6; background: #FFFDF9; color: #1C1B1A; font: 600 15px/1.35 var(--font-body, system-ui); cursor: pointer; }
.mh-card[data-state="right"] { border-color: #0F766E; background: #E1F3EF; }
.mh-card[data-state="wrong"] { border-color: #B42318; background: #FBE6E3; }
.mh-card:disabled { cursor: default; }
.mh-note { min-height: 36px; padding: 8px 12px; border-radius: 12px; font: 700 14px/1.4 var(--font-body, system-ui); background: #FBF1D3; color: #7A4E00; }
.mh-note[hidden] { display: none; }
.mh-done { padding: 12px 14px; border-radius: 14px; border: 2px solid #0F766E; background: #E1F3EF; color: #0B4F4A; font: 700 15px/1.45 var(--font-body, system-ui); }
.mh-done .mh-tick { font-size: 18px; margin-right: 6px; }
@media (prefers-reduced-motion: reduce) { .mh-card { transition: none !important; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const DEV = /[\u0900-\u097F]/;
      if (!Array.isArray(c.idioms) || c.idioms.length < 1 || c.idioms.length > 4) e.push('idioms: 1 to 4');
      (c.idioms || []).forEach((it, i) => {
        const at = 'idiom ' + (i + 1);
        if (!it.id) e.push(at + ': id');
        if (!it.words || !DEV.test(String(it.words))) e.push(at + ': words must be the idiom in Devanagari');
        ['literal', 'meaning', 'fits', 'why'].forEach((k) => { if (!it[k] || !it[k].en || !it[k].hi) e.push(`${at}: ${k} needs en and hi`); });
        if (!Array.isArray(it.notFits) || it.notFits.length < 1 || it.notFits.length > 2) e.push(at + ': notFits needs 1 or 2 sentences');
        else it.notFits.forEach((x, j) => { if (!x || !x.en || !x.hi) e.push(`${at}: notFits[${j}] needs en and hi`); });
        if (it.fits && it.notFits && it.notFits.some((x) => x && x.en === it.fits.en)) e.push(at + ': a notFits sentence repeats the fitting one');
      });
      return e;
    },

    keys() {
      return {
        targets: ['reveal', 'reset', 'idiom:*', 'pick:*'],
        events: ['revealed', 'reset', 'idiom:*', 'picked:right', 'picked:wrong'],
      };
    },

    demo: {
      idioms: [
        {
          id: 'dhool', words: 'आँखों में धूल झोंकना',
          literal: { en: 'to throw dust into someone\'s eyes', hi: 'किसी की आँखों में धूल डाल देना' },
          meaning: { en: 'to trick someone cleverly', hi: 'किसी को चालाकी से धोखा देना' },
          fits: { en: 'The shopkeeper mixed water in the milk and tricked us.', hi: 'दुकानदार ने दूध में पानी मिलाकर हमें धोखा दिया।' },
          notFits: [{ en: 'A dust storm came and we shut the windows.', hi: 'धूल का तूफ़ान आया और हमने खिड़कियाँ बंद कर दीं।' }, { en: 'We swept the courtyard in the morning.', hi: 'हमने सुबह आँगन बुहारा।' }],
          why: { en: 'The idiom is about a trick, not about real dust.', hi: 'मुहावरा धोखे के बारे में है, असली धूल के बारे में नहीं।' },
        },
        {
          id: 'naak', words: 'नाक में दम करना',
          literal: { en: 'to put breath into the nose', hi: 'नाक में दम कर देना' },
          meaning: { en: 'to trouble someone badly', hi: 'किसी को बहुत परेशान करना' },
          fits: { en: 'The baby cried all night and troubled everyone.', hi: 'बच्चा रात भर रोया और सबको बहुत परेशान किया।' },
          notFits: [{ en: 'He has a cold and cannot breathe easily.', hi: 'उसे ज़ुकाम है और ठीक से साँस नहीं ले पाता।' }],
          why: { en: 'It is about trouble, not about breathing.', hi: 'यह परेशानी के बारे में है, साँस के बारे में नहीं।' },
        },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const idioms = Array.isArray(c.idioms) && c.idioms.length ? c.idioms : [];
      let i = 0;
      let revealed = false;
      let picked = null;
      const solved = new Set();
      const allDone = () => idioms.length > 0 && idioms.every((x) => solved.has(x.id));

      const cur = () => idioms[Math.min(i, idioms.length - 1)] || { words: '—', literal: { en: '', hi: '' }, meaning: { en: '', hi: '' }, fits: { en: '', hi: '' }, notFits: [], why: { en: '', hi: '' } };

      function render() {
        const it = cur();
        const tokens = String(it.words || '').split(/\s+/).filter(Boolean);
        const options = [{ id: 'fit', text: it.fits, right: true }, ...(it.notFits || []).map((x, j) => ({ id: 'no' + j, text: x, right: false }))];
        root.innerHTML = `
          <div class="mh-wrap">
            <div class="mh-chips" role="group">${idioms.map((x, j) => `<button type="button" class="mh-chip" data-key="idiom:${esc(x.id)}" aria-pressed="${j === i}">${esc(x.words)}</button>`).join('')}</div>
            <svg class="mh-stage" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(api.t({ en: 'An idiom, its word-for-word sense and its real meaning', hi: 'एक मुहावरा, उसका शब्दशः अर्थ और असली मतलब' }))}">
              <rect width="${W}" height="${H}" fill="#FFFDF9"/>
              <text x="180" y="22" text-anchor="middle" font-size="13" fill="#4A4642">${esc(api.t({ en: 'the idiom', hi: 'मुहावरा' }))}</text>
              <g id="mh-words">${tokens.map((t, j) => `<text class="mh-tok" data-tok="${j}" x="0" y="56" text-anchor="start" font-size="20" fill="#1C1B1A">${esc(t)}</text>`).join('')}</g>
              <g id="mh-lit" opacity="${revealed ? 1 : 0}">
                <rect x="14" y="82" width="332" height="66" rx="12" fill="#E3EEF9" stroke="#0369A1" stroke-dasharray="5 4"/>
                <text x="180" y="102" text-anchor="middle" font-size="12" fill="#0369A1">${esc(api.t({ en: 'what the words say', hi: 'शब्द क्या कहते हैं' }))}</text>
                <text id="mh-litt" x="180" y="128" text-anchor="middle" font-size="14" fill="#1C1B1A">${esc(api.t(it.literal))}</text>
              </g>
              <g id="mh-arrow" opacity="${revealed ? 1 : 0}">
                <path d="M180 150 L180 172" stroke="#6D28D9" stroke-width="3" stroke-linecap="round"/>
                <path d="M172 166 L180 176 L188 166" fill="none" stroke="#6D28D9" stroke-width="3" stroke-linecap="round"/>
                <text x="196" y="168" font-size="12" fill="#6D28D9">${esc(api.t({ en: 'but people mean', hi: 'पर लोग कहते हैं' }))}</text>
              </g>
              <g id="mh-meaning" opacity="${revealed ? 1 : 0}">
                <rect x="14" y="182" width="332" height="58" rx="12" fill="#EFE9FB" stroke="#6D28D9"/>
                <text id="mh-meant" x="180" y="216" text-anchor="middle" font-size="15" fill="#4C1D95">${esc(api.t(it.meaning))}</text>
              </g>
              <text x="180" y="${revealed ? 268 : 150}" text-anchor="middle" font-size="12" fill="#6B6560">${esc(api.t({ en: 'where does it fit?', hi: 'यह कहाँ फ़िट होता है?' }))}</text>
              <rect id="mh-grow" x="20" y="280" width="${revealed ? 320 : 0}" height="6" rx="3" fill="#E8702A"/>
              <text x="180" y="308" text-anchor="middle" font-size="12" fill="#4A4642">${esc(api.t({ en: 'an idiom is a picture for a feeling', hi: 'मुहावरा भावना की तस्वीर होता है' }))}</text>
            </svg>
            <div class="mh-btns">
              ${allDone() ? '' : `<button type="button" class="mh-btn" data-key="reveal">${esc(api.t({ en: 'Look at it', hi: 'देखो' }))}</button>`}
              <button type="button" class="mh-btn mh-reset" data-key="reset">↺ ${esc(api.t({ en: 'Start again', hi: 'फिर से' }))}</button>
            </div>
            ${allDone()
              ? `<div class="mh-done" role="status" aria-live="polite"><span class="mh-tick">✔</span>${esc(api.t({ en: 'Every idiom is done.', hi: 'सारे मुहावरे हो गए।' }))}<br>${esc(api.t({ en: 'The words say one thing; people mean another.', hi: 'शब्द कुछ कहते हैं, लोग कुछ और कहते हैं।' }))}</div>`
              : `<div class="mh-cards">${revealed ? options.map((o) => `<button type="button" class="mh-card" data-key="pick:${esc(o.id)}" ${picked ? 'disabled' : ''} data-state="${picked && picked.id === o.id ? (o.right ? 'right' : 'wrong') : ''}">${esc(api.t(o.text))}</button>`).join('') : ''}</div>
            <div class="mh-note" id="mh-note" role="status" aria-live="polite" ${picked ? '' : 'hidden'}>${picked ? esc(api.t(cur().why)) : ''}</div>`}
          </div>`;
        layoutWords();
      }

      // The idiom is ONE line of words: measure each word and set it after the one before it, so the words
      // read as the phrase and never land on each other.
      function layoutWords() {
        const g = root.querySelector('#mh-words');
        if (!g) return;
        const els = [...g.querySelectorAll('.mh-tok')];
        if (!els.length) return;
        const gap = 7;
        const len = (el) => { try { return el.getComputedTextLength(); } catch (e) { return 0; } };
        let widths = els.map(len);
        if (widths.reduce((a, b) => a + b, 0) < 1) widths = els.map(() => 42);
        let total = widths.reduce((a, b) => a + b, 0) + gap * (els.length - 1);
        if (total > 326) {
          els.forEach((el) => el.setAttribute('font-size', '17'));
          widths = els.map(len);
          total = widths.reduce((a, b) => a + b, 0) + gap * (els.length - 1);
        }
        let x = 180 - total / 2;
        els.forEach((el, j) => { el.setAttribute('x', String(+x.toFixed(1))); x += widths[j] + gap; });
      }

      function reveal() {
        if (revealed) { api.emit('revealed'); return; }
        revealed = true;
        render();
        if (calm()) { api.emit('revealed'); return; }
        const toks = [...root.querySelectorAll('.mh-tok')];
        toks.forEach((t, j) => {
          if (!t.animate) return;
          t.animate([{ opacity: .25, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 420, delay: j * 240, easing: 'ease-out', fill: 'backwards' });
        });
        const lit = root.querySelector('#mh-lit');
        const arrow = root.querySelector('#mh-arrow');
        const meaning = root.querySelector('#mh-meaning');
        const grow = root.querySelector('#mh-grow');
        const late = toks.length * 240 + 120;
        if (lit) lit.animate([{ opacity: 0, transform: 'translateX(-24px)' }, { opacity: 1, transform: 'translateX(0)' }], { duration: 420, delay: late, easing: 'cubic-bezier(.2,1,.3,1)', fill: 'backwards' });
        if (arrow) arrow.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: late + 320, fill: 'backwards' });
        if (meaning) meaning.animate([{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 520, delay: late + 520, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'backwards' });
        if (grow) grow.animate([{ width: '0px' }, { width: '320px' }], { duration: 600, delay: late + 700, easing: 'ease-out', fill: 'backwards' });
        api.record(api.t({ en: 'Opened the idiom ' + it_words(), hi: 'मुहावरा खोला: ' + it_words() }));
        api.emit('revealed');
      }
      function it_words() { return cur().words || ''; }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reveal') reveal();
        else if (key === 'reset') { revealed = false; picked = null; solved.clear(); render(); api.emit('reset'); }
        else if (key.startsWith('idiom:')) { i = Math.max(0, idioms.findIndex((x) => 'idiom:' + x.id === key)); revealed = false; picked = null; render(); api.emit(key); }
        else if (key.startsWith('pick:')) {
          const id = key.slice(5);
          const right = id === 'fit';
          picked = { id, right };
          if (right) solved.add(cur().id);
          render();
          if (right) { api.celebrate(); api.emit('picked:right'); }
          else { api.toast(api.t({ en: 'Not this one. Read the meaning again.', hi: 'यह नहीं। मतलब फिर पढ़ो।' })); api.emit('picked:wrong'); }
        }
      });

      render();
      return { destroy() {} };
    },
  });
})();
