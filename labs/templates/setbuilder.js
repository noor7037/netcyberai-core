// Template: Set maker. A rule in set-builder form on one side, the list of members (roster form) on the other.
//   collect: test numbers or letters against the rule and put the ones that pass inside the braces. A repeated member
//            changes nothing, "…" is allowed only when the members never end, and φ only when nothing passes.
//   name:    a roster is given; pick the rule that makes exactly that set. Each rule shows the set it really makes.
//   equal:   unpack two rules and decide whether they make the same set.
// Every member is found by testing the rule, so the lab cannot accept a wrong roster. A rule is one of
//   { k: 'between', of: 'N'|'Z', lo, hi, loIn, hiIn }   { k: 'squareLess', of, n }   { k: 'divisors', n }
//   { k: 'multiples', n, max? }   { k: 'primes', max? }   { k: 'squares', max? }   { k: 'powers', b, max? }
//   { k: 'letters', word }   { k: 'roots', of, a, b, c }  (whole-number roots of ax² + bx + c = 0)
// Config: { mode: 'collect', rules: [rule] } | { mode: 'name', target: rule, options: [rule] } | { mode: 'equal', pairs: [[rule, rule]] }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const mi = (n) => String(n).replace('-', '−');
  const isInt = Number.isInteger, seq = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  const factor = (n) => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return d; return 0; };
  const root = (n) => Math.round(Math.sqrt(n));
  const IN = (of) => `x ∈ ${of}`;
  const inN = (v) => v >= 1;
  const notN = (v) => t2(`${mi(v)} is not a natural number`, `${mi(v)} प्राकृत संख्या नहीं है`);
  const cap = (r, en, hi) => (r.max ? t2(`${en} and x ≤ ${r.max}`, `${hi} और x ≤ ${r.max}`) : t2(en, hi));
  // text: the rule. pass(v): does v belong. why(v): the test written out. cand: what the child may try. all: every member
  // of a finite set, or the first few of an endless one. ends: whether the list ends.
  const K = {
    between: { ok: (r) => ['N', 'Z'].includes(r.of) && isInt(r.lo) && isInt(r.hi) && r.lo < r.hi && r.hi - r.lo <= 11, make(r) {
      const p = (v) => (r.loIn ? v >= r.lo : v > r.lo) && (r.hiIn ? v <= r.hi : v < r.hi) && (r.of === 'Z' || inN(v)), a = r.loIn ? '≤' : '<', b = r.hiIn ? '≤' : '<';
      return { text: t2(`${IN(r.of)}, ${mi(r.lo)} ${a} x ${b} ${mi(r.hi)}`, `${IN(r.of)}, ${mi(r.lo)} ${a} x ${b} ${mi(r.hi)}`), pass: p, why: (v) => (r.of === 'N' && !inN(v) ? notN(v) : (() => { const s = `${mi(r.lo)} ${a} ${mi(v)} ${b} ${mi(r.hi)}`; return p(v) ? t2(`${s} is true`, `${s} सही है`) : t2(`${s} is false`, `${s} ग़लत है`); })()), cand: seq(r.lo - 1, r.hi + 1), ends: true }; } },
    squareLess: { ok: (r) => ['N', 'Z'].includes(r.of) && isInt(r.n) && r.n > 1 && r.n <= 60, make(r) {
      const m = Math.ceil(Math.sqrt(r.n)), p = (v) => v * v < r.n && (r.of === 'Z' || inN(v));
      return { text: t2(`${IN(r.of)}, x² < ${r.n}`, `${IN(r.of)}, x² < ${r.n}`), pass: p, why: (v) => (r.of === 'N' && !inN(v) ? notN(v) : t2(`${v < 0 ? `(${mi(v)})` : v}² = ${v * v}, and ${v * v} < ${r.n} is ${v * v < r.n}`, `${v < 0 ? `(${mi(v)})` : v}² = ${v * v}, और ${v * v} < ${r.n} ${v * v < r.n ? 'सही' : 'ग़लत'} है`)), cand: r.of === 'N' ? seq(0, m + 1) : seq(-m, m), ends: true }; } },
    divisors: { ok: (r) => isInt(r.n) && r.n >= 1 && r.n <= 100, make(r) {
      const p = (v) => r.n % v === 0, D = seq(1, r.n).filter(p), X = seq(2, r.n + 9).filter((v) => !p(v)).slice(0, 4);
      return { text: t2(`x is a natural number that divides ${r.n}`, `x एक प्राकृत संख्या है जो ${r.n} को पूरा भाग देती है`), pass: p, why: (v) => t2(`${r.n} ÷ ${v} ${p(v) ? `= ${r.n / v}, no remainder` : 'leaves a remainder'}`, `${r.n} ÷ ${v} ${p(v) ? `= ${r.n / v}, कुछ नहीं बचता` : 'में शेष बचता है'}`), cand: [...D, ...X].sort((a, b) => a - b), ends: true }; } },
    multiples: { ok: (r) => isInt(r.n) && r.n >= 2 && r.n <= 20, make(r) {
      const p = (v) => v > 0 && v % r.n === 0 && (!r.max || v <= r.max), M = r.max ? seq(1, r.max).filter(p) : seq(1, 4).map((i) => i * r.n);
      return { text: cap(r, `x is a natural number and a multiple of ${r.n}`, `x एक प्राकृत संख्या है और ${r.n} का गुणज है`), pass: p, why: (v) => (r.max && v > r.max ? t2(`${v} ≤ ${r.max} is false`, `${v} ≤ ${r.max} ग़लत है`) : t2(p(v) ? `${v} = ${r.n} × ${v / r.n}` : `${v} is not a multiple of ${r.n}`, p(v) ? `${v} = ${r.n} × ${v / r.n}` : `${v}, ${r.n} का गुणज नहीं है`)), cand: [...M, 1, r.n + 1, ...(r.max ? [M[M.length - 1] + r.n] : [2 * r.n + 1])].sort((a, b) => a - b), ends: !!r.max }; } },
    primes: { ok: () => true, make(r) {
      const p = (v) => v > 1 && !factor(v) && (!r.max || v <= r.max);
      return { text: cap(r, 'x is a prime number', 'x एक अभाज्य संख्या है'), pass: p, why: (v) => { const f = factor(v); return v === 1 ? t2('1 has only one divisor, so it is not prime', '1 का एक ही भाजक है, इसलिए वह अभाज्य नहीं है') : f ? t2(`${v} = ${f} × ${v / f}, not prime`, `${v} = ${f} × ${v / f}, अभाज्य नहीं`) : r.max && v > r.max ? t2(`${v} ≤ ${r.max} is false`, `${v} ≤ ${r.max} ग़लत है`) : t2(`${v} is divisible only by 1 and ${v}`, `${v} सिर्फ़ 1 और ${v} से कटती है`); }, cand: seq(1, r.max ? Math.min(r.max, 20) + 1 : 11), ends: !!r.max }; } },
    squares: { ok: () => true, make(r) {
      const p = (v) => v > 0 && root(v) ** 2 === v && (!r.max || v <= r.max), M = seq(1, r.max ? root(r.max) : 5).map((i) => i * i).filter(p);
      return { text: cap(r, 'x = n², n ∈ N', 'x = n², n ∈ N'), pass: p, why: (v) => (r.max && v > r.max ? t2(`${v} ≤ ${r.max} is false`, `${v} ≤ ${r.max} ग़लत है`) : p(v) ? t2(`${v} = ${root(v)}²`, `${v} = ${root(v)}²`) : t2(`${v} is not the square of a natural number`, `${v} किसी प्राकृत संख्या का वर्ग नहीं है`)), cand: [...M, 2, 8, 15].sort((a, b) => a - b), ends: !!r.max }; } },
    powers: { ok: (r) => isInt(r.b) && r.b >= 2 && r.b <= 10, make(r) {
      const ex = (v) => { let e = 0; while (v > 1 && v % r.b === 0) { v /= r.b; e++; } return v === 1 ? e : 0; }, p = (v) => ex(v) > 0 && (!r.max || v <= r.max), M = seq(1, r.max ? 12 : 4).map((i) => r.b ** i).filter(p);
      return { text: cap(r, `x = ${r.b}ⁿ, n ∈ N`, `x = ${r.b}ⁿ, n ∈ N`), pass: p, why: (v) => (r.max && v > r.max ? t2(`${v} ≤ ${r.max} is false`, `${v} ≤ ${r.max} ग़लत है`) : p(v) ? t2(`${v} is ${r.b} multiplied ${ex(v)} time(s)`, `${v} में ${r.b} का गुणा ${ex(v)} बार है`) : t2(`${v} is not ${r.b}ⁿ for any n in N`, `N की किसी n के लिए ${r.b}ⁿ, ${v} नहीं है`)), cand: [...new Set([...M, 1, r.b + 1, 3 * r.b])].filter((v) => M.includes(v) || !p(v)).sort((a, b) => a - b), ends: !!r.max }; } },
    letters: { ok: (r) => /^[A-Z]{2,14}$/.test(r.word || ''), make(r) {
      const L = [...r.word], p = (v) => L.includes(v), X = [...'BKUZ'].filter((v) => !p(v)).slice(0, 2);
      return { text: t2(`x is a letter of the word ${r.word}`, `x, ${r.word} शब्द का एक अक्षर है`), pass: p, why: (v) => (p(v) ? t2(`${v} is in ${r.word}`, `${v}, ${r.word} में है`) : t2(`${v} is not in ${r.word}`, `${v}, ${r.word} में नहीं है`)), cand: [...L, ...X], ends: true, raw: L }; } },
    roots: { ok: (r) => ['N', 'Z'].includes(r.of) && isInt(r.a) && r.a > 0 && isInt(r.b) && isInt(r.c) && Math.abs(r.c) <= 49, make(r) {
      const f = (v) => r.a * v * v + r.b * v + r.c, p = (v) => f(v) === 0 && (r.of === 'Z' || inN(v));
      const co = (n, x) => (n ? ` ${n < 0 ? '−' : '+'} ${Math.abs(n) === 1 && x ? '' : Math.abs(n)}${x}` : ''), s = `${IN(r.of)}, ${r.a === 1 ? '' : r.a}x²${co(r.b, 'x')}${co(r.c, '')} = 0`;
      const M = seq(-49, 49).filter((v) => f(v) === 0), c = [...new Set([...M, ...M.map((v) => -v), 0, 1, 2, -1])].sort((a, b) => a - b).slice(0, 9);
      return { text: t2(s, s), pass: p, why: (v) => (r.of === 'N' && !inN(v) ? notN(v) : t2(`x = ${mi(v)} gives ${mi(f(v))}`, `x = ${mi(v)} रखने पर ${mi(f(v))} आता है`)), cand: c, all: M.filter(p), ends: true }; } },
  };
  const RK = ['k', 'of', 'lo', 'hi', 'loIn', 'hiIn', 'n', 'max', 'b', 'word', 'a', 'c'];
  const make = (r) => { const o = K[r.k].make(r); o.all = o.all || [...new Set(o.cand.filter(o.pass))]; return o; };
  const badRule = (r) => (!r || !Object.prototype.hasOwnProperty.call(K, r.k) ? 'unknown rule' : Object.keys(r).some((x) => !RK.includes(x)) ? 'unknown key in rule ' + r.k : r.max !== undefined && !(isInt(r.max) && r.max > 1 && r.max <= 200) ? 'max must be a whole number from 2 to 200' : !K[r.k].ok(r) ? `rule ${r.k} has a value it cannot use` : make(r).cand.length > 16 ? `rule ${r.k} has too many members to try; make it smaller` : '');
  // the same set: compare over every number the rules here can reach
  const sameSet = (r, s) => { const a = make(r), b = make(s), L = r.k === 'letters', M = s.k === 'letters'; if (L !== M) return !a.all.length && !b.all.length; if (a.ends !== b.ends) return false; const P = L ? [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'] : seq(-60, 1000); return P.every((v) => (L || r.k !== 'divisors' || v > 0 ? !!a.pass(v) : false) === (L || s.k !== 'divisors' || v > 0 ? !!b.pass(v) : false)); };
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [], ok = { collect: ['rules'], name: ['target', 'options'], equal: ['pairs'] }[c.mode];
    if (!ok) return ['mode must be collect, name or equal'];
    Object.keys(c).forEach((k) => { if (!['mode', ...ok].includes(k)) e.push('unknown key: ' + k); });
    const R = (r, at) => { const m = badRule(r); if (m) e.push(`${at}: ${m}`); };
    const L = (k, a, b) => { if (Array.isArray(c[k]) && c[k].length >= a && c[k].length <= b) return c[k]; e.push(`${k}: ${a} to ${b} entries`); return []; };
    if (c.mode === 'collect') L('rules', 1, 6).forEach((r, i) => R(r, 'rules ' + i));
    if (c.mode === 'equal') L('pairs', 1, 6).forEach((p, i) => (Array.isArray(p) && p.length === 2 ? p.forEach((r) => R(r, 'pairs ' + i)) : e.push(`pairs ${i}: two rules`)));
    if (c.mode === 'name') { R(c.target, 'target'); L('options', 2, 5).forEach((r, i) => R(r, 'options ' + i)); if (!e.length && c.options.filter((r) => sameSet(r, c.target)).length !== 1) e.push('exactly one option must make the target set'); }
    return e;
  }
  function keys(c) {
    if (c.mode === 'collect') return { targets: ['chip:*', ...c.rules.map((_, i) => 'rule:' + i), 'rule:*'], events: ['added', 'refused', 'repeat', ...c.rules.flatMap((_, i) => ['picked:' + i, 'roster:' + i])] };
    if (c.mode === 'name') return { targets: ['option:*', ...c.options.map((_, i) => 'option:' + i)], events: ['match', 'nomatch'] };
    return { targets: ['unpack:0', 'unpack:1', 'unpack:*', 'say:equal', 'say:not', 'say:*', ...c.pairs.map((_, i) => 'pair:' + i), 'pair:*'], events: ['unpacked', 'unpacked:both', 'verdict:right', 'verdict:wrong', ...c.pairs.map((_, i) => 'picked:' + i)] };
  }
  const css = `
.stm > * { flex: 0 0 auto; }
.stm { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.stm-row { display: flex; flex-wrap: wrap; gap: 8px; }
.stm button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 6px 12px; font: inherit; font-weight: 700; font-size: 17px; cursor: pointer; }
.stm button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.stm button.out { text-decoration: line-through; opacity: .55; } .stm button.in { background: #E4F3EA; border-color: #0F766E; color: #1C1B1A; }
.stm-box { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; padding: 14px 12px; color: #1C1B1A; text-align: center; }
.stm-box p { margin: 0; font-weight: 700; font-size: 17px; } .stm-box small { display: block; font-size: 14px; font-weight: 700; color: #C2410C; margin-bottom: 4px; }
.stm-ro { font-size: 22px; font-weight: 800; margin-top: 8px; overflow-wrap: anywhere; } .stm-ro span { display: inline-block; animation: stm-in .3s ease-out; } .stm-ro s { color: #B42318; font-weight: 600; }
@keyframes stm-in { from { transform: translateY(-14px); opacity: 0; } }
.stm-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.stm-note.ok { background: #E4F3EA; color: #1C1B1A; } .stm-note.no { background: #FBE6E3; color: #1C1B1A; }
.stm-opts { display: grid; gap: 8px; } .stm-opts button { text-align: left; }
@media (prefers-reduced-motion: reduce) { .stm * { animation: none !important; } }`;
  const ros = (o) => (o.all.length ? `{${o.all.map((v) => esc(mi(v))).join(', ')}${o.ends ? '' : ', …'}}` : 'φ');
  function mount(el, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), T = (x) => esc(api.t(x));
    const S = { i: 0, got: [], tried: {}, dots: false, none: false, msg: null, open: [false, false], pick: -1, said: null };
    let dead = false;
    const O = () => make(c.rules[S.i]);
    const btn = (key, html, cls, on) => `<button type="button" data-key="${esc(key)}"${cls ? ` class="${cls}"` : ''}${on == null ? '' : ` aria-pressed="${!!on}"`}>${html}</button>`;
    const note = (m, cls) => `<p class="stm-note ${cls || ''}" aria-live="polite">${m}</p>`;
    const rule = (o) => `<p>{x : ${T(o.text)}}</p>`;
    const full = (o) => (o.all.length ? o.all.every((v) => S.got.includes(v)) && (o.ends || S.dots) : S.none);
    function collect() {
      const o = O(), done = full(o);
      return `${c.rules.length > 1 ? `<div class="stm-row" role="group">${c.rules.map((_, i) => btn('rule:' + i, t('Set', 'समुच्चय') + ' ' + (i + 1), '', i === S.i)).join('')}</div>` : ''}
        <div class="stm-box"><small>${t('Set-builder form', 'समुच्चय निर्माण रूप')}</small>${rule(o)}<small style="margin-top:12px">${t('Roster form', 'रोस्टर रूप')}</small><div class="stm-ro">${S.none ? 'φ = { }' : `{ ${S.got.map((v) => `<span>${esc(mi(v))}</span>`).join(', ')}${S.dots ? ', …' : ''} }`}</div></div>
        <div class="stm-row" role="group" aria-label="${t('Things to test', 'जाँचने के लिए')}">${o.cand.map((v, i) => btn('chip:' + i, esc(mi(v)), S.tried[i] || '')).join('')}${btn('chip:dots', t('… goes on for ever', '… चलता ही रहता है'), S.dots ? 'in' : '')}${btn('chip:none', t('φ nothing fits', 'φ कुछ नहीं आता'), S.none ? 'in' : '')}</div>
        ${note(done ? t('Done. Both forms name the same set.', 'हो गया। दोनों रूप एक ही समुच्चय बताते हैं।') + (o.ends ? ` n = ${o.all.length}` : '') : S.msg ? S.msg[0] : t('Tap a thing to test it against the rule.', 'किसी चीज़ पर टैप करके उसे नियम से जाँचो।'), done ? 'ok' : S.msg ? S.msg[1] : '')}`;
    }
    function name() {
      const g = make(c.target), o = S.pick >= 0 ? make(c.options[S.pick]) : null, ok = o && sameSet(c.options[S.pick], c.target);
      return `<div class="stm-box"><small>${t('This set in roster form', 'यह समुच्चय रोस्टर रूप में')}</small><div class="stm-ro">${ros(g)}</div></div>
        <div class="stm-opts">${c.options.map((r, i) => btn('option:' + i, `{x : ${T(make(r).text)}}`, '', i === S.pick)).join('')}</div>
        ${note(o ? t('This rule makes', 'यह नियम बनाता है') + ` <b>${ros(o)}</b>. ` + (ok ? t('The same set.', 'यही समुच्चय है।') : t('Not the same set.', 'यह वही समुच्चय नहीं है।')) : t('Tap a rule to see the set it makes.', 'किसी नियम पर टैप करके देखो वह कौन सा समुच्चय बनाता है।'), o ? (ok ? 'ok' : 'no') : '')}`;
    }
    function equal() {
      const P = c.pairs[S.i], both = S.open[0] && S.open[1], eq = sameSet(P[0], P[1]), right = S.said && (S.said === 'equal') === eq;
      const box = (r, j) => { const o = make(r), seen = []; const raw = (o.raw || o.all).map((v) => (seen.includes(v) ? `<s>${esc(mi(v))}</s>` : (seen.push(v), esc(mi(v))))); return `<div class="stm-box"><small>${'AB'[j]}</small>${rule(o)}${S.open[j] ? `<div class="stm-ro">${o.all.length ? `{ <span>${raw.join(', ')}${o.ends ? '' : ', …'}</span> }` : 'φ'}</div>` : btn('unpack:' + j, t('List the members', 'अवयव लिखो'))}</div>`; };
      return `${c.pairs.length > 1 ? `<div class="stm-row" role="group">${c.pairs.map((_, i) => btn('pair:' + i, t('Pair', 'जोड़ी') + ' ' + (i + 1), '', i === S.i)).join('')}</div>` : ''}${P.map(box).join('')}
        ${both ? `<div class="stm-row">${btn('say:equal', 'A = B', '', S.said === 'equal')}${btn('say:not', 'A ≠ B', '', S.said === 'not')}</div>` : ''}
        ${note(S.said ? (right ? t('Yes.', 'हाँ।') : t('Look again.', 'फिर से देखो।')) + ' ' + (eq ? t('Every member of each set is in the other.', 'हर समुच्चय का हर अवयव दूसरे में भी है।') : t('One set has a member that the other does not.', 'एक समुच्चय में ऐसा अवयव है जो दूसरे में नहीं है।')) : both ? t('Compare the members. Order and repeats do not count.', 'अवयवों की तुलना करो। क्रम और दोहराने से फ़र्क़ नहीं पड़ता।') : t('List the members of both sets.', 'दोनों समुच्चयों के अवयव लिखो।'), S.said ? (right ? 'ok' : 'no') : '')}`;
    }
    const draw = () => { el.innerHTML = `<div class="stm">${{ collect, name, equal }[c.mode]()}</div>`; };
    function act(k) {
      const [a, v] = k.split(':'), out = [];
      if (a === 'rule' || a === 'pair') { Object.assign(S, { i: +v, got: [], tried: {}, dots: false, none: false, msg: null, open: [false, false], said: null }); out.push('picked:' + v); }
      else if (a === 'chip') {
        const o = O();
        if (v === 'dots') { if (!o.ends && S.got.length) { S.dots = true; S.msg = null; out.push('added'); } else { S.msg = [o.ends ? t('The members of this set come to an end.', 'इस समुच्चय के अवयव एक जगह ख़त्म हो जाते हैं।') : t('Show the pattern first.', 'पहले पैटर्न दिखाओ।'), 'no']; out.push('refused'); } }
        else if (v === 'none') { if (!o.all.length) { S.none = true; out.push('added'); } else { S.msg = [t('Something does fit. Keep testing.', 'कुछ तो आता है। जाँचते रहो।'), 'no']; out.push('refused'); } }
        else {
          const x = o.cand[+v], why = T(o.why(x));
          if (!o.pass(x)) { S.tried[v] = 'out'; S.msg = [`${why}. ∉`, 'no']; out.push('refused'); }
          else if (S.got.includes(x)) { S.tried[v] = 'in'; S.msg = [`${esc(mi(x))} ${t('is already in the set. Writing it twice changes nothing.', 'पहले से समुच्चय में है। दो बार लिखने से कुछ नहीं बदलता।')}`, '']; out.push('repeat'); }
          else { S.got.push(x); S.tried[v] = 'in'; S.msg = [`${why}. ∈`, 'ok']; out.push('added'); }
        }
        if (full(o)) { out.push('roster:' + S.i); api.record(`${api.t(o.text)} → ${ros(o)}`); }
      } else if (a === 'option') { S.pick = +v; const ok = sameSet(c.options[+v], c.target); out.push(ok ? 'match' : 'nomatch'); if (ok) api.celebrate(); }
      else if (a === 'unpack') { S.open[+v] = true; out.push('unpacked'); if (S.open[0] && S.open[1]) out.push('unpacked:both'); }
      else if (a === 'say') { S.said = v; out.push((v === 'equal') === sameSet(...c.pairs[S.i]) ? 'verdict:right' : 'verdict:wrong'); }
      else return;
      draw(); out.forEach((e) => api.emit(e));
      const f = [...el.querySelectorAll('button')].find((x) => x.dataset.key === k); if (f) f.focus({ preventScroll: true });
    }
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (!b || dead) return; if (!api.allowed(b.dataset.key)) { api.nudge(b.dataset.key); return; } act(b.dataset.key); };
    el.addEventListener('click', click); draw();
    return { destroy() { dead = true; el.removeEventListener('click', click); el.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'setbuilder', css, validate, keys, mount,
    demo: { mode: 'collect', rules: [{ k: 'squareLess', of: 'N', n: 30 }, { k: 'letters', word: 'SCHOOL' }, { k: 'multiples', n: 5 }] },
    meta: {
      id: 'setbuilder', colour: '#0F766E', tier: 'easy', name: t2('Set maker', 'समुच्चय बनाओ'),
      about: t2('Test members against a rule and build the roster, pick the rule behind a list, or decide if two rules make equal sets.', 'अवयवों को नियम से जाँचकर रोस्टर बनाओ, लिस्ट के पीछे का नियम चुनो, या बताओ कि दो नियम समान समुच्चय बनाते हैं या नहीं।'),
      subjects: 'maths 6–12 (sets, number properties, domains), computer science (comprehensions)',
      config: "{ mode: 'collect', rules: [rule ×1–6] } | { mode: 'name', target: rule, options: [rule ×2–5] (exactly one makes the target) } | { mode: 'equal', pairs: [[rule, rule] ×1–6] }. rule: {k:'between',of:'N'|'Z',lo,hi,loIn,hiIn} | {k:'squareLess',of,n} | {k:'divisors',n} | {k:'multiples',n,max?} | {k:'primes',max?} | {k:'squares',max?} | {k:'powers',b,max?} | {k:'letters',word} | {k:'roots',of,a,b,c}",
      targets: ['chip:*', 'rule:<n>', 'option:<n>', 'unpack:0', 'unpack:1', 'pair:<n>', 'say:equal', 'say:not'],
      events: ['added', 'refused', 'repeat', 'picked:<n>', 'roster:<n>', 'match', 'nomatch', 'unpacked', 'unpacked:both', 'verdict:right', 'verdict:wrong'],
      notes: 'Without max, multiples, primes, squares and powers are endless and need the … chip. An empty set needs the φ chip. chip:* allows every chip in a guided step.',
    },
  });
})();
