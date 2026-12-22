// Template: Kin web. People as small cards joined by lines. In tree mode the rows are worked out from the parent links
// in the config: a person with no parents stands in the top row, and everyone else stands one row below the lowest of
// their parents, so the tree is drawn from the links and cannot show a child above a parent. In web mode the same
// people stand in a ring and the lines are the links between them. Tap a person and the plate names them and says how
// they are related, in the words the config gives.
// Config: { mode: 'tree' | 'web', people: [{ id, name:{en,hi}, rel:{en,hi}, parents?: [ids] }] }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['mode', 'people'].includes(k)) e.push('unknown key: ' + k); });
    const mode = c.mode == null ? 'tree' : c.mode;
    if (!['tree', 'web'].includes(mode)) e.push("mode: 'tree' or 'web'");
    const ppl = c.people;
    if (!Array.isArray(ppl) || ppl.length < 4 || ppl.length > 10) { e.push('people: 4 to 10 people'); return { errors: e, m: null }; }
    const ids = new Set();
    ppl.forEach((p, i) => {
      if (!/^[a-z][a-z0-9-]{1,20}$/.test(String(p.id || ''))) e.push(`person ${i + 1}: id must be lowercase letters, digits or -`);
      else if (ids.has(p.id)) e.push(`person ${i + 1}: duplicate id ${p.id}`);
      else ids.add(p.id);
      if (!p.name || !p.name.en || !p.name.hi) e.push(`person ${i + 1}: name needs en and hi`);
      if (!p.rel || !p.rel.en || !p.rel.hi) e.push(`person ${i + 1}: rel needs en and hi (how this person is related)`);
      if (p.parents != null && !Array.isArray(p.parents)) e.push(`person ${i + 1}: parents must be a list`);
    });
    ppl.forEach((p) => (p.parents || []).forEach((q) => { if (!ids.has(q)) e.push(`${p.id}: parent ${q} is not one of the people`); if (q === p.id) e.push(`${p.id}: cannot be its own parent`); }));
    if (mode === 'tree') {
      const gen = {};
      const depth = (id, seen) => {
        if (gen[id] != null) return gen[id];
        if (seen.has(id)) { e.push(`${id}: the parent links make a loop`); return 0; }
        seen.add(id);
        const p = ppl.find((x) => x.id === id);
        const ps = (p && p.parents) || [];
        const g = ps.length ? 1 + Math.max.apply(null, ps.map((q) => depth(q, seen))) : 0;
        gen[id] = g;
        return g;
      };
      ppl.forEach((p) => depth(p.id, new Set()));
      const rows = Math.max.apply(null, Object.values(gen).concat([0])) + 1;
      if (rows > 4) e.push('the tree is more than 4 rows deep; keep it to four generations');
    }
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { mode, people: ppl } };
  }

  const CSS = `.kw{display:block;width:100%;height:100%;min-height:0}
.kw-svg{display:block;width:100%;height:auto;touch-action:manipulation}
.kw-svg text{font-family:var(--font-body,system-ui)}
.kw-tap{cursor:pointer}
.kw-tap:focus-visible{outline:3px solid #FF7A1A;outline-offset:2px;border-radius:10px}`;

  NCA_T.register({
    meta: {
      colour: '#7C3AED',
      tier: 'easy',
      name: { en: 'Kin web', hi: 'रिश्तों का जाल' },
      about: { en: 'People as cards joined by lines. In a family tree each row is worked out from the parent links, so nobody can sit above their own parent. Tap a person and the plate says how they are related.', hi: 'लोगों के कार्ड, जो रेखाओं से जुड़े हैं। वंश-वृक्ष में हर कतार माता-पिता के जोड़ से तय होती है, इसलिए कोई अपने माता-पिता से ऊपर नहीं बैठ सकता। किसी को दबाओ और पट्टी बताएगी वह कैसे रिश्तेदार है।' },
      subjects: 'social science 6-8 (family, relationships, community)',
      config: "{ mode: 'tree', people: [{ id: 'dadi', name: { en: 'Dadi', hi: 'दादी' }, rel: { en: 'grandmother', hi: 'दादी' } }] }",
      targets: ['person:*'],
      events: ['read'],
      notes: 'The rows of the tree are computed from the parent links, so the drawing cannot put a child above a parent. The relation words come from the config and are checked to be present for every person.',
    },
    id: 'kinweb',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys() { return { targets: ['person:*'], events: ['read'] }; },
    demo: { mode: 'tree', people: [
      { id: 'dadi', name: { en: 'Dadi', hi: 'दादी' }, rel: { en: 'your grandmother', hi: 'तुम्हारी दादी' } },
      { id: 'baba', name: { en: 'Baba', hi: 'बाबा' }, rel: { en: 'your grandfather', hi: 'तुम्हारे बाबा' } },
      { id: 'papa', name: { en: 'Papa', hi: 'पापा' }, rel: { en: 'your father', hi: 'तुम्हारे पापा' }, parents: ['dadi', 'baba'] },
      { id: 'bua', name: { en: 'Bua', hi: 'बुआ' }, rel: { en: 'your father\u2019s sister', hi: 'तुम्हारे पापा की बहन' }, parents: ['dadi', 'baba'] },
      { id: 'me', name: { en: 'You', hi: 'तुम' }, rel: { en: 'you', hi: 'तुम' }, parents: ['papa'] } ] },

    mount(root, config, api) {
      const t = (x) => api.t(x);
      const m = analyse(config).m;
      let picked = null, dead = false;
      root.innerHTML = '<div class="kw"><svg class="kw-svg" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet" role="group"></svg></div>';
      const wrap = root.querySelector('.kw');
      const svg = root.querySelector('svg');

      function draw() {
        if (dead || !m) return;
        // a fixed-aspect design window: the drawing keeps its own proportions at every stage size
        const W = 370, H = 421;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('width', '100%');
        let b = `<rect width="${W}" height="${H}" fill="#FBF7FF"/>`;
        const pos = {};
        const boxW = Math.min(92, (W - 24) / 3.1), boxH = 34;
        if (m.mode === 'tree') {
          const gen = {};
          const depth = (id, seen) => {
            if (gen[id] != null) return gen[id];
            const p = m.people.find((x) => x.id === id);
            const ps = (p && p.parents) || [];
            gen[id] = ps.length ? 1 + Math.max.apply(null, ps.map((q) => depth(q, new Set(seen).add(id)))) : 0;
            return gen[id];
          };
          m.people.forEach((p) => depth(p.id, new Set()));
          const rows = {};
          m.people.forEach((p) => { (rows[gen[p.id]] = rows[gen[p.id]] || []).push(p); });
          const keys = Object.keys(rows).map(Number).sort((a, c) => a - c);
          const rowH = Math.min(96, (H - 70) / keys.length);
          keys.forEach((g, gi) => {
            const list = rows[g];
            const y = 26 + gi * rowH;
            list.forEach((p, i) => {
              const x = (W / (list.length + 1)) * (i + 1);
              pos[p.id] = { x, y };
            });
          });
          // links first, so cards sit on top
          m.people.forEach((p) => (p.parents || []).forEach((q) => {
            const a = pos[q], c = pos[p.id];
            if (!a || !c) return;
            const midY = (a.y + boxH + c.y) / 2;
            b += `<path d="M${a.x.toFixed(1)} ${(a.y + boxH).toFixed(1)} L${a.x.toFixed(1)} ${midY.toFixed(1)} L${c.x.toFixed(1)} ${midY.toFixed(1)} L${c.x.toFixed(1)} ${c.y.toFixed(1)}" fill="none" stroke="${picked === p.id || picked === q ? '#7C3AED' : '#C4B5FD'}" stroke-width="${picked === p.id || picked === q ? 2.4 : 1.6}"/>`;
          }));
        } else {
          const n = m.people.length, cx = W / 2, cy = H / 2 - 6, rr = Math.min(W * 0.36, H * 0.34);
          m.people.forEach((p, i) => {
            const a = (i / n) * 2 * Math.PI - Math.PI / 2;
            pos[p.id] = { x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr };
          });
          m.people.forEach((p) => (p.parents || []).forEach((q) => {
            const a = pos[q], c = pos[p.id];
            if (!a || !c) return;
            b += `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${c.x.toFixed(1)}" y2="${c.y.toFixed(1)}" stroke="#C4B5FD" stroke-width="1.6" stroke-dasharray="4 4"/>`;
          }));
          b += `<circle cx="${cx}" cy="${cy}" r="${(rr * 0.4).toFixed(1)}" fill="none" stroke="#E9D5FF" stroke-width="1.2" stroke-dasharray="3 5"/>`;
        }
        m.people.forEach((p) => {
          const q = pos[p.id];
          if (!q) return;
          const on = picked === p.id;
          const x = q.x - boxW / 2, y = q.y;
          b += `<g class="kw-tap" data-key="person:${p.id}" role="button" tabindex="0" aria-label="${esc(t(p.name))}">`;
          b += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${boxW.toFixed(1)}" height="${boxH}" rx="9" fill="${on ? '#F3E8FF' : '#FFFFFF'}" stroke="${on ? '#7C3AED' : '#D8C7F5'}" stroke-width="${on ? 2.2 : 1.4}"/>`;
          b += `<circle cx="${(x + 13).toFixed(1)}" cy="${(y + boxH / 2).toFixed(1)}" r="6" fill="${on ? '#7C3AED' : '#C4B5FD'}"/>`;
          const nm = String(t(p.name));
          b += `<text x="${(x + 24).toFixed(1)}" y="${(y + boxH / 2 + 4).toFixed(1)}" font-size="${nm.length > 9 ? 10 : 12}" font-weight="800" fill="#3B1E6E">${esc(nm)}</text></g>`;
        });
        const py = H - 62;
        b += `<rect x="10" y="${py}" width="${W - 20}" height="52" rx="10" fill="#F5F0FF" stroke="#D8C7F5"/>`;
        const line1 = picked ? t(m.people.find((p) => p.id === picked).name) : t(T('tap a person', 'किसी व्यक्ति को दबाओ'));
        const line2 = picked ? t(m.people.find((p) => p.id === picked).rel) : t(T('their relation appears here', 'उनका रिश्ता यहाँ दिखेगा'));
        b += `<text x="${W / 2}" y="${py + 22}" font-size="13" font-weight="800" fill="#3B1E6E" text-anchor="middle">${esc(line1)}</text>`;
        b += `<text x="${W / 2}" y="${py + 40}" font-size="12" font-weight="700" fill="#5B3B8C" text-anchor="middle">${esc(line2)}</text>`;
        svg.innerHTML = b;
      }

      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        picked = g.getAttribute('data-key').slice(7);
        api.record(T('Looked at: ', 'देखा: ') + picked);
        api.emit('read');
        draw();
      }
      svg.addEventListener('click', tap);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } });
      const ro = new ResizeObserver(() => draw());
      ro.observe(wrap);
      draw();
      return { destroy() { dead = true; ro.disconnect(); svg.removeEventListener('click', tap); }, state() { return { picked }; } };
    },
  });
})();
