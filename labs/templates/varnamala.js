// Template: Varnamala. The Devanagari alphabet as a real chart. Three modes: the vowels with their beat count
// (a short vowel lasts one matra, a long one two), the five vargas as a place chart (throat, palate, head, teeth,
// lips) by row type, and the consonants split into sparsha, antahstha and ushma. Every label is computed from the
// letter's own position in the tables below, so the chart and the words cannot disagree.
// Config: { mode: 'vowels' | 'vargas' | 'consonants' }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });
  // Hindi prose uses Devanagari numerals; the numbers drawn as the value being taught stay Latin.
  const D = (n) => String(n).replace(/[0-9]/g, (d) => '०१२३४५६७८९'[+d]);

  // Short vowels last one beat, long vowels two. E and O are always long in Sanskrit.
  const VOWELS = [
    { l: 'अ', long: false }, { l: 'आ', long: true }, { l: 'इ', long: false }, { l: 'ई', long: true },
    { l: 'उ', long: false }, { l: 'ऊ', long: true }, { l: 'ऋ', long: false }, { l: 'ॠ', long: true },
    { l: 'ऌ', long: false }, { l: 'ॡ', long: true }, { l: 'ए', long: true }, { l: 'ऐ', long: true },
    { l: 'ओ', long: true }, { l: 'औ', long: true },
  ];
  const PLACES = [
    { en: 'Throat', hi: 'कण्ठ' }, { en: 'Palate', hi: 'तालु' }, { en: 'Head', hi: 'मूर्धा' },
    { en: 'Teeth', hi: 'दन्त' }, { en: 'Lips', hi: 'ओष्ठ' },
  ];
  const VARGAS = [
    ['क', 'ख', 'ग', 'घ', 'ङ'], ['च', 'छ', 'ज', 'झ', 'ञ'], ['ट', 'ठ', 'ड', 'ढ', 'ण'],
    ['त', 'थ', 'द', 'ध', 'न'], ['प', 'फ', 'ब', 'भ', 'म'],
  ];
  const ROWTYPE = [
    { en: 'first, soft', hi: 'पहला, अल्पप्राण' }, { en: 'second, breathed', hi: 'दूसरा, महाप्राण' },
    { en: 'third, soft', hi: 'तीसरा, अल्पप्राण' }, { en: 'fourth, breathed', hi: 'चौथा, महाप्राण' },
    { en: 'fifth, nasal', hi: 'पाँचवाँ, अनुनासिक' },
  ];
  const ANTASSTHA = ['य', 'र', 'ल', 'व'];
  const USHMA = ['श', 'ष', 'स', 'ह'];

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['mode'].includes(k)) e.push('unknown key: ' + k); });
    const mode = c.mode == null ? 'vowels' : c.mode;
    if (!['vowels', 'vargas', 'consonants'].includes(mode)) e.push("mode: 'vowels', 'vargas' or 'consonants'");
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { mode } };
  }

  const CSS = `.vn-wrap{display:block;width:100%}
html.embed .vn-wrap{height:100%;min-height:0;display:flex;flex-direction:column}
html.embed .vn-wrap>svg{width:100%;height:100%;min-height:0}
.vn-stage{display:block;width:100%;height:auto}
.vn-tap{cursor:pointer}
.vn-beat{transition:width .35s ease}
@media (prefers-reduced-motion: reduce){.vn-beat{transition:none}}`;

  NCA_T.register({
    meta: {
      colour: '#8B3DFF',
      tier: 'mid',
      name: { en: 'Letter chart', hi: 'वर्णमाला' },
      about: { en: 'The Devanagari letters as a real chart: the vowels and how many beats each one lasts, the five vargas by the place in the mouth where they are made, and the consonants in their three families.', hi: 'देवनागरी के अक्षर असली चार्ट में: स्वर और हर एक की मात्रा, मुँह में बनने की जगह के हिसाब से पाँच वर्ग, और व्यञ्जनों के तीन परिवार।' },
      subjects: 'sanskrit 5-8 (varnamala, varga, matra)',
      config: "{ mode: 'vargas' }",
      targets: ['cell:*', 'again'],
      events: ['picked', 'done'],
      notes: 'A vowel lasts one beat or two by its own row in the table; a consonant is placed by its column (place in the mouth) and its row (soft, breathed, nasal), both computed from its index in the varga grid.',
    },
    id: 'varnamala',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys() { return { targets: ['cell:*', 'again'], events: ['picked', 'done'] }; },
    demo: { mode: 'vargas' },
    mount(root, config, api) {
      const t = (x) => api.t(x);
      const m = analyse(config).m;
      let picked = null, heard = new Set(), dead = false;

      root.innerHTML = '<div class="vn-wrap"><svg class="vn-stage" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg></div>';
      const wrap = root.querySelector('.vn-wrap');
      const svg = root.querySelector('svg');

      const INK = '#1C1B1A', DIM = '#6B6152', PURPLE = '#6D28D9', GOLD = '#B08A4F';
      const head = (W, en, hi, right) => `<text x="10" y="22" font-size="14" font-weight="800" fill="${INK}">${esc(t(T(en, hi)))}</text>` +
        (right ? `<text x="${W - 10}" y="22" font-size="11" text-anchor="end" fill="${DIM}">${esc(t(right))}</text>` : '');

      function pick(key, label) {
        picked = key;
        if (!heard.has(key)) { heard.add(key); api.record(T('Looked at ', 'देखा ') + label); }
        api.emit('picked');
        if (heard.size === cells()) api.emit('done');
        draw();
      }
      const cells = () => (m.mode === 'vowels' ? VOWELS.length : m.mode === 'vargas' ? 25 : 33);

      function drawVowels(W, H) {
        const short = VOWELS.filter((v) => !v.long), long = VOWELS.filter((v) => v.long);
        let b = head(W, 'Vowels: short and long', 'स्वर: ह्रस्व और दीर्घ', T('14 vowels', D(14) + ' स्वर'));
        const bandTop = 36, bandH = (H - 44 - bandTop - 8) / 2;
        const row = (list, y, name, colour) => {
          let s = `<rect x="8" y="${y}" width="${W - 16}" height="${bandH}" rx="12" fill="${colour}14" stroke="${colour}55"/>`;
          s += `<text x="16" y="${y + 17}" font-size="12" font-weight="800" fill="${colour}">${esc(t(name))}</text>`;
          const n = list.length, cw = (W - 34) / n;
          list.forEach((v, i) => {
            const x = 16 + i * cw, cy = y + 24, on = picked === 'cell:' + v.l;
            const beats = v.long ? 2 : 1;
            s += `<g class="vn-tap" data-key="cell:${v.l}" role="button" tabindex="0" aria-label="${esc(v.l)}">`;
            s += `<rect x="${x + 1}" y="${cy}" width="${cw - 3}" height="${bandH - 34}" rx="9" fill="${on ? colour : '#FFFFFF'}" stroke="${on ? colour : '#E3DAC8'}" stroke-width="${on ? 2.4 : 1.2}"/>`;
            s += `<text x="${x + cw / 2}" y="${cy + (bandH - 34) / 2 + 9}" font-size="${Math.min(26, cw * 0.62).toFixed(0)}" font-weight="700" text-anchor="middle" fill="${on ? '#FFFFFF' : INK}">${esc(v.l)}</text>`;
            for (let k = 0; k < beats; k++) {
              const bw = (cw - 8) / 2 - 2;
              s += `<rect class="vn-beat" x="${x + 4 + k * (bw + 3)}" y="${cy + bandH - 52}" width="${bw}" height="7" rx="3.5" fill="${on || heard.has('cell:' + v.l) ? colour : '#DDD6C8'}"/>`;
            }
            s += `<text x="${x + cw / 2}" y="${cy + bandH - 57}" font-size="10" text-anchor="middle" fill="${DIM}">${beats}</text>`;
            s += '</g>';
          });
          return s;
        };
        b += row(short, bandTop, T('Short: one beat', 'ह्रस्व: एक मात्रा'), PURPLE);
        b += row(long, bandTop + bandH + 8, T('Long: two beats', 'दीर्घ: दो मात्रा'), '#0F766E');
        const sel = VOWELS.find((v) => picked === 'cell:' + v.l);
        b += `<text x="10" y="${H - 10}" font-size="12" font-weight="700" fill="${GOLD}">${esc(sel ? t(T(`${sel.l} lasts ${sel.long ? 2 : 1} beat${sel.long ? 's' : ''}`, `${sel.l} ${sel.long ? 'दो मात्रा' : 'एक मात्रा'} चलता है`)) : t(T('Tap a vowel and count its beats.', 'किसी स्वर को दबाओ और उसकी मात्रा गिनो।')))}</text>`;
        return b;
      }

      function drawVargas(W, H) {
        let b = head(W, 'Five vargas, five places', 'पाँच वर्ग, पाँच जगह', T('25 stops', D(25) + ' स्पर्श'));
        const gut = 62, top = 52, bot = H - 42;
        const cw = (W - gut - 8) / 5, ch = (bot - top) / 5;
        for (let ci = 0; ci < 5; ci++) {
          const x = gut + ci * cw;
          b += `<text x="${(x + cw / 2).toFixed(1)}" y="${top - 12}" font-size="13" font-weight="800" text-anchor="middle" fill="${PURPLE}">${ci + 1}</text>`;
        }
        VARGAS.forEach((varga, ci) => {
          const y = top + ci * ch;
          b += `<rect x="8" y="${(y + 2).toFixed(1)}" width="${W - 16}" height="${(ch - 5).toFixed(1)}" rx="10" fill="${ci % 2 ? '#FFFFFF' : '#F7F5EF'}"/>`;
          b += `<text x="${gut - 10}" y="${(y + ch / 2 + 5).toFixed(1)}" font-size="12" font-weight="800" text-anchor="end" fill="${PURPLE}">${esc(t(PLACES[ci]))}</text>`;
          varga.forEach((l, ri) => {
            const x = gut + ri * cw, on = picked === 'cell:' + l;
            b += `<g class="vn-tap" data-key="cell:${l}" role="button" tabindex="0" aria-label="${esc(l)}">`;
            b += `<rect x="${(x + 3).toFixed(1)}" y="${(y + 5).toFixed(1)}" width="${(cw - 6).toFixed(1)}" height="${(ch - 11).toFixed(1)}" rx="9" fill="${on ? PURPLE : '#FFFFFF'}" stroke="${on ? PURPLE : '#E3DAC8'}" stroke-width="${on ? 2.4 : 1.1}"/>`;
            b += `<text x="${(x + cw / 2).toFixed(1)}" y="${(y + ch / 2 + 11).toFixed(1)}" font-size="${Math.min(30, ch * 0.34).toFixed(0)}" font-weight="700" text-anchor="middle" fill="${on ? '#FFFFFF' : INK}">${esc(l)}</text>`;
            b += '</g>';
          });
        });
        const sel = picked && picked.startsWith('cell:') ? picked.slice(5) : null;
        let plate = t(T('Columns 1-5: soft, breathed, soft, breathed, nasal.', 'स्तंभ 1-5: अल्पप्राण, महाप्राण, अल्पप्राण, महाप्राण, अनुनासिक।'));
        if (sel) {
          const ci = VARGAS.findIndex((v) => v.includes(sel)), ri = VARGAS[ci].indexOf(sel);
          plate = t(T(`${sel}: varga ${ci + 1} (${PLACES[ci].en.toLowerCase()}), column ${ri + 1}, ${ROWTYPE[ri].en}`,
            `${sel}: ${D(ci + 1)} वर्ग (${PLACES[ci].hi}), ${D(ri + 1)} स्तंभ, ${ROWTYPE[ri].hi}`));
        }
        b += `<text x="10" y="${H - 16}" font-size="12" font-weight="700" fill="${GOLD}">${esc(plate)}</text>`;
        return b;
      }

      function drawConsonants(W, H) {
        let b = head(W, 'Three families of consonants', 'व्यञ्जनों के तीन परिवार', T('33 consonants', D(33) + ' व्यञ्जन'));
        const bands = [
          { name: T('Stops: five vargas of five', 'स्पर्श: पाँच वर्ग, पाँच-पाँच'), list: [].concat(...VARGAS), colour: PURPLE },
          { name: T('Semivowels: four', 'अन्तःस्थ: चार'), list: ANTASSTHA, colour: '#0F766E' },
          { name: T('Sibilants and h: four', 'ऊष्म: चार'), list: USHMA, colour: '#B45309' },
        ];
        const top = 34, gap = 8, bandH = (H - top - 30 - gap * 2) / 3;
        bands.forEach((band, bi) => {
          const y = top + bi * (bandH + gap);
          b += `<rect x="8" y="${y}" width="${W - 16}" height="${bandH}" rx="12" fill="${band.colour}12" stroke="${band.colour}44"/>`;
          b += `<text x="16" y="${y + 16}" font-size="11" font-weight="800" fill="${band.colour}">${esc(t(band.name))} — ${band.list.length}</text>`;
          const n = band.list.length, per = n > 8 ? 13 : n, rows = Math.ceil(n / per);
          const cw = (W - 32) / per, ch = (bandH - 24) / rows;
          band.list.forEach((l, i) => {
            const x = 16 + (i % per) * cw, cy = y + 22 + Math.floor(i / per) * ch, on = picked === 'cell:' + l;
            b += `<g class="vn-tap" data-key="cell:${l}" role="button" tabindex="0" aria-label="${esc(l)}">`;
            b += `<rect x="${x + 2}" y="${cy + 1}" width="${cw - 4}" height="${ch - 3}" rx="8" fill="${on ? band.colour : '#FFFFFF'}" stroke="${on ? band.colour : '#E3DAC8'}" stroke-width="${on ? 2.4 : 1.1}"/>`;
            b += `<text x="${x + cw / 2}" y="${cy + ch / 2 + 7}" font-size="${Math.min(18, ch * 0.5).toFixed(0)}" font-weight="700" text-anchor="middle" fill="${on ? '#FFFFFF' : INK}">${esc(l)}</text></g>`;
          });
        });
        const sel = picked && picked.startsWith('cell:') ? picked.slice(5) : null;
        let plate = t(T('Tap a consonant to see which family it belongs to.', 'व्यञ्जन दबाओ, देखो वह किस परिवार का है।'));
        if (sel) {
          const ci = VARGAS.findIndex((v) => v.includes(sel));
          plate = ci >= 0
            ? t(T(`${sel}: stop, varga ${ci + 1}, ${PLACES[ci].en.toLowerCase()}`, `${sel}: स्पर्श, ${ci + 1} वर्ग, ${PLACES[ci].hi}`))
            : ANTASSTHA.includes(sel) ? t(T(`${sel}: semivowel`, `${sel}: अन्तःस्थ`)) : t(T(`${sel}: sibilant or h`, `${sel}: ऊष्म`));
        }
        b += `<text x="10" y="${H - 10}" font-size="12" font-weight="700" fill="${GOLD}">${esc(plate)}</text>`;
        return b;
      }

      function draw() {
        if (dead) return;
        const W = 370, H = 421;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.innerHTML = m.mode === 'vowels' ? drawVowels(W, H) : m.mode === 'vargas' ? drawVargas(W, H) : drawConsonants(W, H);
      }

      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const key = g.getAttribute('data-key');
        if (key === 'again') { picked = null; heard = new Set(); draw(); return; }
        pick(key, key.slice(5));
      }

      svg.addEventListener('click', tap);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } });
      const ro = new ResizeObserver(() => draw());
      ro.observe(wrap);
      draw();
      return { destroy() { dead = true; ro.disconnect(); svg.removeEventListener('click', tap); }, state() { return { picked, heard: [...heard] }; } };
    },
  });
})();
