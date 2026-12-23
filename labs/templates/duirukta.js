// NetCyberAI Labs: दो बार कहो. A word sits alone; press once and it is said twice, the second copy arriving beside
// the first, and the doubled word asks for its meaning. A द्विरुक्त शब्द is a word said twice, so the doubling is
// done rather than shown.
// Config: { items: [{ id, word, doubled, meaning: {en,hi}, options: [{ id, text: {en,hi}, right: bool, why: {en,hi} }] (3) }] (1–4) }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const W = 360, H = 560;

  NCA_T.register({
    id: 'duirukta',
    meta: {
      colour: '#8A6416',
      tier: 'easy',
      name: { en: 'Say it twice', hi: 'दो बार कहो' },
      about: { en: 'A word said twice means a repeated action: the second copy hangs beside the first and asks for its meaning.',
               hi: 'दो बार कहा शब्द बार-बार होने वाली बात कहता है: दूसरी प्रति पहली के पास टँगती है और अर्थ पूछती है।' },
      subjects: 'hindi',
      config: '{ items: [{ id, word, doubled, meaning: {en,hi}, options: [{ id, text: {en,hi}, right: bool, why: {en,hi} }] (3) }] (1-4) }',
      targets: ['double', 'next', 'reset', 'opt:<id>'],
      events: ['doubled', 'chose:right', 'chose:wrong', 'next', 'reset'],
      notes: 'Press the plaque to double the word; the meanings are written on the slate in the same band, so nothing jumps.',
    },
    css: `
.dr-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.dr-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.dr-key { cursor: pointer; }
.dr-key text { pointer-events: none; }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const DEV = /[\u0900-\u097F]/;
      if (!Array.isArray(c.items) || c.items.length < 1 || c.items.length > 4) e.push('items: 1 to 4 words');
      (c.items || []).forEach((it, i) => {
        const at = 'item ' + (i + 1);
        if (!it.id) e.push(at + ': id');
        ['word', 'doubled'].forEach((k) => { if (!it[k] || !DEV.test(String(it[k]))) e.push(at + ': ' + k + ' must be Devanagari'); });
        if (it.word && it.doubled && String(it.doubled).replace(/[-–\s]/g, '') !== String(it.word) + String(it.word)) e.push(at + ': doubled must be the word said twice');
        if (!it.meaning || !it.meaning.en || !it.meaning.hi) e.push(at + ': meaning needs en and hi');
        if (!Array.isArray(it.options) || it.options.length !== 3) e.push(at + ': options: exactly 3');
        else {
          it.options.forEach((o, j) => {
            if (!o.id) e.push(`${at}: option ${j + 1} needs an id`);
            if (!o.text || !o.text.en || !o.text.hi) e.push(`${at}: option ${j + 1} needs en and hi`);
            if (!o.why || !o.why.en || !o.why.hi) e.push(`${at}: option ${j + 1} needs a why`);
          });
          if (it.options.filter((o) => o.right).length !== 1) e.push(at + ': exactly one option is right');
        }
      });
      return e;
    },

    keys(config) {
      const c = config || {};
      const ids = [];
      (c.items || []).forEach((it) => (it.options || []).forEach((o) => ids.push('opt:' + o.id)));
      return { targets: ['double', 'next', 'reset', ...ids], events: ['doubled', 'chose:right', 'chose:wrong', 'next', 'reset'] };
    },

    demo: {
      items: [{
        id: 'dheere', word: 'धीरे', doubled: 'धीरे-धीरे',
        meaning: { en: 'slowly', hi: 'धीरे-धीरे' },
        options: [
          { id: 'a', text: { en: 'very slowly', hi: 'बहुत धीमे' }, right: true, why: { en: 'Said twice, धीरे means slowly, a little at a time.', hi: 'दो बार कहने पर धीरे का मतलब होता है धीमे-धीमे, थोड़ा-थोड़ा।' } },
          { id: 'b', text: { en: 'very fast', hi: 'बहुत तेज़' }, right: false, why: { en: 'That is the opposite.', hi: 'यह उल्टा है।' } },
          { id: 'c', text: { en: 'never', hi: 'कभी नहीं' }, right: false, why: { en: 'Nothing here means never.', hi: 'यहाँ कुछ भी "कभी नहीं" नहीं कहता।' } },
        ],
      }],
    },

    mount(root, config, api) {
      const c = config || {};
      const items = Array.isArray(c.items) ? c.items : [];
      let i = 0, doubled = false, picked = null;
      const calm = reducedMotion();
      const cur = () => items[Math.min(i, items.length - 1)] || { word: '—', doubled: '—', options: [], meaning: { en: '', hi: '' } };
      const T = (o) => esc(api.t(o));

      function chip(key, x, y, w, h, label, fill, stroke, ink, fs) {
        return `<g class="dr-key" data-key="${esc(key)}" role="button" tabindex="0">
          <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.round(h / 2.4)}" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
          <text x="${x + w / 2}" y="${y + h / 2 + (fs || 14) / 3}" font-size="${fs || 14}" font-weight="800" text-anchor="middle" fill="${ink}">${label}</text>
        </g>`;
      }

      function render(animate) {
        const it = cur();
        const right = picked && it.options.find((o) => o.id === picked && o.right);
        const opts = (it.options || []).map((o, j) => {
          const st = picked === o.id ? (o.right ? ['#E4F3EA', '#0F766E', '#0B4F4A'] : ['#FBE6E3', '#B42318', '#7A1A12']) : ['#FFFDF9', '#E7E1D6', '#1C1B1A'];
          return chip('opt:' + o.id, 16, 232 + j * 40, 328, 34, T(o.text), st[0], st[1], st[2], 14);
        }).join('');
        root.innerHTML = `<div class="dr-wrap">
          <svg class="dr-stage" viewBox="0 0 360 430" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(api.t({ en: 'Two brass bells on a beam, a word plaque under each, choices below', hi: 'शहतीर पर दो पीतल की घंटियाँ, नीचे तख़्ती पर शब्द और नीचे विकल्प' }))}">
            <defs>
              <linearGradient id="dr-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3E7CE"/><stop offset="1" stop-color="#DFCBAA"/></linearGradient>
              <linearGradient id="dr-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F8DF98"/><stop offset=".45" stop-color="#CB9C2C"/><stop offset="1" stop-color="#8A6416"/></linearGradient>
              <linearGradient id="dr-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C79A62"/><stop offset="1" stop-color="#8A5F31"/></linearGradient>
              <linearGradient id="dr-plate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E7CB9B"/><stop offset="1" stop-color="#B08A52"/></linearGradient>
              <linearGradient id="dr-go" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF8A33"/><stop offset="1" stop-color="#D9601C"/></linearGradient>
            </defs>
            <rect width="360" height="430" fill="url(#dr-wall)"/>
            <g opacity=".2" fill="#B79A6B"><rect x="0" y="150" width="360" height="2"/><rect x="0" y="196" width="360" height="2"/></g>
            <rect x="0" y="0" width="360" height="30" fill="#FFFDF9" opacity=".85"/>
            <rect x="10" y="5" width="${34 + Math.round(api.t({ en: 'word ' + (i + 1) + ' of ' + items.length, hi: 'शब्द ' + (i + 1) + ' / ' + items.length }).length * 6.6)}" height="21" rx="8" fill="#FFFDF9" stroke="#D9CDB4" stroke-width="1.4"/>
            <text x="18" y="20" font-size="12" font-weight="700" fill="#7A4E00">${T({ en: 'word ' + (i + 1) + ' of ' + items.length, hi: 'शब्द ' + (i + 1) + ' / ' + items.length })}</text>
            ${items.length > 1 ? chip('next', 296, 4, 54, 22, T({ en: 'next', hi: 'अगला' }) + ' →', '#EFE9FB', '#C9BCE4', '#4C1D95', 12) : ''}
            <rect x="24" y="44" width="312" height="14" rx="4" fill="url(#dr-wood)" stroke="#6B4622" stroke-width="2"/>
            ${[[120, it.word, false], [240, doubled ? (it.doubled || '') : '', true]].map(([x, label, second]) => `<g${second ? ' class="dr-copy"' : ''}>
              <path d="M${x} 58 v26" stroke="#7A5A32" stroke-width="4"/>
              <path d="M${x - 24} 126 q0 -34 24 -34 q24 0 24 34 z" fill="url(#dr-brass)" stroke="#7A5810" stroke-width="2"/>
              <rect x="${x - 28}" y="124" width="56" height="10" rx="5" fill="url(#dr-brass)" stroke="#7A5810" stroke-width="1.6"/>
              <circle cx="${x}" cy="140" r="5" fill="#8A6416"/>
              <path d="M${x - 13} 106 q4 -12 13 -14" stroke="#FFF3C9" stroke-width="3" fill="none" opacity=".55" stroke-linecap="round"/>
              <rect x="${x - 50}" y="148" width="100" height="34" rx="6" fill="url(#dr-plate)" stroke="#7A5A32" stroke-width="2"/>
              <text x="${x}" y="172" font-size="${label && label.length > 7 ? 15 : 19}" font-weight="800" text-anchor="middle" fill="${label ? '#33230F' : '#8A7A5C'}">${esc(label || api.t({ en: 'say it twice', hi: 'दो बार कहो' }))}</text>
            </g>`).join('')}
            <text x="180" y="204" font-size="15" font-weight="700" text-anchor="middle" fill="${right ? '#0F766E' : '#4A4642'}">${T(right ? it.meaning : { en: 'what does the doubled word mean?', hi: 'दो बार कहा शब्द क्या कहता है?' })}</text>
            <text x="180" y="222" font-size="12" text-anchor="middle" fill="#6D28D9">${T({ en: 'a word said twice is one word for a repeated action', hi: 'दो बार कहा शब्द बार-बार होने वाली बात कहता है' })}</text>
            ${doubled ? opts : `<g>
              <rect x="16" y="232" width="328" height="114" rx="10" fill="#8A5F31"/>
              <rect x="21" y="237" width="318" height="104" rx="7" fill="#2E4A46"/>
              <rect x="21" y="237" width="318" height="6" rx="3" fill="#3C5D58"/>
              <text x="180" y="272" font-size="14" font-weight="700" text-anchor="middle" fill="#EFE7CE">${T({ en: 'this slate waits for the doubled word', hi: 'यह तख़्ती दो बार कहे शब्द का इंतज़ार करती है' })}</text>
              <text x="180" y="300" font-size="13" text-anchor="middle" fill="#CFC6AE">${T({ en: 'the meanings will be written here', hi: 'यहाँ अर्थ लिखे जाएँगे' })}</text>
              <path d="M120 318 h120" stroke="#CFC6AE" stroke-width="2" stroke-dasharray="7 6" opacity=".7"/>
              <g transform="translate(96 306) rotate(-18)"><rect x="0" y="0" width="14" height="14" rx="3" fill="#F3EBD6"/></g>
            </g>`}
            ${chip('double', 16, 356, 196, 40, T({ en: 'Say it twice', hi: 'दो बार कहो' }), 'url(#dr-go)', '#B4551D', '#FFFFFF', 15)}
            ${chip('reset', 220, 356, 124, 40, '↺ ' + T({ en: 'again', hi: 'फिर से' }), '#F1EDE6', '#C9C0B2', '#4A4642', 14)}
            <text x="180" y="416" font-size="12" text-anchor="middle" fill="#6B6560">${T(picked ? (it.options.find((o) => o.id === picked) || {}).why || { en: '', hi: '' } : { en: 'Tap the plaque to say the word twice.', hi: 'शब्द दो बार कहने के लिए तख़्ती छुओ।' })}</text>
          </svg>
        </div>`;
        if (animate && !calm) {
          const el = root.querySelector('.dr-copy');
          if (el && el.animate) el.animate([{ transform: 'translateY(-24px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,1.4,.4,1)' });
        }
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        const it = cur();
        if (key === 'reset') { i = 0; doubled = false; picked = null; render(false); api.emit('reset'); return; }
        if (key === 'next') { if (i < items.length - 1) { i++; doubled = false; picked = null; render(false); api.emit('next'); } return; }
        if (key === 'double') { doubled = true; render(true); api.emit('doubled'); return; }
        if (key.startsWith('opt:')) {
          const id = key.slice(4);
          picked = id;
          const o = it.options.find((x) => x.id === id);
          render(false);
          if (o && o.right) { api.celebrate(); api.emit('chose:right'); } else { api.emit('chose:wrong'); }
        }
      });

      render(false);
      return { destroy() {} };
    },
  });
})();
