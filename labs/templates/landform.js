// Template: Landform. Two modes on one drawing of the ground. In fold mode two plates of the crust push together and
// the rock between them buckles: each push lifts the ridge by its own amount and the snow line climbs with it. In river
// mode the ground is drawn from a height profile, the river runs down that same profile from the high ground to the sea,
// and the three parts of its course are marked where the profile puts them.
// Config: { mode: 'fold' | 'river', plate?: 'himalaya' | 'aravalli' | 'western-ghats' }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });
  const PLATES = {
    himalaya: { name: T('the Himalaya', 'हिमालय'), rise: 34, young: true },
    aravalli: { name: T('the Aravalli', 'अरावली'), rise: 18, young: false },
    'western-ghats': { name: T('the Western Ghats', 'पश्चिमी घाट'), rise: 24, young: false },
  };

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['mode', 'plate'].includes(k)) e.push('unknown key: ' + k); });
    const mode = c.mode == null ? 'fold' : c.mode;
    if (!['fold', 'river'].includes(mode)) e.push("mode: 'fold' or 'river'");
    const plate = c.plate == null ? 'himalaya' : c.plate;
    if (!PLATES[plate]) e.push("plate: 'himalaya', 'aravalli' or 'western-ghats'");
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { mode, plate } };
  }

  const CSS = `.lf{display:block;width:100%;height:100%;min-height:0}
.lf-svg{display:block;width:100%;height:auto;touch-action:manipulation}
.lf-svg text{font-family:var(--font-body,system-ui)}
.lf-tap{cursor:pointer}
.lf-tap:focus-visible{outline:3px solid #FF7A1A;outline-offset:2px;border-radius:10px}`;

  NCA_T.register({
    meta: {
      colour: '#6B4F1D',
      tier: 'mid',
      name: { en: 'Landform', hi: 'धरातल' },
      about: { en: 'Push two plates of the crust together and watch the rock between them buckle into a range, or follow a river from the high ground down to the sea along the very slope it runs on.', hi: 'धरती की दो परतों को एक-दूसरे की तरफ़ धकेलो और बीच की चट्टान को मुड़कर पहाड़ बनते देखो, या नदी को ऊँची ज़मीन से उसी ढलान पर बहते हुए समुद्र तक जाते देखो।' },
      subjects: 'social science 6-8, science 6-8 (mountains, rivers, landforms)',
      config: "{ mode: 'fold', plate: 'himalaya' }",
      targets: ['push', 'again', 'stage:*'],
      events: ['pushed:1', 'pushed:2', 'pushed:3', 'read:*'],
      notes: 'The ridge height is computed from the number of pushes and the plate in config, and the snow line sits at a fixed height above the sea, so the cap appears when the drawn ridge really reaches it. In river mode the river is drawn along the same height profile the ground is drawn from.',
    },
    id: 'landform',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys(c) { return ((c && c.mode) || 'fold') === 'river' ? { targets: ['stage:*'], events: ['read:*'] } : { targets: ['push', 'again'], events: ['pushed:1', 'pushed:2', 'pushed:3'] }; },
    demo: { mode: 'fold', plate: 'himalaya' },

    mount(root, config, api) {
      const t = (x) => api.t(x);
      const m = analyse(config).m;
      const plate = PLATES[m.plate];
      let push = 0, picked = null, dead = false;
      root.innerHTML = '<div class="lf"><svg class="lf-svg" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet" role="group"></svg></div>';
      const wrap = root.querySelector('.lf');
      const svg = root.querySelector('svg');

      function draw() {
        if (dead || !m) return;
        // a fixed-aspect design window: the drawing keeps its own proportions at every stage size
        const W = 370, H = 421;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('width', '100%');
        const k = W / 360;
        const groundY = Math.round(H * 0.62);
        let b = `<rect width="${W}" height="${H}" fill="#EAF3FB"/>`;
        b += `<defs><linearGradient id="lfrock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B9A88A"/><stop offset="1" stop-color="#7C6A4E"/></linearGradient>
          <linearGradient id="lfgrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9CCF7A"/><stop offset="1" stop-color="#5E9C46"/></linearGradient>
          <linearGradient id="lfwater" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8FD0E8"/><stop offset="1" stop-color="#3E8FB5"/></linearGradient></defs>`;

        if (m.mode === 'fold') {
          const rise = [0, plate.rise * 0.55, plate.rise * 0.85, plate.rise][push];
          const peakY = groundY - rise * k;
          // two plates
          b += `<path d="M0 ${groundY} L${(120 * k).toFixed(1)} ${groundY} L${(150 * k).toFixed(1)} ${groundY + 26 * k} L0 ${groundY + 26 * k} Z" fill="url(#lfrock)"/>`;
          b += `<path d="M${(240 * k).toFixed(1)} ${groundY} L${W} ${groundY} L${W} ${groundY + 26 * k} L${(210 * k).toFixed(1)} ${groundY + 26 * k} Z" fill="url(#lfrock)"/>`;
          b += `<path d="M0 ${groundY} L${W} ${groundY} L${W} ${groundY + 4 * k} L0 ${groundY + 4 * k} Z" fill="url(#lfgrass)" opacity=".7"/>`;
          // the buckled rock: a ridge drawn from the pushes, its height the real lift
          const ridge = (x) => {
            const mid = W / 2;
            const spread = W * 0.34;
            const d = Math.abs(x - mid) / spread;
            return d >= 1 ? groundY : peakY + (groundY - peakY) * Math.pow(d, 1.7);
          };
          let d = '';
          for (let x = W * 0.16; x <= W * 0.84; x += 4) d += (d ? 'L' : 'M') + x.toFixed(1) + ' ' + ridge(x).toFixed(1);
          b += `<path d="${d}" fill="none" stroke="#7C6A4E" stroke-width="${(10 * k).toFixed(1)}" stroke-linejoin="round"/>`;
          b += `<path d="${d}" fill="none" stroke="#B9A88A" stroke-width="${(6 * k).toFixed(1)}" stroke-linejoin="round"/>`;
          // fold lines inside the ridge
          for (let i = 1; i <= 3; i++) {
            const off = i * 7 * k;
            b += `<path d="${d}" transform="translate(0 ${off.toFixed(1)})" fill="none" stroke="#8A7A5E" stroke-width="1.2" opacity=".55"/>`;
          }
          // the snow cap appears only when the ridge is high enough
          const snowLine = groundY - 26 * k;
          if (peakY < snowLine) {
            let sd = '';
            for (let x = W * 0.3; x <= W * 0.7; x += 3) if (ridge(x) < snowLine) sd += (sd ? 'L' : 'M') + x.toFixed(1) + ' ' + ridge(x).toFixed(1);
            if (sd) b += `<path d="${sd}" fill="none" stroke="#FFFFFF" stroke-width="${(5 * k).toFixed(1)}" stroke-linecap="round"/>`;
          }
          // push arrows
          b += `<path d="M${(40 * k).toFixed(1)} ${(groundY - 12 * k).toFixed(1)} L${(96 * k).toFixed(1)} ${(groundY - 12 * k).toFixed(1)}" stroke="#B3261E" stroke-width="3"/>`;
          b += `<path d="M${(96 * k).toFixed(1)} ${(groundY - 17 * k).toFixed(1)} L${(106 * k).toFixed(1)} ${(groundY - 12 * k).toFixed(1)} L${(96 * k).toFixed(1)} ${(groundY - 7 * k).toFixed(1)} Z" fill="#B3261E"/>`;
          b += `<path d="M${(W - 40 * k).toFixed(1)} ${(groundY - 12 * k).toFixed(1)} L${(W - 96 * k).toFixed(1)} ${(groundY - 12 * k).toFixed(1)}" stroke="#B3261E" stroke-width="3"/>`;
          b += `<path d="M${(W - 96 * k).toFixed(1)} ${(groundY - 17 * k).toFixed(1)} L${(W - 106 * k).toFixed(1)} ${(groundY - 12 * k).toFixed(1)} L${(W - 96 * k).toFixed(1)} ${(groundY - 7 * k).toFixed(1)} Z" fill="#B3261E"/>`;
          // the key: one brass push key and a smaller wooden again key, both fully inside the stage
          const keyY = H - 54;
          b += `<g class="lf-tap" data-key="push" role="button" tabindex="0" aria-label="push"><rect x="${(W / 2 - 66).toFixed(1)}" y="${keyY}" width="132" height="34" rx="10" fill="#B45309" stroke="#7C2D12" stroke-width="1.6"/><text x="${(W / 2).toFixed(1)}" y="${keyY + 22}" font-size="13" font-weight="800" fill="#FFF8E8" text-anchor="middle">${esc(t(T('push the plates', 'परतें धकेलो')))}</text></g>`;
          b += `<g class="lf-tap" data-key="again" role="button" tabindex="0" aria-label="again"><rect x="${(W / 2 - 46).toFixed(1)}" y="${keyY + 40}" width="92" height="24" rx="8" fill="#F3EADB" stroke="#B08A4F"/><text x="${(W / 2).toFixed(1)}" y="${keyY + 56}" font-size="11" font-weight="800" fill="#7A5A2A" text-anchor="middle">${esc(t(T('start again', 'फिर से शुरू')))}</text></g>`;
          // the reading band above the ground
          b += `<rect x="10" y="10" width="${(W - 20).toFixed(1)}" height="46" rx="10" fill="#FFFDF7" stroke="#E3DAC8"/>`;
          b += `<text x="${(W / 2).toFixed(1)}" y="28" font-size="12" font-weight="800" fill="#3B3325" text-anchor="middle">${esc(t(plate.name))}</text>`;
          b += `<text x="${(W / 2).toFixed(1)}" y="45" font-size="11" font-weight="700" fill="#6B6252" text-anchor="middle">${esc(t(T(`${push} of 3 pushes · the ridge has risen`, `3 में से ${push} धक्के · पहाड़ उठ चुका है`)))}</text>`;
        } else {
          // river mode: the ground from a height profile, and the river along it
          const prof = (x) => {
            const u = x / W;
            return groundY - (Math.pow(1 - u, 1.9) * 0.62 + 0.04) * (H * 0.34);
          };
          let d = `M0 ${H}`;
          for (let x = 0; x <= W; x += 4) d += `L${x} ${prof(x).toFixed(1)}`;
          d += `L${W} ${H} Z`;
          b += `<path d="${d}" fill="url(#lfgrass)" stroke="#4E7A38" stroke-width="1.4"/>`;
          // the sea at the right edge
          b += `<path d="M${(W - 54 * k).toFixed(1)} ${prof(W - 54 * k).toFixed(1)} L${W} ${prof(W).toFixed(1)} L${W} ${H} L${(W - 54 * k).toFixed(1)} ${H} Z" fill="url(#lfwater)"/>`;
          // the river runs on the surface it is drawn on
          let r = '';
          for (let x = W * 0.04; x <= W * 0.9; x += 4) r += (r ? 'L' : 'M') + x.toFixed(1) + ' ' + (prof(x) - 3 * k).toFixed(1);
          b += `<path d="${r}" fill="none" stroke="#2E7BB5" stroke-width="${(6 * k).toFixed(1)}" stroke-linecap="round"/>`;
          b += `<path d="${r}" fill="none" stroke="#8FD0E8" stroke-width="${(2.6 * k).toFixed(1)}" stroke-linecap="round"/>`;
          const stages = [
            { id: 'source', name: T('source', 'उद्गम'), x: W * 0.08 },
            { id: 'plain', name: T('plain', 'मैदान'), x: W * 0.52 },
            { id: 'delta', name: T('delta', 'डेल्टा'), x: W * 0.86 },
          ];
          stages.forEach((s) => {
            const y = prof(s.x) - 3 * k, on = picked === s.id;
            b += `<g class="lf-tap" data-key="stage:${s.id}" role="button" tabindex="0" aria-label="${esc(t(s.name))}">`;
            b += `<circle cx="${s.x.toFixed(1)}" cy="${y.toFixed(1)}" r="${on ? 11 : 8}" fill="#FFFFFF" stroke="#2E7BB5" stroke-width="2"/>`;
            b += `<circle cx="${s.x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="#2E7BB5"/>`;
            b += `<text x="${s.x.toFixed(1)}" y="${(y - 18).toFixed(1)}" font-size="11" font-weight="800" fill="#1C1B1A" text-anchor="middle">${esc(t(s.name))}</text></g>`;
          });
          b += `<rect x="10" y="10" width="${(W - 20).toFixed(1)}" height="44" rx="10" fill="#FFFDF7" stroke="#E3DAC8"/>`;
          const line = picked ? t(stages.find((s) => s.id === picked).name) : t(T('tap the source, the plain or the delta', 'उद्गम, मैदान या डेल्टा दबाओ'));
          b += `<text x="${(W / 2).toFixed(1)}" y="30" font-size="12" font-weight="800" fill="#3B3325" text-anchor="middle">${esc(t(T('a river from the mountains to the sea', 'पहाड़ से समुद्र तक एक नदी')))}</text>`;
          b += `<text x="${(W / 2).toFixed(1)}" y="47" font-size="11" font-weight="700" fill="#1E3A8A" text-anchor="middle">${esc(line)}</text>`;
          b += `<text x="${(W / 2).toFixed(1)}" y="${(H - 10).toFixed(1)}" font-size="10" font-weight="700" fill="#4E7A38" text-anchor="middle">${esc(t(T('high ground on the left, sea on the right', 'बाएँ ऊँची ज़मीन, दाएँ समुद्र')))}</text>`;
        }
        svg.innerHTML = b;
      }

      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const key = g.getAttribute('data-key');
        if (key === 'push') {
          if (push < 3) { push++; api.record(T('Push ', 'धक्का ') + push); api.emit('pushed:' + push); }
        } else if (key === 'again') { push = 0; }
        else if (key.startsWith('stage:')) { picked = key.slice(6); api.record(T('Looked at: ', 'देखा: ') + picked); api.emit('read:' + picked); }
        draw();
      }
      svg.addEventListener('click', tap);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } });
      const ro = new ResizeObserver(() => draw());
      ro.observe(wrap);
      draw();
      return { destroy() { dead = true; ro.disconnect(); svg.removeEventListener('click', tap); }, state() { return { push, picked }; } };
    },
  });
})();
