// NetCyberAI Labs: कविता की खाली जगह. A poem's line is pinned on the wall chart with one word missing; two word
// slips hang on a string under it, and the right slip is the one that makes the line say what the poem says. When
// it goes in, the word is written into the blank in ink and the thing the line names is drawn beside the chart.
// Config: { lines: [{ id, before, blank, after, bank: [2 words], why: {en,hi}, thing: {en,hi} }] (2-6) }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;

  NCA_T.register({
    id: 'rikt',
    meta: {
      colour: '#7C2D12',
      tier: 'easy',
      name: { en: 'Fill the poem line', hi: 'कविता की पंक्ति भरो' },
      about: { en: 'A poem line hangs on the wall chart with one word missing; choose the slip that makes the line true.',
               hi: 'दीवार पर टँगी तख़्ती पर कविता की एक पंक्ति है जिसमें एक शब्द खाली है; वह पर्ची चुनो जो पंक्ति को सच बनाए।' },
      subjects: 'hindi',
      config: '{ lines: [{ id, before, blank, after, bank: [2 words], why: {en,hi}, thing: {en,hi} }] (2-6) }',
      targets: ['reset', 'tile:<n>'],
      events: ['filled:<id>', 'wrong', 'done', 'reset'],
      notes: 'Tap a hanging slip; the right word is written into the blank and the thing it names appears.',
    },
    css: `
.rk-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.rk-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.rk-key { cursor: pointer; }
.rk-key text { pointer-events: none; }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const DEV = /[\u0900-\u097F]/;
      if (!Array.isArray(c.lines) || c.lines.length < 2 || c.lines.length > 6) e.push('lines: 2 to 6');
      (c.lines || []).forEach((l, i) => {
        const at = 'line ' + (i + 1);
        if (!l.id) e.push(at + ': id');
        ['before', 'blank', 'after'].forEach((k) => { if (!l[k] || !DEV.test(String(l[k]))) e.push(at + ': ' + k + ' must be Devanagari'); });
        if (!Array.isArray(l.bank) || l.bank.length !== 2) e.push(at + ': bank: exactly 2 words');
        else {
          if (!l.bank.some((w) => w === l.blank)) e.push(at + ': the blank word must be in the bank');
          l.bank.forEach((w, j) => { if (!DEV.test(String(w))) e.push(`${at}: bank word ${j + 1} must be Devanagari`); });
        }
        if (!l.why || !l.why.en || !l.why.hi) e.push(at + ': why needs en and hi');
        if (!l.thing || !l.thing.en || !l.thing.hi) e.push(at + ': thing needs en and hi');
      });
      return e;
    },

    keys(config) {
      const c = config || {};
      return { targets: ['reset', ...(c.lines || []).flatMap((_, i) => ['tile:' + i * 2, 'tile:' + (i * 2 + 1)])],
        events: [...(c.lines || []).map((l) => 'filled:' + l.id), 'wrong', 'done', 'reset'] };
    },

    demo: {
      lines: [
        { id: 'l1', before: 'पानी लाई हूँ, ', blank: 'मुँह', after: ' धो लो।', bank: ['मुँह', 'हाथ'],
          clue: { en: 'The mother has brought water in the morning. What does a child do before the day starts?', hi: 'माँ सुबह पानी लेकर आई है। दिन शुरू करने से पहले बच्चा क्या करता है?' },
          why: { en: 'She has brought water to wash the face.', hi: 'वह मुँह धोने के लिए पानी लाई है।' }, thing: { en: 'a brass water pot', hi: 'पीतल का लोटा' } },
        { id: 'l2', before: 'चिड़ियाँ चहक उठीं ', blank: 'पेड़ों', after: ' पर।', bank: ['पेड़ों', 'छतों'],
          clue: { en: 'Where do birds sit and sing, on the roof or up in the branches?', hi: 'चिड़ियाँ कहाँ बैठकर चहकती हैं, छत पर या डालियों पर?' },
          why: { en: 'The birds sing on the trees.', hi: 'चिड़ियाँ पेड़ों पर चहकती हैं।' }, thing: { en: 'a leafy branch', hi: 'पत्तों वाली डाल' } },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const lines = Array.isArray(c.lines) ? c.lines : [];
      let i = 0;
      let wrongAt = -1;
      const calm = reducedMotion();
      const T = (o) => esc(api.t(o));
      const cur = () => lines[Math.min(i, lines.length - 1)] || { before: '', blank: '', after: '', bank: [], why: { en: '', hi: '' }, thing: { en: '', hi: '' } };

      function chip(key, x, y, w, h, label, mat, ink, fs) {
        const r = Math.round(h / 3.2);
        const face = mat === 'brass' ? 'url(#rk-brass)' : 'url(#rk-card)';
        const edge = mat === 'brass' ? '#7A5810' : '#6B4A22';
        const grain = mat === 'brass'
          ? `<rect x="${x + 5}" y="${y + 3}" width="${w - 10}" height="${Math.max(4, h * 0.22)}" rx="${r / 2}" fill="#FFF3C9" opacity=".45"/>`
          : `<path d="M${x + 6} ${y + 5} q${w * 0.3} -2 ${w * 0.55} 0" stroke="#7A5227" stroke-width="1.2" fill="none" opacity=".35"/>`;
        return `<g class="rk-key" data-key="${esc(key)}" role="button" tabindex="0"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${face}" stroke="${edge}" stroke-width="2.2"/>${grain}<text x="${x + w / 2}" y="${y + h / 2 + (fs || 14) / 3}" font-size="${fs || 14}" font-weight="800" text-anchor="middle" fill="${ink}">${label}</text></g>`;
      }

      // a small drawing of the thing the line names, so the word is tied to a real object
      function wrap2(str, max) {
        const s = String(str || '').trim();
        if (s.length <= max) return [s];
        let cut = s.lastIndexOf(' ', max + 10);
        if (cut < max * 0.5) cut = s.indexOf(' ', max - 4);
        if (cut <= 0) return [s];
        return [s.slice(0, cut), s.slice(cut + 1).trim()];
      }

      function thing(id) {
        const box = `<rect x="238" y="150" width="96" height="86" rx="6" fill="#FFFDF9" stroke="#C9B98F" stroke-width="1.6"/>`;
        if (id === 'l1') return `${box}<g>
          <path d="M262 216 q-8 -26 6 -40 q20 -11 40 0 q14 14 6 40 z" fill="url(#rk-brass)" stroke="#7A5810" stroke-width="2"/>
          <ellipse cx="288" cy="176" rx="21" ry="7" fill="#4A3210" stroke="#7A5810" stroke-width="2"/>
          <ellipse cx="288" cy="175" rx="18" ry="5" fill="#6B4A1E"/>
          <path d="M272 188 q-5 12 -1 24" stroke="#FFF3C9" stroke-width="3.4" stroke-linecap="round" opacity=".75" fill="none"/>
          <path d="M266 196 q-14 -4 -16 -12 q10 -2 18 6" fill="url(#rk-brass)" stroke="#7A5810" stroke-width="1.8"/>
          <path d="M282 176 q-7 -20 3 -28" stroke="#7A5810" stroke-width="2.2" fill="none"/>
          <circle cx="286" cy="146" r="3.2" fill="#7A5810"/></g>`;
        if (id === 'l2') return `${box}<g><path d="M254 214 q10 -30 34 -30 q24 0 34 30" stroke="#6B4A2A" stroke-width="5" fill="none"/>
          <g fill="#2F6B45"><ellipse cx="268" cy="182" rx="14" ry="9" transform="rotate(-20 268 182)"/><ellipse cx="300" cy="176" rx="15" ry="9" transform="rotate(18 300 176)"/><ellipse cx="284" cy="198" rx="13" ry="8"/></g></g>`;
        if (id === 'l3') return `${box}<g><circle cx="286" cy="188" r="22" fill="url(#rk-brass)" stroke="#E8A93A" stroke-width="2"/>
          <g stroke="#E8A93A" stroke-width="2.4" stroke-linecap="round"><path d="M286 158 v-8"/><path d="M286 226 v-8"/><path d="M256 188 h-8"/><path d="M316 188 h8"/></g>
          <path d="M232 226 h108" stroke="#8A6A45" stroke-width="3"/></g>`;
        return `${box}<g><path d="M250 206 h72 v18 h-72 z" fill="#CFE0F2" stroke="#7C93AE" stroke-width="1.6"/>
          <path d="M250 214 h72" stroke="#9FB3C9" stroke-width="1.6"/><path d="M256 206 v18 M296 206 v18" stroke="#9FB3C9" stroke-width="1.4"/>
          <ellipse cx="286" cy="196" rx="22" ry="8" fill="#EAF1F8" stroke="#9FB3C9" stroke-width="1.4"/></g>`;
      }

      function render(animate) {
        const it = cur();
        const done = i >= lines.length;
        const bank = it.bank || [];
        const tw = 132;
        root.innerHTML = `
          <div class="rk-wrap">
            <svg class="rk-stage" viewBox="0 0 360 430" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(api.t({ en: 'A poem line pinned on a wall chart with one word missing, two word slips hanging under it', hi: 'दीवार पर टँगी तख़्ती पर एक खाली शब्द वाली कविता की पंक्ति, नीचे डोरी पर दो शब्द-पर्चियाँ' }))}">
              <defs>
                <linearGradient id="rk-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F1E4CB"/><stop offset="1" stop-color="#DFCBA9"/></linearGradient>
                <linearGradient id="rk-card" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4C48E"/><stop offset=".5" stop-color="#CFA76A"/><stop offset="1" stop-color="#B78B4E"/></linearGradient>
                <linearGradient id="rk-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBE7A8"/><stop offset=".45" stop-color="#D8AC3E"/><stop offset="1" stop-color="#A87C1C"/></linearGradient>
                <linearGradient id="rk-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BE9059"/><stop offset=".35" stop-color="#96693A"/><stop offset="1" stop-color="#6B4622"/></linearGradient>
              </defs>
              <rect width="360" height="430" fill="url(#rk-wall)"/>
              <g opacity=".2" fill="#B79A6B"><rect x="0" y="72" width="360" height="2"/><rect x="0" y="120" width="360" height="2"/></g>
              <rect x="0" y="336" width="360" height="94" fill="url(#rk-wood)"/>
              <g stroke="#5B3A1B" stroke-width="1.6" opacity=".28" fill="none"><path d="M14 372 q80 -8 160 0"/><path d="M196 404 q80 -8 150 2"/></g>
              <g>
                <rect x="18" y="24" width="324" height="248" rx="6" fill="#FFFDF9" stroke="#C9B98F" stroke-width="2.4"/>
                <path d="M26 32 h308 v232 h-308 z" fill="none" stroke="#EFE3CB" stroke-width="1.4"/>
                <g fill="#B42318"><circle cx="42" cy="38" r="4"/><circle cx="318" cy="38" r="4"/><circle cx="42" cy="258" r="4"/><circle cx="318" cy="258" r="4"/></g>
                <g stroke="#D9CDB4" stroke-width="1.2" opacity=".8"><path d="M44 120 H316"/><path d="M44 156 H316"/><path d="M44 192 H316"/></g>
                <text x="56" y="106" font-size="18" font-weight="700" fill="#111111" font-family="var(--font-body, system-ui)">${esc(it.before || '')}</text>
                <text x="56" y="106" font-size="18" font-weight="700" fill="#111111">&#160;</text>
                ${(() => {
                  const bx = 56 + Math.round(String(it.before || '').length * 9.9);
                  const word = done ? '' : (it.filled ? it.blank : '');
                  const shown = it.__filled ? it.blank : '';
                  return `<text x="${bx}" y="106" font-size="18" font-weight="800" fill="#B42318">${esc(shown || '')}</text>
                    <path d="M${bx} 114 h${Math.max(48, String(it.blank || '').length * 11.6)}" stroke="#B42318" stroke-width="2" stroke-dasharray="5 4" opacity="${shown ? '.35' : '.8'}"/>
                    <text x="${bx + Math.max(48, String(it.blank || '').length * 11.6) + 6}" y="106" font-size="18" font-weight="700" fill="#111111">${esc(it.after || '')}</text>`;
                })()}
                <text x="180" y="150" font-size="13.5" font-weight="700" text-anchor="middle" fill="#8A7355">${T({ en: 'the poem line, with one word missing', hi: 'कविता की पंक्ति, एक शब्द खाली' })}</text>
                <g opacity="${it.__filled ? '1' : '.55'}">${thing(it.id)}</g>
                ${(() => {
                  const foot = T(done ? { en: 'the poem is whole again', hi: 'कविता फिर पूरी हुई' } : (it.__filled ? it.why : (it.clue || it.why)));
                  const ls = wrap2(foot, 36);
                  return ls.map((ln, k) => `<text x="180" y="${ls.length === 1 ? 252 : 245 + k * 17}" font-size="13.5" font-weight="700" text-anchor="middle" fill="#6B4A22">${ln}</text>`).join('');
                })()}
              </g>
              <g>
                <path d="M24 292 q156 12 312 0" stroke="#8A6A45" stroke-width="2.4" fill="none"/>
                <circle cx="24" cy="292" r="3.4" fill="#6B4622"/><circle cx="336" cy="292" r="3.4" fill="#6B4622"/>
              </g>
              ${bank.map((w, k) => {
                const x = 34 + k * 156;
                return `<g class="rk-key" data-key="tile:${i * 2 + k}" role="button" tabindex="0">
                  <path d="M${x + tw / 2} 292 v8" stroke="#6B4A22" stroke-width="1.6"/>
                  <rect x="${x}" y="300" width="${tw}" height="40" rx="6" fill="url(#rk-card)" stroke="${wrongAt === i * 2 + k ? '#B42318' : '#6B4A22'}" stroke-width="2.2"/>
                  <path d="M${x + 6} 306 q${tw * 0.3} -2 ${tw * 0.55} 0" stroke="#7A5227" stroke-width="1.2" fill="none" opacity=".35"/>
                  <text x="${x + tw / 2}" y="327" font-size="18" font-weight="800" text-anchor="middle" fill="#2A1A06">${esc(w)}</text>
                </g>`;
              }).join('')}
              <rect x="10" y="6" width="${34 + Math.round(api.t({ en: 'line ' + Math.min(i + 1, lines.length) + ' of ' + lines.length, hi: 'पंक्ति ' + Math.min(i + 1, lines.length) + ' / ' + lines.length }).length * 6.6)}" height="22" rx="8" fill="#FFFDF9" stroke="#D9CDB4" stroke-width="1.4"/>
              <text x="19" y="21" font-size="13" font-weight="700" fill="#7A4E00">${T({ en: 'line ' + Math.min(i + 1, lines.length) + ' of ' + lines.length, hi: 'पंक्ति ' + Math.min(i + 1, lines.length) + ' / ' + lines.length })}</text>
              ${chip('reset', 286, 6, 64, 24, '↺ ' + T({ en: 'again', hi: 'फिर से' }), 'wood', '#F7E9D2', 12)}
              <text x="180" y="364" font-size="14.5" font-weight="800" text-anchor="middle" fill="#FFFDF9">${T({ en: 'tap the slip that makes the line true', hi: 'वह पर्ची छुओ जो पंक्ति को सच बनाए' })}</text>
              <text x="180" y="410" font-size="14" font-weight="700" text-anchor="middle" fill="#FFF3D9">${T(done ? { en: 'read the whole poem aloud', hi: 'पूरी कविता ज़ोर से पढ़ो' } : (it.thing || { en: '', hi: '' }))}</text>
            </svg>
          </div>`;
        if (animate && !calm) {
          const el = root.querySelector('.rk-key');
          if (el && el.animate) el.animate([{ opacity: .4 }, { opacity: 1 }], { duration: 260 });
        }
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') { i = 0; wrongAt = -1; lines.forEach((l) => { delete l.__filled; }); render(false); api.emit('reset'); return; }
        if (!key.startsWith('tile:')) return;
        const k = +key.slice(5);
        const it = cur();
        const w = (it.bank || [])[Math.max(0, k - i * 2)];
        if (w === it.blank) {
          it.__filled = true;
          wrongAt = -1;
          render(true);
          api.emit('filled:' + it.id);
          api.record(api.t({ en: 'Filled ' + it.blank, hi: it.blank + ' भरा' }));
          const at = i;
          i++;
          setTimeout(() => { if (i === at + 1) render(false); }, 420);
          if (i >= lines.length) { api.celebrate(); api.emit('done'); }
        } else {
          wrongAt = k;
          render(false);
          api.toast(api.t({ en: 'That word does not fit this line. Read it again.', hi: 'यह शब्द इस पंक्ति में नहीं बैठता। फिर पढ़ो।' }));
          api.emit('wrong');
        }
      });

      render(false);
      return { destroy() {} };
    },
  });
})();
