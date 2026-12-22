// NetCyberAI Labs: उल्टा तराज़ू. A word sits in one pan of a balance; the child puts a word in the other pan
// and the beam tells the truth: the opposite word levels it, anything else tips it down. The interaction is the
// meaning relation itself, so a विलोम शब्द is felt as a balance, not read as a pair of cards.
// Config: { items: [{ id, word, options: [3–4 Hindi words, the opposite among them], answer: index,
//           why: {en,hi} }] (1–4), note?: {en,hi} }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const W = 360, H = 430;

  NCA_T.register({
    id: 'ulta',
    meta: {
      colour: '#0F766E',
      tier: 'easy',
      name: { en: 'The opposite balance', hi: 'उल्टा तराज़ू' },
      about: { en: 'A word sits in one pan; the beam stays level only when the opposite word goes in the other pan.',
               hi: 'एक पलड़े में शब्द रखा है; तराज़ू सिर्फ़ तब बराबर रहता है जब दूसरे पलड़े में उसका उल्टा शब्द आए।' },
      subjects: 'hindi',
      config: '{ items: [{ id, word, options: [3-4 Hindi words, the opposite among them], answer: index, why: {en,hi} }] (1-4), note?: {en,hi} }',
      targets: ['opt:<n>', 'next', 'reset'],
      events: ['chose:right', 'chose:wrong', 'next', 'reset'],
      notes: 'Tap a word to put it in the empty pan; the beam tips for anything that is not the opposite.',
    },
    css: `
.ul-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.ul-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.ul-key { cursor: pointer; }
.ul-key text { pointer-events: none; }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const DEV = /[\u0900-\u097F]/;
      if (!Array.isArray(c.items) || c.items.length < 1 || c.items.length > 4) e.push('items: 1 to 4');
      (c.items || []).forEach((it, i) => {
        const at = 'item ' + (i + 1);
        if (!it.id) e.push(at + ': id');
        if (!it.word || !DEV.test(String(it.word))) e.push(at + ': word must be a Hindi word');
        if (!Array.isArray(it.options) || it.options.length < 3 || it.options.length > 4) e.push(at + ': options: 3 or 4 words');
        else {
          it.options.forEach((w, j) => { if (!DEV.test(String(w))) e.push(`${at}: option ${j + 1} must be a Hindi word`); });
          if (new Set(it.options).size !== it.options.length) e.push(at + ': each option once');
          if (!Number.isInteger(it.answer) || it.answer < 0 || it.answer >= it.options.length) e.push(at + ': answer must be an option index');
          if (it.options[it.answer] === it.word) e.push(at + ': the answer must not be the word itself');
        }
        if (!it.why || !it.why.en || !it.why.hi) e.push(at + ': why needs en and hi');
      });
      return e;
    },

    keys() {
      return { targets: ['opt:*', 'next', 'reset'], events: ['chose:right', 'chose:wrong', 'next', 'reset'] };
    },

    demo: {
      items: [
        { id: 'andhera', word: 'अंधकार', options: ['उजाला', 'कमरा', 'सुबह'], answer: 0, why: { en: 'Darkness balances only with light.', hi: 'अंधकार का उल्टा उजाला ही है।' } },
        { id: 'thanda', word: 'ठंडा', options: ['पानी', 'गरम', 'हवा'], answer: 1, why: { en: 'Cold balances with hot.', hi: 'ठंडे का उल्टा गरम होता है।' } },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const items = Array.isArray(c.items) ? c.items : [];
      let i = 0;
      let chosen = null;
      const calm = reducedMotion();
      const T = (o) => esc(api.t(o));
      const cur = () => items[Math.min(i, items.length - 1)] || { word: '—', options: [], answer: 0, why: { en: '', hi: '' } };

      // A control is a real object on the table: a wooden card with grain, or a brass plate with a bevel.
      function chip(key, x, y, w, h, label, mat, ink, fs) {
        const r = Math.round(h / 3.2);
        const face = mat === 'brass' ? 'url(#ul-brasscard)' : 'url(#ul-woodcard)';
        const edge = mat === 'brass' ? '#7A5810' : '#6B4A22';
        const grain = mat === 'brass'
          ? `<rect x="${x + 5}" y="${y + 3}" width="${w - 10}" height="${Math.max(4, h * 0.22)}" rx="${r / 2}" fill="#FFF3C9" opacity=".45"/>
             <path d="M${x + 10} ${y + h - 7} H${x + w - 10}" stroke="#8A6416" stroke-width="1.6" opacity=".5"/>`
          : `<path d="M${x + 8} ${y + h * 0.34} q${w * 0.28} -3 ${w * 0.5} 0 q${w * 0.2} 2 ${w * 0.36} -1" stroke="#7A5227" stroke-width="1.4" fill="none" opacity=".45"/>
             <path d="M${x + 10} ${y + h * 0.66} q${w * 0.3} 3 ${w * 0.58} -1" stroke="#7A5227" stroke-width="1.2" fill="none" opacity=".35"/>`;
        return `<g class="ul-key" data-key="${esc(key)}" role="button" tabindex="0">
          <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${face}" stroke="${edge}" stroke-width="2.2"/>
          ${grain}
          <text x="${x + w / 2}" y="${y + h / 2 + (fs || 14) / 3}" font-size="${fs || 14}" font-weight="800" text-anchor="middle" fill="${ink}">${label}</text>
        </g>`;
      }

      function render(animate) {
        const it = cur();
        const right = chosen ? chosen.right : false;
        const tilt = chosen ? (right ? 0 : 9) : 0;
        const opts = it.options || [];
        const ow = Math.floor((328 - (opts.length - 1) * 6) / Math.max(1, opts.length));
        root.innerHTML = `
          <div class="ul-wrap">
            <svg class="ul-stage" viewBox="0 0 360 430" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(api.t({ en: 'A brass balance on a wooden table, a word in each pan', hi: 'लकड़ी की मेज़ पर पीतल का तराज़ू, दोनों पलड़ों में एक शब्द' }))}">
              <defs>
                <linearGradient id="ul-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4E6C8"/><stop offset="1" stop-color="#E7D3AE"/></linearGradient>
                <linearGradient id="ul-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6DC94"/><stop offset=".45" stop-color="#C99A2E"/><stop offset="1" stop-color="#8A6416"/></linearGradient>
                <linearGradient id="ul-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B98A55"/><stop offset=".35" stop-color="#96693A"/><stop offset="1" stop-color="#6E4A26"/></linearGradient>
                <linearGradient id="ul-sack" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2E3C6"/><stop offset="1" stop-color="#CFB48A"/></linearGradient>
                <linearGradient id="ul-woodcard" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4C48E"/><stop offset=".5" stop-color="#CFA76A"/><stop offset="1" stop-color="#B78B4E"/></linearGradient>
                <linearGradient id="ul-brasscard" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBE7A8"/><stop offset=".45" stop-color="#D8AC3E"/><stop offset="1" stop-color="#A87C1C"/></linearGradient>
              </defs>
              <rect width="360" height="430" fill="url(#ul-wall)"/>
              <g opacity=".2" fill="#B79A6B"><rect x="0" y="86" width="360" height="2"/><rect x="0" y="120" width="360" height="2"/></g>
              <g>
                <rect x="26" y="62" width="96" height="76" rx="3" fill="none" stroke="#8A6A45" stroke-width="7"/>
                <rect x="29" y="65" width="90" height="70" fill="#BFD8EC"/>
                <circle cx="60" cy="92" r="12" fill="#FFE7A8"/>
                <path d="M29 118 q24 -12 46 -2 q22 10 44 -2 v21 H29 z" fill="#8FB07A"/>
                <path d="M74 65 v70 M29 100 h90" stroke="#8A6A45" stroke-width="4"/>
                <rect x="20" y="136" width="108" height="7" rx="3" fill="#6E5233"/>
              </g>
              <g>
                <rect x="252" y="96" width="84" height="10" rx="3" fill="#8A6A45"/>
                <path d="M262 96 v-34 h64 v34" fill="none" stroke="#8A6A45" stroke-width="5"/>
                <rect x="266" y="66" width="20" height="26" rx="2" fill="#D8A24A"/>
                <rect x="290" y="74" width="26" height="18" rx="2" fill="#B4653F"/>
              </g>
              <text x="180" y="30" font-size="13" font-weight="700" text-anchor="middle" fill="#7A4E00">${T(right ? { en: 'level: the meanings are opposite', hi: 'बराबर: अर्थ उल्टे हैं' } : { en: 'which word makes it level?', hi: 'कौन-सा शब्द इसे बराबर करेगा?' })}</text>
              <rect x="0" y="292" width="360" height="26" fill="url(#ul-wood)"/>
              <rect x="0" y="318" width="360" height="112" fill="#7E5730"/>
              <g stroke="#5B3A1B" stroke-width="1.6" opacity=".3" fill="none"><path d="M14 336 q60 -6 120 0"/><path d="M190 402 q70 -6 140 2"/></g>
              <ellipse cx="180" cy="296" rx="74" ry="8" fill="#5B3A1B" opacity=".3"/>
              <path d="M146 292 L156 268 L204 268 L214 292 Z" fill="url(#ul-brass)" stroke="#7A5810" stroke-width="2"/>
              <ellipse cx="180" cy="268" rx="26" ry="6" fill="#E4C071" stroke="#7A5810" stroke-width="1.8"/>
              <rect x="175" y="152" width="10" height="118" rx="4" fill="url(#ul-brass)" stroke="#7A5810" stroke-width="1.5"/>
              <g id="ul-beam" transform="rotate(${tilt} 180 156)">
                <rect x="60" y="150" width="240" height="10" rx="5" fill="url(#ul-brass)" stroke="#7A5810" stroke-width="1.6"/>
                <circle cx="180" cy="156" r="8" fill="#E4C071" stroke="#7A5810" stroke-width="2"/>
                <g stroke="#8A6416" stroke-width="1.6" fill="none"><path d="M88 160 L58 228"/><path d="M88 160 L88 228"/><path d="M88 160 L118 228"/><path d="M272 160 L242 228"/><path d="M272 160 L272 228"/><path d="M272 160 L302 228"/></g>
                <g>
                  <path d="M50 228 h76 l-10 20 h-56 z" fill="url(#ul-brass)" stroke="#7A5810" stroke-width="1.8"/>
                  <ellipse cx="88" cy="228" rx="38" ry="7" fill="#E4C071" stroke="#7A5810" stroke-width="1.5"/>
                  <path d="M58 208 q6 -18 30 -18 q24 0 30 18 q2 7 -5 7 h-50 q-7 0 -5 -7 z" fill="url(#ul-sack)" stroke="#9C7B4A" stroke-width="1.5"/>
                  <text x="88" y="204" font-size="13" font-weight="800" text-anchor="middle" fill="#3B2A14">${esc(it.word || '')}</text>
                </g>
                <g>
                  <path d="M234 228 h76 l-10 20 h-56 z" fill="url(#ul-brass)" stroke="#7A5810" stroke-width="1.8"/>
                  <ellipse cx="272" cy="228" rx="38" ry="7" fill="${chosen ? (right ? '#D8EFDF' : '#F3D6D2') : '#E4C071'}" stroke="#7A5810" stroke-width="1.5"/>
                  ${chosen ? `<path d="M242 208 q6 -18 30 -18 q24 0 30 18 q2 7 -5 7 h-50 q-7 0 -5 -7 z" fill="url(#ul-sack)" stroke="${right ? '#0F766E' : '#B42318'}" stroke-width="2"/>
                  <text x="272" y="204" font-size="13" font-weight="800" text-anchor="middle" fill="#3B2A14">${esc(it.options[chosen.index])}</text>` : `<text x="272" y="212" font-size="18" font-weight="800" text-anchor="middle" fill="#8A6416">?</text>`}
                </g>
                <path d="M180 162 v14" stroke="#7A5810" stroke-width="3"/>
                <path d="M176 176 h8 l-4 10 z" fill="#7A5810"/>
              </g>
              ${opts.map((w, j) => chip('opt:' + j, 16 + j * (ow + 6), 330, ow, 40, esc(w), 'wood', '#33230F', 15)).join('')}
              ${chip('next', 16, 378, 200, 42, T({ en: 'Next word', hi: 'अगला शब्द' }) + ' →', 'brass', '#3B2A14', 15)}
              ${chip('reset', 228, 378, 116, 42, '↺ ' + T({ en: 'again', hi: 'फिर से' }), 'wood', '#33230F', 14)}
            </svg>
          </div>`;
        if (animate && !calm) {
          const beam = root.querySelector('#ul-beam');
          if (beam && beam.animate) beam.animate([{ transform: `rotate(${chosen && chosen.right ? -7 : 0}deg)` }, { transform: `rotate(${tilt}deg)` }], { duration: 520, easing: 'cubic-bezier(.3,1.3,.4,1)' });
        }
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        const it = cur();
        if (key === 'reset') { i = 0; chosen = null; render(false); api.emit('reset'); return; }
        if (key === 'next') { if (i < items.length - 1) { i++; chosen = null; render(false); api.emit('next'); } return; }
        if (key.startsWith('opt:')) {
          const j = +key.slice(4);
          chosen = { index: j, right: j === it.answer };
          render(true);
          if (chosen.right) { api.celebrate(); api.emit('chose:right'); } else { api.emit('chose:wrong'); }
          api.record(api.t({ en: 'Chose ' + it.options[j], hi: it.options[j] + ' चुना' }));
        }
      });

      render(false);
      return { destroy() {} };
    },
  });
})();
