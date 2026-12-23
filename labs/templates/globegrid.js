// Template: Globe grid. A wireframe globe with the Equator, the Prime Meridian, the two tropics and the polar circles
// drawn on it, and real places pinned where their own latitude and longitude put them. Tap a place and a plate reads
// back its coordinates; the parallel and the meridian it sits on light up. In directions mode the same places stand
// round a compass rose at their true bearing from one place, so the arrow and the words carry the same angle.
// Config: { mode: 'latlong' | 'directions', from?: place id, places: [{ id, name:{en,hi}, lat, lon }] }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });
  const D2R = Math.PI / 180;
  const LON0 = 0; // the Prime Meridian runs down the middle of the globe

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['mode', 'from', 'places'].includes(k)) e.push('unknown key: ' + k); });
    const mode = c.mode == null ? 'latlong' : c.mode;
    if (!['latlong', 'directions'].includes(mode)) e.push("mode: 'latlong' or 'directions'");
    const places = c.places;
    if (!Array.isArray(places) || places.length < 3 || places.length > 8) { e.push('places: 3 to 8 places'); return { errors: e, m: null }; }
    const ids = new Set();
    places.forEach((p, i) => {
      if (!p || typeof p !== 'object') { e.push(`place ${i + 1}: must be an object`); return; }
      Object.keys(p).forEach((k) => { if (!['id', 'name', 'lat', 'lon'].includes(k)) e.push(`place ${i + 1}: unknown key ${k}`); });
      if (!/^[a-z][a-z0-9-]{1,20}$/.test(String(p.id || ''))) e.push(`place ${i + 1}: id must be lowercase letters, digits or -`);
      else if (ids.has(p.id)) e.push(`place ${i + 1}: duplicate id ${p.id}`);
      else ids.add(p.id);
      if (!p.name || typeof p.name !== 'object' || !p.name.en || !p.name.hi) e.push(`place ${i + 1}: name needs en and hi`);
      if (typeof p.lat !== 'number' || p.lat < -90 || p.lat > 90) e.push(`place ${i + 1}: lat must be a number from -90 to 90`);
      if (typeof p.lon !== 'number' || p.lon < -180 || p.lon > 180) e.push(`place ${i + 1}: lon must be a number from -180 to 180`);
      if (mode === 'latlong' && typeof p.lon === 'number' && Math.abs(((p.lon - LON0 + 540) % 360) - 180) > 85) e.push(`place ${i + 1} (${p.id}): longitude ${p.lon} is round the back of this globe; keep it within 85 degrees of 0`);
    });
    if (mode === 'directions') {
      if (!c.from || !ids.has(c.from)) e.push('from: the id of the place the directions are measured from');
      if (places.length < 4) e.push('directions mode needs the place you stand at and at least three others');
    }
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { mode, from: c.from, places } };
  }

  function bearing(a, b) {
    const p1 = a.lat * D2R, p2 = b.lat * D2R, dl = (b.lon - a.lon) * D2R;
    const y = Math.sin(dl) * Math.cos(p2);
    const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    return (Math.atan2(y, x) / D2R + 360) % 360;
  }
  function distance(a, b) {
    const p1 = a.lat * D2R, p2 = b.lat * D2R;
    const h = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(((b.lon - a.lon) * D2R) / 2) ** 2;
    return Math.round(2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h))));
  }
  // Orthographic projection on a globe turned to face (0, 0).
  function project(lat, lon, R) {
    const p = lat * D2R, dl = (lon - LON0) * D2R;
    return { x: R * Math.cos(p) * Math.sin(dl), y: -R * Math.sin(p), ok: Math.cos(p) * Math.cos(dl) > -0.02 };
  }
  function coord(lat, lon) {
    const la = Math.abs(lat), lo = Math.abs(lon);
    const f = (v) => (Math.round(v * 10) / 10).toString().replace('.', '.');
    const ns = lat >= 0 ? T('N', 'उ.') : T('S', 'द.');
    const ew = lon >= 0 ? T('E', 'पू.') : T('W', 'प.');
    return { la: f(la), lo: f(lo), ns, ew };
  }
  const dirName = (b) => {
    const n = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(b / 45) % 8];
    const hi = { N: 'उत्तर', NE: 'उत्तर-पूर्व', E: 'पूर्व', SE: 'दक्षिण-पूर्व', S: 'दक्षिण', SW: 'दक्षिण-पश्चिम', W: 'पश्चिम', NW: 'उत्तर-पश्चिम' };
    return T(n, hi[n]);
  };

  const CSS = `.gg{display:block;width:100%;height:100%;min-height:0}
.gg-svg{display:block;width:100%;height:auto;touch-action:manipulation}
.gg-svg text{font-family:var(--font-body,system-ui)}
.gg-tap{cursor:pointer}
.gg-tap:focus-visible{outline:3px solid #FF7A1A;outline-offset:2px;border-radius:8px}`;

  NCA_T.register({
    meta: {
      colour: '#0F766E',
      tier: 'mid',
      name: { en: 'Globe grid', hi: 'ग्लोब का जाल' },
      about: { en: 'A globe with its lines of latitude and longitude, and real places pinned where those lines cross. Tap a place and read its coordinates, or stand at one place and see which way the others lie.', hi: 'अक्षांश और देशांतर की रेखाओं वाला ग्लोब, और असली जगहें उन रेखाओं के कटान पर टँगी हुई। किसी जगह को दबाओ और उसके निर्देशांक पढ़ो, या एक जगह पर खड़े होकर देखो बाक़ी जगहें किस तरफ़ हैं।' },
      subjects: 'social science 6-8 (globe, latitude, longitude, directions)',
      config: "{ mode: 'latlong', places: [{ id: 'delhi', name: { en: 'Delhi', hi: 'दिल्ली' }, lat: 28.6, lon: 77.2 }] }",
      targets: ['place:*'],
      events: ['located', 'chosen'],
      notes: 'Each pin is placed by the orthographic projection of its own latitude and longitude, and the plate prints the same numbers, so the pin and the coordinates cannot disagree. The bearing in directions mode is the great-circle bearing between the two places.',
    },
    id: 'globegrid',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys() { return { targets: ['place:*'], events: ['located', 'chosen'] }; },
    demo: { mode: 'latlong', places: [
      { id: 'greenwich', name: { en: 'Greenwich', hi: 'ग्रीनविच' }, lat: 51.5, lon: 0 },
      { id: 'delhi', name: { en: 'Delhi', hi: 'दिल्ली' }, lat: 28.6, lon: 77.2 },
      { id: 'quito', name: { en: 'Quito', hi: 'क्विटो' }, lat: -0.2, lon: -78.5 },
      { id: 'capetown', name: { en: 'Cape Town', hi: 'केप टाउन' }, lat: -34, lon: 18.4 } ] },

    mount(root, config, api) {
      const t = (x) => api.t(x);
      const m = analyse(config).m;
      let picked = null, dead = false;
      root.innerHTML = '<div class="gg"><svg class="gg-svg" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet" role="group"></svg></div>';
      const wrap = root.querySelector('.gg');
      const svg = root.querySelector('svg');

      function draw() {
        if (dead || !m) return;
        // a fixed-aspect design window: the drawing keeps its own proportions at every stage size
        const W = 370, H = 421;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('width', '100%');
        const cx = W / 2, cy = H * 0.42, R = Math.min(W * 0.40, H * 0.36);
        let b = '';
        b += `<defs><radialGradient id="ggsea" cx=".38" cy=".32" r=".85"><stop offset="0" stop-color="#CFE9F5"/><stop offset=".62" stop-color="#8CC3DC"/><stop offset="1" stop-color="#4E93B5"/></radialGradient>
          <linearGradient id="ggbrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7DFA0"/><stop offset="1" stop-color="#B8814A"/></linearGradient></defs>`;
        b += `<rect width="${W}" height="${H}" fill="#FBF9F4"/>`;
        b += `<circle cx="${cx}" cy="${cy}" r="${R + 6}" fill="none" stroke="#D9CDB6" stroke-width="2"/>`;
        b += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#ggsea)" stroke="#3F7E9E" stroke-width="1.6"/>`;

        const ring = (lat, colour, width, dash) => {
          let d = '';
          for (let lon = -90; lon <= 90; lon += 3) {
            const p = project(lat, lon, R);
            d += (d ? 'L' : 'M') + (cx + p.x).toFixed(1) + ' ' + (cy + p.y).toFixed(1);
          }
          return d ? `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" ${dash ? `stroke-dasharray="${dash}"` : ''}/>` : '';
        };
        const meridian = (lon, colour, width, dash) => {
          let d = '';
          for (let lat = -88; lat <= 88; lat += 2) {
            const p = project(lat, lon, R);
            d += (d ? 'L' : 'M') + (cx + p.x).toFixed(1) + ' ' + (cy + p.y).toFixed(1);
          }
          return `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`;
        };
        for (let lon = -60; lon <= 60; lon += 30) if (lon !== 0) b += meridian(lon, 'rgba(255,255,255,.55)', 1, '3 4');
        for (let lat = -60; lat <= 60; lat += 30) if (lat !== 0) b += ring(lat, 'rgba(255,255,255,.55)', 1, '3 4');
        b += ring(23.5, '#E8A33D', 1.4, '6 4') + ring(-23.5, '#E8A33D', 1.4, '6 4');
        b += ring(66.5, '#9CC7DA', 1.2, '2 4') + ring(-66.5, '#9CC7DA', 1.2, '2 4');
        b += ring(0, '#B3261E', 2.2, '') + meridian(0, '#7C2D12', 2.2, '');

        if (m.mode === 'latlong') b += `<text x="${cx}" y="${(cy - 4).toFixed(1)}" font-size="11" font-weight="800" fill="#7C2D12" text-anchor="middle" opacity=".8">0°</text>`;

        if (m.mode === 'latlong') {
          // pins first, then their labels, each label moved off any label already placed
          const boxes = [];
          const lab = [];
          m.places.forEach((p) => {
            const q = project(p.lat, p.lon, R);
            if (!q.ok) return;
            const x = cx + q.x, y = cy + q.y;
            const nm = String(t(p.name)), tw = nm.length * 6.4 + 4, th = 13;
            let anchor = x > cx ? 'end' : 'start';
            let dx = x > cx ? -8 : 8;
            if (anchor === 'start' && x + dx + tw > W - 4) { anchor = 'end'; dx = -8; }
            if (anchor === 'end' && x + dx - tw < 4) { anchor = 'start'; dx = 8; }
            let ly = y + 4;
            for (let tries = 0; tries < 8; tries++) {
              const x1 = anchor === 'start' ? x + dx : x + dx - tw, x2 = x1 + tw;
              const hit = boxes.some((o) => !(x2 + 2 < o.x1 || x1 - 2 > o.x2 || ly + 3 < o.y1 || ly - th > o.y2));
              if (!hit) { boxes.push({ x1, x2, y1: ly - th, y2: ly + 3 }); break; }
              ly += tries % 2 === 0 ? -14 : 28;
            }
            lab.push({ p, x, y, nm, anchor, dx, ly });
          });
          lab.forEach(({ p, x, y, nm, anchor, dx, ly }) => {
            const on = picked === p.id;
            b += `<g class="gg-tap" data-key="place:${p.id}" role="button" tabindex="0" aria-label="${esc(t(p.name))}">`;
            b += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${on ? 9 : 7}" fill="#FFFFFF" stroke="#7C2D12" stroke-width="1.6"/>`;
            b += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${on ? 4.5 : 3}" fill="#B3261E"/>`;
            if (Math.abs(ly - (y + 4)) > 4) b += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + dx * 0.6).toFixed(1)}" y2="${(ly - 4).toFixed(1)}" stroke="#7C2D12" stroke-width=".8" stroke-dasharray="2 2"/>`;
            b += `<text x="${(x + dx).toFixed(1)}" y="${ly.toFixed(1)}" font-size="12" font-weight="800" fill="#1C1B1A" text-anchor="${anchor}" stroke="#FFFFFF" stroke-width="2.6" paint-order="stroke">${esc(nm)}</text>`;
            b += `<text x="${(x + dx).toFixed(1)}" y="${ly.toFixed(1)}" font-size="12" font-weight="800" fill="#1C1B1A" text-anchor="${anchor}">${esc(nm)}</text></g>`;
          });
          // the reading plate
          const py = cy + R + 8, ph = H - py - 4;
          b += `<rect x="22" y="${py}" width="${W - 44}" height="${ph}" rx="10" fill="#EFF6FF" stroke="#BFDBFE"/>`;
          if (picked) {
            const p = m.places.find((x) => x.id === picked);
            const c = coord(p.lat, p.lon);
            b += `<text x="${W / 2}" y="${py + 20}" font-size="12" font-weight="800" fill="#1E3A8A" text-anchor="middle">${esc(t(p.name))}: ${c.la}° ${esc(t(c.ns))}, ${c.lo}° ${esc(t(c.ew))}</text>`;
            b += `<text x="${W / 2}" y="${py + 38}" font-size="11" font-weight="600" fill="#1E3A8A" text-anchor="middle">${esc(t(p.lat >= 0 ? T('north of the Equator', 'भूमध्य रेखा से उत्तर') : T('south of the Equator', 'भूमध्य रेखा से दक्षिण')))}</text>`;
            if (ph > 56) b += `<text x="${W / 2}" y="${py + 54}" font-size="11" font-weight="600" fill="#1E3A8A" text-anchor="middle">${esc(t(p.lon >= 0 ? T('east of the Prime Meridian', 'प्रधान याम्योत्तर से पूर्व') : T('west of the Prime Meridian', 'प्रधान याम्योत्तर से पश्चिम')))}</text>`;
          } else {
            b += `<text x="${W / 2}" y="${py + 24}" font-size="11" font-weight="700" fill="#1E3A8A" text-anchor="middle">${esc(t(T('tap a pin to read its latitude and longitude', 'किसी पिन को दबाओ और उसका अक्षांश-देशांतर पढ़ो')))}</text>`;
          }
        } else {
          // directions: a compass rose with the place you stand at in the middle
          const from = m.places.find((p) => p.id === m.from);
          const others = m.places.filter((p) => p.id !== m.from);
          const rr = R * 0.84, pr = rr * 0.78;
          const boxes2 = [];
          b += `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="none" stroke="#B08A4F" stroke-width="1.4" stroke-dasharray="5 5"/>`;
          ['N', 'E', 'S', 'W'].forEach((d, i) => {
            // a letter is left out when a place already stands in that direction, so the two never sit on each other
            const near = others.some((p) => { const b = bearing(from, p); return Math.abs(((b - i * 90 + 540) % 360) - 180) < 20; });
            if (near) return;
            const a = (i * 90 - 90) * D2R;
            const x1 = cx + Math.cos(a) * rr, y1 = cy + Math.sin(a) * rr;
            const x2 = cx + Math.cos(a) * (rr + 10), y2 = cy + Math.sin(a) * (rr + 10);
            b += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#7C2D12" stroke-width="2"/>`;
            b += `<text x="${(cx + Math.cos(a) * (rr + 24)).toFixed(1)}" y="${(cy + Math.sin(a) * (rr + 24) + 4).toFixed(1)}" font-size="11" font-weight="800" fill="#7C2D12" text-anchor="middle">${esc(t(dirName(i * 90)))}</text>`;
          });
          b += `<circle cx="${cx}" cy="${cy}" r="7" fill="#B3261E" stroke="#FFFFFF" stroke-width="2"/>`;
          b += `<text x="${cx}" y="${cy + 22}" font-size="12" font-weight="800" fill="#1C1B1A" text-anchor="middle">${esc(t(from.name))}</text>`;
          others.forEach((p) => {
            const a = (bearing(from, p) - 90) * D2R;
            const x = cx + Math.cos(a) * pr, y = cy + Math.sin(a) * pr;
            const on = picked === p.id;
            b += `<g class="gg-tap" data-key="place:${p.id}" role="button" tabindex="0" aria-label="${esc(t(p.name))}">`;
            b += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${on ? '#B3261E' : '#8FA6B2'}" stroke-width="${on ? 2.4 : 1.4}" stroke-dasharray="${on ? '' : '4 4'}"/>`;
            b += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${on ? 8 : 6}" fill="#FFFFFF" stroke="#7C2D12" stroke-width="1.6"/>`;
            b += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" fill="#B3261E"/>`;
            const nm = String(t(p.name)), tw = nm.length * 6.2 + 4, th = 13;
            const a2 = Math.atan2(y - cy, x - cx);
            let rad = pr + 15;
            let tx = 0, ty = 0;
            for (let tries = 0; tries < 5; tries++) {
              tx = Math.max(34, Math.min(W - 34, cx + Math.cos(a2) * rad));
              ty = Math.max(14, Math.min(cy + R + 2, cy + Math.sin(a2) * rad + 4));
              const x1 = tx - tw / 2, x2 = tx + tw / 2;
              const hit = boxes2.some((o) => !(x2 + 2 < o.x1 || x1 - 2 > o.x2 || ty + 3 < o.y1 || ty - th > o.y2));
              if (!hit) { boxes2.push({ x1, x2, y1: ty - th, y2: ty + 3 }); break; }
              rad += 13;
            }
            const anchor = 'middle';
            b += `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" font-size="12" font-weight="800" fill="#1C1B1A" text-anchor="${anchor}">${esc(nm)}</text></g>`;
          });
          const py = cy + R + 8, ph = H - py - 4;
          b += `<rect x="22" y="${py}" width="${W - 44}" height="${ph}" rx="10" fill="#EFF6FF" stroke="#BFDBFE"/>`;
          if (picked) {
            const p = m.places.find((x) => x.id === picked);
            const d = dirName(bearing(from, p)), km = distance(from, p);
            b += `<text x="${W / 2}" y="${py + 22}" font-size="12" font-weight="800" fill="#1E3A8A" text-anchor="middle">${esc(t(p.name))} ${esc(t(T('lies to the', 'इस तरफ़ है:')))} ${esc(t(d))}</text>`;
            b += `<text x="${W / 2}" y="${py + 40}" font-size="11" font-weight="600" fill="#1E3A8A" text-anchor="middle">${esc(t(T('from', 'से'))) } ${esc(t(from.name))} · ${km} km</text>`;
          } else {
            b += `<text x="${W / 2}" y="${py + 24}" font-size="11" font-weight="700" fill="#1E3A8A" text-anchor="middle">${esc(t(T('tap a place to see which way it lies', 'किसी जगह को दबाओ और देखो वह किस तरफ़ है')))}</text>`;
          }
        }
        svg.innerHTML = b;
      }

      function tap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        picked = g.getAttribute('data-key').slice(6);
        api.record(T('Looked at: ', 'देखा: ') + picked);
        api.emit(m.mode === 'latlong' ? 'located' : 'chosen');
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
