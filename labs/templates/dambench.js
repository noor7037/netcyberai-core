// NetCyberAI Labs: a dam you can work, drawn as one tall scene. The river comes down from the hills on the left, the
// wall holds it back in a reservoir, and the sluice gate lets it out in a controlled stream that turns a water wheel
// below. Open the gate and the reservoir falls while the wheel spins; shut it and the reservoir fills again. Every
// control is a drawn object: the handwheel and the five gate notches are in the scene, not under it.
// Config: { gate: 0-100, inflow: 1-3 }
(function () {
  const { esc } = window.NCA_LIB;
  const SKY = '#0369A1', SAFFRON = '#E8702A', PLUM = '#6D28D9', GREY = '#6B6560';
  const W = 370, H = 385;
  const BASIN_TOP = 108, BASIN_BOT = 300;      // the reservoir floor
  const WALL_X = 208, WALL_W = 30;            // the dam wall

  NCA_T.register({
    id: 'dambench',
    meta: {
      colour: "#475569",
      tier: "mid",
      name: { en: "Dam bench", hi: "बाँध का नमूना" },
      about: { en: "Set the gate on the dam and watch the reservoir fall while the water wheel below turns faster.", hi: "बाँध का गेट सेट करो और देखो जलाशय गिरता है और नीचे का पहिया तेज़ घूमता है।" },
      subjects: "evs 5 (dams, rivers), science 6-7 (energy)",
      config: "{ gate: 0-100, inflow: 1-3 }",
      targets: ["gate", "slider:gate", "reset"],
      events: ["gate-open", "gate-shut", "released", "stored", "reset"],
      notes: "The reservoir rises by the inflow and falls by the gate, so the level is a balance and not a slider position. The wheel only turns while water is being released.",
    },
    css: `
.db-hit { cursor: pointer; }
.db-hit:focus-visible .db-plate { stroke: #02CFF9; stroke-width: 4; }
.db-water { transition: y .35s linear, height .35s linear; }
.db-plate2 { transition: y .3s ease, height .3s ease; }
.db-wheel { transform-box: fill-box; transform-origin: center; animation: db-spin 2s linear infinite; }
@keyframes db-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .db-water, .db-plate2 { transition: none; } .db-wheel { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.gate != null && (!Number.isInteger(c.gate) || c.gate < 0 || c.gate > 100)) e.push('gate must be a whole number from 0 to 100');
      if (c.inflow != null && ![1, 2, 3].includes(c.inflow)) e.push('inflow must be 1, 2 or 3');
      return e;
    },

    keys() {
      return { targets: ['gate', 'slider:gate', 'reset'], events: ['gate-open', 'gate-shut', 'released', 'stored', 'reset'] };
    },

    demo: { gate: 30, inflow: 2 },

    mount(root, config, api) {
      const c = config || {};
      let gate = Number.isInteger(c.gate) ? c.gate : 30;
      const inflow = [1, 2, 3].includes(c.inflow) ? c.inflow : 2;
      let res = 0.55, tick = 0, released = false, stored = false;

      const gateY = () => 294 - Math.round(gate * 0.44);   // the sluice plate lifts as the gate opens
      const waterTop = () => BASIN_BOT - Math.round((BASIN_BOT - BASIN_TOP) * res);

      function scene() {
        const wt = waterTop();
        const WX = WALL_X, WW = WALL_W;
        let s = '<defs>';
        s += '<linearGradient id="dbSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E8F4FD"/><stop offset="1" stop-color="#FFFDF9"/></linearGradient>';
        s += '<linearGradient id="dbWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FB6DD"/><stop offset="1" stop-color="#2F6E9B"/></linearGradient>';
        s += '<linearGradient id="dbBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6DFA4"/><stop offset=".45" stop-color="#DFBE6E"/><stop offset="1" stop-color="#B98F3F"/></linearGradient>';
        s += '<linearGradient id="dbWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCA968"/><stop offset="1" stop-color="#B0743A"/></linearGradient>';
        s += '</defs>';
        s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#dbSky)"/>';
        s += '<path d="M0 96 L58 34 L118 96 L166 50 L206 96 Z" fill="#D8CDB4"/>';
        s += '<path d="M238 96 L286 40 L330 96 L370 62 L370 96 Z" fill="#CFC3A8"/>';
        s += '<path d="M0 96 L370 96 L370 112 L0 112 Z" fill="#EDE5D2"/>';
        s += '<path d="M0 112 L' + (WX - 8) + ' 112 L' + (WX - 8) + ' 316 L0 316 Z" fill="#E2D6BC"/>';
        s += '<path d="M0 316 L' + (WX - 8) + ' 316 L' + (WX - 8) + ' 326 L0 326 Z" fill="#CBBFA6"/>';
        s += '<rect id="db-water" class="db-water" x="0" y="' + wt + '" width="' + (WX - 8) + '" height="' + (BASIN_BOT + 16 - wt) + '" fill="url(#dbWater)"/>';
        s += '<path d="M0 ' + wt + ' Q' + ((WX - 8) / 2) + ' ' + (wt - 6) + ' ' + (WX - 8) + ' ' + wt + '" fill="none" stroke="#CFE8FA" stroke-width="2.6" opacity=".9"/>';
        [[16, 310], [46, 314], [78, 308], [140, 312], [172, 306]].forEach((r) => {
          s += '<ellipse cx="' + r[0] + '" cy="' + r[1] + '" rx="10" ry="6" fill="#B9AC90" stroke="#9C8F74" stroke-width="1.2"/>';
        });
        for (let i = 0; i <= 4; i++) {
          const ty = BASIN_BOT + 8 - ((BASIN_BOT + 8 - BASIN_TOP) * i) / 4;
          s += '<path d="M' + (WX - 26) + ' ' + ty + ' h14" stroke="#8a8578" stroke-width="1.5" opacity=".75"/>';
        }
        s += '<text id="db-level" x="' + (WX - 32) + '" y="' + (wt - 8) + '" text-anchor="end" font-size="12" font-weight="800" fill="' + SKY + '">' + Math.round(res * 100) + '%</text>';
        s += '<path d="M' + WX + ' 96 L' + (WX + WW) + ' 96 L' + (WX + WW + 6) + ' 322 L' + WX + ' 322 Z" fill="#9AA5B1" stroke="#5c6672" stroke-width="2"/>';
        s += '<path d="M' + (WX + 8) + ' 104 L' + (WX + 8) + ' 318" stroke="#B9C0C8" stroke-width="2" opacity=".8"/>';
        s += '<rect x="' + (WX - 10) + '" y="86" width="' + (WW + 30) + '" height="12" rx="3" fill="#B9C0C8" stroke="#5c6672" stroke-width="1.8"/>';
        s += '<rect x="' + (WX + 3) + '" y="250" width="' + (WW - 6) + '" height="44" rx="2" fill="#0b3a5c"/>';
        s += '<rect id="db-plate" class="db-plate2" x="' + (WX + 3) + '" y="' + gateY() + '" width="' + (WW - 6) + '" height="44" rx="2" fill="' + (gate > 5 ? '#7FB6DD' : SAFFRON) + '" stroke="#5c6672" stroke-width="1.6"/>';
        s += '<text x="' + (WX + WW / 2) + '" y="242" text-anchor="middle" font-size="9.5" font-weight="800" fill="#F1F5F9">' + esc(api.t({ en: 'gate', hi: 'गेट' })) + '</text>';
        s += '<path d="M238 150 L370 118 L370 385 L238 385 Z" fill="#E7DCC6"/>';
        s += '<path d="M244 268 Q306 250 370 244 L370 385 L244 385 Z" fill="#9CC8EA" stroke="' + SKY + '" stroke-width="2"/>';
        for (let i = 0; i < 3; i++) s += '<path d="M' + (258 + i * 36) + ' ' + (330 + i * 14) + ' q12 -7 24 0 q12 7 24 0" fill="none" stroke="#FFFFFF" stroke-width="2.2" opacity=".85"/>';
        [[262, 158], [300, 148], [338, 140]].forEach((tr) => {
          s += '<path d="M' + tr[0] + ' ' + tr[1] + ' l-11 22 h22 z" fill="#5d8a4a" stroke="#3f6633" stroke-width="1.4"/>';
          s += '<path d="M' + tr[0] + ' ' + (tr[1] + 18) + ' l-9 18 h18 z" fill="#6d9c57" stroke="#3f6633" stroke-width="1.4"/>';
          s += '<rect x="' + (tr[0] - 2) + '" y="' + (tr[1] + 36) + '" width="4" height="7" fill="#7A4A1E"/>';
        });
        s += '<path d="M' + (WX + WW) + ' 288 q26 12 44 22 L' + (WX + WW + 48) + ' 330 q-30 -6 -48 -18 Z" fill="#BBD8F0"/>';
        s += '<g id="db-flow" opacity="' + (gate > 5 ? '1' : '0.15') + '"><path d="M' + (WX + WW + 4) + ' 292 q24 12 40 22" stroke="' + SKY + '" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="10 8"/></g>';
        const wx = 300, wy = 316;
        s += '<g class="db-wheel" id="db-wheel" style="animation-duration:' + (gate > 5 ? Math.max(0.7, 6 - gate / 20).toFixed(2) : '0') + 's">';
        s += '<circle cx="' + wx + '" cy="' + wy + '" r="34" fill="none" stroke="#6B4A22" stroke-width="5"/>';
        for (let i = 0; i < 8; i++) {
          const a = (Math.PI / 4) * i;
          s += '<path d="M' + wx + ' ' + wy + ' L' + (wx + 31 * Math.cos(a)).toFixed(1) + ' ' + (wy + 31 * Math.sin(a)).toFixed(1) + '" stroke="#8A5A2A" stroke-width="3.4"/>';
        }
        s += '<circle cx="' + wx + '" cy="' + wy + '" r="6" fill="#6B4A22"/></g>';
        s += '<text x="150" y="52" text-anchor="middle" font-size="11" font-weight="700" fill="#4a463d">' + esc(api.t({ en: 'the gate: tap a notch', hi: 'गेट: एक खाँचा छुओ' })) + '</text>';
        for (let i = 0; i < 5; i++) {
          const gx = 104 + i * 22;
          const onNow = Math.round(gate / 25) === i;
          s += '<g class="db-hit" data-key="slider:gate" data-val="' + (i * 25) + '" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'gate ' + (i * 25) + ' open', hi: 'गेट ' + (i * 25) + ' खुला' })) + '">';
          s += '<rect class="db-plate" x="' + gx + '" y="58" width="18" height="26" rx="3" fill="url(#dbBrass)" stroke="' + (onNow ? '#5A4110' : '#8A6B2A') + '" stroke-width="' + (onNow ? 2.6 : 1.8) + '"/>';
          s += '<path d="M' + (gx + 2) + ' 60.5 H' + (gx + 16) + '" stroke="#FFF6D8" stroke-width="1.2" opacity=".85"/>';
          s += '<text x="' + (gx + 9) + '" y="76" text-anchor="middle" font-size="9.5" font-weight="800" fill="#3E2C10">' + (i * 25) + '</text>';
          s += '</g>';
        }
        s += '<g class="db-hit" data-key="gate" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'open or shut the gate', hi: 'गेट खोलो या बंद करो' })) + '">';
        s += '<circle cx="' + (WX + WW / 2) + '" cy="180" r="17" fill="url(#dbBrass)" stroke="#8A6B2A" stroke-width="2.4"/>';
        s += '<path d="M' + (WX + WW / 2 - 13) + ' 166 a17 17 0 0 1 26 0" fill="none" stroke="#FFF6D8" stroke-width="1.6" opacity=".85"/>';
        s += '<path d="M' + (WX + WW / 2 - 11) + ' 180 h22 M' + (WX + WW / 2) + ' 169 v22" stroke="' + (gate > 5 ? '#5A4110' : '#8A4B12') + '" stroke-width="3.2"/>';
        s += '<text x="' + (WX + WW / 2) + '" y="208" text-anchor="middle" font-size="10.5" font-weight="800" fill="#2F2A22">' + esc(api.t(gate > 5 ? { en: 'open', hi: 'खुला' } : { en: 'shut', hi: 'बंद' })) + '</text>';
        s += '</g>';
        s += '<g class="db-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="db-plate" x="296" y="10" width="64" height="26" rx="4" fill="url(#dbWood)" stroke="#7A4A1E" stroke-width="2"/>';
        s += '<path d="M298 15 h60 M298 21 h60 M298 27 h60" stroke="#8A5A2A" stroke-width="1" opacity=".45"/>';
        s += '<text x="328" y="28" text-anchor="middle" font-size="11.5" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text>';
        s += '</g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A dam holding a reservoir, with a gate, a water wheel and a river below', hi: 'जलाशय रोके बाँध, गेट, पानी का पहिया और नीचे बहती नदी' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div class="db-wrap" style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      function update() {
        const wtr = root.querySelector('#db-water'), pl = root.querySelector('#db-plate'), wh = root.querySelector('#db-wheel'),
          lv = root.querySelector('#db-level'), fl = root.querySelector('#db-flow');
        const wt = waterTop();
        if (wtr) { wtr.setAttribute('y', wt); wtr.setAttribute('height', BASIN_BOT - wt); }
        if (lv) { lv.setAttribute('y', wt - 8); lv.textContent = Math.round(res * 100) + '%'; }
        if (pl) { pl.setAttribute('y', gateY()); pl.setAttribute('fill', gate > 5 ? '#7FB6DD' : SAFFRON); }
        if (wh) wh.style.animationDuration = gate > 5 ? Math.max(0.7, 6 - gate / 20).toFixed(2) + 's' : '0s';
        if (fl) fl.setAttribute('opacity', gate > 5 ? '1' : '0.15');
      }
      function step() {
        res = Math.max(0, Math.min(1, res + inflow * 0.012 - (gate / 100) * 0.028));
        update();
        if (gate > 5 && !released) { released = true; api.emit('released'); }
        if (gate <= 5) released = false;
        if (res >= 0.995 && gate <= 5 && !stored) { stored = true; api.emit('stored'); }
        if (res < 0.99) stored = false;
      }
      draw();
      tick = setInterval(step, 420);
      function setGate(v) {
        const was = gate;
        gate = Math.max(0, Math.min(100, v));
        draw();
        if (gate > 5 && was <= 5) { api.emit('gate-open'); api.record(api.t({ en: 'Gate open: water runs through and turns the wheel.', hi: 'गेट खुला: पानी बहता है और पहिया घूमता है।' })); }
        if (gate <= 5 && was > 5) { api.emit('gate-shut'); api.record(api.t({ en: 'Gate shut: the water stays behind the wall and the reservoir fills.', hi: 'गेट बंद: पानी दीवार के पीछे रुकता है और जलाशय भरता है।' })); }
        if (gate > 5) api.emit('released');
      }
      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { gate = Number.isInteger(c.gate) ? c.gate : 30; res = 0.55; draw(); api.emit('reset'); return; }
        if (k === 'slider:gate') {
          if (!api.allowed('slider:gate')) { api.nudge('slider:gate'); return; }
          setGate(Number(g.dataset.val)); return;
        }
        if (k === 'gate') {
          if (!api.allowed('gate')) { api.nudge('gate'); return; }
          setGate(gate > 5 ? 0 : 50); return;
        }
      });
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const t = e.target.closest('[data-key]');
        if (!t) return;
        e.preventDefault();
        t.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
      return { destroy() { clearInterval(tick); } };
    },
  });
})();
