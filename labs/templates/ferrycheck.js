// NetCyberAI Labs: the ferry crossing. Four children are already in the boat and two are waiting on the ghat. Three
// things must be done before it casts off: everyone in the boat wears a life jacket, the two extra children wait for the
// next boat, and the storm flag comes down. Tap the three checks, then cast off: the boat crosses only when all three
// are done, and otherwise it comes back with the rule it broke.
// Config: { checks: [three names] }
(function () {
  const { esc } = window.NCA_LIB;
  const W = 370, H = 385;

  NCA_T.register({
    id: 'ferrycheck',
    meta: {
      colour: '#B45309',
      tier: 'mid',
      name: { en: 'Before the ferry casts off', hi: 'नाव खुलने से पहले' },
      about: { en: 'A ferry is about to cross the river with four children aboard and two still waiting. Do the three safety checks, then cast off. Cast off too early and the boat turns back with the rule that was broken.',
               hi: 'नाव नदी पार करने वाली है: चार बच्चे उसमें हैं और दो किनारे पर। तीन सुरक्षा जाँच करो, फिर नाव खोलो। जल्दी खोलोगे तो नाव लौट आएगी और बताएगी कौन-सा नियम टूटा।' },
      subjects: 'evs 4-6 (safety, travel), science 4-6 (floating, load)',
      config: '{ checks: [three names] }',
      targets: ['jackets', 'wait', 'flag', 'cast', 'reset'],
      events: ['jackets-on', 'two-wait', 'flag-down', 'cast-off', 'crossed', 'turned-back', 'reset'],
      notes: 'Each check changes the drawing itself (jackets appear on the children, the two waiting children step back under the next boat sign, the red storm flag comes down to green), so the state of the boat is readable without reading the buttons. Casting off is decided before the boat moves: the boat only starts across when all three checks are done.',
    },
    css: `
.fc-hit { cursor: pointer; }
.fc-hit:focus-visible .fc-ring { stroke: #02CFF9; stroke-width: 3.2; }
.fc-boat { transition: transform 2.6s ease-in-out; }
@media (prefers-reduced-motion: reduce) { .fc-boat { transition: none; } }
@keyframes fcRock { 0%,100% { transform: rotate(0) } 25% { transform: rotate(-4deg) } 75% { transform: rotate(4deg) } }
.fc-rock { animation: fcRock .8s ease-in-out 2; transform-origin: 50% 100%; }
`,

    validate(config) {
      const e = [];
      const c = config || {};
      if (c.checks !== undefined) {
        if (!Array.isArray(c.checks) || c.checks.length !== 3) e.push('checks must list exactly the three checks to make');
        else {
          const seen = {};
          ['jackets', 'wait', 'flag'].forEach((k) => {
            if (c.checks.indexOf(k) < 0) e.push('the check "' + k + '" is missing, so the boat could never be cleared');
          });
          c.checks.forEach((k) => {
            if (['jackets', 'wait', 'flag'].indexOf(k) < 0) e.push('unknown check "' + k + '": use jackets, wait, flag');
            if (seen[k]) e.push('"' + k + '" is listed twice');
            seen[k] = 1;
          });
        }
      }
      return e;
    },

    keys() {
      return { targets: ['jackets', 'wait', 'flag', 'cast', 'reset'], events: ['jackets-on', 'two-wait', 'flag-down', 'cast-off', 'crossed', 'turned-back', 'reset'] };
    },

    demo: { checks: ['jackets', 'wait', 'flag'] },

    mount(root, config, api) {
      let jackets = false, wait = false, flag = false;
      let state = 'moored'; // moored | crossing | turned | landed
      let broken = '';
      const ok = () => jackets && wait && flag;

      function child(x, y, jacket, col) {
        let s = '<g transform="translate(' + x + ',' + y + ')">';
        s += '<circle cx="0" cy="0" r="4.4" fill="' + col + '"/>';
        s += '<path d="M0 4 v9 M0 13 l-4 5 M0 13 l4 5" stroke="' + col + '" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
        if (jacket) {
          s += '<path d="M-5 5 h10 v7 h-10 z" fill="#F97316" stroke="#9A3412" stroke-width="1.2"/>';
          s += '<path d="M-1.6 5 v7 M1.6 5 v7" stroke="#9A3412" stroke-width=".9"/>';
        }
        s += '</g>';
        return s;
      }

      function scene() {
        const dx = state === 'crossing' || state === 'landed' ? 140 : 0;
        let s = '<defs><linearGradient id="fcSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EAF6FB"/><stop offset="1" stop-color="#D7EDF5"/></linearGradient></defs>';
        s += '<rect width="' + W + '" height="' + H + '" fill="url(#fcSky)"/>';
        // the river first, so both banks sit on it
        s += '<rect x="0" y="128" width="' + W + '" height="172" fill="#8FC4DA"/>';
        s += '<path d="M0 176 q22 -6 44 0 q22 6 44 0 q22 -6 44 0 q22 6 44 0 q22 -6 44 0 q22 6 44 0 q22 -6 44 0 q22 6 44 0" fill="none" stroke="#6FB2CC" stroke-width="2"/>';
        s += '<path d="M0 214 q22 -6 44 0 q22 6 44 0 q22 -6 44 0 q22 6 44 0 q22 -6 44 0 q22 6 44 0 q22 -6 44 0 q22 6 44 0" fill="none" stroke="#7FBED6" stroke-width="2"/>';
        s += '<path d="M0 258 q22 -6 44 0 q22 6 44 0 q22 -6 44 0 q22 6 44 0 q22 -6 44 0 q22 6 44 0 q22 -6 44 0 q22 6 44 0" fill="none" stroke="#6FB2CC" stroke-width="2"/>';
        // the ghat on the left: a stone platform with steps down to the water
        s += '<path d="M0 300 L0 150 L46 150 L46 172 L58 172 L58 194 L70 194 L70 300 Z" fill="#C9A97A" stroke="#8A6B3A" stroke-width="2"/>';
        s += '<path d="M0 150 L46 150 M46 172 L58 172 M58 194 L70 194" stroke="#8A6B3A" stroke-width="1.6"/>';
        s += '<text x="24" y="292" text-anchor="middle" font-size="8.5" font-weight="800" fill="#5B3A1E">' + esc(api.t({ en: 'ghat', hi: 'घाट' })) + '</text>';
        // the far bank at the right edge, on the water
        s += '<rect x="330" y="104" width="40" height="196" fill="#9BC47A" stroke="#6F8A5A" stroke-width="1.6"/>';
        s += '<path d="M350 128 v-18" stroke="#7A5A36" stroke-width="4"/><ellipse cx="350" cy="102" rx="16" ry="10" fill="#4E8C5A" stroke="#2F6B3C" stroke-width="1.4"/>';
        s += '<text x="350" y="150" text-anchor="middle" font-size="8.5" font-weight="700" fill="#3F5F2E">' + esc(api.t({ en: 'far bank', hi: 'पार का किनारा' })) + '</text>';
        // the flag mast on the ghat
        s += '<path d="M62 148 v-62" stroke="#6B4E2E" stroke-width="4"/>';
        if (flag) {
          s += '<path d="M62 96 l22 7 l-22 7 z" fill="#15803D" stroke="#0B5A2A" stroke-width="1.3"/>';
          s += '<text x="88" y="106" font-size="8" font-weight="800" fill="#0B5A2A">' + esc(api.t({ en: 'clear', hi: 'साफ़' })) + '</text>';
        } else {
          s += '<path d="M62 88 l24 8 l-24 8 z" fill="#DC2626" stroke="#7F1D1D" stroke-width="1.3"/>';
          s += '<text x="88" y="98" font-size="8" font-weight="800" fill="#7F1D1D">' + esc(api.t({ en: 'storm', hi: 'आँधी' })) + '</text>';
        }
        // the two children waiting on the platform, who step back when the check is made
        const w1 = wait ? 12 : 22;
        s += '<g opacity="' + (wait ? '.5' : '1') + '">' + child(w1, 132, false, '#7C3AED') + child(w1 + 17, 138, false, '#7C3AED') + '</g>';
        if (wait) {
          s += '<text x="4" y="168" font-size="8" font-weight="800" fill="#5B21B6">' + esc(api.t({ en: 'next boat', hi: 'अगली नाव' })) + '</text>';
        }
        // the boat and the four children in it, riding at the water line
        s += '<g class="fc-boat" style="transform:translateX(' + dx + 'px)"><g class="' + (state === 'turned' ? 'fc-rock' : '') + '">';
        s += '<path d="M84 150 L212 150 L200 182 L96 182 Z" fill="#B45309" stroke="#7C3A06" stroke-width="2"/>';
        s += '<path d="M84 150 L212 150" stroke="#7C3A06" stroke-width="2.6"/>';
        s += '<path d="M98 182 h96" stroke="#7C3A06" stroke-width="1.6"/>';
        [104, 132, 160, 188].forEach((x) => { s += '<path d="M' + x + ' 154 v-6" stroke="#7C3A06" stroke-width="2"/>'; });
        [104, 132, 160, 188].forEach((x, i) => { s += child(x, 132, jackets, ['#0F766E', '#B91C1C', '#1D4ED8', '#7C3AED'][i]); });
        s += '</g></g>';
        // the three checks, along the top
        const CH = [
          { k: 'jackets', on: jackets, t: api.t({ en: 'life jackets', hi: 'लाइफ जैकेट' }) },
          { k: 'wait', on: wait, t: api.t({ en: 'two wait', hi: 'दो रुकें' }) },
          { k: 'flag', on: flag, t: api.t({ en: 'storm flag down', hi: 'आँधी का झंडा नीचे' }) },
        ];
        CH.forEach((c, i) => {
          const x = 6 + i * 120;
          s += '<g class="fc-hit" data-key="' + c.k + '" role="button" tabindex="0" aria-label="' + esc(c.t) + '">';
          s += '<rect class="fc-ring" x="' + x + '" y="26" width="114" height="30" rx="6" fill="' + (c.on ? '#DCFCE7' : '#FFFFFF') + '" stroke="' + (c.on ? '#15803D' : '#9CC7BF') + '" stroke-width="' + (c.on ? 2.4 : 1.6) + '"/>';
          s += '<text x="' + (x + 10) + '" y="45" font-size="9.6" font-weight="800" fill="' + (c.on ? '#14532D' : '#3F5F5A') + '">' + (c.on ? '✓ ' : '') + esc(c.t) + '</text></g>';
        });
        // the card, with the cast off button inside it
        s += '<rect x="10" y="308" width="350" height="66" rx="8" fill="#FFFFFF" stroke="#9CC7BF" stroke-width="1.6"/>';
        let l1 = api.t({ en: 'Do the three checks, then cast off.', hi: 'तीनों जाँच करो, फिर नाव खोलो।' });
        let l2 = api.t({ en: 'A jacket for every child, no extra load, no storm flag.', hi: 'हर बच्चे को जैकेट, न ज़्यादा बोझ, न आँधी का झंडा।' });
        if (state === 'crossing' || state === 'landed') { l1 = api.t({ en: 'The ferry is crossing.', hi: 'नाव पार जा रही है।' }); l2 = api.t({ en: 'Four children, four jackets, and the two extra waited.', hi: 'चार बच्चे, चार जैकेट, और दो ने इंतज़ार किया।' }); }
        if (state === 'turned') {
          const WHY = {
            jackets: { en: 'A child had no life jacket, so the boat turned back.', hi: 'एक बच्चे के पास जैकेट नहीं थी, इसलिए नाव लौट आई।' },
            wait: { en: 'The boat was overloaded, so it turned back.', hi: 'नाव में ज़्यादा लोग थे, इसलिए वह लौट आई।' },
            flag: { en: 'The storm flag was still up, so the boat turned back.', hi: 'आँधी का झंडा अभी ऊपर था, इसलिए नाव लौट आई।' },
          }[broken] || { en: 'The boat turned back.', hi: 'नाव लौट आई।' };
          l1 = api.t(WHY);
          l2 = api.t({ en: 'Make the check that is still missing, then cast off again.', hi: 'जो जाँच बाकी है वह करो, फिर नाव फिर खोलो।' });
        }
        s += '<text x="22" y="330" font-size="10" font-weight="700" fill="#0B4F49">' + esc(l1) + '</text>';
        s += '<text x="22" y="346" font-size="9.2" fill="#2F5C56">' + esc(l2) + '</text>';
        const castT = api.t({ en: 'cast off', hi: 'नाव खोलो' });
        s += '<g class="fc-hit" data-key="cast" role="button" tabindex="0" aria-label="' + esc(castT) + '">';
        s += '<rect class="fc-ring" x="250" y="316" width="102" height="26" rx="6" fill="' + (ok() ? '#FDE68A' : '#F1F5F4') + '" stroke="' + (ok() ? '#B45309' : '#9CC7BF') + '" stroke-width="2"/>';
        s += '<text x="301" y="333" text-anchor="middle" font-size="10.5" font-weight="800" fill="#7C3A06">' + esc(castT) + ' →</text></g>';
        s += '<g data-key="reset" role="button" tabindex="0" aria-label="' + esc(api.t({ en: 'start again', hi: 'फिर से शुरू' })) + '">';
        s += '<rect x="250" y="348" width="102" height="18" rx="4" fill="#D7EDE8" stroke="#0F766E" stroke-width="1.4"/>';
        s += '<text x="301" y="361" text-anchor="middle" font-size="9" font-weight="800" fill="#0B4F49">↺ ' + esc(api.t({ en: 'again', hi: 'फिर से' })) + '</text></g>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="' +
          esc(api.t({ en: 'A ghat with steps on the left and a flag mast, a wooden ferry with four children aboard at the water line, two children waiting on the platform, and the far bank at the right',
            hi: 'बाएँ सीढ़ियों वाला घाट और झंडे का डंडा, पानी की सतह पर लकड़ी की नाव में चार बच्चे, चबूतरे पर दो बच्चे इंतज़ार में, और दाईं ओर पार का किनारा' })) + '">' + s + '</svg>';
      }
      function draw() { root.innerHTML = '<div style="width:100%;height:100%;min-height:0;display:flex">' + scene() + '</div>'; }
      draw();

      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const k = g.dataset.key;
        if (k === 'reset') { jackets = false; wait = false; flag = false; state = 'moored'; broken = ''; draw(); api.emit('reset'); return; }
        if (state === 'turned') { state = 'moored'; broken = ''; }
        if (k === 'jackets') { jackets = !jackets; draw(); if (jackets) { api.emit('jackets-on'); api.record(api.t({ en: 'Every child in the boat now wears a life jacket.', hi: 'नाव के हर बच्चे ने अब लाइफ जैकेट पहन ली है।' })); } return; }
        if (k === 'wait') { wait = !wait; draw(); if (wait) { api.emit('two-wait'); api.record(api.t({ en: 'Two children step back to wait for the next boat, so the boat is not overloaded.', hi: 'दो बच्चे अगली नाव के लिए पीछे हट जाते हैं, इसलिए नाव में ज़्यादा लोग नहीं हैं।' })); } return; }
        if (k === 'flag') { flag = !flag; draw(); if (flag) { api.emit('flag-down'); api.record(api.t({ en: 'The storm flag comes down: the river is safe to cross.', hi: 'आँधी का झंडा नीचे आ गया: नदी पार करना सुरक्षित है।' })); } return; }
        if (k !== 'cast' || state === 'crossing') return;
        if (!ok()) {
          const missing = !jackets ? 'jackets' : (!wait ? 'wait' : 'flag');
          broken = missing; state = 'turned'; draw();
          api.emit('turned-back');
          api.record(api.t({ en: 'Not yet: the boat goes out and comes back.', hi: 'अभी नहीं: नाव निकलती है और लौट आती है।' }));
          return;
        }
        state = 'crossing'; broken = ''; draw();
        api.emit('cast-off');
        api.record(api.t({ en: 'The ferry casts off with four children, each in a jacket.', hi: 'नाव चार बच्चों के साथ खुलती है, हर एक के पास जैकेट है।' }));
        setTimeout(() => { state = 'landed'; draw(); api.emit('crossed'); }, 2700);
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
