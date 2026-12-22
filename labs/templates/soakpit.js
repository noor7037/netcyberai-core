// NetCyberAI Labs: a cut-away of one yard, drawn as the ground really looks. Rain falls on the yard; with open soil it
// soaks down through the topsoil and the water table climbs, and the well on the left shows that table because its water
// sits at the same level. Lay paving over the yard and the same rain runs off the surface and the table stops climbing.
// Every control is a drawn plate in the scene.
// Config: { paved: boolean, start: 0-1 (where the water table starts) }
(function () {
  const { esc } = window.NCA_LIB;
  const SKY = '#0369A1';
  const W = 370, H = 385;
  const TOP = 96, BOTTOM = 385;
  const WELL_X = 34, WELL_W = 44;

  NCA_T.register({
    id: 'soakpit',
    meta: {
      colour: "#8A6A4A",
      tier: "mid",
      name: { en: "Yard and water table", hi: "आँगन और पानी की सतह" },
      about: { en: "Rain on an open yard soaks down and the water table climbs; pave the yard and the same rain runs off.", hi: "खुले आँगन पर बारिश सोखती है और पानी की सतह चढ़ती है; आँगन पक्का करो तो वही बारिश बह जाती है।" },
      subjects: "evs 4-5 (groundwater, recharge), science 7 (water)",
      config: "{ paved: boolean, start: 0-1 (where the water table starts) }",
      targets: ["rain", "toggle:pave", "reset"],
      events: ["rained", "soaked", "ran-off", "table-rose", "table-fell", "paved", "unpaved", "reset"],
      notes: "The well sits in the same cut-away as the water table, so its water level is the table itself and not a second number. Paving stops the table rising because the rain is sent away.",
    },
    css: `
.sp-hit { cursor: pointer; }
.sp-hit:focus-visible .sp-plate { stroke: #02CFF9; stroke-width: 4; }
.sp-table { transition: y .5s ease; }
.sp-rain { animation: sp-fall 1.2s linear infinite; }
@keyframes sp-fall { 0% { transform: translateY(-8px); opacity: 0; } 25% { opacity: 1; } 100% { transform: translateY(26px); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .sp-table { transition: none; } .sp-rain { animation: none; } }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.paved != null && typeof c.paved !== 'boolean') e.push('paved must be true or false');
      if (c.start != null && (typeof c.start !== 'number' || c.start < 0 || c.start > 1)) e.push('start must be a number from 0 to 1');
      return e;
    },

    keys() {
      return {
        targets: ['rain', 'toggle:pave', 'reset'],
        events: ['rained', 'soaked', 'ran-off', 'table-rose', 'table-fell', 'paved', 'unpaved', 'reset'],
      };
    },

    demo: { paved: false, start: 0.45 },

    mount(root, config, api) {
      const c = config || {};
      let paved = !!c.paved;
      let table = typeof c.start === 'number' ? c.start : 0.45;
      const tableY = () => BOTTOM - 30 - Math.round((BOTTOM - TOP - 90) * table);

      function scene() {
        const ty = tableY();
        let s = '<defs>';
        s += '<linearGradient id="spSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCEBF7"/><stop offset="1" stop-color="#FFFDF9"/></linearGradient>';
        s += '<linearGradient id="spSoil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B98F5F"/><stop offset=".35" stop-color="#9A7247"/><stop offset="1" stop-color="#7A5836"/></linearGradient>';
        s += '<linearGradient id="spBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6DFA4"/><stop offset=".45" stop-color="#DFBE6E"/><stop offset="1" stop-color="#B98F3F"/></linearGradient>';
        s += '<linearGradient id="spWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCA968"/><stop offset="1" stop-color="#B0743A"/></linearGradient>';
        s += '</defs>';
        s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#spSky)"/>';
        s += '<ellipse cx="150" cy="34" rx="34" ry="15" fill="#9FB3C8"/><ellipse cx="118" cy="40" rx="20" ry="11" fill="#B4C4D4"/><ellipse cx="182" cy="40" rx="22" ry="12" fill="#B4C4D4"/>';
        s += '<g class="sp-rain"><path d="M132 52 l-3 16 M150 52 l-3 16 M168 52 l-3 16" stroke="' + SKY + '" stroke-width="2.6" stroke-linecap="round"/></g>';
        s += '<rect x="0" y="' + TOP + '" width="' + W + '" height="' + (BOTTOM - TOP) + '" fill="url(#spSoil)"/>';
        s += '<rect x="0" y="' + TOP + '" width="' + W + '" height="18" fill="#6B4A22" opacity=".55"/>';
        for (let i = 0; i < 14; i++) s += '<ellipse cx="' + (14 + i * 26) + '" cy="' + (TOP + 10 + (i % 3) * 4) + '" rx="4" ry="2.4" fill="#8A6A3E" opacity=".7"/>';
        s += '<rect x="0" y="' + (TOP + 18) + '" width="' + W + '" height="' + (BOTTOM - TOP - 18) + '" fill="#9A7247" opacity=".5"/>';
        for (let i = 0; i < 10; i++) s += '<path d="M' + (10 + i * 36) + ' ' + (TOP + 40 + (i % 4) * 30) + ' h22" stroke="#7A5836" stroke-width="2" opacity=".45"/>';
        s += '<rect class="sp-table" x="0" y="' + ty + '" width="' + W + '" height="' + (BOTTOM - ty) + '" fill="#7FB6DD" opacity=".72"/>';
        s += '<path class="sp-table" d="M0 ' + ty + ' H' + W + '" stroke="#CFE8FA" stroke-width="2.4"/>';
        s += '<text x="' + (W - 8) + '" y="' + (ty - 8) + '" text-anchor="end" font-size="9.5" font-weight="800" fill="#0b3a5c">' + esc(api.t({ en: 'water table', hi: 'पानी की सतह' })) + '</text>';
        s += '<rect x="' + WELL_X + '" y="' + (TOP - 26) + '" width="' + WELL_W + '" height="' + (BOTTOM - TOP + 26) + '" fill="#8A8172" opacity=".35"/>';
        s += '<rect x="' + (WELL_X + 5) + '" y="' + (TOP - 26) + '" width="' + (WELL_W - 10) + '" height="' + (BOTTOM - TOP + 26) + '" fill="#3B3A36" opacity=".55"/>';
        s += '<rect x="' + (WELL_X + 5) + '" y="' + ty + '" width="' + (WELL_W - 10) + '" height="' + (BOTTOM - ty) + '" fill="#5FA8D3" opacity=".85"/>';
        s += '<path d="M' + (WELL_X - 6) + ' ' + (TOP - 26) + ' h' + (WELL_W + 12) + '" stroke="#8a6a4a" stroke-width="4"/>';
        s += '<path d="M' + (WELL_X + WELL_W / 2) + ' ' + (TOP - 26) + ' v14" stroke="#8a6a4a" stroke-width="2"/>';
        s += '<rect x="' + (WELL_X + WELL_W / 2 - 7) + '" y="' + (TOP - 12) + '" width="14" height="12" rx="2" fill="#B98F3F" stroke="#7A5A18" stroke-width="1.6"/>';
        s += '<text x="' + (WELL_X + WELL_W / 2) + '" y="' + (BOTTOM - 8) + '" text-anchor="middle" font-size="9.5" font-weight="800" fill="#FFFDF9">' + esc(api.t({ en: 'well', hi: 'कुआँ' })) + '</text>';
        s += '<rect x="90" y="' + (TOP - 12) + '" width="270" height="12" fill="' + (paved ? '#C9C6BE' : '#6B4A22') + '" stroke="' + (paved ? '#8A877E' : '#4A3316') + '" stroke-width="2"/>';
        if (paved) {
          for (let i = 0; i < 6; i++) s += '<path d="M' + (96 + i * 45) + ' ' + (TOP - 12) + ' v12" stroke="#8A877E" stroke-width="1.4"/>';
          s += '<path d="M300 ' + (TOP - 6) + ' q28 10 40 34" stroke="' + SKY + '" stroke-width="4" fill="none" stroke-dasharray="8 7"/>';
          s += '<text x="322" y="' + (TOP + 44) + '" text-anchor="middle" font-size="9.5" font-weight="800" fill="#0b3a5c">' + esc(api.t({ en: 'runs off', hi: 'बह जाता है' })) + '</text>';
        } else {
          for (let i = 0; i < 5; i++) s += '<path d="M' + (120 + i * 40) + ' ' + (TOP - 6) + ' q4 16 -2 34" stroke="' + SKY + '" stroke-width="3" fill="none" stroke-dasharray="7 6" opacity=".8"/>';
          s += '<text x="240" y="' + (TOP + 52) + '" text-anchor="middle" font-size="9.5" font-weight="800" fill="#0b3a5c">' + esc(api.t({ en: 'soaks down', hi: 'नीचे सोखता है' })) + '</text>';
        }
        s += '<g class="sp-hit" data-key="rain" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'let it rain', hi: 'बारिश कराओ' })) + '">';
        s += '<rect class="sp-plate" x="238" y="10" width="70" height="28" rx="5" fill="url(#spBrass)" stroke="#8A6B2A" stroke-width="2.2"/>';
        s += '<path d="M240 13 h66" stroke="#FFF6D8" stroke-width="1.4" opacity=".85"/>';
        s += '<path d="M252 20 q-4 8 0 12 M262 18 q-4 9 0 13 M272 20 q-4 8 0 12" stroke="#5A4110" stroke-width="2" fill="none" stroke-linecap="round"/>';
        s += '<text x="288" y="30" text-anchor="middle" font-size="9.5" font-weight="800" fill="#3E2C10">' + esc(api.t({ en: 'rain', hi: 'बारिश' })) + '</text>';
        s += '</g>';
        s += '<g class="sp-hit" data-key="toggle:pave" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'pave the yard or open it', hi: 'आँगन पक्का करो या खोलो' })) + '">';
        s += '<rect class="sp-plate" x="238" y="44" width="70" height="28" rx="5" fill="url(#spBrass)" stroke="' + (paved ? '#5A4110' : '#8A6B2A') + '" stroke-width="' + (paved ? 2.8 : 2) + '"/>';
        s += '<path d="M240 47 h66" stroke="#FFF6D8" stroke-width="1.4" opacity=".85"/>';
        s += '<path d="M250 52 h16 v12 h-16 z M270 52 h16 v12 h-16 z" fill="none" stroke="#5A4110" stroke-width="1.8"/>';
        s += '<text x="288" y="64" text-anchor="middle" font-size="9" font-weight="800" fill="#3E2C10">' + esc(api.t(paved ? { en: 'paved', hi: 'पक्का' } : { en: 'open', hi: 'खुली' })) + '</text>';
        s += '</g>';
        s += '<g class="sp-hit" data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect class="sp-plate" x="312" y="78" width="52" height="26" rx="4" fill="url(#spWood)" stroke="#6E3F16" stroke-width="2"/>';
        s += '<text x="338" y="96" text-anchor="middle" font-size="10.5" font-weight="800" fill="#3B2410">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text>';
        s += '</g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A cut-away of a yard with a well, soil layers, a water table and rain', hi: 'आँगन का कटा हुआ दृश्य, कुआँ, मिट्टी की परतें, पानी की सतह और बारिश' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div class="sp-wrap" style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();
      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { paved = !!c.paved; table = typeof c.start === 'number' ? c.start : 0.45; api.emit('reset'); draw(); return; }
        if (k === 'rain') {
          if (!api.allowed('rain')) { api.nudge('rain'); return; }
          api.emit('rained');
          if (paved) {
            api.emit('ran-off');
            api.record(api.t({ en: 'The paving sends the rain away, so the water table does not rise.', hi: 'पक्की सतह बारिश को बहा देती है, इसलिए पानी की सतह नहीं चढ़ती।' }));
          } else {
            const before = table;
            table = Math.min(1, table + 0.12);
            api.emit('soaked');
            if (table > before) api.emit('table-rose');
            api.record(api.t({ en: 'The rain soaks through the soil and the water table rises.', hi: 'बारिश मिट्टी में सोखती है और पानी की सतह चढ़ती है।' }));
          }
          draw(); return;
        }
        if (k === 'toggle:pave') {
          if (!api.allowed('toggle:pave')) { api.nudge('toggle:pave'); return; }
          paved = !paved;
          api.emit(paved ? 'paved' : 'unpaved');
          if (paved && table > 0.2) { table = Math.max(0, table - 0.05); api.emit('table-fell'); }
          api.record(api.t(paved ? { en: 'The yard is paved now, so rain runs off instead of soaking in.', hi: 'अब आँगन पक्का है, इसलिए बारिश सोखने की जगह बह जाती है।' }
            : { en: 'The yard is open soil again, so rain can soak in.', hi: 'आँगन फिर खुली मिट्टी है, इसलिए बारिश सोख सकती है।' }));
          draw(); return;
        }
      });
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const t = e.target.closest('[data-key]');
        if (!t) return;
        e.preventDefault();
        t.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
      return { destroy() {} };
    },
  });
})();
