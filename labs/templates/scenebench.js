// Template: Scene bench. A drawn scene on top; the child taps picture tiles and the drawing changes. Stated rules are
// computed from the choices. Shapes are small arrays, never free markup:
//   ['c',x,y,r,fill,stroke] ['r',x,y,w,h,fill,stroke] ['p',d,stroke,fill,width] ['t',x,y,{en,hi},colour,size]
//   ['who',x,y,colour,hair 0-3,scale]   colours: ink saffron deep teal plum blush sky paper line none mint butter lilac rose ice
// Config: { height, backdrop: [shape], controls: [{ id, label, options: [{ id, label, art: [shape], icon: [shape],
//   values?, tags? }] }] (1-4), rules: [{ id, label, pass, fail, type: 'max'|'min'|'needs', field?, limit?, tag? }] (1-4), done }
(function () {
  const { esc } = window.NCA_LIB;
  const ID = /^[A-Za-z0-9_-]+$/;
  const DEV = /[\u0900-\u097F]/;
  const bi = (x) => !!(x && typeof x.en === 'string' && x.en.trim() && typeof x.hi === 'string' && DEV.test(x.hi));
  const sum = (chosen, field) => chosen.reduce((s, o) => s + ((o.values && o.values[field]) || 0), 0);
  // chosen: { controlId: option }
  function test(rule, chosen) {
    const all = Object.values(chosen);
    if (rule.type === 'max') return sum(all, rule.field) <= rule.limit;
    if (rule.type === 'min') return sum(all, rule.field) >= rule.limit;
    if (rule.type === 'needs') return all.some((o) => (o.tags || []).includes(rule.tag));
    return false;
  }
  function anySolution(c) {
    const walk = (i, chosen) => (i === c.controls.length ? c.rules.every((r) => test(r, chosen))
      : c.controls[i].options.some((o) => walk(i + 1, { ...chosen, [c.controls[i].id]: o })));
    return walk(0, {});
  }
  const first = (c) => Object.fromEntries(c.controls.map((x) => [x.id, x.options[0]]));

  const COL = { ink: '#1C1B1A', saffron: '#E8702A', deep: '#C2410C', teal: '#0F766E', plum: '#6D28D9', blush: '#B42318', sky: '#0369A1', paper: '#FFFDF9', line: '#E7E1D6', none: 'none', mint: '#E4F3EA', butter: '#FBF1D3', lilac: '#EFE9FB', rose: '#FBE6E3', ice: '#E3EEF9' };
  const PATH = /^[MmLlHhVvQqCcTtSsAaZz0-9 ,.\-]+$/;
  const num = (...v) => v.every((x) => Number.isFinite(x));
  const col = (k) => Object.prototype.hasOwnProperty.call(COL, k);
  function shapeOk(s) {
    if (!Array.isArray(s)) return false;
    const [k, a, b, c, d, e, f] = s;
    if (k === 'c') return num(a, b, c) && col(d) && col(e);
    if (k === 'r') return num(a, b, c, d) && col(e) && col(f);
    if (k === 'p') return typeof a === 'string' && PATH.test(a) && col(b) && col(c) && num(d);
    if (k === 't') return num(a, b, e) && bi(c) && col(d);
    if (k === 'who') return num(a, b, d, e) && col(c) && [0, 1, 2, 3].includes(d);
    return false;
  }
  function who(x, y, c, hair, k) {
    const h = ['<path d="M-8 -41q0-11 8-11t8 11q-8-6-16 0z" fill="#1C1B1A"/>', '<path d="M-9 -30q-3-22 9-22t9 22l-4 0q2-12-5-14q-7 2-5 14z" fill="#1C1B1A"/>',
      '<circle cx="0" cy="-53" r="5" fill="#1C1B1A"/><path d="M-8 -42q0-10 8-10t8 10q-8-6-16 0z" fill="#1C1B1A"/>', '<path d="M-9 -43q0-13 9-13t9 13q-9-5-18 0z" fill="#C2410C"/>'][hair];
    return `<g transform="translate(${x} ${y}) scale(${k})">${h}<circle cx="0" cy="-40" r="8" fill="#FFFDF9" stroke="#1C1B1A" stroke-width="1.5"/><path d="M-11 -13q0-18 11-18t11 18z" fill="${COL[c]}"/><path d="M-5 -13v13M5 -13v13" stroke="#1C1B1A" stroke-width="3" stroke-linecap="round"/></g>`;
  }
  function svg(shapes, api) {
    return (shapes || []).map((s) => {
      const [k, a, b, c, d, e, f] = s;
      if (k === 'c') return `<circle cx="${a}" cy="${b}" r="${c}" fill="${COL[d]}" stroke="${COL[e]}" stroke-width="2"/>`;
      if (k === 'r') return `<rect x="${a}" y="${b}" width="${c}" height="${d}" rx="8" fill="${COL[e]}" stroke="${COL[f]}" stroke-width="2"/>`;
      if (k === 'p') return `<path d="${a}" stroke="${COL[b]}" fill="${COL[c]}" stroke-width="${d}" stroke-linecap="round" stroke-linejoin="round"/>`;
      if (k === 't') return `<text x="${a}" y="${b}" text-anchor="middle" font-weight="700" font-size="${e}" fill="${COL[d]}">${esc(api.t(c))}</text>`;
      return who(a, b, c, d, e);
    }).join('');
  }

  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object { height, backdrop, controls, rules, done }'];
    const e = [];
    Object.keys(c).forEach((k) => { if (!['height', 'backdrop', 'controls', 'rules', 'done'].includes(k)) e.push('unknown key: ' + k); });
    if (!Number.isFinite(c.height) || c.height < 80 || c.height > 420) e.push('height: 80 to 420');
    if (!Array.isArray(c.backdrop) || !c.backdrop.every(shapeOk)) e.push('backdrop: a list of valid shapes');
    if (!Array.isArray(c.controls) || c.controls.length < 1 || c.controls.length > 4) return e.concat('controls: 1 to 4');
    if (!Array.isArray(c.rules) || c.rules.length < 1 || c.rules.length > 4) return e.concat('rules: 1 to 4');
    if (!bi(c.done)) e.push('done: needs en and Devanagari hi');
    const cids = new Set();
    c.controls.forEach((x, i) => {
      const w = 'controls[' + i + ']';
      if (!x || !ID.test(x.id || '') || cids.has(x.id)) e.push(w + ': needs its own id');
      cids.add(x && x.id);
      if (!x || !bi(x.label)) e.push(w + ': label needs en and hi');
      if (!x || !Array.isArray(x.options) || x.options.length < 2 || x.options.length > 4) { e.push(w + ': 2 to 4 options'); return; }
      const oids = new Set();
      x.options.forEach((o, j) => {
        const ow = w + '.options[' + j + ']';
        if (!o || !ID.test(o.id || '') || oids.has(o.id)) e.push(ow + ': needs its own id');
        oids.add(o && o.id);
        if (!o || !bi(o.label)) e.push(ow + ': label needs en and hi');
        if (!o || !Array.isArray(o.art) || !o.art.every(shapeOk) || !Array.isArray(o.icon) || !o.icon.length || !o.icon.every(shapeOk)) e.push(ow + ': art and icon must be lists of valid shapes');
      });
    });
    c.rules.forEach((r, i) => {
      const w = 'rules[' + i + ']';
      if (!r || !ID.test(r.id || '') || !bi(r.label) || !bi(r.pass) || !bi(r.fail)) e.push(w + ': needs id, label, pass, fail');
      if (!r || !['max', 'min', 'needs'].includes(r.type)) e.push(w + ': type must be max, min or needs');
      else if (r.type === 'needs' ? !r.tag : (!r.field || !Number.isFinite(r.limit))) e.push(w + ': needs tag, or field and limit');
    });
    if (e.length) return e;
    if (c.rules.every((r) => test(r, first(c)))) e.push('the first options already meet every rule; nothing is left to change');
    if (!anySolution(c)) e.push('no choice meets every rule');
    return e;
  }
  function keys(c) {
    const targets = [], events = ['all-met', 'broken'];
    ((c && c.controls) || []).forEach((x) => (x.options || []).forEach((o) => { targets.push('pick:' + x.id + ':' + o.id); events.push('set:' + x.id + ':' + o.id); }));
    return { targets, events };
  }

  const css = `
.scb { display: flex; flex-direction: column; gap: 10px; padding: 10px; color: var(--ink); font-family: var(--font-body, sans-serif); max-height: 100%; overflow-y: auto; overflow-x: hidden; }
.scb > * { flex: 0 0 auto; }
.scb * { box-sizing: border-box; }
.scb-stage { display: block; width: 100%; max-width: 520px; height: auto; margin: 0 auto; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 16px; }
.scb-pop { animation: scb-pop .5s ease-out; }
@keyframes scb-pop { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) { .scb-pop { animation: none; } }
.scb h3 { margin: 0 0 6px; font-size: 15px; }
.scb-o { display: flex; gap: 8px; }
.scb button { flex: 1 1 0; min-width: 0; min-height: 44px; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 6px 4px; border-radius: 14px; border: 2px solid var(--line); background: #FFFDF9; color: #1C1B1A; font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; }
.scb button svg { width: 56px; height: 56px; }
.scb button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; }
.scb button:focus-visible { outline: 3px solid #0369A1; outline-offset: 2px; }
.scb-r { display: grid; grid-template-columns: 28px 1fr; gap: 6px; border-radius: 14px; padding: 8px 10px; border: 2px solid; color: #1C1B1A; font-size: 14px; }
.scb-r.yes { background: #E4F3EA; border-color: #0F766E; }
.scb-r.no { background: #FBE6E3; border-color: #B42318; }
.scb-r i { font-style: normal; font-weight: 800; font-size: 20px; text-align: center; }
.scb-r strong { display: block; }
.scb-end { margin: 0; padding: 10px 12px; border-radius: 14px; background: #FBF1D3; color: #1C1B1A; font-weight: 700; }`;

  function mount(root, c, api) {
    const T = (x) => esc(api.t(x)), W = (en, hi) => esc(api.t({ en, hi }));
    const chosen = first(c);
    let dead = false, changed = '';
    const draw = () => {
      const met = c.rules.map((r) => test(r, chosen)), n = met.filter(Boolean).length;
      const alt = c.controls.map((x) => api.t(x.label) + ': ' + api.t(chosen[x.id].label)).join('. ');
      root.innerHTML = `<div class="scb"><svg class="scb-stage" viewBox="0 0 360 ${c.height}" role="img" aria-label="${esc(alt)}">${svg(c.backdrop, api)}${c.controls.map((x) => `<g class="${changed === x.id ? 'scb-pop' : ''}">${svg(chosen[x.id].art, api)}</g>`).join('')}</svg>
        ${c.controls.map((x) => `<section><h3>${T(x.label)}</h3><div class="scb-o" role="group" aria-label="${T(x.label)}">${x.options.map((o) => `<button type="button" data-key="pick:${esc(x.id)}:${esc(o.id)}" aria-pressed="${chosen[x.id] === o}"><svg viewBox="0 0 64 64" aria-hidden="true">${svg(o.icon, api)}</svg>${T(o.label)}</button>`).join('')}</div></section>`).join('')}
        ${c.rules.map((r, i) => `<div class="scb-r ${met[i] ? 'yes' : 'no'}"><i aria-hidden="true">${met[i] ? '✓' : '✗'}</i><span><strong>${T(r.label)}</strong>${T(met[i] ? r.pass : r.fail)}</span></div>`).join('')}
        <p class="scb-end" aria-live="polite">${n === c.rules.length ? T(c.done) : W(`${n} of ${c.rules.length} rules met.`, `${c.rules.length} में से ${n} नियम पूरे।`)}</p></div>`;
    };
    const click = (ev) => {
      const b = ev.target.closest('button[data-key]');
      if (!b || dead) return;
      const key = b.dataset.key;
      if (!api.allowed(key)) { api.nudge(key); return; }
      const [, cid, oid] = key.split(':');
      const x = c.controls.find((y) => y.id === cid);
      chosen[cid] = x.options.find((o) => o.id === oid);
      changed = cid;
      const top = root.firstChild.scrollTop;
      draw();
      root.firstChild.scrollTop = top;
      const ok = c.rules.every((r) => test(r, chosen));
      api.record(api.t(x.label) + ': ' + api.t(chosen[cid].label));
      api.emit('set:' + cid + ':' + oid);
      api.emit(ok ? 'all-met' : 'broken');
      if (ok) api.celebrate();
      const f = [...root.querySelectorAll('button')].find((y) => y.dataset.key === key);
      if (f) f.focus({ preventScroll: true });
    };
    root.addEventListener('click', click);
    draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.innerHTML = ''; } };
  }

  const t2 = (en, hi) => ({ en, hi });
  const pot = (f) => [['r', 150, 70, 60, 40, f, 'ink']];
  const demo = {
    height: 140, backdrop: [['p', 'M20 120H340', 'ink', 'none', 3]],
    controls: [{ id: 'jar', label: t2('Which jar', 'कौन-सा डिब्बा'), options: [
      { id: 'small', label: t2('Small jar', 'छोटा डिब्बा'), values: { size: 1 }, art: pot('rose'), icon: [['r', 20, 28, 24, 20, 'rose', 'ink']] },
      { id: 'big', label: t2('Big jar', 'बड़ा डिब्बा'), values: { size: 2 }, art: [['r', 130, 40, 100, 70, 'mint', 'ink']], icon: [['r', 12, 16, 40, 34, 'mint', 'ink']] }] }],
    rules: [{ id: 'fit', type: 'min', field: 'size', limit: 2, label: t2('It must hold 2 cups', '2 कप आने चाहिए'), pass: t2('It holds them.', 'आ जाते हैं।'), fail: t2('It is too small.', 'यह छोटा है।') }],
    done: t2('Every rule is met.', 'हर नियम पूरा है।'),
  };
  NCA_T.register({
    id: 'scenebench', css, validate, keys, mount, demo,
    meta: {
      id: 'scenebench', colour: '#0F766E', tier: 'easy', name: t2('Scene bench', 'सीन बेंच'),
      about: t2('Tap a picture, watch the drawing change, and see which stated rules are met.', 'तस्वीर दबाओ, चित्र बदलते देखो, और जानो कि कौन-से नियम पूरे हुए।'),
      subjects: 'home science, psychology, civics, any idea that can be drawn as a scene with choices',
      config: "{ height, backdrop: [shape], controls: [{ id, label, options: [{ id, label, art: [shape], icon: [shape], values?, tags? }] }], rules: [{ id, label, pass, fail, type: 'max'|'min'|'needs', field?, limit?, tag? }], done }",
      targets: ['pick:<control>:<option>'],
      events: ['set:<control>:<option>', 'all-met', 'broken'],
      notes: 'Shapes are arrays (see the file header). Every control starts on its first option.',
    },
  });
})();
