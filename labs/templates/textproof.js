// Template: Text proof scale. A claim about a text, an event or an idea stands on top. The child puts facts on the scale;
// each fact has its own side (for or against) and weight, or has nothing to do with the claim. The beam tilts and a
// stated rule works out the verdict: the claim stands when "for" is at least 2 more than "against", falls when
// "against" is at least 2 more, and is still open otherwise. A fact can be taken off again, so the child sees how the
// verdict depends on which evidence is looked at. Any subject.
// Config: { claim: {en,hi}, cards: [{ id, text: {en,hi}, side: 'for'|'against'|'none', weight?: 1|2, why: {en,hi} }]
//           (4-8, at least one 'for' and one 'against') }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  const T = (en, hi) => ({ en, hi });
  const W = {
    claim: T('The claim', 'दावा'),
    rule: T('Rule: the claim stands if "for" is 2 or more ahead, falls if "against" is 2 or more ahead, and is still open otherwise. A fact about something else weighs nothing.', 'नियम: "साथ" 2 या ज़्यादा आगे हो तो दावा टिकता है, "ख़िलाफ़" 2 या ज़्यादा आगे हो तो गिरता है, वरना फ़ैसला खुला है। दूसरी बात वाले तथ्य का वज़न शून्य है।'),
    for: T('For', 'साथ'),
    against: T('Against', 'ख़िलाफ़'),
    none: T('Not about this claim', 'इस दावे से जुड़ा नहीं'),
    empty: T('Tap a fact to put it on the scale.', 'किसी तथ्य को दबाकर तराज़ू पर रखो।'),
    stands: T('The claim stands on this evidence.', 'इन सबूतों पर दावा टिकता है।'),
    falls: T('The claim falls on this evidence.', 'इन सबूतों पर दावा गिर जाता है।'),
    open: T('Still open: look at more evidence.', 'फ़ैसला खुला है: और सबूत देखो।'),
    all: T('You have weighed every fact.', 'तुमने सारे तथ्य तौल लिए।'),
    reset: T('Start again', 'फिर से'),
  };
  const SLUG = /^[a-z][a-z0-9-]{0,23}$/;
  const bi = (x) => !!x && typeof x.en === 'string' && typeof x.hi === 'string' && !!x.en.trim() && !!x.hi.trim();

  NCA_T.register({
    id: 'textproof',
    meta: {
      colour: '#0F766E',
      tier: 'core',
      name: { en: 'Proof scale', hi: 'सबूत की तराज़ू' },
      about: { en: 'Put facts on the scale and see whether a claim stands, by a stated rule.', hi: 'तथ्य तराज़ू पर रखो और तय नियम से देखो कि दावा टिकता है या नहीं।' },
      subjects: 'english, hindi, history, political science, sociology, business studies',
      config: "{ claim: {en,hi}, cards: [{ id, text: {en,hi}, side: 'for'|'against'|'none', weight?: 1|2, why: {en,hi} }] (4-8) }",
      targets: ['card:*', 'reset'],
      events: ['added:*', 'removed:*', 'verdict:stands', 'verdict:falls', 'verdict:open', 'weighed', 'reset'],
      notes: 'The beam tilts towards the heavier side. The verdict comes from the rule, never from the config. Facts that are off the claim weigh nothing.',
    },
    css: `
.ct-wrap { display: flex; flex-direction: column; gap: 10px; }
.ct-wrap > * { flex: 0 0 auto; }
.ct-claim { padding: 12px 14px; border-radius: 14px; border: 2px solid #6D28D9; background: #EFE9FB; color: #1C1B1A; font: 800 16px/1.45 var(--font-display, system-ui); }
.ct-claim small { display: block; font-size: 13px; color: #6D28D9; }
.ct-rule { font: 600 13px/1.45 var(--font-body, system-ui); color: #4A4642; }
.ct-stage { flex: none; aspect-ratio: 2 / 1; height: auto; width: 100%; max-width: 300px; margin: 0 auto; display: block; border-radius: 16px; background: #FFFDF9; border: 1px solid #E7E1D6; }
.ct-verdict { min-height: 44px; padding: 10px 12px; border-radius: 12px; background: #FBF1D3; color: #1C1B1A; font: 800 15px/1.4 var(--font-body, system-ui); }
.ct-cards { display: grid; gap: 8px; }
.ct-card { min-height: 48px; text-align: left; padding: 10px 12px; border-radius: 12px; border: 2px solid #E7E1D6; background: #FFFDF9; color: #1C1B1A; font: 600 15px/1.4 var(--font-body, system-ui); cursor: pointer; }
.ct-card span { display: block; margin-top: 4px; font-size: 13px; }
.ct-card[data-side="for"] { border-color: #0F766E; background: #E4F3EA; }
.ct-card[data-side="against"] { border-color: #B42318; background: #FBE6E3; }
.ct-card[data-side="none"] { border-style: dashed; border-color: #0369A1; background: #E3EEF9; }
.ct-reset { align-self: flex-start; min-height: 44px; padding: 0 16px; border-radius: 12px; border: 2px solid #E7E1D6; background: #FFFDF9; color: #1C1B1A; font: 800 15px/1 var(--font-display, system-ui); cursor: pointer; }
`,

    validate(c) {
      const e = [];
      if (!c || typeof c !== 'object') return ['config must be an object'];
      if (!bi(c.claim)) e.push('claim: needs en and hi');
      if (!Array.isArray(c.cards) || c.cards.length < 4 || c.cards.length > 8) { e.push('cards: 4 to 8'); return e; }
      const ids = new Set();
      c.cards.forEach((k, i) => {
        const at = 'card ' + (i + 1);
        if (!k || !SLUG.test(k.id || '') || ids.has(k.id)) e.push(at + ': id must be a new lower-case slug');
        else ids.add(k.id);
        if (!bi(k && k.text)) e.push(at + ': text needs en and hi');
        if (!bi(k && k.why)) e.push(at + ': why needs en and hi');
        if (!k || !['for', 'against', 'none'].includes(k.side)) e.push(at + ": side is 'for', 'against' or 'none'");
        else if (k.side !== 'none' && k.weight !== 1 && k.weight !== 2) e.push(at + ': weight is 1 or 2');
      });
      if (!c.cards.some((k) => k && k.side === 'for') || !c.cards.some((k) => k && k.side === 'against')) e.push('cards: at least one "for" and one "against"');
      return e;
    },

    keys(c) {
      const ids = ((c && c.cards) || []).map((k) => k.id);
      return {
        targets: ids.map((i) => 'card:' + i).concat('card:*', 'reset'),
        events: ids.flatMap((i) => ['added:' + i, 'removed:' + i]).concat('verdict:stands', 'verdict:falls', 'verdict:open', 'weighed', 'reset'),
      };
    },

    demo: {
      claim: T('Plants make their own food only at night.', 'पौधे अपना खाना सिर्फ़ रात में बनाते हैं।'),
      cards: [
        { id: 'light', text: T('Making food needs sunlight.', 'खाना बनाने के लिए धूप चाहिए।'), side: 'against', weight: 2, why: T('There is no sunlight at night.', 'रात में धूप नहीं होती।') },
        { id: 'starch', text: T('A leaf kept in the dark has no starch.', 'अँधेरे में रखी पत्ती में स्टार्च नहीं मिलता।'), side: 'against', weight: 2, why: T('No light, no new food.', 'रोशनी नहीं तो नया खाना नहीं।') },
        { id: 'stomata', text: T('Some desert plants open their pores at night.', 'कुछ रेगिस्तानी पौधे रात में रंध्र खोलते हैं।'), side: 'for', weight: 1, why: T('They store gas at night but still make food in the day.', 'वे रात में गैस जमा करते हैं, पर खाना दिन में ही बनाते हैं।') },
        { id: 'green', text: T('Most leaves are green.', 'ज़्यादातर पत्तियाँ हरी होती हैं।'), side: 'none', why: T('Colour says nothing about the time of day.', 'रंग से समय का पता नहीं चलता।') },
      ],
    },

    mount(root, c, api) {
      const cards = (c && c.cards) || [];
      const on = new Set();
      const tried = new Set();
      const sum = (side) => cards.filter((k) => on.has(k.id) && k.side === side).reduce((a, k) => a + k.weight, 0);
      const verdict = () => {
        if (!cards.some((k) => on.has(k.id) && k.side !== 'none')) return null;
        const d = sum('for') - sum('against');
        return d >= 2 ? 'stands' : d <= -2 ? 'falls' : 'open';
      };

      function picture(f, a) {
        const tilt = Math.max(-14, Math.min(14, (a - f) * 4));
        const r = (tilt * Math.PI) / 180;
        const end = (s) => [180 + s * 110 * Math.cos(r), 58 + s * 110 * Math.sin(r)];
        const pan = ([x, y], colour, fill, n) => `<g class="ct-pan"><path d="M${x} ${y}L${x - 34} ${y + 44}H${x + 34}Z" fill="${fill}" stroke="${colour}" stroke-width="2"/><text x="${x}" y="${y + 36}" text-anchor="middle" font-size="15" font-weight="800" fill="#1C1B1A">${n}</text></g>`;
        const L = end(-1), R = end(1);
        return `<svg class="ct-stage" viewBox="0 0 360 180" role="img" aria-label="${esc(api.t(W.for))} ${f}, ${esc(api.t(W.against))} ${a}">
          <path d="M180 58V146M148 146H212" stroke="#1C1B1A" stroke-width="4" stroke-linecap="round" fill="none"/>
          <path class="ct-beam" d="M${L[0]} ${L[1]}L${R[0]} ${R[1]}" stroke="#0369A1" stroke-width="5" stroke-linecap="round"/>
          <circle cx="180" cy="58" r="7" fill="#E8702A"/>
          ${pan(L, '#0F766E', '#E4F3EA', f)}${pan(R, '#B42318', '#FBE6E3', a)}
          <text x="70" y="170" text-anchor="middle" font-size="14" fill="#0F766E">${esc(api.t(W.for))}</text>
          <text x="290" y="170" text-anchor="middle" font-size="14" fill="#B42318">${esc(api.t(W.against))}</text>
        </svg>`;
      }

      let lastTilt = 0;
      function render() {
        const f = sum('for'), a = sum('against'), v = verdict();
        const label = (k) => (k.side === 'none' ? api.t(W.none) : `${api.t(W[k.side])} +${k.weight}`);
        root.innerHTML = `<div class="ct-wrap">
          <div class="ct-claim"><small>${esc(api.t(W.claim))}</small>${esc(api.t(c.claim))}</div>
          <div class="ct-rule">${esc(api.t(W.rule))}</div>
          ${picture(f, a)}
          <div class="ct-verdict" role="status" aria-live="polite">${esc(api.t(v ? W[v] : W.empty))}${tried.size === cards.length ? ' ' + esc(api.t(W.all)) : ''}</div>
          <div class="ct-cards">${cards.map((k) => `<button type="button" class="ct-card" data-key="card:${esc(k.id)}" aria-pressed="${on.has(k.id)}" data-side="${on.has(k.id) ? k.side : ''}">${esc(api.t(k.text))}${on.has(k.id) ? `<span><b>${esc(label(k))}.</b> ${esc(api.t(k.why))}</span>` : ''}</button>`).join('')}</div>
          <button type="button" class="ct-reset" data-key="reset">↺ ${esc(api.t(W.reset))}</button>
        </div>`;
        const svg = root.querySelector('.ct-stage');
        const tilt = Math.max(-14, Math.min(14, (a - f) * 4));
        if (!reducedMotion() && tilt !== lastTilt && svg.animate) svg.querySelectorAll('.ct-pan, .ct-beam').forEach((el) => el.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 450, easing: 'ease-out' }));
        lastTilt = tilt;
      }

      function click(e) {
        const b = e.target.closest('button[data-key]');
        if (!b) return;
        const key = b.dataset.key;
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key === 'reset') { on.clear(); tried.clear(); render(); api.emit('reset'); return; }
        const id = key.slice(5);
        const added = !on.has(id);
        if (added) { on.add(id); tried.add(id); } else on.delete(id);
        render();
        const again = root.querySelector(`[data-key="${key}"]`);
        if (again) again.focus({ preventScroll: true });
        api.record(api.t(cards.find((k) => k.id === id).text));
        api.emit((added ? 'added:' : 'removed:') + id);
        const v = verdict();
        if (v) api.emit('verdict:' + v);
        if (tried.size === cards.length) api.emit('weighed');
      }
      root.addEventListener('click', click);
      render();
      return { destroy() { root.removeEventListener('click', click); } };
    },
  });
})();
