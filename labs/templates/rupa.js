// Template: Rupa, the Sanskrit form builder (Class 7 Sanskrit). Every form is made by the template from real
// paradigms, never typed by a lab:
//   shabda : a vibhakti table (8 cases x 3 numbers) for a noun stem of a known type (a-m like बालक, a-n like फल,
//            aa-f like लता, i-m like कवि, u-m like भानु, ii-f like नदी). Tap a cell: the row and column light up and
//            the form is shown with its changed ending, its case meaning and the Hindi / English sense. Natva
//            (न -> ण after र, ष, ऋ) is applied by rule.
//   dhatu  : a verb grid (3 persons x 3 numbers) for a known root in lat, lrt or lot (parasmaipada or atmanepada).
//   agree  : pick a doer and the verb changes to agree with it: present tense (person and number) or the past
//            with -tavat (gender and number: -वान्, -वती, -वन्तः, -वत्यः).
//   roles  : a sentence as a role map (doer, object, means, action ...); shuffle the word order and the meaning stays,
//            because every word carries its job in its ending.
//   chain  : antyakshari chain: the template splits each word into aksharas and accepts a word only if it starts
//            with the last akshar of the chain.
//   dir    : direction words (वामतः, दक्षिणतः, अग्रतः, पृष्ठतः, उपरि) around a fox; tap one and the fox looks there.
// Config: { mode, lang?: 'sa', stems?, roots?, lakaras?, doers?, tense?, items?, words?, things? }
(function () {
  'use strict';
  const P = 'ka', TID = 'rupa';
  // ---------------------------------------------------------------- shared kit (same in every Class 7 simulation template)
  const L = window.NCA_LIB;
  const { esc, lerp, clamp, ease, mixHex } = L;
  const T2 = (en, hi) => ({ en, hi });
  let UID = 0;
  const fx = (v, d) => { const p = Math.pow(10, d || 0), r = Math.round(v * p) / p; return (r === 0 ? 0 : r).toFixed(d || 0); };
  const ICON = {
    play: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/></svg>',
    reset: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.2-5.1" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M4 3v5h5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };
  const btn = (key, label, o) => { o = o || {}; return `<button type="button" class="${P}-btn${o.cls ? ' ' + o.cls : ''}" data-key="${esc(key)}"${o.pressed != null ? ` aria-pressed="${!!o.pressed}"` : ''}${o.dis ? ' disabled' : ''}>${o.icon || ''}<span>${esc(label)}</span></button>`; };
  const chip = (key, label, pressed, sw) => `<button type="button" class="${P}-chip" data-key="${esc(key)}" aria-pressed="${!!pressed}">${sw ? `<i style="background:${esc(sw)}" aria-hidden="true"></i>` : ''}${esc(label)}</button>`;
  const slider = (key, label, min, max, step, val) => `<label class="${P}-sl"><span>${esc(label)}</span><output data-o="${esc(key)}"></output><input type="range" data-key="${esc(key)}" min="${min}" max="${max}" step="${step}" value="${val}" aria-label="${esc(label)}"></label>`;
  const hit = (key, label, inner, cls) => `<g data-key="${esc(key)}" role="button" tabindex="0" aria-label="${esc(label)}" class="${P}-hit${cls ? ' ' + cls : ''}">${inner}</g>`;
  const meter = (name, label) => `<div class="${P}-meter"><span>${esc(label)}</span><b data-m="${name}"></b><i aria-hidden="true"><em data-mb="${name}"></em></i></div>`;
  const svgText = (x, y, s, o) => { o = o || {}; return `<text x="${x}" y="${y}" font-size="${o.size || 15}" font-weight="${o.w || 700}" fill="${o.fill || '#0F172A'}" text-anchor="${o.anchor || 'middle'}"${o.extra ? ' ' + o.extra : ''}>${esc(s)}</text>`; };
  // Text wrapped onto lines of about n characters (split at spaces), centred on x, first line at y.
  const wrapText = (x, y, s, n, o) => { o = o || {}; const lines = []; String(s).split(/\s+/).forEach((w) => { const l = lines[lines.length - 1]; if (l && (l + ' ' + w).length <= n) lines[lines.length - 1] = l + ' ' + w; else lines.push(w); }); return lines.map((l, i) => svgText(x, y + i * ((o.size || 15) + 3), l, o)).join(''); };
  // A text label on a soft pill, readable on any background.
  const pill = (x, y, s, o) => { o = o || {}; const w = Math.max(30, String(s).length * (o.size || 14) * 0.56 + 18), h = (o.size || 14) + 12; return `<g aria-hidden="true"><rect x="${x - w / 2}" y="${y - h + 5}" width="${w}" height="${h}" rx="${h / 2}" fill="${o.bg || 'rgba(15,23,42,.72)'}"/>${svgText(x, y, s, { size: o.size || 14, fill: o.fill || '#fff', w: o.w || 700 })}</g>`; };

  const BASE_CSS = `
.${P}-root{font-family:var(--font-body,system-ui,sans-serif);color:var(--ink,#0F172A)}
.${P}{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(250px,1fr);gap:14px;align-items:start}
@media (max-width:780px){.${P}{grid-template-columns:1fr}}
.${P}-scene{border-radius:18px;overflow:hidden;box-shadow:0 10px 28px rgba(15,23,42,.18);background:#0B1026}
.${P}-svg{display:block;width:100%;height:auto;touch-action:manipulation}
.${P}-svg text{font-family:var(--font-body,system-ui,sans-serif)}
.${P}-side{display:flex;flex-direction:column;gap:10px;min-width:0}
.${P}-h{font-family:var(--font-display,system-ui,sans-serif);font-weight:800;font-size:16px;margin:2px 0 0;color:var(--ink,#0F172A)}
.${P}-row{display:flex;flex-wrap:wrap;gap:8px}
.${P}-btn{min-height:44px;padding:8px 14px;border-radius:12px;border:0;background:var(--royal,#1D4ED8);color:#fff;font:700 15px var(--font-body,system-ui,sans-serif);display:inline-flex;gap:8px;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 3px 0 rgba(15,23,42,.22);transition:transform .12s,background .2s}
.${P}-btn:active{transform:translateY(2px);box-shadow:0 1px 0 rgba(15,23,42,.22)}
.${P}-btn.alt{background:var(--surface,#fff);color:var(--ink,#0F172A);border:2px solid var(--line,#CBD5E1);box-shadow:none}
.${P}-btn.warm{background:#FF7A1A;color:#1E293B}
.${P}-btn.good{background:#0F766E}
.${P}-btn[aria-pressed="true"]{background:#0F766E;color:#fff;border-color:#0F766E}
.${P}-btn:disabled{opacity:.45;cursor:default}
.${P}-chip{min-height:44px;padding:6px 12px;border-radius:999px;border:2px solid var(--line,#CBD5E1);background:var(--surface,#fff);color:var(--ink,#0F172A);font:700 14px var(--font-body,system-ui,sans-serif);cursor:pointer;display:inline-flex;align-items:center;gap:7px}
.${P}-chip i{width:14px;height:14px;border-radius:50%;display:inline-block;box-shadow:inset 0 0 0 1px rgba(0,0,0,.15)}
.${P}-chip[aria-pressed="true"]{border-color:var(--royal,#1D4ED8);background:var(--royal-t,#DBEAFE);color:#0F172A}
.${P}-sl{display:grid;grid-template-columns:1fr auto;gap:2px 8px;font-size:14px;font-weight:700;background:var(--surface,#fff);border:1px solid var(--line,#E2E8F0);border-radius:12px;padding:8px 10px}
.${P}-sl input{grid-column:1/3;width:100%;min-height:34px;accent-color:var(--royal,#1D4ED8)}
.${P}-sl output{font-variant-numeric:tabular-nums;color:var(--ink-2,#334155)}
.${P}-meter{display:grid;grid-template-columns:1fr auto;gap:3px 8px;font-size:14px;font-weight:700}
.${P}-meter b{font-variant-numeric:tabular-nums}
.${P}-meter i{grid-column:1/3;height:12px;border-radius:999px;background:var(--sunk,#E2E8F0);overflow:hidden;display:block}
.${P}-meter em{display:block;height:100%;width:0;border-radius:999px;background:linear-gradient(90deg,#14B8A6,#22C55E);transition:width .25s}
.${P}-card{background:var(--surface,#fff);border:1px solid var(--line,#E2E8F0);border-radius:14px;padding:10px 12px;font-size:14px;line-height:1.5}
.${P}-card b{font-weight:800}
.${P}-tbl{width:100%;border-collapse:collapse;font-size:13.5px}
.${P}-tbl th,.${P}-tbl td{text-align:left;padding:5px 6px;border-bottom:1px solid var(--line,#E2E8F0);vertical-align:top}
.${P}-tbl th{font-weight:800;color:var(--ink-2,#334155)}
.${P}-live{min-height:1.5em;font-size:15px;font-weight:700;color:var(--ink,#0F172A);background:var(--sunk,#F1F5F9);border-radius:12px;padding:10px 12px;line-height:1.45}
.${P}-hit{cursor:pointer;outline:none}
.${P}-hit:focus-visible{filter:drop-shadow(0 0 4px #FFD23F) drop-shadow(0 0 2px #FFD23F)}
.${P}-dash{animation:${P}-dash 1.1s linear infinite}
@keyframes ${P}-dash{to{stroke-dashoffset:-24}}
.${P}-pulse{animation:${P}-pulse 1.6s ease-in-out infinite}
@keyframes ${P}-pulse{50%{opacity:.55}}
@media (prefers-reduced-motion:reduce){.${P}-dash,.${P}-pulse{animation:none}.${P}-btn,.${P}-meter em{transition:none}}
`;

  // One mount for every mode: view(c) draws once (again on a language switch); refresh(c) updates the live parts;
  // act(c, key) handles a press; input(c, key, value) a slider; tick(c, dt) runs every frame.
  function mountKit(root, cfg, api, IMPL) {
    const M = IMPL[cfg.mode];
    const st = M.init(cfg);
    st._t = 0;
    let lang = null, raf = 0, last = 0, dead = false;
    const cache = {}, lastVal = {};
    const doc = root.ownerDocument || document;
    const c = {
      cfg, st, api, root, uid: P + ++UID,
      t: (x) => api.t(x),
      L: (en, hi) => api.t({ en, hi }),
      emit: (e) => api.emit(e),
      record: (x) => api.record(api.t(x)),
      reduced: () => L.reducedMotion(),
      set(name, html) { if (cache[name] === html) return; cache[name] = html; const el = root.querySelector(`[data-d="${name}"]`); if (el) el.innerHTML = html; },
      out(key, text) { const el = root.querySelector(`[data-o="${key}"]`); if (el && el.textContent !== text) el.textContent = text; },
      meter(name, frac, text, col) {
        const b = root.querySelector(`[data-m="${name}"]`), e = root.querySelector(`[data-mb="${name}"]`);
        if (b && b.textContent !== text) b.textContent = text;
        if (e) { e.style.width = clamp(frac, 0, 1) * 100 + '%'; if (col) e.style.background = col; }
      },
      press(key, on) { const el = root.querySelector(`[data-key="${key}"]`); if (el) el.setAttribute('aria-pressed', String(!!on)); },
      dis(key, off) { const el = root.querySelector(`[data-key="${key}"]`); if (el) { if (off) el.setAttribute('disabled', ''); else el.removeAttribute('disabled'); } },
      sync(key, val) { lastVal[key] = val; const el = root.querySelector(`[data-key="${key}"]`); if (el && doc.activeElement !== el && String(el.value) !== String(val)) el.value = val; },
      say(msg) { st.live = msg; const el = root.querySelector(`.${P}-live`); if (el) el.textContent = msg ? api.t(msg) : ''; },
      redraw() { render(); },
    };
    function render() {
      lang = api.lang();
      Object.keys(cache).forEach((k) => delete cache[k]);
      const v = M.view(c);
      root.innerHTML = `<div class="${P}-root"><div class="${P}"><div class="${P}-scene">${v.scene}</div><div class="${P}-side">${v.side}<div class="${P}-live" aria-live="polite" role="status"></div></div></div></div>`;
      M.refresh(c);
      c.say(st.live);
    }
    function onClick(e) {
      const el = e.target.closest && e.target.closest('[data-key]');
      if (!el || !root.contains(el) || el.disabled || el.type === 'range') return;
      const key = el.dataset.key;
      if (!api.allowed(key)) { api.nudge(key); return; }
      M.act(c, key, el);
      M.refresh(c);
      const again = root.querySelector(`button[data-key="${key}"]`);
      if (again && doc.activeElement !== again && el.tagName === 'BUTTON' && !root.contains(el)) again.focus();
    }
    function onInput(e) {
      const el = e.target.closest && e.target.closest('input[type="range"][data-key]');
      if (!el) return;
      const key = el.dataset.key;
      if (!api.allowed(key)) { api.nudge(key); M.refresh(c); el.value = lastVal[key] != null ? lastVal[key] : el.defaultValue; return; }
      M.input(c, key, parseFloat(el.value));
      M.refresh(c);
    }
    function onKey(e) {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('g[data-key]')) { e.preventDefault(); e.target.dispatchEvent(new (doc.defaultView || window).MouseEvent('click', { bubbles: true })); }
    }
    const rafFn = (doc.defaultView && doc.defaultView.requestAnimationFrame) ? doc.defaultView.requestAnimationFrame.bind(doc.defaultView) : (f) => setTimeout(() => f(Date.now()), 16);
    const cafFn = (doc.defaultView && doc.defaultView.cancelAnimationFrame) ? doc.defaultView.cancelAnimationFrame.bind(doc.defaultView) : clearTimeout;
    function frame(now) {
      if (dead) return;
      const dt = Math.min(0.05, Math.max(0, (now - (last || now)) / 1000)); last = now;
      if (api.lang() !== lang) render();
      st._t += dt;
      if (M.tick) M.tick(c, dt);
      M.refresh(c);
      raf = rafFn(frame);
    }
    render();
    root.addEventListener('click', onClick); root.addEventListener('input', onInput); root.addEventListener('keydown', onKey);
    raf = rafFn(frame);
    return { destroy() { dead = true; cafFn(raf); if (M.destroy) M.destroy(c); root.removeEventListener('click', onClick); root.removeEventListener('input', onInput); root.removeEventListener('keydown', onKey); } };
  }
  // Validation helpers shared by the templates.
  function checkKeys(c, allowed) { return Object.keys(c).filter((k) => !allowed.includes(k)).map((k) => 'unknown key: ' + k); }
  function checkList(c, key, known, min, max) {
    const e = [];
    if (c[key] == null) return e;
    if (!Array.isArray(c[key]) || c[key].length < min || c[key].length > max) { e.push(`${key}: ${min} to ${max} ids`); return e; }
    c[key].forEach((x) => { if (!known.includes(x)) e.push(`${key}: unknown id ${x} (use ${known.join(', ')})`); });
    if (new Set(c[key]).size !== c[key].length) e.push(`${key}: each id once`);
    return e;
  }

  // ================================================================= Rupa: the Sanskrit form builder (Class 7)
  // Every Sanskrit form the child sees is made here from real paradigms; a lab only picks stems, roots and doers.
  const MODES = ['shabda', 'dhatu', 'agree', 'roles', 'chain', 'dir'];
  const ID_RE = /^[a-z][a-z0-9-]{0,23}$/;
  const DEVA = /^[ऀ-ॿ]+$/;
  const isT = (x) => x && typeof x === 'object' && typeof x.en === 'string' && x.en.trim() && typeof x.hi === 'string' && /[ऀ-ॿ]/.test(x.hi);

  // ---------------------------------------------------------------- Devanagari helpers
  const cp = (ch) => (ch ? ch.codePointAt(0) : 0);
  const isCons = (ch) => { const c = cp(ch); return (c >= 0x915 && c <= 0x939) || (c >= 0x958 && c <= 0x95f); };
  const isVowel = (ch) => { const c = cp(ch); return (c >= 0x904 && c <= 0x914) || c === 0x960 || c === 0x961; };
  const isSign = (ch) => { const c = cp(ch); return (c >= 0x93e && c <= 0x94c) || c === 0x962 || c === 0x963 || c === 0x94e || c === 0x94f || (c >= 0x955 && c <= 0x957); };
  const isMark = (ch) => { const c = cp(ch); return c === 0x900 || c === 0x901 || c === 0x902 || c === 0x903 || c === 0x93c || c === 0x951 || c === 0x952; };
  const VIR = '्';
  // Split a word into aksharas (a consonant cluster with its vowel sign and marks, or a vowel with its marks).
  // A dead consonant at the end of the word joins the akshar before it (द्राक्षाफलम् -> द्रा क्षा फ लम्).
  function aksharas(w) {
    const out = [];
    for (const ch of String(w)) {
      const last = out.length ? out[out.length - 1] : null;
      if (isCons(ch)) { if (last && last.endsWith(VIR)) out[out.length - 1] = last + ch; else out.push(ch); }
      else if (isVowel(ch)) out.push(ch);
      else if ((isSign(ch) || isMark(ch) || ch === VIR) && last != null) out[out.length - 1] = last + ch;
      else out.push(ch);
    }
    if (out.length > 1) { const z = out[out.length - 1]; if (z.length === 2 && isCons(z[0]) && z[1] === VIR) { out.pop(); out[out.length - 1] += z; } }
    return out;
  }
  // The changed tail of a form compared with a reference (the stem): the aksharas from the first difference on.
  function splitTail(form, ref) {
    let i = 0; while (i < form.length && i < ref.length && form[i] === ref[i]) i++;
    const ak = aksharas(form); let pos = 0, k = 0;
    for (; k < ak.length; k++) { if (pos + ak[k].length > i) break; pos += ak[k].length; }
    if (k >= ak.length) { k = ak.length - 1; pos = form.length - ak[k].length; }
    return [form.slice(0, pos), form.slice(pos)];
  }
  // A plain akshar for matching in the chain game: drop anusvara, visarga and a final virama.
  const bareAk = (a) => String(a || '').replace(/[ंःँ]/g, '').replace(/्$/, '');
  const MATRA_VOWEL = { 'ा': 'आ', 'ि': 'इ', 'ी': 'ई', 'ु': 'उ', 'ू': 'ऊ', 'ृ': 'ऋ', 'े': 'ए', 'ै': 'ऐ', 'ो': 'ओ', 'ौ': 'औ' };
  const showEnding = (e) => (MATRA_VOWEL[e[0]] ? MATRA_VOWEL[e[0]] + e.slice(1) : e);

  // Natva: न in an ending becomes ण when र, ष or ऋ comes earlier in the word with nothing in between from the
  // palatal, retroflex or dental rows or ल, श, स (vowels, ह, य, व, र, the k-row and the p-row may stand between).
  // A न at the very end of the word stays.
  const TRIG = new Set(['र', 'ष', 'ऋ', 'ृ', 'ॠ', 'ॄ']);
  const BLOCK = new Set('चछजझञटठडढणतथदधनलशस'.split(''));
  function natva(form, from) {
    const a = form.split('');
    for (let i = Math.max(0, from); i < a.length; i++) {
      if (a[i] !== 'न') continue;
      if (a[i + 1] === VIR && i + 2 >= a.length) continue;
      for (let j = i - 1; j >= 0; j--) { if (TRIG.has(a[j])) { a[i] = 'ण'; break; } if (BLOCK.has(a[j])) break; }
    }
    return a.join('');
  }

  // ---------------------------------------------------------------- nouns (shabda)
  // Endings per stem type, rows = 8 cases (the 8th is sambodhana), columns = eka, dvi, bahu vachana. The ending is
  // added to the base: the stem itself for a-stems, the stem without its last vowel sign for the others.
  const AM = [['ः', 'ौ', 'ाः'], ['म्', 'ौ', 'ान्'], ['ेन', 'ाभ्याम्', 'ैः'], ['ाय', 'ाभ्याम्', 'ेभ्यः'], ['ात्', 'ाभ्याम्', 'ेभ्यः'], ['स्य', 'योः', 'ानाम्'], ['े', 'योः', 'ेषु'], ['', 'ौ', 'ाः']];
  const PAR = {
    'a-m': { sign: '', g: 'm', E: AM, n: T2('a-ending, masculine (like बालक)', 'अकारान्त पुंलिङ्ग (बालक जैसे)') },
    'a-n': { sign: '', g: 'n', E: [['म्', 'े', 'ानि'], ['म्', 'े', 'ानि']].concat(AM.slice(2, 7), [['', 'े', 'ानि']]), n: T2('a-ending, neuter (like फल)', 'अकारान्त नपुंसकलिङ्ग (फल जैसे)') },
    'aa-f': { sign: 'ा', g: 'f', E: [['ा', 'े', 'ाः'], ['ाम्', 'े', 'ाः'], ['या', 'ाभ्याम्', 'ाभिः'], ['ायै', 'ाभ्याम्', 'ाभ्यः'], ['ायाः', 'ाभ्याम्', 'ाभ्यः'], ['ायाः', 'योः', 'ानाम्'], ['ायाम्', 'योः', 'ासु'], ['े', 'े', 'ाः']], n: T2('aa-ending, feminine (like लता)', 'आकारान्त स्त्रीलिङ्ग (लता जैसे)') },
    'i-m': { sign: 'ि', g: 'm', E: [['िः', 'ी', 'यः'], ['िम्', 'ी', 'ीन्'], ['िना', 'िभ्याम्', 'िभिः'], ['ये', 'िभ्याम्', 'िभ्यः'], ['ेः', 'िभ्याम्', 'िभ्यः'], ['ेः', '्योः', 'ीनाम्'], ['ौ', '्योः', 'िषु'], ['े', 'ी', 'यः']], n: T2('i-ending, masculine (like कवि)', 'इकारान्त पुंलिङ्ग (कवि जैसे)') },
    'u-m': { sign: 'ु', g: 'm', E: [['ुः', 'ू', 'वः'], ['ुम्', 'ू', 'ून्'], ['ुना', 'ुभ्याम्', 'ुभिः'], ['वे', 'ुभ्याम्', 'ुभ्यः'], ['ोः', 'ुभ्याम्', 'ुभ्यः'], ['ोः', '्वोः', 'ूनाम्'], ['ौ', '्वोः', 'ुषु'], ['ो', 'ू', 'वः']], n: T2('u-ending, masculine (like भानु)', 'उकारान्त पुंलिङ्ग (भानु जैसे)') },
    'ii-f': { sign: 'ी', g: 'f', E: [['ी', '्यौ', '्यः'], ['ीम्', '्यौ', 'ीः'], ['्या', 'ीभ्याम्', 'ीभिः'], ['्यै', 'ीभ्याम्', 'ीभ्यः'], ['्याः', 'ीभ्याम्', 'ीभ्यः'], ['्याः', '्योः', 'ीनाम्'], ['्याम्', '्योः', 'ीषु'], ['ि', '्यौ', '्यः']], n: T2('ii-ending, feminine (like नदी)', 'ईकारान्त स्त्रीलिङ्ग (नदी जैसे)') },
  };
  const PAR_IDS = Object.keys(PAR);
  function stemOk(stem, type) {
    if (typeof stem !== 'string' || !DEVA.test(stem) || stem.length < 2) return false;
    const p = PAR[type], z = stem[stem.length - 1];
    return p.sign ? z === p.sign && isCons(stem[stem.length - 2]) : isCons(z);
  }
  function nounForm(stem, type, c, n) {
    const p = PAR[type], base = p.sign ? stem.slice(0, -1) : stem, e = p.E[c - 1][n - 1];
    return natva(base + e, base.length);
  }
  const CASES = [
    { n: 'प्रथमा', r: T2('doer: who?', 'कर्ता: कौन?'), en: '', hi: '' },
    { n: 'द्वितीया', r: T2('object: what? whom?', 'कर्म: क्या? किसको?'), en: '(as object)', hi: 'को' },
    { n: 'तृतीया', r: T2('means: by, with', 'करण: से, के साथ'), en: 'by / with', hi: 'से' },
    { n: 'चतुर्थी', r: T2('for, to', 'सम्प्रदान: के लिए, को'), en: 'for / to', hi: 'के लिए' },
    { n: 'पञ्चमी', r: T2('from (moving away)', 'अपादान: से (अलग होना)'), en: 'from', hi: 'से (अलग)' },
    { n: 'षष्ठी', r: T2('of, \'s', 'सम्बन्ध: का, के, की'), en: 'of', hi: 'का' },
    { n: 'सप्तमी', r: T2('in, on, at', 'अधिकरण: में, पर'), en: 'in / on / at', hi: 'में / पर' },
    { n: 'सम्बोधनम्', r: T2('calling: O!', 'सम्बोधन: हे!'), en: 'O', hi: 'हे' },
  ];
  const NUMS = [{ n: 'एकवचनम्', r: T2('one', 'एक') }, { n: 'द्विवचनम्', r: T2('two', 'दो') }, { n: 'बहुवचनम्', r: T2('three or more', 'तीन या ज़्यादा') }];
  function nounSense(s, c, n) {
    const art = s.proper ? '' : 'the ';
    const one = art + s.en, two = 'two ' + (s.enPl || s.en), many = s.enPl || s.en;
    const who = n === 1 ? one : n === 2 ? two : many;
    const hOne = s.hi, hObl = n === 1 ? s.hi : n === 2 ? 'दो ' + (s.hiPl || s.hi) : (s.hiPl || s.hi);
    const hDir = n === 1 ? s.hi : n === 2 ? 'दो ' + (s.hiPlDir || s.hi) : (s.hiPlDir || s.hi);
    const K = CASES[c - 1];
    if (c === 1) return T2(who, hDir);
    if (c === 2) return T2(who + ' (as object)', hObl + ' को');
    if (c === 8) return T2('O ' + (n === 1 ? s.en : n === 2 ? 'two ' + (s.enPl || s.en) : (s.enPl || s.en)) + '!', 'हे ' + (n === 1 ? hOne : n === 2 ? 'दोनों ' + (s.hiPlDir || s.hi) : (s.hiPlDir || s.hi)) + '!');
    return T2(K.en + ' ' + who, hObl + ' ' + K.hi);
  }
  const shabdaMode = {
    init(cfg) { return { si: 0, cell: null, row: null, live: T2('Tap any box of the table to see the form.', 'तालिका का कोई भी खाना छुओ और रूप देखो।') }; },
    view(c) {
      const t = c.t, S = c.st, stems = c.cfg.stems;
      const tabs = stems.length > 1 ? `<p class="${P}-h">${esc(t(T2('Words', 'शब्द')))}</p><div class="${P}-row">${stems.map((s, i) => chip('stem:' + s.id, s.stem, i === S.si)).join('')}</div>` : '';
      return { scene: `<div class="${P}-board" data-d="tbl"></div>`, side: `${tabs}<div class="${P}-card ${P}-big" data-d="card"></div>` };
    },
    refresh(c) {
      const t = c.t, S = c.st, s = c.cfg.stems[S.si];
      let h = `<div class="${P}-cap"><b lang="sa">${esc(s.stem)}</b> · ${esc(t(T2(s.en, s.hi)))} · <span>${esc(t(PAR[s.type].n))}</span></div><table class="${P}-vt"><thead><tr><th></th>${NUMS.map((x, j) => `<th class="${S.cell && S.cell[1] === j + 1 ? 'lit' : ''}"><span lang="sa">${esc(x.n)}</span><small>${esc(t(x.r))}</small></th>`).join('')}</tr></thead><tbody>`;
      for (let ci = 1; ci <= 8; ci++) {
        const rowLit = S.row === ci || (S.cell && S.cell[0] === ci);
        h += `<tr class="${rowLit ? 'lit' : ''}"><th><button type="button" class="${P}-case" data-key="case:${ci}" aria-pressed="${S.row === ci}"><span lang="sa">${esc(CASES[ci - 1].n)}</span><small>${esc(t(CASES[ci - 1].r))}</small></button></th>`;
        for (let ni = 1; ni <= 3; ni++) {
          const f = nounForm(s.stem, s.type, ci, ni), on = S.cell && S.cell[0] === ci && S.cell[1] === ni;
          const [a, b] = splitTail(f, s.stem);
          const pre = ci === 8 ? 'हे ' : '';
          const colLit = S.cell && S.cell[1] === ni;
          h += `<td class="${colLit ? 'col' : ''}"><button type="button" class="${P}-cell${on ? ' on' : ''}${rowLit && S.row === ci ? ' pulse' : ''}" data-key="cell:${ci}-${ni}" aria-pressed="${!!on}" aria-label="${esc(pre + f + ', ' + CASES[ci - 1].n + ', ' + NUMS[ni - 1].n)}" lang="sa">${esc(pre + a)}<em>${esc(b)}</em></button></td>`;
        }
        h += '</tr>';
      }
      c.set('tbl', h + '</tbody></table>');
      c.cfg.stems.forEach((x, i) => c.press('stem:' + x.id, i === S.si));
      let card;
      if (S.cell) {
        const [ci, ni] = S.cell, f = nounForm(s.stem, s.type, ci, ni), [a, b] = splitTail(f, s.stem), sense = nounSense(s, ci, ni);
        const ex = s.examples && s.examples[ci + '-' + ni];
        card = `<div class="${P}-form" lang="sa">${ci === 8 ? 'हे ' : ''}${esc(a)}<em>${esc(b)}</em></div><div class="${P}-eq" lang="sa">${esc(s.stem)} → ${esc(f)}</div>
          <p><b lang="sa">${esc(CASES[ci - 1].n)}</b>, <b lang="sa">${esc(NUMS[ni - 1].n)}</b><br>${esc(t(CASES[ci - 1].r))}</p><p class="${P}-mean">${esc(t(sense))}</p>${ex ? `<p class="${P}-ex"><span lang="sa">${esc(ex.sa)}</span><br>${esc(t(ex))}</p>` : ''}`;
      } else if (S.row) {
        const ci = S.row;
        card = `<p><b lang="sa">${esc(CASES[ci - 1].n)}</b>: ${esc(t(CASES[ci - 1].r))}</p><div class="${P}-trio" lang="sa">${[1, 2, 3].map((ni) => `<span>${esc((ci === 8 ? 'हे ' : '') + nounForm(s.stem, s.type, ci, ni))}</span>`).join('')}</div><p>${esc(t(T2('One row = one job in the sentence. Left to right: one, two, many.', 'एक पंक्ति = वाक्य में एक काम। बाएँ से दाएँ: एक, दो, कई।')))}</p>`;
      } else card = esc(t(T2('Each row is a vibhakti (the job of the word); each column is a vachana (how many). Tap a box.', 'हर पंक्ति एक विभक्ति है (शब्द का काम); हर स्तंभ एक वचन है (कितने)। कोई खाना छुओ।')));
      c.set('card', card);
    },
    act(c, key) {
      const S = c.st, stems = c.cfg.stems;
      if (key.startsWith('stem:')) { const i = stems.findIndex((x) => x.id === key.slice(5)); if (i < 0) return; S.si = i; S.cell = null; S.row = null; c.emit('stem:' + stems[i].id); c.say(T2('Now the table shows ' + stems[i].stem + '.', 'अब तालिका में ' + stems[i].stem + ' के रूप हैं।')); return; }
      const s = stems[S.si];
      if (key.startsWith('case:')) { const ci = +key.slice(5); S.row = ci; S.cell = null; c.emit('case:' + ci); c.say(T2(CASES[ci - 1].n + ': ' + CASES[ci - 1].r.en, CASES[ci - 1].n + ': ' + CASES[ci - 1].r.hi)); return; }
      if (key.startsWith('cell:')) {
        const [ci, ni] = key.slice(5).split('-').map(Number); S.cell = [ci, ni]; S.row = null;
        const f = nounForm(s.stem, s.type, ci, ni), sense = nounSense(s, ci, ni);
        c.emit('cell:' + ci + '-' + ni); c.emit('formed:' + s.id + '-' + ci + '-' + ni);
        const fp = (ci === 8 ? 'हे ' : '') + f;
        c.say(T2(fp + ' = ' + sense.en, fp + ' = ' + sense.hi));
        c.record(T2('Made ' + fp + ' (' + CASES[ci - 1].n + ', ' + NUMS[ni - 1].n + ')', fp + ' बनाया (' + CASES[ci - 1].n + ', ' + NUMS[ni - 1].n + ')'));
      }
    },
    input() {},
    keys(cfg) {
      const st = (cfg.stems || []).filter((x) => x && typeof x.id === 'string');
      const t = st.map((x) => 'stem:' + x.id), ev = st.map((x) => 'stem:' + x.id);
      for (let ci = 1; ci <= 8; ci++) { t.push('case:' + ci); ev.push('case:' + ci); for (let ni = 1; ni <= 3; ni++) { t.push(`cell:${ci}-${ni}`); ev.push(`cell:${ci}-${ni}`); st.forEach((x) => ev.push(`formed:${x.id}-${ci}-${ni}`)); } }
      return { targets: t, events: ev };
    },
  };

  // ---------------------------------------------------------------- verbs (dhatu)
  // s = the present stem (with its vikarana), f = the future stem; A = atmanepada. hi = the Hindi verb stem,
  // en = [base, he-form].
  const DH = {
    path: { d: 'पठ्', s: 'पठ', f: 'पठिष्य', hi: 'पढ़', en: ['read', 'reads'] },
    gam: { d: 'गम्', s: 'गच्छ', f: 'गमिष्य', hi: 'जा', en: ['go', 'goes'] },
    drsh: { d: 'दृश्', s: 'पश्य', f: 'द्रक्ष्य', hi: 'देख', en: ['see', 'sees'] },
    khad: { d: 'खाद्', s: 'खाद', f: 'खादिष्य', hi: 'खा', en: ['eat', 'eats'] },
    likh: { d: 'लिख्', s: 'लिख', f: 'लेखिष्य', hi: 'लिख', en: ['write', 'writes'] },
    vad: { d: 'वद्', s: 'वद', f: 'वदिष्य', hi: 'बोल', en: ['speak', 'speaks'] },
    pat: { d: 'पत्', s: 'पत', f: 'पतिष्य', hi: 'गिर', en: ['fall', 'falls'] },
    utpat: { d: 'उत् + पत्', s: 'उत्पत', f: 'उत्पतिष्य', hi: 'उछल', en: ['jump up', 'jumps up'] },
    krid: { d: 'क्रीड्', s: 'क्रीड', f: 'क्रीडिष्य', hi: 'खेल', en: ['play', 'plays'] },
    shudh: { d: 'शुध्', s: 'शुध्य', f: 'शोत्स्य', hi: 'शुद्ध हो', en: ['become pure', 'becomes pure'] },
    labh: { d: 'लभ्', s: 'लभ', f: 'लप्स्य', A: 1, hi: 'पा', en: ['get', 'gets'] },
    vand: { d: 'वन्द्', s: 'वन्द', f: 'वन्दिष्य', A: 1, hi: 'प्रणाम कर', en: ['bow', 'bows'] },
    sev: { d: 'सेव्', s: 'सेव', f: 'सेविष्य', A: 1, hi: 'सेवा कर', en: ['serve', 'serves'] },
    palay: { d: 'परा + अय्', s: 'पलाय', f: 'पलायिष्य', A: 1, hi: 'भाग', en: ['run away', 'runs away'] },
    shubh: { d: 'शुभ्', s: 'शोभ', f: 'शोभिष्य', A: 1, hi: 'शोभा पा', en: ['shine', 'shines'] },
  };
  const DH_IDS = Object.keys(DH);
  const LAK = {
    lat: { n: 'लट्', r: T2('present: does', 'वर्तमान काल: करता है') },
    lrt: { n: 'लृट्', r: T2('future: will do', 'भविष्यत् काल: करेगा') },
    lot: { n: 'लोट्', r: T2('order, wish: let ... do', 'आज्ञा, इच्छा: करो, करे') },
  };
  const LAK_IDS = Object.keys(LAK);
  const VE = {
    P: { lat: [['ति', 'तः', 'न्ति'], ['सि', 'थः', 'थ'], ['ामि', 'ावः', 'ामः']], lot: [['तु', 'ताम्', 'न्तु'], ['', 'तम्', 'त'], ['ानि', 'ाव', 'ाम']] },
    A: { lat: [['ते', 'ेते', 'न्ते'], ['से', 'ेथे', 'ध्वे'], ['े', 'ावहे', 'ामहे']], lot: [['ताम्', 'ेताम्', 'न्ताम्'], ['स्व', 'ेथाम्', 'ध्वम्'], ['ै', 'ावहै', 'ामहै']] },
  };
  const PERS = [{ n: 'प्रथमपुरुषः', r: T2('3rd person: he, she, they', 'प्रथम पुरुष: वह, वे') }, { n: 'मध्यमपुरुषः', r: T2('2nd person: you', 'मध्यम पुरुष: तुम') }, { n: 'उत्तमपुरुषः', r: T2('1st person: I, we', 'उत्तम पुरुष: मैं, हम') }];
  const PRON = [['सः', 'तौ', 'ते'], ['त्वम्', 'युवाम्', 'यूयम्'], ['अहम्', 'आवाम्', 'वयम्']];
  const PRON_EN = [['he', 'they two', 'they'], ['you', 'you two', 'you all'], ['I', 'we two', 'we']];
  const PRON_HI = [['वह', 'वे दोनों', 'वे सब'], ['तुम', 'तुम दोनों', 'तुम सब'], ['मैं', 'हम दोनों', 'हम सब']];
  function verbForm(id, lak, p, n) {
    const r = DH[id], pada = r.A ? 'A' : 'P';
    const stem = lak === 'lrt' ? r.f : r.s, E = VE[pada][lak === 'lrt' ? 'lat' : lak];
    const e = E[p - 1][n - 1];
    return { form: stem + e, stem, ending: e };
  }
  // Hindi verb phrases: p is the Sanskrit person (1 = prathama: he, 2 = madhyama: you, 3 = uttama: I), n = number,
  // hg = 'm' | 'f' (Hindi gender).
  function hiVerb(stem, lak, p, n, hg) {
    const w = stem.split(' '), v = w.pop(), pre = w.length ? w.join(' ') + ' ' : '';
    const z = v[v.length - 1], ho = v === 'हो', aa = z === 'ा';
    const f = hg === 'f', he = p === 1, you = p === 2;
    if (lak === 'lat') {
      const part = v + (n === 1 && !you ? (f ? 'ती' : 'ता') : (f ? 'ती' : 'ते'));
      const aux = he ? (n === 1 ? 'है' : 'हैं') : you ? 'हो' : (n === 1 ? 'हूँ' : 'हैं');
      return pre + part + ' ' + aux;
    }
    if (lak === 'lrt') {
      const g = f ? 'ी' : 'ा', gp = f ? 'ी' : 'े';
      if (ho) return pre + (he ? (n === 1 ? 'होग' + g : 'होंग' + gp) : you ? 'होग' + gp : (n === 1 ? 'होऊँग' + g : 'होंग' + gp));
      if (aa) return pre + v + (he ? (n === 1 ? 'एग' + g : 'एँग' + gp) : you ? 'ओग' + gp : (n === 1 ? 'ऊँग' + g : 'एँग' + gp));
      return pre + v + (he ? (n === 1 ? 'ेग' + g : 'ेंग' + gp) : you ? 'ोग' + gp : (n === 1 ? 'ूँग' + g : 'ेंग' + gp));
    }
    if (ho) return pre + (he ? (n === 1 ? 'हो' : 'हों') : you ? 'होओ' : (n === 1 ? 'होऊँ' : 'हों'));
    if (aa) return pre + v + (he ? (n === 1 ? 'ए' : 'एँ') : you ? 'ओ' : (n === 1 ? 'ऊँ' : 'एँ'));
    return pre + v + (he ? (n === 1 ? 'े' : 'ें') : you ? 'ो' : (n === 1 ? 'ूँ' : 'ें'));
  }
  function enVerb(r, lak, p, n, subj) {
    if (lak === 'lat') return subj + ' ' + (p === 1 && n === 1 ? r.en[1] : r.en[0]);
    if (lak === 'lrt') return subj + ' will ' + r.en[0];
    if (p === 2) return '(' + subj + ') ' + r.en[0] + '!';
    const obj = { he: 'him', 'they two': 'them two', they: 'them', I: 'me', 'we two': 'us two', we: 'us' }[subj] || subj;
    return 'let ' + obj + ' ' + r.en[0];
  }
  const dhatuMode = {
    init(cfg) { return { ri: 0, lak: (cfg.lakaras || ['lat'])[0], cell: null, live: T2('Tap a box to see the verb form.', 'कोई खाना छुओ और क्रिया का रूप देखो।') }; },
    view(c) {
      const t = c.t, roots = c.cfg.roots, laks = c.cfg.lakaras || ['lat'];
      const rt = roots.length > 1 ? `<p class="${P}-h">${esc(t(T2('Roots', 'धातु')))}</p><div class="${P}-row">${roots.map((id) => chip('root:' + id, DH[id].d, false)).join('')}</div>` : '';
      const lk = laks.length > 1 ? `<p class="${P}-h">${esc(t(T2('Lakara (tense)', 'लकार (काल)')))}</p><div class="${P}-row">${laks.map((id) => chip('lakara:' + id, LAK[id].n + ' · ' + t(LAK[id].r).split(':')[0], false)).join('')}</div>` : '';
      return { scene: `<div class="${P}-board" data-d="tbl"></div>`, side: `${rt}${lk}<div class="${P}-card ${P}-big" data-d="card"></div>` };
    },
    refresh(c) {
      const t = c.t, S = c.st, id = c.cfg.roots[S.ri], r = DH[id];
      let h = `<div class="${P}-cap"><b lang="sa">${esc(r.d)}</b> · ${esc(t(T2('to ' + r.en[0], (r.hi + 'ना').replace('हो' + 'ना', 'होना'))))} · <span lang="sa">${esc(LAK[S.lak].n)}</span> <span>${esc(t(LAK[S.lak].r))}</span> · <span>${esc(t(r.A ? T2('atmanepada', 'आत्मनेपद') : T2('parasmaipada', 'परस्मैपद')))}</span></div><table class="${P}-vt ${P}-dt"><thead><tr><th></th>${NUMS.map((x, j) => `<th class="${S.cell && S.cell[1] === j + 1 ? 'lit' : ''}"><span lang="sa">${esc(x.n)}</span></th>`).join('')}</tr></thead><tbody>`;
      for (let p = 1; p <= 3; p++) {
        const rowLit = S.cell && S.cell[0] === p;
        h += `<tr class="${rowLit ? 'lit' : ''}"><th><span class="${P}-ph" lang="sa">${esc(PERS[p - 1].n)}</span><small>${esc(t(PERS[p - 1].r))}</small></th>`;
        for (let n = 1; n <= 3; n++) {
          const v = verbForm(id, S.lak, p, n), on = S.cell && S.cell[0] === p && S.cell[1] === n, [a, b] = splitTail(v.form, v.stem);
          h += `<td class="${S.cell && S.cell[1] === n ? 'col' : ''}"><button type="button" class="${P}-cell${on ? ' on' : ''}" data-key="cell:${p}-${n}" aria-pressed="${!!on}" aria-label="${esc(PRON[p - 1][n - 1] + ' ' + v.form)}" lang="sa"><small>${esc(PRON[p - 1][n - 1])}</small>${esc(a)}<em>${esc(b)}</em></button></td>`;
        }
        h += '</tr>';
      }
      c.set('tbl', h + '</tbody></table>');
      c.cfg.roots.forEach((x, i) => c.press('root:' + x, i === S.ri));
      (c.cfg.lakaras || []).forEach((x) => c.press('lakara:' + x, x === S.lak));
      let card;
      if (S.cell) {
        const [p, n] = S.cell, v = verbForm(id, S.lak, p, n), [a, b] = splitTail(v.form, v.stem);
        card = `<div class="${P}-form" lang="sa"><small>${esc(PRON[p - 1][n - 1])}</small> ${esc(a)}<em>${esc(b)}</em></div><div class="${P}-eq" lang="sa">${esc(v.stem)} + ${esc(v.ending ? showEnding(v.ending) : '—')}</div>
          <p><b lang="sa">${esc(PERS[p - 1].n)}</b>, <b lang="sa">${esc(NUMS[n - 1].n)}</b></p><p class="${P}-mean">${esc(t(T2(enVerb(r, S.lak, p, n, PRON_EN[p - 1][n - 1]), PRON_HI[p - 1][n - 1] + ' ' + hiVerb(r.hi, S.lak, p, n, 'm'))))}</p>`;
      } else card = esc(t(T2('Rows are the persons (he / you / I), columns are the numbers (one / two / many). The ending tells both.', 'पंक्तियाँ पुरुष हैं (वह / तुम / मैं), स्तंभ वचन हैं (एक / दो / कई)। अंत दोनों बताता है।')));
      c.set('card', card);
    },
    act(c, key) {
      const S = c.st;
      if (key.startsWith('root:')) { const i = c.cfg.roots.indexOf(key.slice(5)); if (i < 0) return; S.ri = i; S.cell = null; c.emit('root:' + key.slice(5)); c.say(T2('Root ' + DH[key.slice(5)].d + ': to ' + DH[key.slice(5)].en[0], 'धातु ' + DH[key.slice(5)].d)); return; }
      if (key.startsWith('lakara:')) { const l = key.slice(7); if (!LAK[l]) return; S.lak = l; c.emit('lakara:' + l); c.say(T2(LAK[l].n + ': ' + LAK[l].r.en, LAK[l].n + ': ' + LAK[l].r.hi)); return; }
      if (key.startsWith('cell:')) {
        const [p, n] = key.slice(5).split('-').map(Number), id = c.cfg.roots[S.ri], v = verbForm(id, S.lak, p, n);
        S.cell = [p, n];
        c.emit('cell:' + p + '-' + n); c.emit('formed:' + id + '-' + S.lak + '-' + p + '-' + n);
        c.say(T2(PRON[p - 1][n - 1] + ' ' + v.form + ' = ' + enVerb(DH[id], S.lak, p, n, PRON_EN[p - 1][n - 1]), PRON[p - 1][n - 1] + ' ' + v.form + ' = ' + PRON_HI[p - 1][n - 1] + ' ' + hiVerb(DH[id].hi, S.lak, p, n, 'm')));
        c.record(T2('Made ' + v.form, v.form + ' बनाया'));
      }
    },
    input() {},
    keys(cfg) {
      const roots = (cfg.roots || []).filter((x) => DH[x]), laks = (cfg.lakaras || ['lat']).filter((x) => LAK[x]);
      const t = roots.map((x) => 'root:' + x).concat(laks.map((x) => 'lakara:' + x)), ev = t.slice();
      for (let p = 1; p <= 3; p++) for (let n = 1; n <= 3; n++) { t.push(`cell:${p}-${n}`); ev.push(`cell:${p}-${n}`); roots.forEach((r) => laks.forEach((l) => ev.push(`formed:${r}-${l}-${p}-${n}`))); }
      return { targets: t, events: ev };
    },
  };

  // ---------------------------------------------------------------- agreement (agree)
  // Doers: w = Sanskrit, g = grammatical gender, p = person, n = number, hg = Hindi gender, en / hi = the doer in
  // English and Hindi, he = the Hindi doer with ने (for a past action that takes ने).
  const DO = {
    sah: { w: 'सः', g: 'm', p: 1, n: 1, en: 'he', hi: 'वह', he: 'उसने' },
    tau: { w: 'तौ', g: 'm', p: 1, n: 2, en: 'they two', hi: 'वे दोनों', he: 'उन दोनों ने' },
    te: { w: 'ते', g: 'm', p: 1, n: 3, en: 'they', hi: 'वे', he: 'उन्होंने' },
    saa: { w: 'सा', g: 'f', p: 1, n: 1, en: 'she', hi: 'वह', he: 'उसने' },
    taah: { w: 'ताः', g: 'f', p: 1, n: 3, en: 'they (girls)', hi: 'वे', he: 'उन्होंने' },
    balakah: { w: 'बालकः', g: 'm', p: 1, n: 1, en: 'the boy', hi: 'लड़का', he: 'लड़के ने' },
    balakau: { w: 'बालकौ', g: 'm', p: 1, n: 2, en: 'the two boys', hi: 'दो लड़के', he: 'दो लड़कों ने' },
    balakaah: { w: 'बालकाः', g: 'm', p: 1, n: 3, en: 'the boys', hi: 'लड़के', he: 'लड़कों ने' },
    balika: { w: 'बालिका', g: 'f', p: 1, n: 1, en: 'the girl', hi: 'लड़की', he: 'लड़की ने' },
    balike: { w: 'बालिके', g: 'f', p: 1, n: 2, en: 'the two girls', hi: 'दो लड़कियाँ', he: 'दो लड़कियों ने' },
    balikaah: { w: 'बालिकाः', g: 'f', p: 1, n: 3, en: 'the girls', hi: 'लड़कियाँ', he: 'लड़कियों ने' },
    yuvakah: { w: 'युवकः', g: 'm', p: 1, n: 1, en: 'the young man', hi: 'युवक', he: 'युवक ने' },
    yuvakau: { w: 'युवकौ', g: 'm', p: 1, n: 2, en: 'the two young men', hi: 'दो युवक', he: 'दो युवकों ने' },
    chhatra: { w: 'छात्रा', g: 'f', p: 1, n: 1, en: 'the girl student', hi: 'छात्रा', he: 'छात्रा ने' },
    chhatrah: { w: 'छात्रः', g: 'm', p: 1, n: 1, en: 'the boy student', hi: 'छात्र', he: 'छात्र ने' },
    narah: { w: 'नरः', g: 'm', p: 1, n: 1, en: 'a person', hi: 'मनुष्य', he: 'मनुष्य ने' },
    manah: { w: 'मनः', g: 'n', hg: 'm', p: 1, n: 1, en: 'the mind', hi: 'मन', he: 'मन ने' },
    gatrani: { w: 'गात्राणि', g: 'n', hg: 'm', p: 1, n: 3, en: 'the limbs', hi: 'अंग', he: 'अंगों ने' },
    buddhih: { w: 'बुद्धिः', g: 'f', p: 1, n: 1, en: 'the intellect', hi: 'बुद्धि', he: 'बुद्धि ने' },
    tvam: { w: 'त्वम्', p: 2, n: 1, en: 'you', hi: 'तुम' },
    yuvam: { w: 'युवाम्', p: 2, n: 2, en: 'you two', hi: 'तुम दोनों' },
    yuyam: { w: 'यूयम्', p: 2, n: 3, en: 'you all', hi: 'तुम सब' },
    aham: { w: 'अहम्', p: 3, n: 1, en: 'I', hi: 'मैं' },
    avam: { w: 'आवाम्', p: 3, n: 2, en: 'we two', hi: 'हम दोनों' },
    vayam: { w: 'वयम्', p: 3, n: 3, en: 'we', hi: 'हम सब' },
  };
  const DO_IDS = Object.keys(DO);
  // Past with -tavat: k = the -tavat stem, en = English past, erg = the Hindi past takes ने (then hp is fixed);
  // otherwise hp = Hindi past forms [m one, f one, m many, f many].
  const KT = {
    path: { k: 'पठितवत्', d: 'पठ्', en: 'read', erg: 1, hp: 'पढ़ा' },
    drsh: { k: 'दृष्टवत्', d: 'दृश्', en: 'saw', erg: 1, hp: 'देखा' },
    kri: { k: 'कृतवत्', d: 'कृ', en: 'did', erg: 1, hp: 'किया' },
    da: { k: 'दत्तवत्', d: 'दा', en: 'gave', erg: 1, hp: 'दिया' },
    prachh: { k: 'पृष्टवत्', d: 'प्रच्छ्', en: 'asked', erg: 1, hp: 'पूछा' },
    vac: { k: 'उक्तवत्', d: 'वच्', en: 'said', erg: 1, hp: 'कहा' },
    likh: { k: 'लिखितवत्', d: 'लिख्', en: 'wrote', erg: 1, hp: 'लिखा' },
    khad: { k: 'खादितवत्', d: 'खाद्', en: 'ate', erg: 1, hp: 'खाया' },
    nirma: { k: 'निर्मितवत्', d: 'निर् + मा', en: 'made', erg: 1, hp: 'बनाया' },
    sev: { k: 'सेवितवत्', d: 'सेव्', en: 'served', erg: 1, hp: 'सेवा की' },
    gam: { k: 'गतवत्', d: 'गम्', en: 'went', hp: ['गया', 'गई', 'गए', 'गईं'] },
    agam: { k: 'आगतवत्', d: 'आ + गम्', en: 'came', hp: ['आया', 'आई', 'आए', 'आईं'] },
    ni: { k: 'नीतवत्', d: 'नी', en: 'took (someone along)', hp: ['ले गया', 'ले गई', 'ले गए', 'ले गईं'] },
  };
  const KT_IDS = Object.keys(KT);
  const KT_END = { m: ['वान्', 'वन्तौ', 'वन्तः'], f: ['वती', 'वत्यौ', 'वत्यः'], n: ['वत्', 'वती', 'वन्ति'] };
  function ktForm(id, g, n) { const b = KT[id].k.slice(0, -3); return { form: b + KT_END[g][n - 1], stem: b, ending: KT_END[g][n - 1] }; }
  const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  function agreeOut(cfg, did, rid) {
    const d = DO[did], hg = d.hg || d.g || 'm';
    if (cfg.tense === 'ktavatu') {
      const r = KT[rid], v = ktForm(rid, d.g, d.n);
      const hi = r.erg ? d.he + ' ' + r.hp : d.hi + ' ' + r.hp[(hg === 'f' ? 1 : 0) + (d.n > 1 ? 2 : 0)];
      return { v, en: cap1(d.en) + ' ' + r.en + '.', hi: hi + '।', why: T2(
        (d.g === 'f' ? 'Feminine' : d.g === 'n' ? 'Neuter' : 'Masculine') + ', ' + ['one', 'two', 'many'][d.n - 1] + ': the ending is -' + v.ending + '.',
        (d.g === 'f' ? 'स्त्रीलिङ्ग' : d.g === 'n' ? 'नपुंसकलिङ्ग' : 'पुंलिङ्ग') + ', ' + NUMS[d.n - 1].n + ': अंत -' + v.ending + ' है।') };
    }
    const r = DH[rid], v = verbForm(rid, 'lat', d.p, d.n);
    let hiV = hiVerb(r.hi, 'lat', d.p, d.n, hg);
    if (d.p !== 1) hiV = hiV + ' / ' + hiVerb(r.hi, 'lat', d.p, d.n, 'f').split(' ').slice(-2).join(' ');
    return { v, en: cap1(d.en) + ' ' + (d.p === 1 && d.n === 1 ? r.en[1] : r.en[0]) + '.', hi: d.hi + ' ' + hiV + '।', why: T2(
      ['3rd', '2nd', '1st'][d.p - 1] + ' person, ' + ['one', 'two', 'many'][d.n - 1] + ': the ending is ' + showEnding(v.ending) + '.',
      PERS[d.p - 1].n + ', ' + NUMS[d.n - 1].n + ': अंत ' + showEnding(v.ending) + ' है।') };
  }
  const agreeMode = {
    init(cfg) { return { di: null, ri: 0, flash: 0, live: T2('Pick a doer. Watch the verb change to match.', 'कोई कर्ता चुनो। देखो क्रिया उसके हिसाब से कैसे बदलती है।') }; },
    view(c) {
      const t = c.t, cfg = c.cfg, R = cfg.tense === 'ktavatu' ? KT : DH;
      const rt = cfg.roots.length > 1 ? `<p class="${P}-h">${esc(t(T2('Action', 'क्रिया')))}</p><div class="${P}-row">${cfg.roots.map((id) => chip('root:' + id, R[id].d, false)).join('')}</div>` : '';
      return { scene: `<div class="${P}-board" data-d="sen"></div>`, side: `<p class="${P}-h">${esc(t(T2('Doer (karta)', 'कर्ता')))}</p><div class="${P}-row">${cfg.doers.map((id) => chip('doer:' + id, DO[id].w, false)).join('')}</div>${rt}<div class="${P}-card ${P}-big" data-d="card"></div>` };
    },
    tick(c, dt) { if (c.st.flash > 0) c.st.flash = Math.max(0, c.st.flash - dt); },
    refresh(c) {
      const t = c.t, S = c.st, cfg = c.cfg, rid = cfg.roots[S.ri];
      cfg.doers.forEach((id) => c.press('doer:' + id, id === S.di)); cfg.roots.forEach((id, i) => c.press('root:' + id, i === S.ri));
      if (!S.di) {
        c.set('sen', `<div class="${P}-sent"><span class="${P}-tile ${P}-ghost" lang="sa">?</span><span class="${P}-link"></span><span class="${P}-tile ${P}-verb" lang="sa">${esc(cfg.tense === 'ktavatu' ? KT[rid].k.slice(0, -3) + '…' : DH[rid].s + '…')}</span></div><p class="${P}-note">${esc(t(T2('The verb waits for its doer.', 'क्रिया अपने कर्ता का इंतज़ार कर रही है।')))}</p>`);
        c.set('card', esc(t(cfg.tense === 'ktavatu' ? T2('With -tavat, the ending follows the doer\'s gender and number.', '-तवत् वाले रूप में अंत कर्ता के लिङ्ग और वचन से बदलता है।') : T2('In the present tense, the ending follows the doer\'s person and number.', 'वर्तमान काल में अंत कर्ता के पुरुष और वचन से बदलता है।'))));
        return;
      }
      const d = DO[S.di], o = agreeOut(cfg, S.di, rid), [a, b] = splitTail(o.v.form, o.v.stem);
      const feats = cfg.tense === 'ktavatu' ? [d.g === 'f' ? 'स्त्रीलिङ्ग' : d.g === 'n' ? 'नपुंसकलिङ्ग' : 'पुंलिङ्ग', NUMS[d.n - 1].n] : [PERS[d.p - 1].n, NUMS[d.n - 1].n];
      c.set('sen', `<div class="${P}-sent${S.flash > 0 && !c.reduced() ? ' ' + P + '-pop' : ''}"><span class="${P}-tile ${P}-doer" lang="sa">${esc(d.w)}</span><span class="${P}-link ${P}-on"></span><span class="${P}-tile ${P}-verb" lang="sa">${esc(a)}<em>${esc(b)}</em></span></div>
        <div class="${P}-feats">${feats.map((f) => `<span lang="sa">${esc(f)}</span>`).join('<b>=</b>')}</div><p class="${P}-mean">${esc(t(T2(o.en, o.hi)))}</p>`);
      c.set('card', `<div class="${P}-form" lang="sa">${esc(d.w)} ${esc(a)}<em>${esc(b)}</em></div><p>${esc(t(o.why))}</p>`);
    },
    act(c, key) {
      const S = c.st, cfg = c.cfg;
      if (key.startsWith('root:')) { const i = cfg.roots.indexOf(key.slice(5)); if (i < 0) return; S.ri = i; S.flash = 0.6; c.emit('root:' + key.slice(5)); if (S.di) c.emit('agreed:' + S.di + '-' + key.slice(5)); return; }
      if (key.startsWith('doer:')) {
        const id = key.slice(5); if (!DO[id]) return; S.di = id; S.flash = 0.6;
        const rid = cfg.roots[S.ri], o = agreeOut(cfg, id, rid);
        c.emit('doer:' + id); c.emit('agreed:' + id + '-' + rid);
        c.say(T2(DO[id].w + ' ' + o.v.form + ': ' + o.en, DO[id].w + ' ' + o.v.form + ': ' + o.hi));
        c.record(T2(DO[id].w + ' ' + o.v.form, DO[id].w + ' ' + o.v.form));
      }
    },
    input() {},
    keys(cfg) {
      const doers = (cfg.doers || []).filter((x) => DO[x]), roots = (cfg.roots || []).filter((x) => (cfg.tense === 'ktavatu' ? KT : DH)[x]);
      const t = doers.map((x) => 'doer:' + x).concat(roots.map((x) => 'root:' + x)), ev = t.slice();
      doers.forEach((d) => roots.forEach((r) => ev.push('agreed:' + d + '-' + r)));
      return { targets: t, events: ev };
    },
  };

  // ---------------------------------------------------------------- role map (roles)
  const ROLE = {
    karta: { n: 'कर्ता', q: 'कः / का / किम्?', r: T2('doer: who does it?', 'करने वाला: कौन करता है?'), c: '#0F766E', t: '#E4F3EA' },
    karma: { n: 'कर्म', q: 'किम् / कम्?', r: T2('object: what, whom?', 'कर्म: क्या, किसको?'), c: '#6D28D9', t: '#EFE9FB' },
    karana: { n: 'करणम्', q: 'केन?', r: T2('means: by what, with what?', 'साधन: किससे, किसके साथ?'), c: '#0369A1', t: '#E3EEF9' },
    sampradana: { n: 'सम्प्रदानम्', q: 'कस्मै?', r: T2('for whom, to whom?', 'किसके लिए, किसको?'), c: '#B45309', t: '#FBF1D3' },
    apadana: { n: 'अपादानम्', q: 'कस्मात्?', r: T2('from where (moving away)?', 'कहाँ से (अलग होना)?'), c: '#9D174D', t: '#FCE7F3' },
    sambandha: { n: 'सम्बन्धः', q: 'कस्य?', r: T2('whose, of what?', 'किसका?'), c: '#4D7C0F', t: '#ECFCCB' },
    adhikarana: { n: 'अधिकरणम्', q: 'कुत्र?', r: T2('where, in what?', 'कहाँ, किसमें?'), c: '#B42318', t: '#FBE6E3' },
    kriya: { n: 'क्रिया', q: '', r: T2('action: what is done?', 'काम: क्या होता है?'), c: '#E8702A', t: '#FFF1E6' },
    avyaya: { n: 'अव्ययम्', q: '', r: T2('a word that never changes', 'कभी न बदलने वाला शब्द'), c: '#475569', t: '#F1F5F9' },
    visheshana: { n: 'विशेषणम्', q: '', r: T2('describes another word', 'दूसरे शब्द की विशेषता बताता है'), c: '#0E7490', t: '#E0F2FE' },
  };
  const ROLE_IDS = Object.keys(ROLE);
  // A fixed, repeatable reshuffle: the k-th order of the words.
  function orderK(n, k) {
    const idx = Array.from({ length: n }, (_, i) => i); if (!k) return idx;
    let seed = 7 + k * 131; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    for (let tries = 0; tries < 9; tries++) {
      for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
      if (idx.some((v, i) => v !== i)) break;
    }
    return idx;
  }
  const rolesMode = {
    init(cfg) { return { ii: 0, k: 0, w: null, flash: 0, live: T2('Tap a word to see its job. Then shuffle the words.', 'कोई शब्द छुओ और उसका काम देखो। फिर शब्दों को फेंटो।') }; },
    view(c) {
      const t = c.t, items = c.cfg.items;
      const it = items.length > 1 ? `<p class="${P}-h">${esc(t(T2('Sentences', 'वाक्य')))}</p><div class="${P}-row">${items.map((x, i) => chip('item:' + x.id, String(i + 1), false)).join('')}</div>` : '';
      return { scene: `<div class="${P}-board" data-d="map"></div>`, side: `<div class="${P}-row">${btn('shuffle', t(T2('Shuffle the words', 'शब्द फेंटो')), { cls: 'warm' })}</div>${it}<div class="${P}-card ${P}-big" data-d="card"></div>` };
    },
    tick(c, dt) { if (c.st.flash > 0) c.st.flash = Math.max(0, c.st.flash - dt); },
    refresh(c) {
      const t = c.t, S = c.st, item = c.cfg.items[S.ii], ord = orderK(item.words.length, S.k);
      c.cfg.items.forEach((x, i) => c.press('item:' + x.id, i === S.ii));
      const tiles = ord.map((wi) => { const w = item.words[wi], R = ROLE[w.role]; return `<button type="button" class="${P}-rt${S.w === wi ? ' on' : ''}" data-key="w:${wi}" style="--c:${R.c};--tc:${R.t}" aria-pressed="${S.w === wi}"><b lang="sa">${esc(w.w)}</b><span lang="sa">${esc(R.n)}</span>${R.q ? `<small lang="sa">${esc(R.q)}</small>` : ''}</button>`; }).join('');
      c.set('map', `<div class="${P}-cap">${esc(t(T2('Role map', 'भूमिका का नक्शा')))} · ${esc(t(T2('order', 'क्रम')))} ${S.k + 1}</div><div class="${P}-rmap${S.flash > 0 && !c.reduced() ? ' ' + P + '-pop' : ''}">${tiles}</div><p class="${P}-mean"><span class="${P}-same">${esc(t(T2('Meaning', 'अर्थ')))}${S.k ? ' ✓ ' + esc(t(T2('same as before', 'पहले जैसा'))) : ''}</span> ${esc(t(item))}</p>`);
      if (S.w != null) {
        const w = item.words[S.w], R = ROLE[w.role];
        c.set('card', `<div class="${P}-form" lang="sa">${esc(w.w)}</div><p><b lang="sa">${esc(R.n)}</b>${R.q ? ` <span lang="sa">(${esc(R.q)})</span>` : ''}: ${esc(t(R.r))}</p>${w.note ? `<p>${esc(t(w.note))}</p>` : ''}`);
      } else c.set('card', esc(t(T2('In Sanskrit the ending of a word shows its job, so the words can stand in any order.', 'संस्कृत में शब्द का अंत उसका काम बताता है, इसलिए शब्द किसी भी क्रम में आ सकते हैं।'))));
    },
    act(c, key) {
      const S = c.st, items = c.cfg.items, item = items[S.ii];
      if (key === 'shuffle') { S.k = (S.k + 1) % 6 || 1; S.flash = 0.6; c.emit('shuffled'); c.emit('shuffled:' + item.id); c.say(T2('New order, same meaning: ' + item.en, 'नया क्रम, वही अर्थ: ' + item.hi)); c.record(T2('Shuffled sentence ' + (S.ii + 1), 'वाक्य ' + (S.ii + 1) + ' फेंटा')); return; }
      if (key.startsWith('item:')) { const i = items.findIndex((x) => x.id === key.slice(5)); if (i < 0) return; S.ii = i; S.k = 0; S.w = null; c.emit('item:' + items[i].id); return; }
      if (key.startsWith('w:')) { const wi = +key.slice(2), w = item.words[wi]; if (!w) return; S.w = wi; c.emit('role:' + w.role); c.emit('word:' + item.id + '-' + wi); c.say(T2(w.w + ': ' + ROLE[w.role].n + ' (' + ROLE[w.role].r.en + ')', w.w + ': ' + ROLE[w.role].n + ' (' + ROLE[w.role].r.hi + ')')); }
    },
    input() {},
    keys(cfg) {
      const items = (cfg.items || []).filter((x) => x && typeof x.id === 'string' && Array.isArray(x.words));
      const t = ['shuffle'].concat(items.map((x) => 'item:' + x.id)), ev = ['shuffled'].concat(items.map((x) => 'shuffled:' + x.id), items.map((x) => 'item:' + x.id));
      let mx = 0; items.forEach((x) => { mx = Math.max(mx, x.words.length); x.words.forEach((w, i) => ev.push('word:' + x.id + '-' + i)); });
      for (let i = 0; i < mx; i++) t.push('w:' + i);
      const used = new Set(); items.forEach((x) => x.words.forEach((w) => used.add(w.role))); used.forEach((r) => ev.push('role:' + r));
      return { targets: t, events: ev };
    },
  };

  // ---------------------------------------------------------------- antyakshari chain (chain)
  const firstAk = (w) => bareAk(aksharas(w)[0]);
  const lastAk = (w) => { const a = aksharas(w); return bareAk(a[a.length - 1]); };
  const chainMode = {
    init(cfg) { return { chain: [], bad: null, live: T2('Start the chain with any word.', 'किसी भी शब्द से कड़ी शुरू करो।') }; },
    view(c) { const t = c.t; return { scene: `<div class="${P}-board" data-d="chain"></div>`, side: `<div class="${P}-card ${P}-big" data-d="card"></div><div class="${P}-row">${btn('reset', t(T2('Start again', 'फिर से')), { icon: ICON.reset, cls: 'alt' })}</div>` }; },
    refresh(c) {
      const t = c.t, S = c.st, W = c.cfg.words, rest = W.map((x, i) => i).filter((i) => !S.chain.includes(i));
      const bankOrder = orderK(W.length, 3).filter((i) => rest.includes(i));
      const tail = S.chain.length ? lastAk(W[S.chain[S.chain.length - 1]].w) : null;
      const links = S.chain.map((i, k) => { const ak = aksharas(W[i].w); const first = ak[0], mid = ak.slice(1, -1).join(''), last = ak.length > 1 ? ak[ak.length - 1] : ''; return `${k ? `<span class="${P}-arrow" aria-hidden="true">→</span>` : ''}<span class="${P}-ln" lang="sa"><i class="${k ? 'hk' : ''}">${esc(first)}</i>${esc(mid)}${last ? `<i class="hk">${esc(last)}</i>` : ''}</span>`; }).join('');
      c.set('chain', `<div class="${P}-cap">${esc(t(T2('Antyakshari chain', 'अन्त्याक्षरी की कड़ी')))} · ${S.chain.length} / ${W.length}</div><div class="${P}-chain">${links || `<span class="${P}-note">${esc(t(T2('The chain is empty.', 'कड़ी अभी ख़ाली है।')))}</span>`}</div>
        <div class="${P}-next">${tail ? `${esc(t(T2('Next word must start with', 'अगला शब्द इससे शुरू होगा')))} <b lang="sa">${esc(tail)}</b>` : esc(t(T2('Pick a word to start.', 'शुरू करने के लिए कोई शब्द चुनो।')))}</div>
        <div class="${P}-bank">${bankOrder.map((i) => `<button type="button" class="${P}-bw${S.bad === i ? ' bad' : ''}" data-key="word:${esc(W[i].w)}" lang="sa">${esc(W[i].w)}</button>`).join('')}</div>`);
      const lastW = S.chain.length ? W[S.chain[S.chain.length - 1]] : null;
      c.set('card', lastW ? `<div class="${P}-form" lang="sa">${esc(lastW.w)}</div><p>${esc(t(lastW.meaning))}</p><p lang="sa">${aksharas(lastW.w).map((a) => `<span class="${P}-ak">${esc(a)}</span>`).join('')}</p>` : esc(t(T2('Each word is cut into aksharas. The last akshar of one word must be the first akshar of the next.', 'हर शब्द अक्षरों में बँटा है। एक शब्द का अंतिम अक्षर अगले शब्द का पहला अक्षर होना चाहिए।'))));
    },
    act(c, key) {
      const S = c.st, W = c.cfg.words;
      if (key === 'reset') { S.chain = []; S.bad = null; c.say(T2('A fresh chain.', 'नई कड़ी।')); return; }
      if (!key.startsWith('word:')) return;
      const i = W.findIndex((x) => x.w === key.slice(5)); if (i < 0 || S.chain.includes(i)) return;
      const tail = S.chain.length ? lastAk(W[S.chain[S.chain.length - 1]].w) : null;
      if (tail && firstAk(W[i].w) !== tail) { S.bad = i; c.emit('broken'); c.say(T2(W[i].w + ' starts with ' + firstAk(W[i].w) + ', not ' + tail + '. Try another word.', 'शब्द ' + W[i].w + ' ' + firstAk(W[i].w) + ' से शुरू होता है, ' + tail + ' से नहीं। दूसरा शब्द आज़माओ।')); return; }
      S.bad = null; S.chain.push(i); c.emit('linked:' + W[i].w);
      c.say(tail ? T2(W[i].w + ' starts with ' + tail + '. Linked! It ends with ' + lastAk(W[i].w) + '.', 'शब्द ' + W[i].w + ' ' + tail + ' से शुरू होता है। जुड़ गया! इसका अंत ' + lastAk(W[i].w) + ' है।') : T2(W[i].w + ' starts the chain. It ends with ' + lastAk(W[i].w) + '.', W[i].w + ' से कड़ी शुरू हुई। इसका अंत ' + lastAk(W[i].w) + ' है।'));
      c.record(T2('Linked ' + W[i].w, W[i].w + ' जोड़ा'));
      if (S.chain.length === W.length) { c.emit('chain-done'); c.say(T2('The whole chain is made!', 'पूरी कड़ी बन गई!')); }
    },
    input() {},
    keys(cfg) { const W = (cfg.words || []).filter((x) => x && typeof x.w === 'string'); return { targets: W.map((x) => 'word:' + x.w).concat(['reset']), events: W.map((x) => 'linked:' + x.w).concat(['broken', 'chain-done']) }; },
  };

  // ---------------------------------------------------------------- direction words (dir)
  // The fox is seen from behind, so its left is our left and "in front" is away from us.
  const DIR = {
    vamatah: { w: 'वामतः', en: ['to the left', 'On the left'], hi: 'बाईं ओर', x: 92, y: 250, ax: 236, ay: 262 },
    dakshinatah: { w: 'दक्षिणतः', en: ['to the right', 'On the right'], hi: 'दाईं ओर', x: 548, y: 250, ax: 404, ay: 262 },
    agratah: { w: 'अग्रतः', en: ['ahead', 'In front'], hi: 'आगे', x: 320, y: 70, ax: 320, ay: 150 },
    prshthatah: { w: 'पृष्ठतः', en: ['behind', 'Behind'], hi: 'पीछे', x: 320, y: 372, ax: 320, ay: 336 },
    upari: { w: 'उपरि', en: ['up', 'Above'], hi: 'ऊपर', x: 500, y: 70, ax: 372, ay: 168 },
  };
  const DIR_IDS = Object.keys(DIR);
  function foxSVG(look) {
    const dx = { vamatah: -14, dakshinatah: 14, agratah: 0, prshthatah: 0, upari: 9 }[look] || 0, dy = { upari: -10, agratah: -4, prshthatah: 6 }[look] || 0;
    const turn = look === 'prshthatah' ? ' scale(-1 1)' : '';
    return `<g transform="translate(320 268)"><path d="M-46 40C-60 0-40-38 0-40S60 0 46 40Z" fill="#E8702A"/><path d="M40 30C80 34 98 6 92-22C84 6 66 14 44 10Z" fill="#E8702A"/><path d="M84-14C90-4 92 4 90 12L80 4Z" fill="#FFFDF9"/>
      <g transform="translate(${dx} ${dy - 58})${turn}"><path d="M-30 0C-30-26 30-26 30 0C30 22 -30 22 -30 0Z" fill="#E8702A"/><path d="M-26-12L-30-44L-8-22ZM26-12L30-44L8-22Z" fill="#C2410C"/><path d="M-22-14L-24-34L-12-20ZM22-14L24-34L12-20Z" fill="#FBF1D3"/></g></g>`;
  }
  const dirMode = {
    init(cfg) { return { d: null, live: T2('Tap a direction word. The fox looks that way.', 'कोई दिशा वाला शब्द छुओ। लोमड़ी उसी तरफ़ देखेगी।') }; },
    view(c) {
      const t = c.t, ids = Object.keys(c.cfg.things);
      return { scene: `<svg class="${P}-svg" viewBox="0 0 640 400" role="img" aria-label="${esc(t(T2('A fox seen from behind with things around it', 'पीछे से दिखती लोमड़ी और उसके चारों ओर चीज़ें')))}"><defs><linearGradient id="${c.uid}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E3EEF9"/><stop offset="1" stop-color="#E4F3EA"/></linearGradient></defs><rect width="640" height="400" fill="url(#${c.uid}g)"/><path d="M0 200H640" stroke="#BFD8C6" stroke-width="2"/><path d="M250 400L300 200H340L390 400Z" fill="#F3E3C3"/><g data-d="scene"></g></svg>`,
        side: `<p class="${P}-h">${esc(t(T2('Where does the fox look?', 'लोमड़ी कहाँ देखती है?')))}</p><div class="${P}-row">${ids.map((id) => chip('dir:' + id, DIR[id].w, false)).join('')}</div><div class="${P}-card ${P}-big" data-d="card"></div>` };
    },
    refresh(c) {
      const t = c.t, S = c.st, th = c.cfg.things;
      let g = '';
      Object.keys(th).forEach((id) => {
        const D = DIR[id], on = S.d === id, w = th[id].w, wd = Math.max(96, w.length * 15 + 26);
        g += `<line x1="${D.ax}" y1="${D.ay}" x2="${D.x}" y2="${D.y + (D.y > 300 ? -24 : 24)}" stroke="${on ? '#E8702A' : '#94A3B8'}" stroke-width="${on ? 5 : 2.5}" stroke-dasharray="${on ? '10 7' : '4 6'}" class="${on ? P + '-dash' : ''}"/>`;
        g += `<g><rect x="${D.x - wd / 2}" y="${D.y - 26}" width="${wd}" height="52" rx="14" fill="${on ? '#FFF1E6' : '#FFFDF9'}" stroke="${on ? '#E8702A' : '#CBD5E1'}" stroke-width="${on ? 4 : 2}"/>${svgText(D.x, D.y - 4, w, { size: 18, fill: '#1C1B1A', extra: 'lang="sa"' })}${svgText(D.x, D.y + 17, D.w, { size: 14, fill: on ? '#C2410C' : '#475569', w: 700, extra: 'lang="sa"' })}</g>`;
      });
      g += foxSVG(S.d);
      c.set('scene', g);
      Object.keys(th).forEach((id) => c.press('dir:' + id, S.d === id));
      if (S.d) {
        const D = DIR[S.d], x = th[S.d], many = x.n === 3;
        const sa = `शृगालः ${D.w} पश्यति । ${D.w} ${x.w} ${many ? 'सन्ति' : 'अस्ति'} ।`;
        c.set('card', `<div class="${P}-form" lang="sa">${esc(D.w)}</div><p lang="sa">${esc(sa)}</p><p class="${P}-mean">${esc(t(T2('The fox looks ' + D.en[0] + '. ' + D.en[1] + ' ' + (many ? 'are ' : 'is ') + x.en + '.', 'लोमड़ी ' + D.hi + ' देखती है। ' + D.hi + ' ' + x.hi + ' ' + (many ? 'हैं' : 'है') + '।')))}</p><p>${esc(t(T2('-तः often means "on that side"; उपरि (above) never changes its form.', '-तः अक्सर "उस तरफ़" बताता है; उपरि (ऊपर) का रूप कभी नहीं बदलता।')))}</p>`);
      } else c.set('card', esc(t(T2('These words never change their form: they are avyayas.', 'इन शब्दों का रूप कभी नहीं बदलता: ये अव्यय हैं।'))));
    },
    act(c, key) {
      const S = c.st; if (!key.startsWith('dir:')) return; const id = key.slice(4); if (!c.cfg.things[id]) return;
      S.d = id; c.emit('dir:' + id);
      c.say(T2('शृगालः ' + DIR[id].w + ' पश्यति: the fox looks ' + DIR[id].en[0] + '.', 'शृगालः ' + DIR[id].w + ' पश्यति: लोमड़ी ' + DIR[id].hi + ' देखती है।'));
      c.record(T2('Looked ' + DIR[id].en[0], DIR[id].hi + ' देखा'));
    },
    input() {},
    keys(cfg) { const ids = Object.keys(cfg.things || {}).filter((x) => DIR[x]); return { targets: ids.map((x) => 'dir:' + x), events: ids.map((x) => 'dir:' + x) }; },
  };

  const CSS = BASE_CSS + `
.${P}-scene{background:#FFF8EC;box-shadow:0 8px 22px rgba(28,27,26,.12)}
.${P}-board{padding:12px 10px 14px;color:#1C1B1A}
.${P}-cap{font-size:14px;font-weight:700;color:#475569;margin:0 2px 8px;line-height:1.5}
.${P}-cap b{font-size:19px;color:#1C1B1A}
.${P}-vt{width:100%;border-collapse:separate;border-spacing:4px;table-layout:fixed}
.${P}-vt th{font-size:13px;font-weight:800;color:#334155;text-align:center;padding:2px;line-height:1.25;border-radius:10px;transition:background .25s}
.${P}-vt thead th:first-child{width:27%}
.${P}-vt th small,.${P}-case small{display:block;font-size:11.5px;font-weight:600;color:#64748B}
.${P}-vt th.lit,.${P}-vt tr.lit th{background:#FBF1D3}
.${P}-vt td{padding:0;border-radius:12px;transition:background .25s}
.${P}-vt td.col,.${P}-vt tr.lit td{background:#FDE9D6}
.${P}-case{width:100%;min-height:44px;border:2px solid #E7E1D6;background:#FFFDF9;border-radius:12px;font:800 14px var(--font-body,system-ui,sans-serif);color:#1C1B1A;cursor:pointer;padding:3px 4px}
.${P}-case[aria-pressed="true"]{border-color:#E8702A;background:#FFF1E6}
.${P}-cell{width:100%;min-height:46px;border:2px solid #E7E1D6;background:#fff;border-radius:12px;font:700 clamp(13px,3.7vw,17px) var(--font-body,system-ui,sans-serif);color:#1C1B1A;cursor:pointer;padding:3px 2px;line-height:1.25;word-break:break-word;transition:transform .15s,border-color .2s}
.${P}-cell small{display:block;font-size:11.5px;font-weight:700;color:#64748B}
.${P}-cell em,.${P}-form em,.${P}-tile em{font-style:normal;color:#C2410C}
.${P}-cell.on{border-color:#E8702A;background:#FFF1E6;transform:scale(1.04);box-shadow:0 4px 12px rgba(232,112,42,.25)}
.${P}-cell.pulse{animation:${P}-pl 1.4s ease-in-out infinite}
@keyframes ${P}-pl{50%{border-color:#E8702A;background:#FFF1E6}}
.${P}-dt th .${P}-ph{display:block;font-size:13px}
.${P}-big{font-size:15px}
.${P}-form{font-size:28px;font-weight:800;line-height:1.3;color:#1C1B1A}
.${P}-form small{font-size:16px;color:#64748B}
.${P}-eq{font-size:16px;font-weight:700;color:#0F766E;margin:2px 0 6px}
.${P}-mean{font-size:15.5px;font-weight:700;color:#0F766E;background:#E4F3EA;border-radius:10px;padding:7px 10px;margin:6px 0}
.${P}-ex{background:#FBF1D3;border-radius:10px;padding:7px 10px;margin:6px 0}
.${P}-trio{display:flex;gap:8px;flex-wrap:wrap;font-size:19px;font-weight:800;margin:4px 0}
.${P}-trio span{background:#FFF1E6;border:2px solid #E8702A;border-radius:10px;padding:2px 8px}
.${P}-sent{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;margin:22px 0 10px}
.${P}-tile{font-size:clamp(22px,6vw,32px);font-weight:800;border-radius:16px;padding:10px 16px;background:#fff;border:3px solid #CBD5E1}
.${P}-doer{border-color:#0F766E;background:#E4F3EA}
.${P}-verb{border-color:#E8702A;background:#FFF1E6}
.${P}-ghost{color:#94A3B8;border-style:dashed}
.${P}-link{width:46px;height:6px;border-radius:3px;background:#CBD5E1}
.${P}-link.${P}-on{background:repeating-linear-gradient(90deg,#E8702A 0 10px,transparent 10px 16px);animation:${P}-mv 1s linear infinite}
@keyframes ${P}-mv{to{background-position:16px 0}}
.${P}-feats{display:flex;justify-content:center;align-items:center;gap:8px;flex-wrap:wrap;font-weight:800;font-size:15px;margin:6px 0}
.${P}-feats span{background:#EFE9FB;color:#4C1D95;border-radius:999px;padding:4px 12px}
.${P}-feats b{color:#6D28D9}
.${P}-note{text-align:center;color:#64748B;font-weight:700}
.${P}-pop{animation:${P}-pp .45s ease-out}
@keyframes ${P}-pp{0%{transform:scale(.94);opacity:.5}100%{transform:none;opacity:1}}
.${P}-rmap{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:10px 0}
.${P}-rt{min-width:84px;min-height:44px;border:3px solid var(--c);background:var(--tc);border-radius:14px;padding:6px 10px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:1px;color:#1C1B1A;font-family:var(--font-body,system-ui,sans-serif)}
.${P}-rt b{font-size:clamp(18px,5vw,24px)}
.${P}-rt span{font-size:13px;font-weight:800;color:var(--c)}
.${P}-rt small{font-size:12px;font-weight:700;color:#475569}
.${P}-rt.on{box-shadow:0 0 0 3px #FFD23F}
.${P}-same{display:inline-block;background:#0F766E;color:#fff;border-radius:999px;padding:1px 9px;margin-right:6px;font-size:13px}
.${P}-chain{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-height:52px;background:#fff;border:2px dashed #E7E1D6;border-radius:14px;padding:8px}
.${P}-ln{font-size:clamp(18px,5vw,24px);font-weight:800;background:#E4F3EA;border-radius:12px;padding:4px 10px}
.${P}-ln i{font-style:normal}
.${P}-ln i.hk{color:#C2410C;text-decoration:underline;text-decoration-thickness:3px;text-underline-offset:5px}
.${P}-arrow{font-size:22px;color:#E8702A;font-weight:800}
.${P}-next{font-size:16px;font-weight:700;margin:12px 2px}
.${P}-next b{font-size:26px;color:#C2410C;background:#FFF1E6;border-radius:10px;padding:0 10px}
.${P}-bank{display:flex;flex-wrap:wrap;gap:8px}
.${P}-bw{min-height:46px;min-width:64px;border:2px solid #CBD5E1;background:#fff;border-radius:12px;font:800 20px var(--font-body,system-ui,sans-serif);color:#1C1B1A;cursor:pointer;padding:4px 12px}
.${P}-bw.bad{border-color:#B42318;background:#FBE6E3;animation:${P}-sh .35s}
@keyframes ${P}-sh{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
.${P}-ak{display:inline-block;background:#EFE9FB;border-radius:8px;padding:1px 8px;margin:2px;font-size:19px;font-weight:800}
@media (prefers-reduced-motion:reduce){.${P}-cell.pulse,.${P}-link.${P}-on,.${P}-pop,.${P}-bw.bad{animation:none}.${P}-cell,.${P}-vt td,.${P}-vt th{transition:none}}
`;

  const IMPL = { shabda: shabdaMode, dhatu: dhatuMode, agree: agreeMode, roles: rolesMode, chain: chainMode, dir: dirMode };
  NCA_T.register({
    id: TID,
    css: CSS,
    validate(c) {
      if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
      const e = checkKeys(c, ['mode', 'lang', 'stems', 'roots', 'lakaras', 'doers', 'tense', 'items', 'words', 'things']);
      if (!MODES.includes(c.mode)) { e.push('mode: one of ' + MODES.join(', ')); return e; }
      if (c.lang != null && c.lang !== 'sa') e.push('lang: sa (this template is for Sanskrit)');
      const only = { stems: 'shabda', lakaras: 'dhatu', doers: 'agree', tense: 'agree', items: 'roles', words: 'chain', things: 'dir' };
      Object.keys(only).forEach((k) => { if (c[k] != null && c.mode !== only[k]) e.push(k + ': only for the ' + only[k] + ' mode'); });
      if (c.roots != null && !['dhatu', 'agree'].includes(c.mode)) e.push('roots: only for the dhatu and agree modes');
      if (c.mode === 'shabda') {
        if (!Array.isArray(c.stems) || c.stems.length < 1 || c.stems.length > 4) e.push('stems: 1 to 4 of { id, stem, type, en, hi }');
        else {
          const ids = new Set();
          c.stems.forEach((s, i) => {
            const w = 'stems[' + i + ']';
            if (!s || typeof s !== 'object') return e.push(w + ': an object');
            Object.keys(s).forEach((k) => { if (!['id', 'stem', 'type', 'en', 'hi', 'enPl', 'hiPl', 'hiPlDir', 'proper', 'examples'].includes(k)) e.push(w + ': unknown key ' + k); });
            if (typeof s.id !== 'string' || !ID_RE.test(s.id)) e.push(w + '.id: lowercase letters, digits, -'); else if (ids.has(s.id)) e.push(w + '.id used twice'); else ids.add(s.id);
            if (!PAR[s.type]) e.push(w + '.type: one of ' + PAR_IDS.join(', '));
            else if (!stemOk(s.stem, s.type)) e.push(w + '.stem "' + s.stem + '" does not fit the type ' + s.type + ' (give the bare stem, like बालक, लता, कवि, भानु, नदी)');
            if (typeof s.en !== 'string' || !s.en.trim()) e.push(w + '.en: the English meaning');
            if (typeof s.hi !== 'string' || !/[ऀ-ॿ]/.test(s.hi)) e.push(w + '.hi: the Hindi meaning');
            ['enPl', 'hiPl', 'hiPlDir'].forEach((k) => { if (s[k] != null && typeof s[k] !== 'string') e.push(w + '.' + k + ': a string'); });
            if (s.examples != null) {
              if (typeof s.examples !== 'object' || Array.isArray(s.examples)) e.push(w + '.examples: { "<case>-<number>": { sa, en, hi } }');
              else Object.keys(s.examples).forEach((k) => { const x = s.examples[k]; if (!/^[1-8]-[1-3]$/.test(k)) e.push(w + '.examples: key ' + k + ' must look like 4-1'); if (!x || typeof x.sa !== 'string' || !/[ऀ-ॿ]/.test(x.sa) || !isT(x)) e.push(w + '.examples.' + k + ': { sa, en, hi }'); else if (PAR[s.type] && stemOk(s.stem, s.type)) { const [ci, ni] = k.split('-').map(Number); if (!x.sa.includes(nounForm(s.stem, s.type, ci, ni))) e.push(w + '.examples.' + k + ': the sentence must use the form ' + nounForm(s.stem, s.type, ci, ni)); } });
            }
          });
        }
      }
      if (c.mode === 'dhatu' || c.mode === 'agree') {
        const R = c.mode === 'agree' && c.tense === 'ktavatu' ? KT : DH;
        if (!Array.isArray(c.roots) || c.roots.length < 1 || c.roots.length > 4) e.push('roots: 1 to 4 ids');
        else { c.roots.forEach((r) => { if (!R[r]) e.push('roots: unknown id ' + r + ' (use ' + Object.keys(R).join(', ') + ')'); }); if (new Set(c.roots).size !== c.roots.length) e.push('roots: each id once'); }
      }
      if (c.mode === 'dhatu') e.push(...checkList(c, 'lakaras', LAK_IDS, 1, 3));
      if (c.mode === 'agree') {
        if (!['lat', 'ktavatu'].includes(c.tense)) e.push('tense: lat or ktavatu');
        if (!Array.isArray(c.doers) || c.doers.length < 2 || c.doers.length > 9) e.push('doers: 2 to 9 ids');
        else {
          c.doers.forEach((d) => { if (!DO[d]) e.push('doers: unknown id ' + d + ' (use ' + DO_IDS.join(', ') + ')'); else if (c.tense === 'ktavatu' && !DO[d].g) e.push('doers: ' + d + ' has no fixed gender, so a -tavat form cannot be chosen for it'); });
          if (new Set(c.doers).size !== c.doers.length) e.push('doers: each id once');
        }
      }
      if (c.mode === 'roles') {
        if (!Array.isArray(c.items) || c.items.length < 1 || c.items.length > 6) e.push('items: 1 to 6 sentences');
        else {
          const ids = new Set();
          c.items.forEach((it, i) => {
            const w = 'items[' + i + ']';
            if (!it || typeof it !== 'object') return e.push(w + ': an object');
            Object.keys(it).forEach((k) => { if (!['id', 'words', 'en', 'hi'].includes(k)) e.push(w + ': unknown key ' + k); });
            if (typeof it.id !== 'string' || !ID_RE.test(it.id)) e.push(w + '.id: lowercase letters, digits, -'); else if (ids.has(it.id)) e.push(w + '.id used twice'); else ids.add(it.id);
            if (!isT(it)) e.push(w + ': en and hi (the meaning)');
            if (!Array.isArray(it.words) || it.words.length < 2 || it.words.length > 6) e.push(w + '.words: 2 to 6 of { w, role }');
            else {
              it.words.forEach((x, j) => { if (!x || typeof x.w !== 'string' || !DEVA.test(x.w)) e.push(w + '.words[' + j + '].w: one Sanskrit word'); if (!x || !ROLE[x.role]) e.push(w + '.words[' + j + '].role: one of ' + ROLE_IDS.join(', ')); if (x && x.note != null && !isT(x.note)) e.push(w + '.words[' + j + '].note: { en, hi }'); });
              if (it.words.filter((x) => x && x.role === 'kriya').length !== 1) e.push(w + ': exactly one kriya (verb)');
            }
          });
        }
      }
      if (c.mode === 'chain') {
        if (!Array.isArray(c.words) || c.words.length < 3 || c.words.length > 10) e.push('words: 3 to 10 of { w, meaning }, in chain order');
        else {
          c.words.forEach((x, i) => { if (!x || typeof x.w !== 'string' || !DEVA.test(x.w)) e.push('words[' + i + '].w: one Sanskrit word'); if (!x || !isT(x.meaning)) e.push('words[' + i + '].meaning: { en, hi }'); });
          if (!e.length) {
            c.words.forEach((x, i) => { if (i && firstAk(x.w) !== lastAk(c.words[i - 1].w)) e.push('words[' + i + '] "' + x.w + '" does not start with ' + lastAk(c.words[i - 1].w) + ', the last akshar of ' + c.words[i - 1].w); });
            if (new Set(c.words.map((x) => x.w)).size !== c.words.length) e.push('words: each word once');
          }
        }
      }
      if (c.mode === 'dir') {
        if (!c.things || typeof c.things !== 'object' || Array.isArray(c.things)) e.push('things: { <direction id>: { w, en, hi, n? } }');
        else {
          const ks = Object.keys(c.things);
          if (ks.length < 2) e.push('things: at least 2 directions');
          ks.forEach((k) => { const x = c.things[k]; if (!DIR[k]) e.push('things: unknown direction ' + k + ' (use ' + DIR_IDS.join(', ') + ')'); if (!x || typeof x.w !== 'string' || !/^[ऀ-ॿ]+$/.test(x.w) || !isT(x)) e.push('things.' + k + ': { w (one Sanskrit word), en, hi }'); if (x && x.n != null && ![1, 3].includes(x.n)) e.push('things.' + k + '.n: 1 or 3'); });
        }
      }
      return e;
    },
    keys(c) { const M = IMPL[c && c.mode]; return M ? M.keys(c) : { targets: [], events: [] }; },
    demo: { mode: 'shabda', lang: 'sa', stems: [{ id: 'balaka', stem: 'बालक', type: 'a-m', en: 'boy', enPl: 'boys', hi: 'बालक', hiPl: 'बालकों' }, { id: 'lata', stem: 'लता', type: 'aa-f', en: 'creeper', enPl: 'creepers', hi: 'बेल', hiPl: 'बेलों', hiPlDir: 'बेलें' }] },
    modes: MODES,
    mount(root, config, api) { return mountKit(root, config, api, IMPL); },
  });
})();
