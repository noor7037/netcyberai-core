// NetCyberAI Labs: two fields and six crops. One field is dark and wet from the monsoon rain; the other is dry and pale
// from a winter without rain. Rice, maize and cotton are sown with the monsoon; wheat, mustard and gram are sown in the
// winter. Tap a crop bundle, then tap the field it belongs to.
// Config: { crops: [ids] }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;
  const FIELD = { kharif: 'kharif', rabi: 'rabi' };
  const C = {
    rice: { field: 'kharif', name: { en: 'rice', hi: 'धान' }, at: [56, 96] },
    maize: { field: 'kharif', name: { en: 'maize', hi: 'मक्का' }, at: [150, 88] },
    cotton: { field: 'kharif', name: { en: 'cotton', hi: 'कपास' }, at: [244, 96] },
    wheat: { field: 'rabi', name: { en: 'wheat', hi: 'गेहूँ' }, at: [56, 176] },
    mustard: { field: 'rabi', name: { en: 'mustard', hi: 'सरसों' }, at: [150, 168] },
    gram: { field: 'rabi', name: { en: 'gram', hi: 'चना' }, at: [244, 176] },
  };
  const ALL = Object.keys(C);

  NCA_T.register({
    id: 'ch09harvest',
    meta: {
      colour: '#B45309', tier: 'mid',
      name: { en: 'Two fields, six crops', hi: 'दो खेत, छह फ़सलें' },
      about: { en: 'Sort six crops into the monsoon field and the winter field, the way farmers in India sow them.',
               hi: 'छह फ़सलों को बरसात वाले खेत और सर्दी वाले खेत में छाँटो, जैसे भारत के किसान बोते हैं।' },
      subjects: 'evs 4-6 (seasons, crops), social science 6 (farming)',
      config: '{ crops: [ids] }',
      targets: ['crop:*', 'field:kharif', 'field:rabi', 'reset'],
      events: ['lifted:*', 'sown:kharif', 'sown:rabi', 'wrong:*', 'all-sown', 'reset'],
      notes: 'The two fields are drawn as two different grounds - a rain-dark field with puddles and a dry pale field with furrows - so the choice is made from the ground, not from a label. Which crop goes where is held in the template.',
    },
    css: `
.hv-hit { cursor: pointer; }
.hv-hit:focus-visible .hv-ring { stroke: #02CFF9; stroke-width: 3.4; }
@keyframes hvSway { 0%,100% { transform: rotate(-2deg) } 50% { transform: rotate(2deg) } }
.hv-sway { animation: hvSway 3s ease-in-out infinite; transform-origin: 0 20px; }
@media (prefers-reduced-motion: reduce) { .hv-sway { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.crops !== undefined) {
        if (!Array.isArray(c.crops) || c.crops.length < 4 || c.crops.length > 6) e.push('crops must list 4 to 6 crops');
        else { const seen = {}; c.crops.forEach((k) => { if (!C[k]) e.push('unknown crop "' + k + '"'); if (seen[k]) e.push('"' + k + '" is listed twice'); seen[k] = 1; }); }
      }
      return e;
    },

    keys(config) {
      const list = (config && Array.isArray(config.crops) && config.crops.length) ? config.crops : ALL;
      return { targets: list.map((k) => 'crop:' + k).concat(['field:kharif', 'field:rabi', 'reset']),
        events: list.map((k) => 'lifted:' + k).concat(list.map((k) => 'wrong:' + k), ['sown:kharif', 'sown:rabi', 'all-sown', 'reset']) };
    },

    demo: { crops: ALL },

    mount(root, config, api) {
      const list = (config && Array.isArray(config.crops) && config.crops.length) ? config.crops.slice() : ALL.slice();
      let picked = null;
      const sown = { kharif: [], rabi: [] };

      function cropArt(id, live) {
        let s = '<g class="' + (live ? 'hv-sway' : '') + '">';
        if (id === 'rice') {
          for (let i = 0; i < 5; i++) s += '<path d="M' + (-12 + i * 6) + ' 18 q-4 -18 2 -30" fill="none" stroke="#7FA05A" stroke-width="2"/>';
          for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) s += '<ellipse cx="' + (-12 + i * 6) + '" cy="' + (-10 - k * 5) + '" rx="2.4" ry="1.6" fill="#E8D48A"/>';
        } else if (id === 'maize') {
          s += '<path d="M0 18 V-14" stroke="#7FA05A" stroke-width="3"/>';
          s += '<path d="M0 -10 q-10 -6 -8 -18 q10 2 8 18 z" fill="#E8C860" stroke="#B99B4E" stroke-width="1.2"/>';
          s += '<path d="M0 -2 q10 -6 8 -18 q-10 2 -8 18 z" fill="#E8C860" stroke="#B99B4E" stroke-width="1.2"/>';
          s += '<path d="M-2 8 q-14 -4 -16 -14 q12 0 16 14 z" fill="#7FA05A"/>';
        } else if (id === 'cotton') {
          s += '<path d="M0 18 V-4" stroke="#8A6B3A" stroke-width="2.4"/>';
          s += '<circle cx="-6" cy="-8" r="8" fill="#FFFDF6" stroke="#D8CBB0" stroke-width="1.2"/>';
          s += '<circle cx="6" cy="-6" r="7" fill="#FFFDF6" stroke="#D8CBB0" stroke-width="1.2"/>';
          s += '<path d="M-14 0 q6 -6 10 0 M4 2 q6 -6 10 0" fill="none" stroke="#8A6B3A" stroke-width="1.4"/>';
        } else if (id === 'wheat') {
          s += '<path d="M0 18 V-16" stroke="#C9A34A" stroke-width="2.4"/>';
          for (let i = 0; i < 5; i++) { s += '<ellipse cx="-4" cy="' + (-14 + i * 6) + '" rx="4" ry="2.6" fill="#E8C860" stroke="#B99B4E" stroke-width="1"/>'; s += '<ellipse cx="4" cy="' + (-11 + i * 6) + '" rx="4" ry="2.6" fill="#E8C860" stroke="#B99B4E" stroke-width="1"/>'; }
        } else if (id === 'mustard') {
          s += '<path d="M0 18 V-6" stroke="#7FA05A" stroke-width="2.4"/>';
          for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; s += '<circle cx="' + (Math.cos(a) * 7).toFixed(1) + '" cy="' + (-10 + Math.sin(a) * 7).toFixed(1) + '" r="3.4" fill="#FFD23F" stroke="#C99A00" stroke-width="0.9"/>'; }
        } else {
          s += '<path d="M0 18 V2" stroke="#7FA05A" stroke-width="2.4"/>';
          s += '<path d="M-12 0 q12 -13 24 0 q-12 13 -24 0 z" fill="#D9C79A" stroke="#A08A5E" stroke-width="1.2"/>';
          s += '<path d="M-6 0 q6 -6 12 0" fill="none" stroke="#A08A5E" stroke-width="1"/>';
          s += '<path d="M-2 2 q-10 -2 -12 -9" fill="none" stroke="#7FA05A" stroke-width="1.6"/>';
        }
        return s + '</g>';
      }
      function scene() {
        let s = '<rect width="' + W + '" height="' + H + '" fill="#FBF6EA"/>';
        s += '<text x="14" y="24" font-size="11" font-weight="800" fill="#7A4E1E">' + esc(api.t({ en: 'sow the crop in its field', hi: 'फ़सल को उसके खेत में बोओ' })) + '</text>';
        list.forEach((id) => {
          if (sown.kharif.indexOf(id) >= 0 || sown.rabi.indexOf(id) >= 0) return;
          const p = C[id].at, on = picked === id;
          s += '<g class="hv-hit" data-key="crop:' + id + '" role="button" tabindex="0" aria-label="' + esc(api.t(C[id].name)) + '">';
          s += '<rect class="hv-ring" x="' + (p[0] - 26) + '" y="' + (p[1] - 26) + '" width="52" height="52" rx="6" fill="transparent"/>';
          s += '<g transform="translate(' + p[0] + ',' + p[1] + ')">' + cropArt(id, on) + '</g>';
          s += '<text x="' + p[0] + '" y="' + (p[1] + 36) + '" text-anchor="middle" font-size="9" font-weight="700" fill="#3B2410">' + esc(api.t(C[id].name)) + '</text>';
          if (on) s += '<rect x="' + (p[0] - 26) + '" y="' + (p[1] - 26) + '" width="52" height="52" rx="6" fill="none" stroke="#B45309" stroke-width="2.2"/>';
          s += '</g>';
        });
        // the two fields
        s += '<g class="hv-hit" data-key="field:kharif" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'the monsoon field', hi: 'बरसात वाला खेत' })) + '">';
        s += '<rect class="hv-ring" x="16" y="226" width="164" height="104" rx="8" fill="transparent"/>';
        s += '<path d="M20 250 h156 l10 76 h-176 z" fill="#4A5A3A" stroke="#2F3B25" stroke-width="2"/>';
        for (let i = 0; i < 4; i++) s += '<path d="M32 ' + (268 + i * 14) + ' h130" stroke="#6B7F52" stroke-width="3"/>';
        for (let i = 0; i < 3; i++) s += '<ellipse cx="' + (58 + i * 44) + '" cy="' + (296 + (i % 2) * 10) + '" rx="14" ry="4" fill="#7FA8C4" opacity=".8"/>';
        s += '<text x="98" y="344" text-anchor="middle" font-size="9.5" font-weight="800" fill="#2F3B25">' + esc(api.t({ en: 'sown with the monsoon', hi: 'बरसात में बोया' })) + '</text>';
        sown.kharif.forEach((id, i) => { s += '<g transform="translate(' + (44 + i * 34) + ',270) scale(.7)">' + cropArt(id, false) + '</g>'; });
        s += '</g>';
        s += '<g class="hv-hit" data-key="field:rabi" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'the winter field', hi: 'सर्दी वाला खेत' })) + '">';
        s += '<rect class="hv-ring" x="190" y="226" width="164" height="104" rx="8" fill="transparent"/>';
        s += '<path d="M194 250 h156 l10 76 h-176 z" fill="#D9CBA4" stroke="#A08A5E" stroke-width="2"/>';
        for (let i = 0; i < 4; i++) s += '<path d="M206 ' + (268 + i * 14) + ' h130" stroke="#BFAE84" stroke-width="3"/>';
        s += '<text x="272" y="344" text-anchor="middle" font-size="9.5" font-weight="800" fill="#5A4A2E">' + esc(api.t({ en: 'sown in the winter', hi: 'सर्दी में बोया' })) + '</text>';
        sown.rabi.forEach((id, i) => { s += '<g transform="translate(' + (218 + i * 34) + ',270) scale(.7)">' + cropArt(id, false) + '</g>'; });
        s += '</g>';
        s += '<g class="hv-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="hv-ring" x="288" y="4" width="70" height="22" rx="5" fill="#DCA968" stroke="#6E3F16" stroke-width="1.8"/>';
        s += '<text x="323" y="19" text-anchor="middle" font-size="10" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        s += '<text x="185" y="376" text-anchor="middle" font-size="9.5" font-weight="700" fill="#7A4E1E">' +
          esc(api.t(picked ? { en: 'now tap the field it belongs in', hi: 'अब वह खेत दबाओ जिसमें यह आती है' } : { en: 'tap a crop bundle first', hi: 'पहले फ़सल का गट्ठर दबाओ' })) + '</text>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'Six crop plants on a shelf above two fields: a dark field with puddles and a dry pale field with furrows',
            hi: 'अलमारी पर छह फ़सलें, नीचे दो खेत: पानी भरा गहरा खेत और सूखा हल्का खेत' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { picked = null; sown.kharif = []; sown.rabi = []; draw(); api.emit('reset'); return; }
        if (k.indexOf('crop:') === 0) {
          const id = k.slice(5);
          if (!api.allowed(k)) { api.nudge(k); return; }
          picked = id; draw();
          api.emit('lifted:' + id);
          api.record(api.t({ en: 'Lifted the ' + C[id].name.en + '.', hi: C[id].name.hi + ' उठाया।' }));
          return;
        }
        if (k === 'field:kharif' || k === 'field:rabi') {
          const f = k.slice(6);
          if (!picked) { api.nudge(api.t({ en: 'Tap a crop bundle first.', hi: 'पहले फ़सल का गट्ठर दबाओ।' })); return; }
          const id = picked;
          if (C[id].field !== f) {
            api.emit('wrong:' + id);
            api.nudge(api.t({ en: 'Look at the ground: this crop wants the other field.', hi: 'ज़मीन देखो: यह फ़सल दूसरे खेत की है।' }));
            return;
          }
          sown[f].push(id); picked = null; draw();
          api.emit('sown:' + f);
          api.record(api.t({ en: 'The ' + C[id].name.en + ' is sown in the ' + (f === 'kharif' ? 'monsoon' : 'winter') + ' field.', hi: C[id].name.hi + ' ' + (f === 'kharif' ? 'बरसात' : 'सर्दी') + ' वाले खेत में बोई जाती है।' }));
          if (sown.kharif.length + sown.rabi.length === list.length) { api.emit('all-sown'); api.celebrate(); }
        }
      });
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const tg = e.target.closest('[data-key]');
        if (!tg) return;
        e.preventDefault();
        tg.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
      return { destroy() {} };
    },
  });
})();
