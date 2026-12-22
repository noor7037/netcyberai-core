// NetCyberAI Labs: the shared bar. A real chocolate bar in its paper sleeve sits on a wooden table beside two plates;
// the child cuts the bar into equal pieces and gives them to Ravi and Meena, so a fraction is met as pieces of one whole.
// Config: { pieces: 6, cutInto: [2,3,4,6] }
(function () {
  const { esc, reducedMotion } = window.NCA_LIB;
  NCA_T.register({
    meta: {"colour": "#8B5CF6", "tier": "easy", "name": {"en": "Shared bar", "hi": "बाँटी जाने वाली चॉकलेट"}, "about": {"en": "Cut a real chocolate bar into equal pieces and give them to two children, so a fraction is met as pieces of one whole.", "hi": "असली चॉकलेट को बराबर हिस्सों में काटो और दो बच्चों को दो, ताकि भिन्न एक पूरे के हिस्सों के रूप में समझ आए।"}, "subjects": "maths 3–5 (fractions, equal sharing)", "config": "{ pieces: 2–12, cutInto?: [2–12] }", "targets": ["cut:<n>", "left", "right", "reset"], "events": ["cut:<n>", "gave:left", "gave:right", "shared", "reset"], "notes": "Every cut is into equal pieces and every piece comes off the same bar, which is the point about the same whole."},
    id: 'share',
    css: `
.sh-wrap { display: flex; flex-direction: column; gap: 8px; height: 100%; min-height: 0; }
.sh-stage { width: 100%; flex: 1 1 0; height: 0; min-height: 0; display: block; border-radius: 18px; background: linear-gradient(180deg,#FFFDF9 0%,#F4EEE3 62%,#E9DFCE 100%); box-shadow: inset 0 1px 0 #fff, 0 2px 12px rgba(6,18,51,.08); }
.sh-row { display: flex; gap: 6px; flex-wrap: nowrap; min-width: 0; }
.sh-btn { flex: 1 1 0; min-width: 0; min-height: 42px; padding: 0 6px; border-radius: 12px; border: 0; font: 800 13px/1.1 var(--font-display, system-ui); color: #3B2412; background: linear-gradient(160deg,#F5D7A8,#E8B96F); box-shadow: 0 3px 0 #b98a45; cursor: pointer; }
.sh-btn.sh-give { background: linear-gradient(160deg,#8B5CF6,#6D28D9); color: #fff; box-shadow: 0 3px 0 #4c1d95; }
.sh-say { margin: 0; min-height: 0; font: 700 13px/1.35 var(--font-body, system-ui); color: var(--ink-2,#4A4642); }
.sh-cell { cursor: pointer; }
`,
    validate(c) {
      const e = [], k = c || {};
      if (!Number.isInteger(k.pieces) || k.pieces < 2 || k.pieces > 12) e.push('pieces must be a whole number from 2 to 12');
      if (k.cutInto != null && (!Array.isArray(k.cutInto) || !k.cutInto.length || k.cutInto.some((n) => !Number.isInteger(n) || n < 2 || n > 12))) e.push('cutInto must be a list of whole numbers from 2 to 12');
      return e;
    },
    keys(c) {
      const k = c || {};
      const cuts = Array.isArray(k.cutInto) && k.cutInto.length ? k.cutInto : [2, 3, 4, 6];
      return { targets: [...cuts.map((n) => 'cut:' + n), 'left', 'right', 'reset'],
               events: [...cuts.map((n) => 'cut:' + n), 'gave:left', 'gave:right', 'shared', 'reset'] };
    },
    demo: { pieces: 6, cutInto: [2, 3, 4, 6] },
    mount(root, config, api) {
      const k = config || {};
      const pieces = Number.isInteger(k.pieces) ? k.pieces : 6;
      const cuts = Array.isArray(k.cutInto) && k.cutInto.length ? k.cutInto : [2, 3, 4, 6];
      let cut = 1, give = 'left', got = { left: 0, right: 0 };
      const W = 370, H = 430;
      const BX = 31, BY = 74, BW = 308, BH = 82, PAD = 4;
      const name = (s) => api.t(s === 'left' ? { en: 'Ravi', hi: 'रवि' } : { en: 'Meena', hi: 'मीना' });

      // One segment of real chocolate: a bevelled square with a seam, or the hollow it left when it was lifted away.
      function segment(x, y, w, h, taken, i) {
        if (taken) {
          return `<g class="sh-cell" data-key="cell:${i}" data-i="${i}">
            <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#6B4423" opacity=".28"/>
            <rect x="${x + 1.5}" y="${y + 1.5}" width="${w - 3}" height="${h - 3}" rx="2.5" fill="#8A6A4B" opacity=".18" stroke="#7A5334" stroke-width=".8" stroke-dasharray="3 2"/></g>`;
        }
        return `<g class="sh-cell" data-key="cell:${i}" data-i="${i}">
          <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="url(#sh-choc)"/>
          <rect x="${x + 1.6}" y="${y + 1.6}" width="${w - 3.2}" height="${h - 3.2}" rx="2.4" fill="none" stroke="#5A3A1E" stroke-width="1" opacity=".55"/>
          <rect x="${x + 3}" y="${y + 3}" width="${Math.max(4, w - 6)}" height="${Math.max(2, h * 0.28)}" rx="2" fill="#A9764A" opacity=".45"/></g>`;
      }

      function plate(cx, cy, side, pw, ph) {
        const n = got[side];
        const share = n / cut;
        // A piece on a plate is drawn at the bar's own piece size, so a quarter of the bar looks like the piece it came
        // from, and two plates with different shares differ in area before any number is read.
        const perRow = Math.max(1, Math.floor(150 / (pw + 4)));
        const pieces = [];
        for (let i = 0; i < n; i++) {
          const col = i % perRow, row = Math.floor(i / perRow);
          const inRow = Math.min(perRow, n - row * perRow);
          const px = cx - (inRow * (pw + 4)) / 2 + col * (pw + 4);
          const py = cy - ph / 2 - row * (ph * 0.8) + 6;
          pieces.push(`<g><rect x="${px}" y="${py + 3}" width="${pw}" height="${ph}" rx="3" fill="#3A2210" opacity=".32"/><rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="3" fill="url(#sh-choc)" stroke="#4A2F16" stroke-width=".9"/><rect x="${px + 3}" y="${py + 3}" width="${pw - 6}" height="${Math.max(2, ph * 0.24)}" rx="2" fill="#A9764A" opacity=".5"/></g>`);
        }
        return `<g class="sh-plate" data-key="${side}" role="button" tabindex="0" aria-label="${esc(api.t({ en: 'Give a piece to ' + name(side).en, hi: name(side).hi + ' को एक हिस्सा दो' }))}">
          <ellipse cx="${cx}" cy="${cy + 6}" rx="90" ry="38" fill="#D9D1C2" opacity=".55"/>
          <ellipse cx="${cx}" cy="${cy}" rx="90" ry="38" fill="url(#sh-plate)" stroke="#DCD5C7" stroke-width="1.5"/>
          <ellipse cx="${cx}" cy="${cy - 3}" rx="78" ry="30" fill="#FFFFFF" stroke="#E4DED2" stroke-width="1.2"/>
          ${pieces.join('')}
          ${n === 0 ? `<text x="${cx}" y="${cy + 5}" font-size="13" text-anchor="middle" fill="#B0A99F">${esc(api.t({ en: 'tap to give a piece', hi: 'हिस्सा देने के लिए दबाओ' }))}</text>` : ''}
          <text x="${cx}" y="${cy + 62}" font-size="15" text-anchor="middle" font-weight="700" fill="${give === side ? '#6D28D9' : '#4A4642'}">${esc(name(side))}</text>
          <text x="${cx}" y="${cy + 82}" font-size="13.5" text-anchor="middle" fill="#6B6660">${n} ${esc(api.t({ en: 'of ' + cut, hi: cut + ' में से' }))}${share > 0 ? ` · ${Math.round(share * 100)}%` : ''}</text>
        </g>`;
      }

      // The cut choices and the reset are drawn on the table as real objects, so the scene keeps the whole stage.
      function cutChips() {
        const w = 78, h = 50, gap = 6, x0 = 23, y = 12;
        return cuts.map((n, i) => {
          const on = n === cut;
          const x = x0 + i * (w + gap);
          return `<g class="sh-chip" data-key="cut:${n}" role="button" tabindex="0" aria-label="${esc(api.t({ en: 'Cut the bar into ' + n, hi: 'बार को ' + n + ' हिस्सों में काटो' }))}">
            <rect x="${x}" y="${y + 4}" width="${w}" height="${h}" rx="7" fill="#7A5230" opacity=".45"/>
            <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="url(#sh-wood)" stroke="#8A5A2B" stroke-width="1.5"/>
            <path d="M${x + 6} ${y + 12} H${x + w - 6}" stroke="#B98A55" stroke-width="1" opacity=".55"/>
            <path d="M${x + 6} ${y + h - 12} H${x + w - 6}" stroke="#7A4E2A" stroke-width="1" opacity=".35"/>
            <text x="${x + w / 2}" y="${y + 26}" font-size="17" font-weight="800" text-anchor="middle" fill="${on ? '#FFF8EC' : '#3B2412'}">${esc(api.t({ en: n + '', hi: String(n) }))}</text>
            <text x="${x + w / 2}" y="${y + 41}" font-size="10.5" text-anchor="middle" fill="${on ? '#FFE7C7' : '#6B4526'}">${esc(api.t({ en: 'pieces', hi: 'हिस्से' }))}</text>
            ${on ? `<rect x="${x - 3}" y="${y - 3}" width="${w + 6}" height="${h + 6}" rx="9" fill="none" stroke="#C2410C" stroke-width="3"/>` : ''}
          </g>`;
        }).join('');
      }
      function resetChip() {
        return `<g class="sh-chip" data-key="reset" role="button" tabindex="0" aria-label="${esc(api.t({ en: 'Start again', hi: 'फिर से शुरू' }))}">
          <rect x="298" y="398" width="58" height="34" rx="7" fill="#7A5230" opacity=".45" transform="translate(0 3)"/>
          <rect x="298" y="398" width="58" height="34" rx="7" fill="url(#sh-wood)" stroke="#8A5A2B" stroke-width="1.5"/>
          <path d="M338 414a8 8 0 1 1-3.2-6.4" fill="none" stroke="#3B2412" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M334 404l4.2 3.8-5.4 1.8" fill="none" stroke="#3B2412" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
          <text x="320" y="427" font-size="9.5" text-anchor="middle" fill="#3B2412">${esc(api.t({ en: 'again', hi: 'फिर' }))}</text>
        </g>`;
      }

      function render(animNew) {
        const cw = (BW - PAD * 2) / cut, ch = (BH - PAD * 2) / 2;
        const PW = Math.round(cw * 0.92), PH = Math.round(ch * 0.92);
        const cells = [];
        let idx = 0;
        for (let r = 0; r < 2; r++) for (let c = 0; c < cut; c++) {
          const taken = idx < got.left + got.right;
          cells.push(segment(BX + PAD + c * cw, BY + PAD + r * ch, cw - 1.5, ch - 1.5, taken, idx));
          idx++;
        }
        root.innerHTML = `<div class="sh-wrap">
          <svg class="sh-stage" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(api.t({ en: 'A chocolate bar in its sleeve beside two plates', hi: 'दो प्लेटों के पास कागज़ में लिपटी चॉकलेट' }))}">
            <defs>
              <linearGradient id="sh-choc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7A4E2A"/><stop offset=".55" stop-color="#5E3A1D"/><stop offset="1" stop-color="#472A13"/></linearGradient>
              <linearGradient id="sh-sleeve" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBF3E2"/><stop offset="1" stop-color="#E8D9BC"/></linearGradient>
              <linearGradient id="sh-foil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E8ECF2"/><stop offset=".5" stop-color="#C9D2DC"/><stop offset="1" stop-color="#E8ECF2"/></linearGradient>
              <linearGradient id="sh-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E3B27E"/><stop offset=".5" stop-color="#D19B60"/><stop offset="1" stop-color="#B57C42"/></linearGradient>
              <radialGradient id="sh-plate" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#F2EDE4"/></radialGradient>
            </defs>
            <rect x="0" y="0" width="${W}" height="${H}" fill="none"/>
            <g opacity=".5" stroke="#C9AE85" stroke-width="1"><path d="M0 66 H${W}"/><path d="M0 176 H${W}"/><path d="M0 352 H${W}"/></g>
            <rect x="${BX - 6}" y="${BY - 6}" width="${BW + 12}" height="${BH + 12}" rx="8" fill="#000" opacity=".07"/>
            <rect x="${BX - 2}" y="${BY + BH - 20}" width="${BW + 4}" height="30" rx="4" fill="url(#sh-foil)"/>
            <rect x="${BX - 8}" y="${BY - 4}" width="${BW + 16}" height="${BH + 8}" rx="5" fill="#DCD3C4"/>
            <rect x="${BX - 8}" y="${BY + BH - 34}" width="${BW + 16}" height="38" rx="4" fill="url(#sh-sleeve)"/>
            <rect x="${BX - 8}" y="${BY + BH - 34}" width="${BW + 16}" height="5" fill="#C2410C" opacity=".85"/>
            <text x="${BX + BW / 2}" y="${BY + BH - 11}" font-size="13" font-weight="700" text-anchor="middle" fill="#7A4B22">${esc(api.t({ en: 'one bar, ' + cut + ' equal pieces', hi: 'एक बार, ' + cut + ' बराबर हिस्से' }))}</text>
            ${cells.join('')}
            ${plate(94, 250, 'left', PW, PH)}
            ${plate(276, 250, 'right', PW, PH)}
            <text x="16" y="424" font-size="12.5" fill="#4A4642" role="status">${esc(api.t({ en: 'Given: ' + got.left + ' to Ravi, ' + got.right + ' to Meena, of ' + cut + ' equal pieces.', hi: 'दिए: रवि को ' + got.left + ', मीना को ' + got.right + ', कुल ' + cut + ' बराबर हिस्सों में से।' }))}</text>
            ${cutChips()}
            ${resetChip()}
          </svg>
        </div>`;
        if (animNew != null && !reducedMotion()) {
          const el = root.querySelector(`.sh-cell[data-i="${animNew}"]`);
          if (el && el.animate) el.animate([{ transform: 'translateY(-16px)', opacity: .15 }, { transform: 'translateY(0)', opacity: 1 }],
            { duration: 320, easing: 'cubic-bezier(.2,1.4,.4,1)' });
        }
      }
      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-key]');
        if (!b) return;
        const key = b.getAttribute('data-key');
        if (!api.allowed(key)) { api.nudge(key); return; }
        if (key.startsWith('cut:')) {
          cut = +key.split(':')[1]; got = { left: 0, right: 0 }; give = 'left';
          render(); api.emit(key); api.record(api.t({ en: 'Cut into ' + cut, hi: cut + ' हिस्सों में काटा' }));
        } else if (key === 'left' || key === 'right') {
          give = key;
          if (got.left + got.right < cut) {
            got[key]++;
            render(got.left + got.right - 1);
            api.emit('gave:' + key);
            api.record(api.t({ en: 'Gave one piece to ' + name(key), hi: 'एक हिस्सा ' + name(key) + ' को दिया' }));
            if (got.left + got.right === cut) api.emit('shared');
          } else { render(); }
        } else if (key === 'reset') {
          cut = 1; got = { left: 0, right: 0 }; give = 'left'; render(); api.emit('reset');
        }
      });
      render();
      return { destroy() {} };
    },
  });
})();
