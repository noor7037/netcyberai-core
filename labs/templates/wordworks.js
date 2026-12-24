// Template: Word works. A language bench for any English (or language) book. The child changes something and the bench
// works out the result by a rule written here, never by the lab author.
//   compose : build a paragraph one line at a time. A line passes when it does the job of its place and, if it gives
//             proof, proves the same quality the opening promised.
//             { mode:'compose', slots:[{id,label,kind}], options:[{id,slot,kind,quality?,text}] }
//             kind 'tells' (only names a quality) and 'off' (off the subject) never pass.
//   bond    : switch shared things off and on; the bench finds the stage of the relationship.
//             { mode:'bond', links:[{id,text,lost:0|1|2}], phases:[3 names] }   lost 0 = the story never loses it
//   evidence: choose a claim and pin proofs. Strong = at least 2 proofs that fit and none that does not.
//             { mode:'evidence', claims:[{id,text}], cards:[{id,text,proves:[claim ids],why}] }
//   figure  : join a thing to words. like -> simile; was -> metaphor; a human action -> personification.
//             { mode:'figure', things:[{id,w}], images:[{id,w}], acts:[{id,w}] }
//   verb    : set a walker's legs, energy and mood; the bench picks the verb. { mode:'verb' }
//   tense   : choose what happened first and the joining word; the earlier action gets had.
//             { mode:'tense', story:'a'|'b', a:{s,past,part,hi}, b:{s,past,part,hi} }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const T = (en, hi) => ({ en, hi });
  const MODES = ['compose', 'bond', 'evidence', 'figure', 'verb', 'tense'];
  const ID = /^[A-Za-z0-9_-]{1,24}$/;
  const DIALS = {
    legs: [['fine', T('Legs: fine', 'पैर: ठीक')], ['hurt', T('A leg hurts', 'पैर में दर्द')], ['short', T('Short, wide steps', 'छोटे, चौड़े क़दम')]],
    energy: [['fresh', T('Fresh', 'ताज़ा')], ['tired', T('Very tired', 'बहुत थका')], ['sleepy', T('Half asleep', 'आधी नींद में')]],
    mood: [['calm', T('Plain mood', 'आम मन')], ['proud', T('Showing off', 'अकड़ में')]],
  };
  const walk = (d) => (d.legs === 'hurt' ? 'hobble' : d.legs === 'short' ? 'waddle' : d.energy === 'sleepy' ? 'shuffle' : d.energy === 'tired' ? 'trudge' : d.mood === 'proud' ? 'swagger' : 'stride');
  const VERBS = { hobble: T('A hurt leg comes first: the walker hobbles.', 'दुखता पैर सबसे पहले गिना जाता है: वह लंगड़ाता है (hobble)।'), waddle: T('Short, wide steps swing the body side to side: waddle.', 'छोटे चौड़े क़दम शरीर को दाएँ-बाएँ डुलाते हैं: waddle।'), shuffle: T('Half asleep, the feet drag: shuffle.', 'आधी नींद में पैर घिसटते हैं: shuffle।'), trudge: T('Tired legs move slowly and heavily: trudge.', 'थके पैर धीरे और भारी चलते हैं: trudge।'), swagger: T('Fresh and showing off: swagger.', 'ताज़ा और अकड़ में: swagger।'), stride: T('Fresh, sound legs, no show: long sure steps, stride.', 'ताज़ा, ठीक पैर, कोई अकड़ नहीं: लंबे पक्के क़दम, stride।') };
  const FIG = { simile: T('Simile: two things joined with “like”.', 'उपमा (simile): दो चीज़ें “like” से जुड़ीं।'), metaphor: T('Metaphor: one thing is called another, with no “like”.', 'रूपक (metaphor): बिना “like” के एक चीज़ को दूसरी कहा।'), personification: T('Personification: a thing does what a person does.', 'मानवीकरण (personification): चीज़ इंसान वाला काम कर रही है।') };
  const JOIN = ['before', 'after', 'when'];
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  function sentence(c, first, join) {
    const e = c[first], l = c[first === 'a' ? 'b' : 'a'];
    const E = `${e.s} had ${e.part}`, L = `${l.s} ${l.past}`;
    return join === 'before' ? `${cap(E)} before ${L}.` : join === 'after' ? `After ${E}, ${L}.` : `When ${L}, ${E}.`;
  }
  const isT = (v) => v && typeof v === 'object' && typeof v.en === 'string' && v.en.trim() && typeof v.hi === 'string' && v.hi.trim();

  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    if (!MODES.includes(c.mode)) return ['mode must be one of ' + MODES.join(', ')];
    const e = [];
    const list = (k, min, max, fn) => {
      const a = c[k];
      if (!Array.isArray(a) || a.length < min || a.length > max) { e.push(`${k}: ${min} to ${max} entries`); return []; }
      const seen = new Set();
      a.forEach((x, i) => { if (!x || !ID.test(x.id || '') || seen.has(x.id)) e.push(`${k}[${i}]: a unique id`); else { seen.add(x.id); fn(x, `${k}[${i}]`); } });
      return a;
    };
    const text = (x, f, w) => { if (!isT(x[f])) e.push(`${w}.${f}: { en, hi }`); };
    if (c.mode === 'compose') {
      const slots = list('slots', 2, 5, (x, w) => { text(x, 'label', w); if (!x.kind) e.push(w + '.kind'); });
      const opts = list('options', 4, 15, (x, w) => { text(x, 'text', w); if (!x.kind || !slots.some((s) => s.id === x.slot)) e.push(w + ': kind and a known slot'); });
      slots.forEach((s) => { if (!opts.some((o) => o.slot === s.id && o.kind === s.kind)) e.push('slot ' + s.id + ' has no passing line'); });
    } else if (c.mode === 'bond') {
      list('links', 3, 8, (x, w) => { text(x, 'text', w); if (![0, 1, 2].includes(x.lost)) e.push(w + '.lost: 0, 1 or 2'); });
      if (!Array.isArray(c.phases) || c.phases.length !== 3 || !c.phases.every(isT)) e.push('phases: three { en, hi }');
    } else if (c.mode === 'evidence') {
      const cl = list('claims', 1, 3, (x, w) => text(x, 'text', w));
      const cards = list('cards', 3, 8, (x, w) => { text(x, 'text', w); text(x, 'why', w); if (!Array.isArray(x.proves)) e.push(w + '.proves: a list'); });
      cl.forEach((k) => { if (cards.filter((d) => Array.isArray(d.proves) && d.proves.includes(k.id)).length < 2 && cl.length === 1) e.push('claim ' + k.id + ' needs 2 proofs'); });
    } else if (c.mode === 'figure') {
      ['things', 'images', 'acts'].forEach((k) => list(k, 2, 4, (x, w) => { if (typeof x.w !== 'string' || !x.w.trim()) e.push(w + '.w'); }));
    } else if (c.mode === 'tense') {
      if (!['a', 'b'].includes(c.story)) e.push("story: 'a' or 'b'");
      ['a', 'b'].forEach((k) => ['s', 'past', 'part', 'hi'].forEach((f) => { if (!c[k] || typeof c[k][f] !== 'string' || !c[k][f].trim()) e.push(`${k}.${f}`); }));
    }
    return e;
  }

  function controls(c) {
    const a = (k) => (Array.isArray(c[k]) ? c[k] : []);
    if (c.mode === 'compose') return { pick: a('options').map((o) => o.id) };
    if (c.mode === 'bond') return { link: a('links').map((o) => o.id) };
    if (c.mode === 'evidence') return { claim: a('claims').map((o) => o.id), card: a('cards').map((o) => o.id) };
    if (c.mode === 'figure') return { thing: a('things').map((o) => o.id), join: ['like', 'was'], image: a('images').map((o) => o.id), act: a('acts').map((o) => o.id) };
    if (c.mode === 'verb') return { dial: Object.entries(DIALS).flatMap(([k, v]) => v.map((x) => `${k}-${x[0]}`)) };
    return { first: ['a', 'b'], join: JOIN };
  }
  function keys(c) {
    const targets = ['*'], events = [];
    Object.entries(controls(c || {})).forEach(([g, ids]) => { targets.push(g + ':*', ...ids.map((i) => `${g}:${i}`)); events.push(...ids.map((i) => `tapped:${g}:${i}`)); });
    if (c.mode === 'compose') events.push('draft:ok', 'draft:gaps');
    if (c.mode === 'bond') events.push('phase:0', 'phase:1', 'phase:2');
    if (c.mode === 'evidence') events.push('strong', 'weak', ...(c.claims || []).map((x) => 'strong:' + x.id));
    if (c.mode === 'figure') events.push('made:simile', 'made:metaphor', 'made:personification', 'all-three');
    if (c.mode === 'verb') events.push(...Object.keys(VERBS).map((v) => 'walk:' + v));
    if (c.mode === 'tense') events.push(...['a', 'b'].flatMap((f) => JOIN.map((j) => `made:${f}:${j}`)));
    return { targets, events };
  }

  const css = `
.ww{display:grid;gap:10px;color:var(--ink);font-family:var(--font-body,system-ui,sans-serif);min-width:0;height:100%;max-height:100%;overflow-y:auto;overflow-x:hidden;align-content:start;padding:2px}
.ww>*{flex:0 0 auto}.ww *{box-sizing:border-box}.ww h4{margin:4px 0 0;font-size:.95rem;color:var(--ink-2)}.ww-row{display:flex;flex-wrap:wrap;gap:8px}
.ww button{min-height:44px;max-width:100%;padding:8px 12px;border-radius:12px;border:2px solid var(--line);background:var(--surface);color:var(--ink);font:600 .98rem/1.3 var(--font-body,inherit);text-align:left;cursor:pointer;overflow-wrap:anywhere}
.ww button[aria-pressed="true"]{border-color:#C2410C;background:#FBF1D3;color:#1C1B1A}
.ww-out{border:2px solid #E7E1D6;border-radius:14px;background:#FFFDF9;color:#1C1B1A;padding:10px 12px;line-height:1.45;overflow-wrap:anywhere}
.ww-out.ok{border-color:#0F766E;background:#E4F3EA}.ww-out.no{border-color:#B42318;background:#FBE6E3}
.ww-out p{margin:4px 0}.ww-big{font-size:1.15rem;font-weight:700}
.ww svg{display:block;width:100%;max-width:360px;height:auto;margin:0 auto}
.ww-leg{transform-origin:180px 78px;animation:ww-leg var(--d,1s) ease-in-out infinite alternate}.ww-leg2{animation-direction:alternate-reverse}
@keyframes ww-leg{from{transform:rotate(calc(var(--a,20deg) * -1))}to{transform:rotate(var(--a,20deg))}}`;

  function mount(root, c, api) {
    const t = (x) => api.t(x);
    const still = reducedMotion();
    const S = { pick: {}, off: new Set(), claim: (c.claims || [{}])[0].id, pins: new Set(), thing: null, join: null, tail: null, made: new Set(), dial: { legs: 'fine', energy: 'fresh', mood: 'calm' }, first: null, sig: '' };
    const btn = (g, id, label, on) => `<button type="button" data-key="${g}:${esc(id)}" aria-pressed="${!!on}">${label}</button>`;
    const out = (html, cls) => `<div class="ww-out ${cls || ''}" aria-live="polite">${html}</div>`;
    const p = (s, cls) => `<p${cls ? ` class="${cls}"` : ''}>${esc(s)}</p>`;
    const head = (s) => `<h4>${esc(s)}</h4>`;

    function composeState() {
      const chosen = c.slots.map((s) => c.options.find((o) => o.id === S.pick[s.id]));
      const q = (chosen.find((o) => o && o.kind === c.slots[0].kind) || {}).quality;
      const verdict = c.slots.map((s, i) => {
        const o = chosen[i];
        if (!o) return null;
        if (o.kind === 'tells') return t(T('only names a quality and shows nothing', 'सिर्फ़ गुण का नाम है, कुछ दिखता नहीं'));
        if (o.kind === 'off') return t(T('is off the subject', 'विषय से बाहर है'));
        if (o.kind !== s.kind) return t(T('does the job of another part', 'किसी और हिस्से का काम करती है'));
        if (i && q && o.quality && o.quality !== q) return t(T('proves a different quality from your opening', 'शुरुआत वाले गुण के बजाय कोई और गुण साबित करती है'));
        return '';
      });
      return { chosen, verdict, full: chosen.every(Boolean), ok: chosen.every(Boolean) && verdict.every((v) => v === '') };
    }
    const views = {
      compose() {
        const st = composeState();
        const words = st.chosen.filter(Boolean).map((o) => t(o.text)).join(' ').split(/\s+/).filter(Boolean).length;
        return c.slots.map((s, i) => head(`${i + 1}. ${t(s.label)}`) + `<div class="ww-row">${c.options.filter((o) => o.slot === s.id).map((o) => btn('pick', o.id, esc(t(o.text)), S.pick[s.id] === o.id)).join('')}</div>`
          + (st.verdict[i] ? out(p(`✗ ${t(T('This line', 'यह लाइन'))} ${st.verdict[i]}.`), 'no') : '')).join('')
          + head(t(T('Your paragraph', 'तुम्हारा पैराग्राफ़')) + ` (${words} ${t(T('words', 'शब्द'))})`)
          + out(p(st.chosen.filter(Boolean).map((o) => t(o.text)).join(' ') || '…') + (st.full ? p(st.ok ? t(T('✓ Every line does its job.', '✓ हर लाइन अपना काम कर रही है।')) : t(T('Change the lines marked ✗.', '✗ वाली लाइनें बदलो।'))) : ''), st.full ? (st.ok ? 'ok' : 'no') : '');
      },
      bond() {
        const off = c.links.filter((l) => S.off.has(l.id));
        const phase = off.reduce((m, l) => Math.max(m, l.lost), 0);
        const story = c.links.filter((l) => l.lost && l.lost <= phase);
        const never = off.filter((l) => !l.lost), missing = story.filter((l) => !S.off.has(l.id));
        const gap = 20 + (260 * off.length) / c.links.length;
        const svg = `<svg viewBox="0 0 360 70" aria-hidden="true"><path d="M${180 - gap / 2 + 18} 35H${180 + gap / 2 - 18}" stroke="#1C1B1A" stroke-width="2" stroke-dasharray="6 6" opacity="${gap > 40 ? 1 : 0}"/><circle cx="${180 - gap / 2}" cy="35" r="15" fill="#0F766E"/><circle cx="${180 + gap / 2}" cy="35" r="15" fill="#6D28D9"/></svg>`;
        let msg = never.length ? t(T('The story never takes this away: ', 'कहानी में यह कभी नहीं छूटता: ')) + never.map((l) => t(l.text)).join('; ')
          : missing.length ? t(T('In the story, this had gone too by then: ', 'कहानी में तब तक यह भी छूट चुका था: ')) + missing.map((l) => t(l.text)).join('; ')
          : t(T('This matches the story at this stage.', 'इस पड़ाव पर यह कहानी से मेल खाता है।'));
        return head(t(T('Tap to switch a shared thing off or on', 'साझी चीज़ बंद या चालू करने के लिए टैप करो'))) + `<div class="ww-row">${c.links.map((l) => btn('link', l.id, esc((S.off.has(l.id) ? '✗ ' : '✓ ') + t(l.text)), S.off.has(l.id))).join('')}</div>`
          + svg + out(p(t(c.phases[phase]), 'ww-big') + p(`${t(T('Lost', 'छूटा'))}: ${off.length} / ${c.links.length}`) + p(msg), never.length || missing.length ? 'no' : 'ok');
      },
      evidence() {
        const pins = c.cards.filter((d) => S.pins.has(d.id));
        const good = pins.filter((d) => d.proves.includes(S.claim)), bad = pins.filter((d) => !d.proves.includes(S.claim));
        const strong = good.length >= 2 && !bad.length;
        const bar = `<svg viewBox="0 0 360 34" aria-hidden="true">${[0, 1].map((i) => `<rect x="${8 + i * 174}" y="6" width="170" height="22" rx="8" fill="${good.length > i ? '#0F766E' : '#FFFDF9'}" stroke="#E7E1D6" stroke-width="2"/>`).join('')}</svg>`;
        return head(t(T('The claim', 'दावा'))) + `<div class="ww-row">${c.claims.map((k) => btn('claim', k.id, esc(t(k.text)), S.claim === k.id)).join('')}</div>`
          + head(t(T('Pin your proof', 'अपना सबूत लगाओ'))) + `<div class="ww-row">${c.cards.map((d) => btn('card', d.id, esc((S.pins.has(d.id) ? '📌 ' : '') + t(d.text)), S.pins.has(d.id))).join('')}</div>` + bar
          + out(p(strong ? t(T('✓ Strong: two proofs fit and nothing else is mixed in.', '✓ मज़बूत: दो सबूत फ़िट हैं और कुछ और मिला नहीं।')) : t(T('Not strong yet. You need 2 proofs that fit and none that does not.', 'अभी मज़बूत नहीं। 2 सही सबूत चाहिए, और ग़लत कोई नहीं।'))) + bad.map((d) => p('✗ ' + t(d.why))).join(''), strong ? 'ok' : bad.length ? 'no' : '');
      },
      figure() {
        const th = c.things.find((x) => x.id === S.thing);
        const img = S.tail && S.tail.g === 'image' && c.images.find((x) => x.id === S.tail.id);
        const act = S.tail && S.tail.g === 'act' && c.acts.find((x) => x.id === S.tail.id);
        const fig = th && act ? 'personification' : th && img && S.join ? (S.join === 'like' ? 'simile' : 'metaphor') : null;
        const line = !th ? '…' : act ? `${th.w} ${act.w}.` : `${th.w} ${S.join ? (S.join === 'like' ? 'was like' : 'was') : '…'} ${img ? img.w : '…'}.`;
        const row = (g, list, sel) => `<div class="ww-row">${list.map((x) => btn(g, x.id, esc(x.w), sel === x.id)).join('')}</div>`;
        return head(t(T('1. Pick a thing', '1. एक चीज़ चुनो'))) + row('thing', c.things, S.thing)
          + head(t(T('2. Either join it to a picture', '2. या तो इसे किसी तस्वीर से जोड़ो'))) + row('join', [{ id: 'like', w: 'was like' }, { id: 'was', w: 'was' }], S.join) + row('image', c.images, img && img.id)
          + head(t(T('… or give it a human action', '… या इसे इंसानी काम दो'))) + row('act', c.acts, act && act.id)
          + out(p(line, 'ww-big') + p(fig ? t(FIG[fig]) : t(T('Finish the sentence.', 'वाक्य पूरा करो।'))) + p(`${t(T('Made so far', 'अब तक बनाए'))}: ${S.made.size} / 3`), fig ? 'ok' : '');
      },
      verb() {
        const v = walk(S.dial);
        const dur = { stride: 0.8, swagger: 1.1, hobble: 1.3, waddle: 0.7, trudge: 2.2, shuffle: 1.8 }[v];
        const amp = { stride: 32, swagger: 26, hobble: 12, waddle: 10, trudge: 14, shuffle: 6 }[v];
        const lean = { trudge: 14, shuffle: 8, hobble: 10, swagger: -10 }[v] || 0;
        const leg = (cls) => `<path class="${still ? '' : 'ww-leg ' + cls}" d="M180 78L180 124h10" fill="none" stroke="#1C1B1A" stroke-width="6" stroke-linecap="round"/>`;
        return Object.entries(DIALS).map(([k, opts]) => `<div class="ww-row">${opts.map(([id, n]) => btn('dial', `${k}-${id}`, esc(t(n)), S.dial[k] === id)).join('')}</div>`).join('')
          + `<svg viewBox="0 0 360 140" aria-hidden="true" style="--d:${dur}s;--a:${amp}deg"><path d="M20 130H340" stroke="#E7E1D6" stroke-width="4"/>${leg('')}${leg('ww-leg2')}<g transform="rotate(${lean} 180 78)"><path d="M180 78V42M180 52l-20 18M180 52l20 18" fill="none" stroke="#0F766E" stroke-width="6" stroke-linecap="round"/><circle cx="180" cy="26" r="14" fill="#FBF1D3" stroke="#0F766E" stroke-width="4"/></g></svg>`
          + out(p(v, 'ww-big') + p(t(VERBS[v])) + p(t(T('Rule order: hurt leg, short wide steps, half asleep, tired, showing off, otherwise stride.', 'नियम का क्रम: दुखता पैर, छोटे चौड़े क़दम, आधी नींद, थकान, अकड़, वरना stride।'))), 'ok');
      },
      tense() {
        const second = S.first === 'a' ? 'b' : 'a';
        const who = (k) => `${c[k].s} ${c[k].past}`;
        const x = (k) => (!S.first ? 180 : S.first === k ? 90 : 230);
        const svg = `<svg viewBox="0 0 360 74" aria-hidden="true"><path d="M14 40H340M330 33l12 7-12 7" fill="none" stroke="#1C1B1A" stroke-width="2.5"/>${S.first ? `<circle cx="${x(S.first)}" cy="40" r="11" fill="#6D28D9"/><circle cx="${x(second)}" cy="40" r="11" fill="#0F766E"/><text x="${x(S.first)}" y="20" text-anchor="middle" font-size="15" font-weight="800" fill="#6D28D9">1</text><text x="${x(second)}" y="20" text-anchor="middle" font-size="15" font-weight="800" fill="#0F766E">2</text>` : ''}<circle cx="315" cy="40" r="5" fill="#C2410C"/><text x="315" y="66" text-anchor="middle" font-size="14" fill="#C2410C">${esc(t(T('now', 'अभी')))}</text></svg>`;
        const res = S.first && S.join ? p(sentence(c, S.first, S.join), 'ww-big') + p(t(T(`Happened first: ${who(S.first)}. It takes had.`, `पहले हुआ: ${c[S.first].hi}। इसी पर had।`))) + p(S.first === c.story ? t(T('✓ This is the order in the story.', '✓ कहानी में यही क्रम है।')) : t(T('The grammar is right, but the story happened the other way round.', 'व्याकरण सही है, पर कहानी में क्रम उलटा था।')))
          : p(t(T('Choose what happened first, then a joining word.', 'पहले क्या हुआ चुनो, फिर जोड़ने वाला शब्द।')));
        return head(t(T('What happened first?', 'पहले क्या हुआ?'))) + `<div class="ww-row">${['a', 'b'].map((k) => btn('first', k, esc(t(T(who(k), `${who(k)} (${c[k].hi})`))), S.first === k)).join('')}</div>`
          + head(t(T('Joining word', 'जोड़ने वाला शब्द'))) + `<div class="ww-row">${JOIN.map((j) => btn('join', j, j, S.join === j)).join('')}</div>` + svg + out(res, S.first && S.join ? (S.first === c.story ? 'ok' : 'no') : '');
      },
    };

    const el = document.createElement('div');
    el.className = 'ww';
    root.appendChild(el);
    function render(focus) {
      const top = el.scrollTop;
      el.innerHTML = views[c.mode]();
      el.scrollTop = top;
      if (focus) { const b = el.querySelector(`[data-key="${focus}"]`); if (b) b.focus({ preventScroll: true }); }
    }
    function after(g, id) {
      if (c.mode === 'compose') { const st = composeState(); if (st.full) { api.emit(st.ok ? 'draft:ok' : 'draft:gaps'); if (st.ok) api.celebrate(); api.record(t(T('Built a paragraph', 'पैराग्राफ़ बनाया')) + (st.ok ? ' ✓' : ' ✗')); } }
      if (c.mode === 'bond') { const off = c.links.filter((l) => S.off.has(l.id)); const ph = off.reduce((m, l) => Math.max(m, l.lost), 0); if (off.length === c.links.filter((l) => l.lost && l.lost <= ph).length && off.every((l) => l.lost)) { api.emit('phase:' + ph); api.record(t(c.phases[ph])); } }
      if (c.mode === 'evidence') { const pins = c.cards.filter((d) => S.pins.has(d.id)); const ok = pins.length >= 2 && pins.every((d) => d.proves.includes(S.claim)); api.emit(ok ? 'strong' : 'weak'); if (ok) { api.emit('strong:' + S.claim); api.record(t(T('Proved: ', 'साबित किया: ')) + t(c.claims.find((k) => k.id === S.claim).text)); } }
      if (c.mode === 'figure') {
        const act = S.tail && S.tail.g === 'act', img = S.tail && S.tail.g === 'image';
        const fig = S.thing && act ? 'personification' : S.thing && img && S.join ? (S.join === 'like' ? 'simile' : 'metaphor') : null;
        if (fig) { S.made.add(fig); render(`${g}:${id}`); api.emit('made:' + fig); api.record(fig); if (S.made.size === 3) { api.emit('all-three'); api.celebrate(); } }
      }
      if (c.mode === 'verb') { api.emit('walk:' + walk(S.dial)); api.record(walk(S.dial)); }
      if (c.mode === 'tense' && S.first && S.join) { api.emit(`made:${S.first}:${S.join}`); api.record(sentence(c, S.first, S.join)); }
    }
    function onClick(ev) {
      const b = ev.target.closest('button[data-key]');
      if (!b) return;
      const key = b.getAttribute('data-key');
      if (!api.allowed(key)) { api.nudge(key); return; }
      const i = key.indexOf(':'), g = key.slice(0, i), id = key.slice(i + 1);
      if (g === 'pick') S.pick[c.options.find((o) => o.id === id).slot] = id;
      if (g === 'link') { if (S.off.has(id)) S.off.delete(id); else S.off.add(id); }
      if (g === 'claim') { S.claim = id; S.pins.clear(); }
      if (g === 'card') { if (S.pins.has(id)) S.pins.delete(id); else S.pins.add(id); }
      if (g === 'thing') { S.thing = id; S.tail = null; }
      if (g === 'join') { S.join = id; if (S.tail && S.tail.g === 'act') S.tail = null; }
      if (g === 'image' || g === 'act') S.tail = { g, id };
      if (g === 'dial') { const [k, v] = id.split('-'); S.dial[k] = v; }
      if (g === 'first') S.first = id;
      render(key);
      api.emit('tapped:' + key);
      if (g !== 'claim') after(g, id);
    }
    el.addEventListener('click', onClick);
    render();
    return { destroy() { el.removeEventListener('click', onClick); el.remove(); } };
  }

  NCA_T.register({
    id: 'wordworks', css, validate, keys, mount,
    demo: { mode: 'figure', things: [{ id: 'sun', w: 'The sun' }, { id: 'wind', w: 'The wind' }], images: [{ id: 'coin', w: 'a gold coin' }, { id: 'broom', w: 'a broom' }], acts: [{ id: 'smile', w: 'smiled' }, { id: 'sang', w: 'sang' }] },
    meta: {
      id: 'wordworks', colour: '#0F766E', tier: 'medium', name: T('Word works', 'शब्दों की कार्यशाला'),
      about: T('Change a paragraph, a claim, a figure of speech, a walker or a timeline and see what the language rule makes of it.', 'पैराग्राफ़, दावा, अलंकार, चाल या समय-रेखा बदलो और देखो भाषा का नियम क्या नतीजा देता है।'),
      subjects: 'english 6–12 (writing, evidence, figures of speech, verbs, past perfect)',
      config: "{ mode: 'compose', slots, options } | { mode: 'bond', links, phases } | { mode: 'evidence', claims, cards } | { mode: 'figure', things, images, acts } | { mode: 'verb' } | { mode: 'tense', story, a, b }. See the head of the file.",
      targets: ['pick:*', 'link:*', 'claim:<id>', 'card:*', 'thing:*', 'join:*', 'image:*', 'act:*', 'dial:*', 'first:*', '*'],
      events: ['draft:ok', 'draft:gaps', 'phase:<n>', 'strong:<claim>', 'weak', 'made:<figure>', 'all-three', 'walk:<verb>', 'made:<first>:<join>'],
      notes: 'Every verdict is worked out by a rule in the template.',
    },
  });
})();
