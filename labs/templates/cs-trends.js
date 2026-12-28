// Template: Emerging trends bench. Seven drawn set-ups the child changes and watches: train a nearest-example guesser,
// program a robot, feed servers with data, drive a sensor home, choose a cloud service model, share a job on a grid,
// and tamper with a chain of blocks.
// Config: { mode: "train"|"robot"|"stream"|"home"|"layers"|"grid"|"chain" }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const CSS = `
.cstr2 { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.cstr2 > * { flex: 0 0 auto; }
.cstr2 svg { width: 100%; max-width: 460px; height: auto; margin: 0 auto; display: block; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 16px; }
.cstr2 svg text { font-weight: 700; fill: #1C1B1A; font-family: var(--font-body, sans-serif); }
.cstr2 g[data-key] { cursor: pointer; }
.cstr2 g[data-key]:focus-visible > rect:first-child { stroke: #C2410C; stroke-width: 4; }
.cstr2-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
.cstr2-flow { stroke-dasharray: 7 6; animation: cstr2-flow 1s linear infinite; }
@keyframes cstr2-flow { to { stroke-dashoffset: -26; } }
@media (prefers-reduced-motion: reduce) { .cstr2 * { animation: none !important; } }`;
  const MODES = ['train', 'robot', 'stream', 'home', 'layers', 'grid', 'chain'];
  const range = (n) => [...Array(n)].map((_, i) => i);
  const validate = (c) => (MODES.includes(c.mode) ? [] : ['mode: ' + MODES.join(', ')]);
  function keys(c) {
    if (c.mode === 'train') return { targets: ['pick:0', 'pick:1', 'clear', ...range(6).flatMap((x) => range(5).map((y) => `cell:${x}-${y}`))], events: ['pick:0', 'pick:1', 'added', 'guess:0', 'guess:1'] };
    if (c.mode === 'robot') return { targets: ['cmd:f', 'cmd:l', 'cmd:r', 'run', 'clear'], events: ['added', 'ran', 'reached', 'stopped'] };
    if (c.mode === 'stream') return { targets: ['src:0', 'src:1', 'src:2', 'more', 'less'], events: ['piling', 'keeping', 'servers', 'variety:1', 'variety:2', 'variety:3'] };
    if (c.mode === 'home') return { targets: ['hot', 'dark', 'door', 'net'], events: ['fan', 'lamp', 'alert', 'net:off', 'net:on', 'changed'] };
    if (c.mode === 'layers') return { targets: ['model:own', 'model:iaas', 'model:paas', 'model:saas'], events: ['model:own', 'model:iaas', 'model:paas', 'model:saas'] };
    if (c.mode === 'grid') return { targets: ['more', 'less', 'run'], events: [...range(6).map((i) => 'nodes:' + (i + 1)), ...range(24).map((i) => 'done:' + (i + 1))] };
    return { targets: [...range(3).map((i) => 'edit:' + i), 'check', 'reset'], events: [...range(3).map((i) => 'edited:' + i), 'rejected', 'accepted', 'reset'] };
  }

  function views(api, t, D) {
    const { tx, box, btn } = D;
    const note = (s) => `<p class="cstr2-note" aria-live="polite">${s}</p>`;
    const svg = (h, s) => `<svg viewBox="0 0 360 ${h}">${s}</svg>`;
    return {
      // Nearest-example guesser: the field is shaded by whichever labelled fruit is closest.
      train() {
        let pick = 0, ex = [[1, 1, 0], [4, 3, 1]];
        const test = [3, 1], W = 56, H = 46;
        const cls = (x, y) => ex.reduce((b, e) => { const d = (e[0] - x) ** 2 + (e[1] - y) ** 2; return !b || d <= b[0] ? [d, e[2]] : b; }, null);
        const name = (k) => (k ? t('lemon', 'नींबू') : t('mango', 'आम'));
        const fruit = (x, y, k) => (k ? `<ellipse cx="${x}" cy="${y}" rx="13" ry="10" fill="#FBF1D3" stroke="#1C1B1A" stroke-width="2"/><path d="M${x + 13} ${y}h5M${x - 13} ${y}h-5" stroke="#1C1B1A" stroke-width="2"/>` : `<path d="M${x - 12} ${y + 4}C${x - 14} ${y - 14} ${x + 8} ${y - 18} ${x + 14} ${y - 4}C${x + 16} ${y + 12} ${x - 6} ${y + 16} ${x - 12} ${y + 4}Z" fill="#E8702A" stroke="#1C1B1A" stroke-width="2"/><path d="M${x + 6} ${y - 13}q6 -8 12 -5q-4 7 -12 5" fill="#0F766E"/>`);
        return {
          act(k) {
            if (k === 'clear') { ex = [[1, 1, 0], [4, 3, 1]]; return []; }
            const [a, v] = k.split(':');
            if (a === 'pick') { pick = +v; return [k]; }
            const [x, y] = v.split('-').map(Number);
            if (x === test[0] && y === test[1]) return null;
            ex = ex.filter((e) => e[0] !== x || e[1] !== y); ex.push([x, y, pick]);
            return ['added', 'guess:' + cls(...test)[1]];
          },
          html() {
            let s = '';
            for (let x = 0; x < 6; x++) for (let y = 0; y < 5; y++) {
              const e = ex.find((q) => q[0] === x && q[1] === y), c = cls(x, y)[1], cx = 12 + x * W + W / 2, cy = 10 + y * H + H / 2;
              const body = `<rect x="${12 + x * W}" y="${10 + y * H}" width="${W - 2}" height="${H - 2}" rx="6" fill="${c ? '#FBF1D3' : '#FBE6E3'}" stroke="#E7E1D6"/>`;
              if (x === test[0] && y === test[1]) s += body + `<circle cx="${cx}" cy="${cy}" r="17" fill="#FFFDF9" stroke="#6D28D9" stroke-width="3" stroke-dasharray="4 3"/>` + tx(cx, cy + 7, '?', 20);
              else s += btn(`cell:${x}-${y}`, `${t('square', 'खाना')} ${x + 1}, ${y + 1}${e ? ' ' + name(e[2]) : ''}`, body + (e ? fruit(cx, cy, e[2]) : ''));
            }
            const g = cls(...test)[1];
            s += [0, 1].map((k) => btn('pick:' + k, name(k), box(12 + k * 114, 250, 108, 46, pick === k ? '#E4F3EA' : '#FFFDF9', pick === k ? '#0F766E' : '#1C1B1A') + fruit(36 + k * 114, 273, k) + tx(80 + k * 114, 278, name(k), 14), pick === k)).join('');
            s += btn('clear', t('start again', 'फिर से'), box(240, 250, 108, 46, '#FFFDF9', '#1C1B1A') + tx(294, 278, t('Start again', 'फिर से'), 13));
            return svg(306, s) + note(`${t('Training examples', 'Training के नमूने')}: ${ex.length}. ${t('The guess for the ? fruit is', '? वाले फल का अंदाज़ा है')} <b>${name(g)}</b>.`);
          },
        };
      },
      // Robot: a short program of moves; a front sensor stops it before a wall or the edge.
      robot() {
        const walls = ['2-1', '2-2'], goal = [4, 0], W = 68, DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
        let prog = [], pos = [0, 2, 1], path = [[0, 2]], said = '';
        const reset = () => { pos = [0, 2, 1]; path = [[0, 2]]; };
        const icon = { f: '↑', l: '↺', r: '↻' };
        return {
          act(k) {
            if (k === 'clear') { prog = []; said = ''; reset(); return []; }
            if (k.startsWith('cmd:')) { if (prog.length >= 10) return null; prog.push(k[4]); said = ''; reset(); return ['added']; }
            reset(); said = '';
            for (const c of prog) {
              if (c === 'l') pos[2] = (pos[2] + 3) % 4; else if (c === 'r') pos[2] = (pos[2] + 1) % 4;
              else { const x = pos[0] + DIR[pos[2]][0], y = pos[1] + DIR[pos[2]][1]; if (x < 0 || x > 4 || y < 0 || y > 2 || walls.includes(`${x}-${y}`)) { said = 'stopped'; break; } pos = [x, y, pos[2]]; path.push([x, y]); }
            }
            if (pos[0] === goal[0] && pos[1] === goal[1]) return ['ran', 'reached'];
            return said ? ['ran', 'stopped'] : ['ran'];
          },
          html() {
            let s = '';
            for (let x = 0; x < 5; x++) for (let y = 0; y < 3; y++) { const w = walls.includes(`${x}-${y}`); s += box(10 + x * W, 10 + y * W, W - 3, W - 3, w ? '#E7E1D6' : '#FFFDF9', w ? '#1C1B1A' : '#E7E1D6'); if (w) s += `<path d="M${14 + x * W} ${32 + y * W}h57M${14 + x * W} ${52 + y * W}h57M${42 + x * W} ${14 + y * W}v18M${28 + x * W} ${32 + y * W}v20M${56 + x * W} ${52 + y * W}v18" stroke="#1C1B1A"/>`; }
            const mid = (p) => [10 + p[0] * W + 32, 10 + p[1] * W + 32];
            const [gx, gy] = mid(goal), [rx, ry] = mid(pos);
            s += `<path d="M${gx - 12} ${gy + 20}v-40l28 10l-28 10" fill="#E4F3EA" stroke="#0F766E" stroke-width="3"/>`;
            s += `<path d="M${path.map((p) => mid(p).join(' ')).join('L')}" fill="none" stroke="#E8702A" stroke-width="4" class="cstr2-flow"/>`;
            s += `<g transform="translate(${rx} ${ry}) rotate(${pos[2] * 90})"><path d="M0 -22v-8M-6 -30h12" stroke="#0369A1" stroke-width="3"/><rect x="-18" y="-20" width="36" height="38" rx="10" fill="#E3EEF9" stroke="#1C1B1A" stroke-width="2"/><circle cx="-7" cy="-9" r="4" fill="#1C1B1A"/><circle cx="7" cy="-9" r="4" fill="#1C1B1A"/><path d="M-22 -6v18M22 -6v18" stroke="#1C1B1A" stroke-width="5"/></g>`;
            s += [['f', t('forward', 'आगे')], ['l', t('turn left', 'बाएँ')], ['r', t('turn right', 'दाएँ')]].map((c, i) => btn('cmd:' + c[0], c[1], box(10 + i * 114, 222, 108, 46, '#FFFDF9', '#1C1B1A') + tx(64 + i * 114, 250, `${icon[c[0]]} ${c[1]}`, 14))).join('');
            s += box(10, 276, 340, 40, '#FBF1D3', '#C2410C') + tx(180, 302, prog.length ? prog.map((c) => icon[c]).join('  ') : t('program is empty', 'program खाली है'), 17);
            s += btn('run', t('Run', 'चलाओ'), box(10, 324, 222, 46, '#E4F3EA', '#0F766E') + tx(121, 352, t('Run', 'चलाओ'), 16)) + btn('clear', t('Clear', 'मिटाओ'), box(238, 324, 112, 46, '#FFFDF9', '#1C1B1A') + tx(294, 352, t('Clear', 'मिटाओ'), 14));
            const done = pos[0] === goal[0] && pos[1] === goal[1];
            return svg(380, s) + note(done ? t('The robot reached the flag.', 'Robot झंडे तक पहुँच गया।') : said ? t('The front sensor saw a wall or the edge, so the robot stopped.', 'आगे के sensor ने दीवार या किनारा देखा, इसलिए robot रुक गया।') : t('Build a program of moves, then run it.', 'चालों का program बनाओ, फिर चलाओ।'));
          },
        };
      },
      // Big data: data pours in from sources; servers work it off; what is left piles up.
      stream() {
        const src = [[t('text', 'टेक्स्ट'), 1, '#E4F3EA'], [t('photos', 'फ़ोटो'), 3, '#FBF1D3'], [t('video', 'video'), 6, '#EFE9FB']];
        let on = [true, false, false], srv = 1;
        const cap = 3;
        return {
          act(k) {
            if (k === 'more' || k === 'less') { srv = Math.max(1, Math.min(4, srv + (k === 'more' ? 1 : -1))); }
            else { const i = +k.split(':')[1]; on[i] = !on[i]; }
            const inn = src.reduce((a, s, i) => a + (on[i] ? s[1] : 0), 0);
            return [inn > srv * cap ? 'piling' : 'keeping', ...(k.startsWith('src:') ? ['variety:' + on.filter(Boolean).length] : ['servers'])];
          },
          html() {
            const inn = src.reduce((a, s, i) => a + (on[i] ? s[1] : 0), 0), left = Math.max(0, inn - srv * cap);
            let s = src.map((q, i) => btn('src:' + i, q[0], box(12 + i * 114, 10, 108, 52, on[i] ? q[2] : '#FFFDF9', on[i] ? '#C2410C' : '#1C1B1A') + tx(66 + i * 114, 33, q[0], 15) + tx(66 + i * 114, 52, `${q[1]} ${t('units/s', 'unit/s')}`, 13), on[i]) + (on[i] ? `<path d="M${66 + i * 114} 64L180 116" stroke="#E8702A" stroke-width="${2 + q[1]}" class="cstr2-flow" fill="none"/>` : '')).join('');
            s += `<path d="M120 112h120l-18 34h-84z" fill="#E3EEF9" stroke="#0369A1" stroke-width="2"/>` + tx(180, 135, `${inn} ${t('in', 'आए')}`, 14);
            for (let i = 0; i < srv; i++) { const x = 180 - srv * 38 + i * 76; s += box(x + 6, 162, 64, 64, '#FFFDF9', '#1C1B1A') + [0, 1, 2].map((r) => `<path d="M${x + 14} ${176 + r * 18}h32" stroke="#1C1B1A" stroke-width="3"/><circle cx="${x + 58}" cy="${176 + r * 18}" r="4" fill="#0F766E"/>`).join(''); }
            s += tx(180, 246, `${srv} ${t('server, each handles', 'server, हर एक')} ${cap}`, 14);
            for (let i = 0; i < left; i++) s += `<rect x="${24 + (i % 12) * 26}" y="${278 - Math.floor(i / 12) * 22}" width="22" height="20" rx="3" fill="#FBE6E3" stroke="#B42318"/>`;
            s += `<path d="M12 302h336" stroke="#1C1B1A" stroke-width="3"/>` + tx(180, 322, `${t('waiting each second', 'हर second बाक़ी')}: ${left}`, 14);
            s += btn('less', t('remove a server', 'server घटाओ'), box(60, 334, 108, 46, '#FFFDF9', '#1C1B1A') + tx(114, 363, '− server', 15)) + btn('more', t('add a server', 'server बढ़ाओ'), box(192, 334, 108, 46, '#FFFDF9', '#1C1B1A') + tx(246, 363, '+ server', 15));
            return svg(390, s) + note(left ? t('Data arrives faster than it is handled, so a backlog grows.', 'डेटा जितनी तेज़ी से आता है उतनी तेज़ी से निपटता नहीं, इसलिए ढेर बढ़ता है।') : t('The servers are keeping up.', 'server साथ निभा रहे हैं।'));
          },
        };
      },
      // IoT home: sensor readings drive devices by rules; the phone hears of it only over the network.
      home() {
        const st = { hot: false, dark: false, door: false, net: true };
        const names = { hot: t('Temperature: hot', 'तापमान: गरम'), dark: t('Light: dark', 'रोशनी: अँधेरा'), door: t('Door: open', 'दरवाज़ा: खुला'), net: t('Internet', 'Internet') };
        return {
          act(k) { st[k] = !st[k]; const out = ['changed']; if (k === 'hot' && st.hot) out.push('fan'); if (k === 'dark' && st.dark) out.push('lamp'); if (k === 'net') out.push('net:' + (st.net ? 'on' : 'off')); if (st.door && st.net && (k === 'door' || k === 'net')) out.push('alert'); return out; },
          html() {
            let s = `<path d="M20 96L130 22L240 96" fill="#FBF1D3" stroke="#1C1B1A" stroke-width="3"/>` + box(36, 96, 188, 142, '#FFFDF9', '#1C1B1A');
            s += `<g transform="translate(90 140)">${[0, 120, 240].map((a) => `<ellipse cx="0" cy="-18" rx="9" ry="17" fill="${st.hot ? '#E4F3EA' : '#E7E1D6'}" stroke="#1C1B1A" transform="rotate(${a})"/>`).join('')}<circle r="7" fill="#1C1B1A"/>${st.hot ? '<circle r="40" fill="none" stroke="#0F766E" stroke-width="3" class="cstr2-flow"/>' : ''}</g>` + tx(90, 196, `${t('fan', 'पंखा')}: ${st.hot ? t('on', 'चालू') : t('off', 'बंद')}`, 13);
            s += `<path d="M168 98v20" stroke="#1C1B1A" stroke-width="2"/><path d="M152 140q0 -22 16 -22t16 22z" fill="${st.dark ? '#FBF1D3' : '#E7E1D6'}" stroke="#1C1B1A" stroke-width="2"/>${st.dark ? '<path d="M150 148l-10 14M168 150v18M186 148l10 14" stroke="#E8702A" stroke-width="3" class="cstr2-flow"/>' : ''}` + tx(168, 196, `${t('lamp', 'बत्ती')}: ${st.dark ? t('on', 'चालू') : t('off', 'बंद')}`, 13);
            s += st.door ? `<path d="M112 238v-34h36v34" fill="#1C1B1A"/><path d="M112 204l-14 6v34l14 -6z" fill="#E7E1D6" stroke="#1C1B1A"/>` : box(112, 204, 36, 34, '#E7E1D6', '#1C1B1A') + '<circle cx="141" cy="222" r="3" fill="#1C1B1A"/>';
            const msg = st.door && st.net;
            s += `<path d="M228 140H276" stroke="${st.net ? '#0369A1' : '#E7E1D6'}" stroke-width="3" ${st.net ? 'class="cstr2-flow"' : ''}/>` + (st.net ? '' : '<path d="M244 130l16 20M260 130l-16 20" stroke="#B42318" stroke-width="3"/>');
            s += box(280, 90, 68, 120, '#E3EEF9', '#1C1B1A') + box(286, 102, 56, 90, msg ? '#FBE6E3' : '#FFFDF9', '#E7E1D6') + tx(314, 142, msg ? t('Door', 'दरवाज़ा') : '···', 13) + tx(314, 162, msg ? t('open!', 'खुला!') : '', 13) + tx(314, 232, t('phone', 'फ़ोन'), 13);
            s += ['hot', 'dark', 'door', 'net'].map((k, i) => btn(k, names[k], box(12 + (i % 2) * 171, 250 + Math.floor(i / 2) * 54, 165, 46, st[k] ? '#FBF1D3' : '#FFFDF9', st[k] ? '#C2410C' : '#1C1B1A') + tx(94 + (i % 2) * 171, 278 + Math.floor(i / 2) * 54, names[k], 14), st[k])).join('');
            return svg(362, s) + note(!st.net ? t('No internet: the fan and lamp still follow their sensors, but the phone hears nothing.', 'internet नहीं: पंखा और बत्ती अपने sensor से चलते हैं, पर फ़ोन को ख़बर नहीं मिलती।') : t('Change a reading and see which device answers.', 'कोई reading बदलो और देखो कौन सा यंत्र जवाब देता है।'));
          },
        };
      },
      // Cloud: the same stack of layers; the service model decides who looks after each.
      layers() {
        const L = [t('Your data', 'तुम्हारा डेटा'), t('Application', 'Application'), t('Platform: database, language', 'Platform: database, भाषा'), t('Operating system', 'Operating system'), t('Servers and storage', 'Server और storage'), t('Network and building', 'Network और इमारत')];
        const mine = { own: 6, iaas: 4, paas: 2, saas: 1 };
        const names = { own: t('Own', 'अपना'), iaas: 'IaaS', paas: 'PaaS', saas: 'SaaS' };
        let m = 'own';
        return {
          act(k) { m = k.split(':')[1]; return [k]; },
          html() {
            let s = Object.keys(mine).map((k, i) => btn('model:' + k, names[k], box(10 + i * 86, 10, 82, 46, m === k ? '#FBF1D3' : '#FFFDF9', m === k ? '#C2410C' : '#1C1B1A') + tx(51 + i * 86, 39, names[k], 15), m === k)).join('');
            L.forEach((n, i) => { const you = i < mine[m], y = 68 + i * 40; s += box(you ? 10 : 50, y, 300, 36, you ? '#FBF1D3' : '#E3EEF9', you ? '#C2410C' : '#0369A1') + tx(you ? 160 : 200, y + 23, n, 13); });
            s += box(10, 316, 20, 14, '#FBF1D3', '#C2410C') + tx(82, 328, t('you look after', 'तुम सँभालो'), 13) + box(180, 316, 20, 14, '#E3EEF9', '#0369A1') + tx(272, 328, t('provider looks after', 'provider सँभाले'), 13);
            return svg(342, s) + note(`${names[m]}: ${t('you look after', 'तुम सँभालते हो')} ${mine[m]} ${t('of 6 layers', '6 में से layer')}।`.replace('।', api.t({ en: '.', hi: '।' })));
          },
        };
      },
      // Grid: one job of 24 pieces shared by the computers; more of them means fewer rounds.
      grid() {
        let n = 1, rounds = 0;
        const col = ['#E4F3EA', '#FBF1D3', '#EFE9FB', '#FBE6E3', '#E3EEF9', '#E7E1D6'];
        const total = () => Math.ceil(24 / n);
        return {
          act(k) {
            if (k === 'run') { if (rounds >= total()) rounds = 0; rounds += 1; return ['done:' + Math.min(24, rounds * n)]; }
            n = Math.max(1, Math.min(6, n + (k === 'more' ? 1 : -1))); rounds = 0; return ['nodes:' + n];
          },
          html() {
            const done = Math.min(24, rounds * n);
            let s = tx(180, 20, t('one big job: 24 pieces', 'एक बड़ा काम: 24 टुकड़े'), 14);
            for (let i = 0; i < 24; i++) s += box(12 + (i % 12) * 28, 30 + Math.floor(i / 12) * 28, 24, 24, col[i % n], i < done ? '#0F766E' : '#E7E1D6') + (i < done ? `<path d="M${18 + (i % 12) * 28} ${42 + Math.floor(i / 12) * 28}l5 5l8 -9" fill="none" stroke="#0F766E" stroke-width="3"/>` : '');
            for (let i = 0; i < n; i++) { const x = 180 - Math.min(n, 3) * 55 + (i % 3) * 110 + 15, y = 100 + Math.floor(i / 3) * 76; s += box(x, y, 80, 48, col[i], '#1C1B1A') + `<path d="M${x + 30} ${y + 48}v8M${x + 50} ${y + 48}v8M${x + 20} ${y + 58}h40" stroke="#1C1B1A" stroke-width="3"/>` + tx(x + 40, y + 30, `PC ${i + 1}`, 14); }
            s += box(70, 256, 220, 36, '#E3EEF9', '#0369A1') + tx(180, 280, `${t('rounds', 'दौर')} ${rounds} / ${total()}`, 15);
            s += btn('less', t('remove a computer', 'कंप्यूटर घटाओ'), box(12, 304, 90, 46, '#FFFDF9', '#1C1B1A') + tx(57, 333, '− PC', 15)) + btn('more', t('add a computer', 'कंप्यूटर बढ़ाओ'), box(110, 304, 90, 46, '#FFFDF9', '#1C1B1A') + tx(155, 333, '+ PC', 15)) + btn('run', t('run one round', 'एक दौर चलाओ'), box(208, 304, 140, 46, '#E4F3EA', '#0F766E') + tx(278, 333, t('Run a round', 'एक दौर'), 15));
            return svg(360, s) + note(`${n} × ${t('computers', 'कंप्यूटर')}: ${total()} ${t('rounds needed', 'दौर चाहिए')}. ${done}/24 ${t('pieces done', 'टुकड़े पूरे')}.`);
          },
        };
      },
      // Blockchain: each block carries the hash of the one before; an edit breaks the links after it.
      chain() {
        const start = [50, 20, 30];
        let amt = start.slice(), checked = false;
        const hash = (s) => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 65521; return h.toString(16).toUpperCase().padStart(4, '0'); };
        const build = (a) => { let prev = '0000'; return a.map((v, i) => { const b = { prev, v, h: hash(`${prev}|${i}|${v}`) }; prev = b.h; return b; }); };
        const good = build(start);
        return {
          act(k) {
            if (k === 'reset') { amt = start.slice(); checked = false; return ['reset']; }
            if (k === 'check') { checked = true; return [amt.some((v, i) => v !== start[i]) ? 'rejected' : 'accepted']; }
            const i = +k.split(':')[1]; amt[i] += 100; checked = false; return ['edited:' + i];
          },
          html() {
            const now = build(amt), bad = amt.some((v, i) => v !== start[i]);
            let s = '';
            now.forEach((b, i) => {
              const y = 10 + i * 92, broken = i > 0 && good[i].prev !== now[i - 1].h, changed = amt[i] !== start[i];
              if (i) s += broken ? `<path d="M60 ${y - 14}l12 8M72 ${y - 14}l-12 8" stroke="#B42318" stroke-width="3"/>` : `<path d="M66 ${y - 18}v18" stroke="#0F766E" stroke-width="5"/>`;
              s += box(12, y, 236, 74, changed || broken ? '#FBE6E3' : '#E4F3EA', changed || broken ? '#B42318' : '#0F766E') + tx(130, y + 20, `${t('block', 'block')} ${i + 1}: ${t('pay', 'भुगतान')} ₹${b.v}`, 15) + tx(130, y + 43, `${t('previous', 'पिछला')} ${good[i].prev}`, 13) + tx(130, y + 65, `${t('own hash', 'अपना hash')} ${b.h}`, 13);
              s += btn('edit:' + i, `${t('change block', 'block बदलो')} ${i + 1}`, box(256, y + 14, 92, 46, '#FFFDF9', '#1C1B1A') + tx(302, y + 42, t('Change', 'बदलो'), 14));
            });
            [0, 1, 2].forEach((i) => { const x = 20 + i * 68; s += box(x, 288, 56, 38, checked && bad ? '#FBE6E3' : '#E3EEF9', '#1C1B1A') + `<path d="M${x + 16} 334h24" stroke="#1C1B1A" stroke-width="3"/>` + tx(x + 28, 313, checked ? (bad ? '✗' : '✓') : '…', 18); });
            s += tx(285, 305, t('other copies', 'बाक़ी copy'), 12) + tx(285, 323, good[2].h, 14);
            s += btn('check', t('ask the network', 'network से पूछो'), box(12, 344, 228, 46, '#FBF1D3', '#C2410C') + tx(126, 373, t('Ask the network', 'network से पूछो'), 15)) + btn('reset', t('Undo', 'वापस'), box(248, 344, 100, 46, '#FFFDF9', '#1C1B1A') + tx(298, 373, t('Undo', 'वापस'), 14));
            return svg(400, s) + note(checked ? (bad ? t('The other computers hold a different chain, so the change is rejected.', 'बाक़ी कंप्यूटरों के पास अलग chain है, इसलिए बदलाव ठुकरा दिया गया।') : t('All copies match, so the chain is accepted.', 'सब copy मिलती हैं, chain मान्य है।')) : t('Each block stores the hash of the block before it. Change one and see.', 'हर block पिछले block का hash रखता है। एक बदलो और देखो।'));
          },
        };
      },
    };
  }
  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi }));
    const tx = (x, y, s, size) => `<text x="${x}" y="${y}" font-size="${size || 15}" text-anchor="middle">${s}</text>`;
    const box = (x, y, w, h, f, st) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="${f}" stroke="${st || '#E7E1D6'}" stroke-width="1.5"/>`;
    const btn = (key, label, body, on) => `<g data-key="${esc(key)}" role="button" tabindex="0" aria-label="${label}"${on == null ? '' : ` aria-pressed="${!!on}"`}>${body}</g>`;
    const V = views(api, t, { tx, box, btn })[c.mode]();
    let dead = false;
    const draw = () => { root.innerHTML = `<div class="cstr2">${V.html()}</div>`; };
    const press = (ev) => {
      const b = ev.target.closest('[data-key]'); if (!b || dead || !root.contains(b)) return;
      const k = b.getAttribute('data-key');
      if (!api.allowed(k)) { api.nudge(k); return; }
      const out = V.act(k); if (!out) return;
      draw(); out.forEach((e) => api.emit(e));
      const f = [...root.querySelectorAll('[data-key]')].find((x) => x.getAttribute('data-key') === k); if (f) f.focus({ preventScroll: true });
    };
    const keyd = (ev) => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.closest('[data-key]')) { ev.preventDefault(); press(ev); } };
    root.addEventListener('click', press); root.addEventListener('keydown', keyd); draw();
    return { destroy() { dead = true; root.removeEventListener('click', press); root.removeEventListener('keydown', keyd); root.innerHTML = ''; } };
  }
  NCA_T.register({ id: 'cs-trends', css: CSS, validate, keys, mount, demo: { mode: 'chain' }, meta: { id: 'cs-trends', colour: '#6D28D9', tier: 'medium', name: t2('Emerging trends bench', 'नई तकनीक की मेज़'), about: t2('Train a guesser, program a robot, feed servers, run a sensor home, pick a cloud model, share a job on a grid or tamper with a block chain.', 'अंदाज़ा लगाने वाले को सिखाओ, robot चलाओ, server भरो, sensor वाला घर चलाओ, cloud model चुनो, grid पर काम बाँटो या block chain से छेड़छाड़ करो।'), subjects: 'computer science and informatics practices 11–12 (emerging trends)', config: '{ mode: train|robot|stream|home|layers|grid|chain }', targets: ['cell:<x>-<y>', 'cmd:f|l|r', 'src:<i>', 'hot|dark|door|net', 'model:<m>', 'more|less|run', 'edit:<i>'], events: ['guess:<k>', 'reached', 'piling', 'alert', 'model:<m>', 'done:<n>', 'rejected'], notes: 'The guesser uses the single nearest example; the hash is a teaching hash, not a secure one.' } });
})();
