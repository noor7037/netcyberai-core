// NetCyberAI Labs: वाक्य जोड़ो. Word tiles sit below a line; the child taps them and each one flies up into the
// sentence. The line only reads when the order makes sense, so word order is felt as a build, not a quiz.
// Config: { words: ['पेड़','हमें','छाया','देता','है'] (4–7, in the right order), answer: 'the full sentence',
//           rule: {en,hi}, note?: {en,hi} }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const W = 360, H = 430;
  // the tray is dealt scrambled, and never opens already in the answer order
  function dealTray(n) {
    const a = [];
    for (let i = 0; i < n; i++) a.push(i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    let same = true;
    for (let i = 0; i < n; i++) if (a[i] !== i) { same = false; break; }
    if (same && n > 1) { const t = a[0]; a[0] = a[1]; a[1] = t; }
    return a;
  }


  NCA_T.register({
    id: 'vakya',
    meta: {
      colour: '#6D28D9',
      tier: 'medium',
      name: { en: 'Build the sentence', hi: 'वाक्य जोड़ो' },
      about: { en: 'Word tiles lie on the desk; tap them and each one goes up on the slate, and the line reads only when the order works.',
               hi: 'मेज़ पर शब्द रखे हैं; छुओ और हर शब्द स्लेट पर चढ़ता है, और क्रम सही होने पर ही लाइन पढ़ी जाती है।' },
      subjects: 'hindi',
      config: '{ words: [4-7 Hindi words in the right order], answer: "the whole sentence", rule: {en,hi}, note?: {en,hi} }',
      targets: ['undo', 'reset', 'word:<n>'],
      events: ['placed:<n>', 'complete', 'undo', 'reset'],
      notes: 'Tap a tile to place it; tap Take one back to lift the last word off the slate.',
    },
    css: `
.vk-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; }
.vk-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.vk-key { cursor: pointer; }
.vk-key text { pointer-events: none; }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const DEV = /[\u0900-\u097F]/;
      if (!Array.isArray(c.words) || c.words.length < 4 || c.words.length > 7) e.push('words: 4 to 7 tiles');
      else c.words.forEach((w, i) => { if (!DEV.test(String(w))) e.push('tile ' + (i + 1) + ' must be a Hindi word'); });
      if (!c.answer || !DEV.test(String(c.answer))) e.push('answer must be the sentence in Devanagari');
      else if (Array.isArray(c.words) && c.words.join(' ') !== String(c.answer).replace(/\s+/g, ' ').trim()) e.push('answer must be the words in the given order, joined by spaces');
      if (!c.rule || !c.rule.en || !c.rule.hi) e.push('rule needs en and hi');
      return e;
    },

    keys(config) {
      const c = config || {};
      return {
        targets: ['undo', 'reset', ...(c.words || []).map((_, i) => 'word:' + i)],
        events: ['placed:*', 'complete', 'undo', 'reset'],
      };
    },

    demo: {
      words: ['पेड़', 'हमें', 'छाया', 'देता', 'है'],
      answer: 'पेड़ हमें छाया देता है',
      rule: { en: 'Who first, then whom, then the doing word, then the helping word.', hi: 'पहले करने वाला, फिर जिसके लिए, फिर काम का शब्द, फिर सहायक शब्द।' },
    },

    mount(root, config, api) {
      const c = config || {};
      const words = Array.isArray(c.words) ? c.words : [];
      const answer = String(c.answer || '').replace(/\s+/g, ' ').trim();
      let placed = [];
      let tray = dealTray(words.length);
      const calm = reducedMotion();
      function chip(key, x, y, w, h, label, mat, ink, fs) {
        const r = Math.round(h / 3.2);
        const face = mat === 'brass' ? 'url(#vk-brass)' : 'url(#vk-card)';
        const edge = mat === 'brass' ? '#7A5810' : '#6B4A22';
        const grain = mat === 'brass'
          ? `<rect x="${x + 5}" y="${y + 3}" width="${w - 10}" height="${Math.max(4, h * 0.22)}" rx="${r / 2}" fill="#FFF3C9" opacity=".45"/><path d="M${x + 10} ${y + h - 7} H${x + w - 10}" stroke="#8A6416" stroke-width="1.6" opacity=".5"/>`
          : `<path d="M${x + 6} ${y + 5} q${w * 0.3} -2 ${w * 0.55} 0 q${w * 0.2} 2 ${w * 0.34} -1" stroke="#7A5227" stroke-width="1.2" fill="none" opacity=".4"/>
             <path d="M${x + 8} ${y + h - 5} q${w * 0.28} 2 ${w * 0.5} 0" stroke="#7A5227" stroke-width="1.2" fill="none" opacity=".35"/>`;
        return `<g class="vk-key" data-key="${esc(key)}" role="button" tabindex="0"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${face}" stroke="${edge}" stroke-width="2.2"/>${grain}<text x="${x + w / 2}" y="${y + h / 2 + (fs || 14) / 3}" font-size="${fs || 14}" font-weight="800" text-anchor="middle" fill="${ink}">${label}</text></g>`;
      }

      function render(lastIndex) {
        const used = new Set(placed);
        const line = placed.map((i) => words[i]).join(' ');
        const done = line === answer && placed.length === words.length;
        const toks = line ? line.split(' ') : [];
        const rows = [];
        let cur = '';
        for (const w of toks) {
          const t = cur ? cur + ' ' + w : w;
          if (t.length * 10.2 > 250 && cur) { rows.push(cur); cur = w; } else { cur = t; }
        }
        if (cur) rows.push(cur);
        const chalk = rows.length ? rows : [api.t({ en: 'tap the words below', hi: 'नीचे के शब्द छुओ' })];
        const tw = Math.floor((328 - (words.length - 1) * 6) / Math.max(1, words.length));
        const tiles = tray.map((k, pos) => {
          const w = words[k];
          const x = 16 + pos * (tw + 6), on = used.has(k);
          return `<g class="vk-key" data-key="word:${k}" role="button" tabindex="0" opacity="${on ? '.3' : '1'}">
            <rect x="${x}" y="300" width="${tw}" height="40" rx="7" fill="url(#vk-card)" stroke="#6B4A22" stroke-width="2"/>
            <path d="M${x + 5} 306 q${tw * 0.3} -2 ${tw * 0.55} 0" stroke="#7A5227" stroke-width="1.1" fill="none" opacity=".35"/>
            <text x="${x + tw / 2}" y="326" font-size="${tw < 52 ? 13 : 15}" font-weight="800" text-anchor="middle" fill="#33230F">${esc(w)}</text>
          </g>`;
        }).join('');
        root.innerHTML = `
          <div class="vk-wrap">
            <svg class="vk-stage" viewBox="0 0 360 430" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(api.t({ en: 'A slate on a wooden desk with the sentence written in chalk', hi: 'लकड़ी की मेज़ पर स्लेट, चॉक से लिखा वाक्य' }))}">
              <defs>
                <linearGradient id="vk-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3E7D0"/><stop offset="1" stop-color="#E3D2B2"/></linearGradient>
                <linearGradient id="vk-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BC8E58"/><stop offset=".3" stop-color="#96693A"/><stop offset="1" stop-color="#6B4622"/></linearGradient>
                <linearGradient id="vk-slate" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3B4A42"/><stop offset=".5" stop-color="#2C3A34"/><stop offset="1" stop-color="#222C28"/></linearGradient>
                <linearGradient id="vk-frame" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9793F"/><stop offset="1" stop-color="#6E4A26"/></linearGradient>
                <linearGradient id="vk-card" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4C48E"/><stop offset=".5" stop-color="#CFA76A"/><stop offset="1" stop-color="#B78B4E"/></linearGradient>
                <linearGradient id="vk-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBE7A8"/><stop offset=".45" stop-color="#D8AC3E"/><stop offset="1" stop-color="#A87C1C"/></linearGradient>
              </defs>
              <rect width="360" height="430" fill="url(#vk-wall)"/>
              <g opacity=".18" fill="#B79A6B"><rect x="0" y="60" width="360" height="2"/><rect x="0" y="96" width="360" height="2"/></g>
              <rect x="0" y="286" width="360" height="144" fill="url(#vk-wood)"/>
              <g stroke="#5B3A1B" stroke-width="1.6" opacity=".3" fill="none"><path d="M18 406 q70 -8 140 0"/><path d="M190 418 q80 -8 160 2"/></g>
              <ellipse cx="180" cy="290" rx="150" ry="8" fill="#5B3A1B" opacity=".25"/>
              <g>
                <rect x="30" y="34" width="300" height="240" rx="10" fill="url(#vk-frame)" stroke="#4F3418" stroke-width="2"/>
                <rect x="42" y="46" width="276" height="216" rx="5" fill="url(#vk-slate)"/>
                ${chalk.map((r, k) => `<text x="180" y="${112 + k * 30}" font-size="${rows.length ? 19 : 14}" font-weight="700" text-anchor="middle" fill="${rows.length ? '#F4F7F2' : '#9FB0A6'}" font-family="var(--font-display, system-ui)">${esc(r)}</text>`).join('')}
                <path d="M58 236 h244" stroke="#F4F7F2" stroke-width="1.4" opacity=".18"/>
                <text x="180" y="256" font-size="11" text-anchor="middle" fill="#BFCFC5">${esc(api.t(done ? c.rule : (c.note || { en: 'read the line aloud after each word', hi: 'हर शब्द के बाद लाइन ज़ोर से पढ़ो' })))}</text>
              </g>
              <rect x="10" y="6" width="${34 + Math.round(api.t({ en: 'words placed ' + placed.length + ' of ' + words.length, hi: 'शब्द ' + placed.length + ' / ' + words.length }).length * 6.4)}" height="22" rx="8" fill="#FFFDF9" stroke="#D9CDB4" stroke-width="1.4"/>
              <text x="19" y="21" font-size="12" font-weight="700" fill="#6D28D9">${esc(api.t({ en: 'words placed ' + placed.length + ' of ' + words.length, hi: 'शब्द ' + placed.length + ' / ' + words.length }))}</text>
              ${tiles}
              ${chip('undo', 16, 352, 196, 42, '↶ ' + esc(api.t({ en: 'Take one back', hi: 'एक शब्द हटाओ' })), 'brass', '#3B2A14', 14)}
              ${chip('reset', 224, 352, 120, 42, '↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })), 'wood', '#F7E9D2', 14)}
              <text x="180" y="418" font-size="12" text-anchor="middle" fill="#F7E9D2">${esc(api.t({ en: 'the words on the desk are your sentence', hi: 'मेज़ पर रखे शब्द ही तुम्हारा वाक्य हैं' }))}</text>
            </svg>
          </div>`;
        if (lastIndex != null && !calm) {
          const el = root.querySelector('[data-tile="' + lastIndex + '"]');
          if (el && el.animate) el.animate([{ transform: 'translateY(-26px)', opacity: .2 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 340, easing: 'cubic-bezier(.2,1.3,.4,1)' });
        }
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'undo') { if (placed.length) { placed.pop(); render(); api.emit('undo'); } return; }
        if (key === 'reset') { placed = []; tray = dealTray(words.length); render(); api.emit('reset'); return; }
        if (key.startsWith('word:')) {
          const i = +key.slice(5);
          if (placed.indexOf(i) >= 0) return;
          placed.push(i);
          render(i);
          api.emit('placed:' + i);
          const line = placed.map((k) => words[k]).join(' ');
          api.record(api.t({ en: 'Line now: ' + line, hi: 'अब लाइन: ' + line }));
          if (line === answer && placed.length === words.length) {
            api.speak(answer);
            api.celebrate();
            api.emit('complete');
          }
        }
      });

      render();
      return { destroy() {} };
    },
  });
})();
