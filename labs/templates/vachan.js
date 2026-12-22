// NetCyberAI Labs: रूप बदलो, the form-change bench. A Hindi word is shown in one number (एक) or many (अनेक);
// the ending that carries the number physically leaves the word and the new ending arrives, the word grows its
// tail pill, and the sentence below changes with it: the changed word pulses first, then the word that must
// agree with it (verb or adjective) pulses a beat later. The change is real motion (the Web Animations API on
// the SVG), so a child sees that the ending, not the whole word, is what changes.
// Config: { items: [{ id, one, many, oneSentence, manySentence, agreeOne?, agreeMany?, why: {en,hi} }] (2–6),
//           label?: {en,hi} }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const W = 360, H = 250;
  const calm = () => reducedMotion();

  // The longest shared beginning of two Devanagari words: the stem that does not change.
  const chars = (s) => Array.from(String(s || ''));
  function splitEnding(a, b) {
    const x = chars(a), y = chars(b);
    let i = 0;
    while (i < x.length && i < y.length && x[i] === y[i]) i++;
    // keep at least one letter in the stem, and at least one in each ending
    if (i >= x.length) i = x.length - 1;
    if (i >= y.length) i = y.length - 1;
    if (i < 1) i = 1;
    return { stem: x.slice(0, i).join(''), aTail: x.slice(i).join(''), bTail: y.slice(i).join('') };
  }
  // Split a sentence around a word so the word can be lit on its own.
  const around = (sentence, word) => {
    const s = String(sentence || ''), w = String(word || '');
    const at = s.indexOf(w);
    return at < 0 ? [s, '', ''] : [s.slice(0, at), w, s.slice(at + w.length)];
  };

  NCA_T.register({
    id: 'vachan',
    meta: {
      colour: '#0F766E',
      tier: 'easy',
      name: { en: 'Change the form', hi: 'रूप बदलो' },
      about: { en: 'One thing or many: watch the ending leave the word and the new one arrive.', hi: 'एक या अनेक: देखो कि अंत बदलता है और शब्द के साथ वाक्य भी बदलता है।' },
      subjects: 'hindi',
      config: '{ items: [{ id, one, many, oneSentence, manySentence, agreeOne?, agreeMany?, why: {en,hi} }] (2-6), label?: {en,hi} }',
      targets: ['to-many', 'to-one', 'reset', 'item:*'],
      events: ['changed:many', 'changed:one', 'reset', 'picked:*'],
      notes: 'Switch a word between एक and अनेक. The ending that carries the number moves, and the word that must agree with it follows a beat later.',
    },
    css: `
.vc-wrap { display: flex; flex-direction: column; gap: 10px; }
.vc-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.vc-chip { min-height: 44px; padding: 0 14px; border-radius: 999px; border: 2px solid #E7E1D6; background: #FFFDF9; color: #1C1B1A; font: 700 15px/1 var(--font-display, system-ui); cursor: pointer; }
.vc-chip[aria-pressed="true"] { border-color: #0F766E; background: #E1F3EF; color: #0F766E; }
.vc-stage { width: 100%; display: block; border-radius: 16px; background: linear-gradient(180deg, #FFFDF9, #F6F1E7); box-shadow: inset 0 1px 0 #fff, 0 2px 10px rgba(6,18,51,.07); }
.vc-btns { display: flex; gap: 10px; flex-wrap: wrap; }
.vc-btn { min-height: 46px; padding: 0 16px; border-radius: 13px; border: 0; font: 800 16px/1 var(--font-display, system-ui); color: #fff; background: linear-gradient(160deg, #14B8A6, #0F766E); box-shadow: 0 3px 0 #0b5a54; cursor: pointer; }
.vc-btn.vc-back { background: linear-gradient(160deg, #FF7A1A, #E8702A); box-shadow: 0 3px 0 #b4551d; }
.vc-btn.vc-reset { background: linear-gradient(160deg, #64748B, #475569); box-shadow: 0 3px 0 #334155; }
.vc-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 #0b5a54; }
.vc-note { min-height: 36px; padding: 8px 12px; border-radius: 12px; font: 700 14px/1.4 var(--font-body, system-ui); background: #EFE6FE; color: #4C1D95; }
.vc-note[hidden] { display: none; }
.vc-tail { font: 800 40px/1 var(--font-display, system-ui); }
.vc-stem { font: 800 40px/1 var(--font-display, system-ui); }
@media (prefers-reduced-motion: reduce) { .vc-pill, .vc-w, .vc-agree { transition: none !important; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (!Array.isArray(c.items) || c.items.length < 2 || c.items.length > 6) e.push('items: 2 to 6 words');
      const DEV = /[\u0900-\u097F]/;
      (c.items || []).forEach((it, i) => {
        const at = 'item ' + (i + 1);
        ['one', 'many'].forEach((k) => { if (!it[k] || !DEV.test(String(it[k]))) e.push(`${at}: ${k} must be a Hindi word`); });
        ['oneSentence', 'manySentence'].forEach((k) => {
          if (!it[k] || !DEV.test(String(it[k]))) e.push(`${at}: ${k} must be a Hindi sentence`);
        });
        if (it.one && it.oneSentence && String(it.oneSentence).indexOf(String(it.one)) < 0) e.push(`${at}: oneSentence must contain "${it.one}"`);
        if (it.many && it.manySentence && String(it.manySentence).indexOf(String(it.many)) < 0) e.push(`${at}: manySentence must contain "${it.many}"`);
        if (it.agreeOne && it.oneSentence && String(it.oneSentence).indexOf(String(it.agreeOne)) < 0) e.push(`${at}: oneSentence must contain agreeOne "${it.agreeOne}"`);
        if (it.agreeMany && it.manySentence && String(it.manySentence).indexOf(String(it.agreeMany)) < 0) e.push(`${at}: manySentence must contain agreeMany "${it.agreeMany}"`);
        if (it.agreeOne && it.agreeOne === it.one) e.push(`${at}: agreeOne must be a different word from the one that changes`);
        if (!it.why || !it.why.en || !it.why.hi) e.push(`${at}: why needs en and hi`);
      });
      return e;
    },

    keys() {
      return {
        targets: ['to-many', 'to-one', 'reset', 'item:*'],
        events: ['changed:many', 'changed:one', 'reset', 'picked:*'],
      };
    },

    demo: {
      items: [
        { id: 'ladka', one: 'लड़का', many: 'लड़के', oneSentence: 'यह लड़का खेल रहा है।', manySentence: 'ये लड़के खेल रहे हैं।', agreeOne: 'खेल रहा है', agreeMany: 'खेल रहे हैं', why: { en: 'The ending -ा becomes -े, and the verb changes with it.', hi: 'अंत का -ा -े हो जाता है, और क्रिया भी साथ बदल जाती है।' } },
        { id: 'kitaab', one: 'किताब', many: 'किताबें', oneSentence: 'मेज़ पर एक किताब है।', manySentence: 'मेज़ पर तीन किताबें हैं।', agreeOne: 'है', agreeMany: 'हैं', why: { en: 'Many things take -ें, and "is" becomes "are".', hi: 'अनेक के लिए -ें जुड़ता है, और "है" "हैं" हो जाता है।' } },
      ],
    },

    mount(root, config, api) {
      const c = config || {};
      const items = Array.isArray(c.items) && c.items.length ? c.items : [];
      let i = 0;
      let many = false;

      const cur = () => items[Math.min(i, items.length - 1)] || { one: '—', many: '—', oneSentence: '', manySentence: '' };

      function lit(tag, cls, text) { return `<tspan class="${cls}" data-lit="${tag}">${esc(text)}</tspan>`; }

      function render() {
        const it = cur();
        const word = many ? it.many : it.one;
        const { stem, aTail, bTail } = splitEnding(it.one || '', it.many || '');
        const tail = many ? bTail : aTail;
        const sentence = many ? it.manySentence : it.oneSentence;
        const agree = many ? it.agreeMany : it.agreeOne;
        const [b1, w1, a1] = around(sentence || '', word || '');
        const sent = b1 && agree && a1
          ? [lit('b', 'vc-b', b1), lit('w', 'vc-w', w1), lit('a', 'vc-a', a1)]
          : [lit('b', 'vc-b', b1), lit('w', 'vc-w', w1), lit('a', 'vc-a', a1)];
        // the agree word, lit inside the tail of the sentence
        const after = (() => {
          const pieces = [];
          if (b1) pieces.push(lit('before', 'vc-b', b1));
          pieces.push(lit('word', 'vc-w', w1));
          let rest = a1;
          if (agree && rest) {
            const at = rest.indexOf(agree);
            if (at >= 0) {
              pieces.push(lit('mid', 'vc-a', rest.slice(0, at)));
              pieces.push(lit('agree', 'vc-agree', agree));
              pieces.push(lit('end', 'vc-a', rest.slice(at + agree.length)));
              rest = '';
            }
          }
          if (rest) pieces.push(lit('end', 'vc-a', rest));
          return pieces;
        })();

        root.innerHTML = `
          <div class="vc-wrap">
            <div class="vc-chips" role="group">${items.map((x, j) => `<button type="button" class="vc-chip" data-key="item:${esc(x.id)}" aria-pressed="${j === i}">${esc(x.one)}</button>`).join('')}</div>
            <svg class="vc-stage" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(api.t({ en: 'One and many forms of a Hindi word', hi: 'हिंदी शब्द का एक और अनेक रूप' }))}">
              <rect width="${W}" height="${H}" fill="#FFFDF9"/>
              <text x="180" y="24" text-anchor="middle" font-size="14" fill="#4A4642">${esc(api.t(many ? { en: 'many (अनेक)', hi: 'अनेक' } : { en: 'one (एक)', hi: 'एक' }))}</text>
              <g id="vc-word">
                <text class="vc-stem" x="180" y="86" text-anchor="end" fill="#1C1B1A">${esc(stem)}</text>
                <g id="vc-tailg"><text class="vc-tail" id="vc-tail" x="182" y="86" text-anchor="start" fill="#E8702A">${esc(tail)}</text></g>
              </g>
              <rect class="vc-pill" id="vc-pill" x="176" y="96" width="44" height="9" rx="4.5" fill="#FBE6E3"/>
              <text x="180" y="130" text-anchor="middle" font-size="13" fill="#0F766E">${esc(api.t({ en: 'the ending carries the number', hi: 'अंत ही संख्या बताता है' }))}</text>
              <text id="vc-sent" x="180" y="186" text-anchor="middle" font-size="17" xml:space="preserve" fill="#1C1B1A">${after.join('')}</text>
              <text x="180" y="216" text-anchor="middle" font-size="13" fill="#6D28D9">${esc(api.t({ en: 'the word that must agree changes too', hi: 'जो शब्द साथ बदलता है वह भी बदलता है' }))}</text>
            </svg>
            <div class="vc-btns">
              <button type="button" class="vc-btn" data-key="to-many">${esc(api.t({ en: 'Make it many', hi: 'अनेक बनाओ' }))} →</button>
              <button type="button" class="vc-btn vc-back" data-key="to-one">${esc(api.t({ en: 'Make it one', hi: 'एक बनाओ' }))} ←</button>
              <button type="button" class="vc-btn vc-reset" data-key="reset">↺ ${esc(api.t({ en: 'Start again', hi: 'फिर से' }))}</button>
            </div>
            <div class="vc-note" id="vc-note" role="status" aria-live="polite" hidden></div>
          </div>`;
        placePill();
        note(many ? it.why : null);
        if (many) api.record(api.t({ en: 'Changed ' + (it.one || '') + ' to ' + (it.many || ''), hi: (it.one || '') + ' को ' + (it.many || '') + ' किया' }));
      }

      function placePill() {
        const tailEl = root.querySelector('#vc-tail');
        const pill = root.querySelector('#vc-pill');
        if (!tailEl || !pill) return;
        const t = String(tailEl.textContent || '');
        const w = Math.max(22, t.length * 22 + 10);
        pill.setAttribute('width', String(w));
        pill.setAttribute('x', '176');
      }

      function note(text) {
        const el = root.querySelector('#vc-note');
        if (!el) return;
        el.textContent = text ? api.t(text) : '';
        el.hidden = !text;
      }

      function flyTail(nextTail, done) {
        const g = root.querySelector('#vc-tailg');
        const pill = root.querySelector('#vc-pill');
        if (!g) { done(); return; }
        if (calm() || !g.animate) { g.querySelector('#vc-tail').textContent = nextTail; placePill(); done(); return; }
        const out = g.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: 'translate(0,-16px)', opacity: 0 }], { duration: 170, easing: 'cubic-bezier(.4,0,.7,.2)', fill: 'forwards' });
        out.finished.then(() => {
          const t = g.querySelector('#vc-tail');
          if (!t) { done(); return; }
          t.textContent = nextTail;
          placePill();
          const back = g.animate([{ transform: 'translate(0,16px)', opacity: 0 }, { transform: 'translate(0,0)', opacity: 1 }], { duration: 230, easing: 'cubic-bezier(.2,1.4,.4,1)', fill: 'backwards' });
          if (pill && pill.animate) pill.animate([{ opacity: .25, transform: 'scaleX(.6)' }, { opacity: 1, transform: 'scaleX(1)' }], { duration: 260, easing: 'ease-out' });
          back.finished.then(done).catch(done);
        }).catch(done);
      }

      // The changed word pulses, then the word that must agree pulses one beat later.
      function agreeBeat() {
        if (calm()) return;
        const w = root.querySelector('[data-lit="word"]');
        const a = root.querySelector('[data-lit="agree"]');
        const pulse = (el, delay) => {
          if (!el || !el.animate) return;
          el.animate([{ fill: '#1C1B1A' }, { fill: '#E8702A' }, { fill: '#E8702A' }, { fill: '#1C1B1A' }], { duration: 900, delay, easing: 'ease-in-out' });
        };
        pulse(w, 0);
        pulse(a, 320);
        if (a && a.animate) a.animate([{ opacity: .35 }, { opacity: 1 }, { opacity: .35 }, { opacity: 1 }], { duration: 900, delay: 320, easing: 'ease-in-out' });
      }

      function set(next) {
        const it = cur();
        const goingMany = next === 'many';
        if (goingMany === many) { api.emit(goingMany ? 'changed:many' : 'changed:one'); return; }
        many = goingMany;
        const { aTail, bTail } = splitEnding(it.one || '', it.many || '');
        flyTail(many ? bTail : aTail, () => {
          render();
          agreeBeat();
          api.emit(many ? 'changed:many' : 'changed:one');
        });
      }

      root.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'to-many') set('many');
        else if (key === 'to-one') set('one');
        else if (key === 'reset') { many = false; render(); api.emit('reset'); }
        else if (key.startsWith('item:')) { i = Math.max(0, items.findIndex((x) => 'item:' + x.id === key)); many = false; render(); api.emit('picked:' + key.slice(5)); }
      });

      render();
      return { destroy() {} };
    },
  });
})();
