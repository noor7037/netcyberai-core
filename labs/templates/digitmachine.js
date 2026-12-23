// Template: Digit machine. One number, a chain of numbers it turns into, and two drawn keys. Three modes share the
// same machinery and every number shown is computed, never typed:
//   digitsum   - add the digits, again and again, until one digit is left (the digital root)
//   reverseadd - reverse the number and add it on, until the number reads the same both ways (a palindrome)
//   kaprekar   - sort the digits big and small, subtract, until the number stops changing (495 for 3 digits, 6174 for 4)
// Config: { mode: 'digitsum'|'reverseadd'|'kaprekar', value: 4728 }
(function () {
  const L = window.NCA_LIB;
  const { esc } = L;
  const T = (en, hi) => ({ en, hi });
  const MODES = ['digitsum', 'reverseadd', 'kaprekar'];

  const digits = (n) => String(n).split('').map(Number);
  const digitSum = (n) => digits(n).reduce((a, b) => a + b, 0);
  const rev = (n) => Number(String(n).split('').reverse().join('')) || 0;
  const isPal = (n) => String(n) === String(n).split('').reverse().join('');

  function kaprekarStep(n, width) {
    const s = String(n).padStart(width, '0').split('');
    const big = Number(s.slice().sort((a, b) => b - a).join(''));
    const small = Number(s.slice().sort((a, b) => a - b).join(''));
    return { big, small, next: big - small };
  }

  // One honest step of whichever routine the config names. Returns the next number and the words for it.
  function stepOf(mode, n, width) {
    if (mode === 'digitsum') {
      const d = digits(n);
      return { next: d.reduce((a, b) => a + b, 0), line: d.join(' + ') };
    }
    if (mode === 'reverseadd') {
      const r = rev(n);
      return { next: n + r, line: `${n} + ${r}` };
    }
    const k = kaprekarStep(n, width);
    return { next: k.next, line: `${k.big} − ${k.small}` };
  }

  function done(mode, n, width) {
    if (mode === 'digitsum') return n < 10;
    if (mode === 'reverseadd') return isPal(n);
    return stepOf(mode, n, width).next === n;
  }

  function analyse(c) {
    const e = [];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { errors: ['config must be an object'], m: null };
    Object.keys(c).forEach((k) => { if (!['mode', 'value'].includes(k)) e.push('unknown key: ' + k); });
    const mode = c.mode;
    if (!MODES.includes(mode)) e.push("mode: one of 'digitsum', 'reverseadd', 'kaprekar'");
    const value = Number(c.value);
    if (!Number.isInteger(value) || value < 10 || value > 999999) e.push('value: a whole number from 10 to 999999');
    if (mode === 'kaprekar') {
      const width = String(value).length;
      if (width < 3) e.push('kaprekar: value needs at least three digits');
    }
    if (e.length) return { errors: e, m: null };
    return { errors: e, m: { mode, value, width: String(value).length } };
  }

  const CSS = `
.dm-wrap { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.dm-stage { width: 100%; flex: 1 1 0; height: 0; min-height: 0; display: block; }
.dm-tap { cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .dm-pop { transition: none; } }
`;

  NCA_T.register({
    meta: {
      colour: '#7C3AED',
      tier: 'mid',
      name: { en: 'Digit machine', hi: 'अंक मशीन' },
      about: { en: 'Feed a number in and watch the chain it makes: add the digits until one is left, reverse and add until the number reads the same both ways, or sort the digits big and small and subtract until it stops changing.', hi: 'एक संख्या डालो और देखो वह कैसी श्रृंखला बनाती है: अंक जोड़ते जाओ जब तक एक अंक बचे, उलटा करके जोड़ते जाओ जब तक संख्या दोनों तरफ़ एक-सी हो जाए, या अंकों को बड़े-छोटे क्रम में रखकर घटाते जाओ जब तक वह बदलना बंद कर दे।' },
      subjects: 'maths 4-8 (digit sums, palindromes, Kaprekar)',
      config: "{ mode: 'kaprekar', value: 3524 }",
      targets: ['step', 'again'],
      events: ['stepped', 'done', 'answered:right', 'answered:wrong'],
      notes: 'Every number in the chain is computed from the previous one by the routine the mode names, so the chain and the words beside it cannot disagree.',
    },
    id: 'digitmachine',
    css: CSS,
    validate(c) { return analyse(c).errors; },
    keys() { return { targets: ['step', 'again'], events: ['stepped', 'done', 'answered:right', 'answered:wrong'] }; },
    demo: { mode: 'kaprekar', value: 3524 },
    mount(root, config, api) {
      const t = (x) => api.t(x);
      const m = analyse(config).m;
      let chain = [m.value];
      let lines = [''];
      let fb = '';
      let dead = false;
      let H = 0;

      root.innerHTML = '<div class="dm-wrap"><svg class="dm-stage" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg></div>';
      const wrap = root.querySelector('.dm-wrap');
      const svg = root.querySelector('svg');

      const cur = () => chain[chain.length - 1];
      const isDone = () => done(m.mode, cur(), m.width);

      function draw() {
        if (dead) return;
        // The design window is pinned to the phone embed stage (370x421), so the stage can only scale the
        // picture, never stretch it or shrink the words to fit a shorter box.
        const W = 370, Hh = 421;
        H = Hh;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        const plateH = 58, keyH = 44;
        const headTop = 6, chainTop = headTop + plateH + 14, chainBot = H - keyH - 16;
        const n = cur();
        const label = m.mode === 'digitsum' ? T('add the digits', 'अंक जोड़ो')
          : m.mode === 'reverseadd' ? T('reverse and add', 'उलटा करके जोड़ो')
            : T('big minus small', 'बड़ा घटा छोटा');

        let body = '';
        // the number in hand
        body += `<rect x="8" y="${headTop}" width="${W - 16}" height="${plateH}" rx="14" fill="#F5F3FF" stroke="#7C3AED" stroke-width="2"/>`;
        body += `<text x="${W / 2}" y="${headTop + 38}" font-size="30" font-weight="800" text-anchor="middle" fill="#4C1D95">${esc(String(n))}</text>`;
        body += `<text x="${W / 2}" y="${headTop + plateH - 8}" font-size="11" font-weight="700" text-anchor="middle" fill="#6D28D9">${esc(t(label))}</text>`;

        // the chain of steps so far, then the preview, then empty slots, so the area always fills the stage
        const area = chainBot - chainTop;
        const SLOTS = 5;
        const rowH = Math.max(34, Math.min(58, Math.floor(area / SLOTS)));
        const steps = chain.slice(1);
        const shown = steps.slice(-(SLOTS - 1));
        const startAt = steps.length - shown.length;
        const doneNow = isDone();
        const nx = doneNow ? null : stepOf(m.mode, n, m.width);
        for (let i = 0; i < SLOTS; i++) {
          const y = chainTop + i * rowH;
          if (i < shown.length) {
            const v = shown[i];
            const ln = lines[startAt + i + 1] || '';
            body += `<rect x="18" y="${y}" width="${W - 36}" height="${rowH - 8}" rx="10" fill="#FFFFFF" stroke="#DDD6FE" stroke-width="1.5"/>`;
            body += `<text x="30" y="${y + rowH / 2 + 3}" font-size="12" font-weight="700" fill="#4C1D95">${esc(ln)}</text>`;
            body += `<text x="${W - 30}" y="${y + rowH / 2 + 4}" font-size="15" font-weight="800" text-anchor="end" fill="#1C1B1A">${esc(String(v))}</text>`;
          } else if (i === shown.length && nx) {
            body += `<rect x="18" y="${y}" width="${W - 36}" height="${rowH - 8}" rx="10" fill="#FBF8F3" stroke="#C4B5FD" stroke-width="1.5" stroke-dasharray="5 4"/>`;
            body += `<text x="30" y="${y + rowH / 2 + 3}" font-size="12" font-weight="700" fill="#7C3AED">${esc(nx.line)}</text>`;
            body += `<text x="${W - 30}" y="${y + rowH / 2 + 4}" font-size="15" font-weight="800" text-anchor="end" fill="#7C3AED">${esc(String(nx.next))}</text>`;
          } else {
            body += `<rect x="18" y="${y}" width="${W - 36}" height="${rowH - 8}" rx="10" fill="#FFFFFF" stroke="#E7E0D2" stroke-width="1.2" stroke-dasharray="3 5"/>`;
            body += `<text x="${W / 2}" y="${y + rowH / 2 + 3}" font-size="10" text-anchor="middle" fill="#B9AE9A">${esc(t(T(`step ${i + 1}`, `कदम ${i + 1}`)))}</text>`;
          }
        }

        // the two keys
        const ky = H - keyH - 6;
        const isOver = isDone();
        body += `<g class="dm-tap" data-key="step" role="button" tabindex="0" aria-label="${esc(t(T('one step', 'एक कदम')))}">
          <rect x="10" y="${ky}" width="${W * 0.62 - 10}" height="${keyH}" rx="12" fill="${isOver ? '#E7E0D2' : '#B45309'}" stroke="#7C2D12" stroke-width="1.5"/>
          <text x="${10 + (W * 0.62 - 10) / 2}" y="${ky + 28}" font-size="15" font-weight="800" text-anchor="middle" fill="${isOver ? '#8A7F6D' : '#FFF7ED'}">${esc(t(T('one step', 'एक कदम')))}</text></g>`;
        body += `<g class="dm-tap" data-key="again" role="button" tabindex="0" aria-label="${esc(t(T('again', 'फिर से')))}">
          <rect x="${W * 0.62 + 4}" y="${ky}" width="${W * 0.38 - 14}" height="${keyH}" rx="12" fill="#F3EADB" stroke="#B08A4F" stroke-width="1.5"/>
          <text x="${W * 0.62 + 4 + (W * 0.38 - 14) / 2}" y="${ky + 28}" font-size="14" font-weight="800" text-anchor="middle" fill="#7A5A2A">${esc(t(T('again', 'फिर से')))}</text></g>`;

        if (fb) body += `<text x="${W / 2}" y="${ky - 6}" font-size="11" font-weight="700" text-anchor="middle" fill="#0F766E">${esc(fb)}</text>`;
        svg.innerHTML = body;
      }

      function onTap(e) {
        const g = e.target.closest('[data-key]');
        if (!g) return;
        const key = g.getAttribute('data-key');
        if (key === 'again') { chain = [m.value]; lines = ['']; fb = ''; draw(); return; }
        if (key === 'step') {
          if (isDone()) { api.nudge(); return; }
          const s = stepOf(m.mode, cur(), m.width);
          chain.push(s.next);
          lines.push(s.line);
          api.record(T('Step: ', 'कदम: ') + s.line + ' = ' + s.next);
          api.emit('stepped');
          if (isDone()) { fb = m.mode === 'kaprekar' ? t(T('it stops here', 'यहीं रुक जाता है')) : t(T('it has settled', 'अब यह ठहर गया')); api.emit('done'); api.celebrate(); }
          draw();
        }
      }

      svg.addEventListener('click', onTap);
      svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(e); } });
      const ro = new ResizeObserver(() => draw());
      ro.observe(wrap);
      draw();

      return {
        destroy() { dead = true; ro.disconnect(); svg.removeEventListener('click', onTap); },
        state() { return { chain: chain.slice() }; },
      };
    },
  });
})();
