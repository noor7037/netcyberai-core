// NetCyberAI Labs: विराम चिह्न मंच. A sentence is written without its marks; the child picks a mark and taps the
// gap where it belongs, and the mark drops into the line. A wrong gap shows what the reader would understand
// instead, so a विराम चिह्न is felt as something that changes the reading.
// Config: { words: ['माँ','ने','कहा','सीता','जल्दी','आओ'] (4–8), marks: [{ id, sym, gap, name: {en,hi}, wrongAt?: {en,hi} }] (1–3) }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const W = 360, H = 430;

  NCA_T.register({
    id: 'viram',
    meta: {
      colour: '#0369A1',
      tier: 'easy',
      name: { en: 'The stop mark', hi: 'विराम की मोहर' },
      about: { en: 'An open book, an ink pad and a stamp: the child presses the full stop into the place where the sentence stops.',
               hi: 'खुली किताब, स्याही और मोहर: बच्चा पूर्ण विराम वहाँ लगाता है जहाँ वाक्य रुकता है।' },
      subjects: 'hindi',
      config: '{ words: [4-7 Hindi words], marks: [{ id, sym, gap, name: {en,hi} }] (1-3) }',
      targets: ['reset', 'mark:<id>', 'gap:<n>'],
      events: ['placed:<id>', 'wrong-gap', 'done', 'reset'],
      notes: 'Tap the stamp, then tap the numbered place on the page where the mark belongs.',
    },
    css: `
.vr-wrap { display: flex; flex-direction: column; gap: 8px; min-height: 0; overflow: hidden; }
.vr-stage { display: block; width: 100%; height: 100%; flex: 1 1 auto; min-height: 0; border-radius: 14px; }
.vr-key { cursor: pointer; }
.vr-key text { pointer-events: none; }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      const DEV = /[\u0900-\u097F]/;
      if (!Array.isArray(c.words) || c.words.length < 4 || c.words.length > 8) e.push('words: 4 to 8 words');
      else c.words.forEach((w, i) => { if (!DEV.test(String(w))) e.push('word ' + (i + 1) + ' must be Devanagari'); });
      if (!Array.isArray(c.marks) || c.marks.length < 1 || c.marks.length > 3) e.push('marks: 1 to 3');
      const n = (c.words || []).length;
      (c.marks || []).forEach((m, i) => {
        const at = 'mark ' + (i + 1);
        if (!m.id) e.push(at + ': id');
        if (!m.sym) e.push(at + ': sym');
        if (!Number.isInteger(m.gap) || m.gap < 0 || m.gap > n) e.push(at + ': gap must be a gap position 0..' + n);
        if (!m.name || !m.name.en || !m.name.hi) e.push(at + ': name needs en and hi');
      });
      const gaps = (c.marks || []).map((m) => m.gap);
      if (new Set(gaps).size !== gaps.length) e.push('each mark needs its own gap');
      return e;
    },

    keys(config) {
      const c = config || {};
      const n = (c.words || []).length;
      return {
        targets: ['reset', ...(c.marks || []).map((m) => 'mark:' + m.id), ...Array.from({ length: n + 1 }, (_, i) => 'gap:' + i)],
        events: ['placed:*', 'wrong-gap', 'done', 'reset'],
      };
    },

    demo: {
      words: ['माँ', 'ने', 'कहा', 'सीता', 'जल्दी', 'आओ'],
      marks: [{ id: 'purna', sym: '।', gap: 6, name: { en: 'full stop', hi: 'पूर्ण विराम' } }],
    },

    mount(root, config, api) {
      const c = config || {};
      const words = Array.isArray(c.words) ? c.words : [];
      const marks = Array.isArray(c.marks) ? c.marks : [];
      const placed = {};
      let picked = marks.length ? marks[0].id : null;
      const calm = reducedMotion();
      const line = () => {
        let out = '';
        for (let i = 0; i <= words.length; i++) {
          const sym = marks.filter((x) => x.gap === i && placed[x.id]).map((x) => x.sym).join('');
          if (i > 0) out += (out ? ' ' : '') + words[i - 1];
          out += sym;
        }
        return out.trim();
      };

      function render(lastGap) {
        const done = marks.every((m) => placed[m.id]);
        const shown = line() || words.join(' ');
        const toks = shown.split(' ');
        const rows = [];
        let cur = '';
        for (const w of toks) {
          const t = cur ? cur + ' ' + w : w;
          if (t.length * 10.6 > 232 && cur) { rows.push(cur); cur = w; } else { cur = t; }
        }
        if (cur) rows.push(cur);
        const step = Math.min(40, Math.floor(268 / Math.max(1, words.length)));
        const gapTabs = Array.from({ length: words.length + 1 }, (_, k) => {
          const x = 52 + k * step;
          return `<g class="vr-key" data-key="gap:${k}" role="button" tabindex="0">
            <circle cx="${x}" cy="272" r="13" fill="#F3EAD6" stroke="#C8B591" stroke-width="1.6"/>
            <text x="${x}" y="277" font-size="12" font-weight="700" text-anchor="middle" fill="#5B4A2E">${k + 1}</text>
          </g>`;
        }).join('');
        const stamp = marks[0] || { sym: '।', id: 'purna' };
        root.innerHTML = `
          <div class="vr-wrap">
            <svg class="vr-stage" viewBox="0 0 360 430" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(api.t({ en: 'An open book with the sentence printed on the page, an ink pad and a stamp on the table', hi: 'खुली किताब के पन्ने पर छपा वाक्य, मेज़ पर स्याही और मोहर' }))}">
              <defs>
                <linearGradient id="vr-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EFE3CB"/><stop offset="1" stop-color="#DCC9A6"/></linearGradient>
                <linearGradient id="vr-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BE9059"/><stop offset=".35" stop-color="#96693A"/><stop offset="1" stop-color="#6B4622"/></linearGradient>
                <linearGradient id="vr-page" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFDF6"/><stop offset="1" stop-color="#F0E6D2"/></linearGradient>
                <linearGradient id="vr-ink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3B3A38"/><stop offset="1" stop-color="#1C1B1A"/></linearGradient>
                <linearGradient id="vr-card" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4C48E"/><stop offset=".5" stop-color="#CFA76A"/><stop offset="1" stop-color="#B78B4E"/></linearGradient>
              </defs>
              <rect width="360" height="430" fill="url(#vr-wall)"/>
              <rect x="0" y="316" width="360" height="114" fill="url(#vr-wood)"/>
              <g stroke="#5B3A1B" stroke-width="1.6" opacity=".26" fill="none"><path d="M14 352 q80 -8 160 0"/><path d="M190 396 q80 -8 150 2"/></g>
              <g>
                <path d="M26 310 q150 -22 308 0 v-6 q-154 -22 -308 0 z" fill="#7C5A32"/>
                <path d="M30 304 h300 v-268 q-150 -14 -300 0 z" fill="url(#vr-page)" stroke="#D6C6A6" stroke-width="2"/>
                <g stroke="#C8B591" stroke-width="1.2" opacity=".45" fill="none"><path d="M56 120 H306"/><path d="M56 156 H306"/><path d="M56 192 H306"/><path d="M56 228 H306"/></g>
                <path d="M44 40 v258" stroke="#D05A4A" stroke-width="1.8" opacity=".55"/>
                ${rows.map((r, k) => `<text x="60" y="${106 + k * 34}" font-size="19" font-weight="700" fill="url(#vr-ink)" font-family="var(--font-body, system-ui)">${esc(r)}</text>`).join('')}
                ${done ? `<g transform="rotate(-8 280 220)" opacity=".85"><circle cx="280" cy="220" r="24" fill="none" stroke="#B42318" stroke-width="3"/><text x="280" y="226" font-size="14" font-weight="800" text-anchor="middle" fill="#B42318">${esc(api.t({ en: 'read', hi: 'पढ़ा' }))}</text></g>` : ''}
                <text x="180" y="250" font-size="11" text-anchor="middle" fill="#8A7355">${esc(api.t(done ? { en: 'marks tell the reader where to stop', hi: 'चिह्न बताते हैं कि रुकना कहाँ है' } : { en: 'tap the stamp, then the numbered place', hi: 'पहले मोहर छुओ, फिर नंबर वाली जगह' }))}</text>
                ${gapTabs}
              </g>
              <g>
                <ellipse cx="86" cy="410" rx="36" ry="9" fill="#5B3A1B" opacity=".3"/>
                <path d="M54 404 q0 -14 32 -14 q32 0 32 14 l-4 6 q-28 8 -56 0 z" fill="#8A6A45" stroke="#5B3A1B" stroke-width="1.8"/>
                <ellipse cx="86" cy="400" rx="31" ry="9" fill="#6B6560" stroke="#4A4642" stroke-width="1.6"/>
                <ellipse cx="86" cy="398" rx="24" ry="6.5" fill="#22303F" stroke="#4A4642" stroke-width="1.2"/>
                <ellipse cx="80" cy="396" rx="9" ry="2.6" fill="#5B7FA6" opacity=".55"/>
                <path d="M60 404 q26 7 52 0" stroke="#4A4642" stroke-width="1.4" fill="none" opacity=".7"/>
              </g>
              <g class="vr-key" data-key="mark:${esc(stamp.id)}" role="button" tabindex="0">
                <rect x="150" y="376" width="66" height="30" rx="4" fill="#8A5A2B" stroke="#5B3A1B" stroke-width="1.8"/>
                <rect x="160" y="356" width="46" height="22" rx="5" fill="#A9764A" stroke="#5B3A1B" stroke-width="1.8"/>
                <rect x="172" y="340" width="22" height="18" rx="6" fill="#C08A55" stroke="#5B3A1B" stroke-width="1.6"/>
                <text x="183" y="398" font-size="16" font-weight="800" text-anchor="middle" fill="#F7E9D2">${esc(stamp.sym)}</text>
              </g>
              <g class="vr-key" data-key="reset" role="button" tabindex="0">
                <rect x="248" y="360" width="94" height="34" rx="9" fill="url(#vr-card)" stroke="#6B4A22" stroke-width="2.2"/>
                <path d="M254 366 q34 -2 60 0" stroke="#7A5227" stroke-width="1.2" fill="none" opacity=".35"/>
                <text x="295" y="383" font-size="13" font-weight="800" text-anchor="middle" fill="#33230F">↺ ${esc(api.t({ en: 'again', hi: 'फिर से' }))}</text>
              </g>
              <rect x="10" y="6" width="${34 + Math.round(api.t({ en: 'marks placed ' + marks.filter((m) => placed[m.id]).length + ' of ' + marks.length, hi: 'चिह्न ' + marks.filter((m) => placed[m.id]).length + ' / ' + marks.length }).length * 6.4)}" height="22" rx="8" fill="#FFFDF9" stroke="#D9CDB4" stroke-width="1.4"/>
              <text x="19" y="21" font-size="12" font-weight="700" fill="#0369A1">${esc(api.t({ en: 'marks placed ' + marks.filter((m) => placed[m.id]).length + ' of ' + marks.length, hi: 'चिह्न ' + marks.filter((m) => placed[m.id]).length + ' / ' + marks.length }))}</text>
            </svg>
          </div>`;
        if (lastGap != null && !calm) {
          const el = root.querySelector('.vr-m' + Math.max(0, marks.findIndex((m) => m.gap === lastGap)));
          if (el && el.animate) el.animate([{ transform: 'translateY(-16px)', opacity: .3 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,1.3,.4,1)' });
        }
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') { for (const k of Object.keys(placed)) delete placed[k]; render(); api.emit('reset'); return; }
        if (key.startsWith('mark:')) { picked = key.slice(5); render(); return; }
        if (key.startsWith('gap:')) {
          const g = +key.slice(4);
          const m = marks.find((x) => x.id === picked);
          if (!m) return;
          if (m.gap === g) {
            placed[m.id] = true;
            render(g);
            api.emit('placed:' + m.id);
            api.record(api.t({ en: 'Placed ' + m.name.en, hi: m.name.hi + ' लगाया' }));
            if (marks.every((x) => placed[x.id])) { api.celebrate(); api.emit('done'); }
          } else {
            api.toast(api.t({ en: 'Not there. Read the line aloud and listen for the stop.', hi: 'वहाँ नहीं। लाइन ज़ोर से पढ़ो और रुकने की जगह सुनो।' }));
            api.emit('wrong-gap');
          }
        }
      });

      render();
      return { destroy() {} };
    },
  });
})();
