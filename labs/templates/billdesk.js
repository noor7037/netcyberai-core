// Template: Bill desk. Make a sale bill line by line: list price, trade discount, tax if any, then the cash discount that
// depends on the day the buyer pays. The child works out and writes every figure; the desk checks it against the rule.
//   list total = sum of quantity x list price;  trade discount = % of the list total, taken off before the sale is written;
//   tax = % of the price after trade discount (CGST + SGST inside a state, IGST between states);
//   cash discount = % of the bill price before tax, only if the buyer pays within the agreed days.
// Money is held in paise. Config:
//   { seller: text, buyer: text, lines: [1-4 of { name: {en,hi}, qty, rate }], trade: % (0-60),
//     cash?: { rate: %, days: 1-60 }, gst?: { rate: %, place: 'same'|'other' }, day?: starting day of payment (0-90) }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  const paise = (r) => Math.round(r * 100);
  const pct = (p, r) => Math.round((p * r) / 100);
  const grp = (n) => { const s = String(n); return s.length < 4 ? s : s.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',') + ',' + s.slice(-3); };
  const inr = (p) => { const r = Math.floor(p / 100), q = p % 100; return '₹' + grp(r) + (q ? '.' + String(q).padStart(2, '0') : ''); };
  const read = (s) => { const x = String(s).replace(/[₹,\s]/g, ''); return /^\d+(\.\d{1,2})?$/.test(x) ? paise(+x) : null; };
  const FIELD = {
    list: { n: t2('Total at list price', 'सूची मूल्य पर कुल'), h: t2('Quantity × price for each line, then add the lines.', 'हर लाइन में मात्रा × दाम, फिर सब लाइनें जोड़ो।') },
    trade: { n: t2('Less: trade discount', 'घटाओ: व्यापारिक बट्टा'), h: t2('Take the percentage of the list total.', 'सूची मूल्य के कुल का प्रतिशत निकालो।') },
    price: { n: t2('Price after trade discount', 'व्यापारिक बट्टे के बाद मूल्य'), h: t2('List total − trade discount.', 'सूची मूल्य का कुल − व्यापारिक बट्टा।') },
    cgst: { n: t2('Add: CGST', 'जोड़ो: CGST'), h: t2('Half of the GST rate, on the price after trade discount.', 'GST दर का आधा, व्यापारिक बट्टे के बाद वाले मूल्य पर।') },
    sgst: { n: t2('Add: SGST', 'जोड़ो: SGST'), h: t2('The other half of the GST rate, on the same price.', 'GST दर का दूसरा आधा, उसी मूल्य पर।') },
    igst: { n: t2('Add: IGST', 'जोड़ो: IGST'), h: t2('The whole GST rate, on the price after trade discount.', 'पूरी GST दर, व्यापारिक बट्टे के बाद वाले मूल्य पर।') },
    total: { n: t2('Bill total', 'बिल का कुल'), h: t2('Price after trade discount + tax.', 'व्यापारिक बट्टे के बाद मूल्य + कर।') },
    cash: { n: t2('Cash discount', 'नकद बट्टा'), h: t2('Did the buyer pay in time? If yes, take the percentage of the price after trade discount. If no, write 0.', 'क्या ख़रीदार ने समय पर पैसा दिया? हाँ, तो व्यापारिक बट्टे के बाद वाले मूल्य का प्रतिशत निकालो। नहीं, तो 0 लिखो।') },
    received: { n: t2('Money received', 'मिला पैसा'), h: t2('Bill amount − cash discount.', 'बिल की रक़म − नकद बट्टा।') },
  };
  const fields = (c) => ['list', ...(c.trade ? ['trade', 'price'] : []), ...(c.gst ? [...(c.gst.place === 'same' ? ['cgst', 'sgst'] : ['igst']), 'total'] : []), ...(c.cash ? ['cash', 'received'] : [])];
  function work(c, day) {
    const list = c.lines.reduce((s, l) => s + paise(l.qty * l.rate), 0), trade = pct(list, c.trade || 0), price = list - trade, o = { list, trade, price };
    if (c.gst) { if (c.gst.place === 'same') { o.cgst = pct(price, c.gst.rate / 2); o.sgst = o.cgst; } else o.igst = pct(price, c.gst.rate); }
    o.total = price + (o.cgst || 0) + (o.sgst || 0) + (o.igst || 0);
    o.cash = c.cash && day <= c.cash.days ? pct(price, c.cash.rate) : 0; o.received = o.total - o.cash;
    return o;
  }
  const okText = (x) => !!(x && typeof x.en === 'string' && x.en.trim() && typeof x.hi === 'string' && x.hi.trim());
  const num = (v, lo, hi) => typeof v === 'number' && isFinite(v) && v >= lo && v <= hi;
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [];
    ['seller', 'buyer'].forEach((k) => { if (!okText(c[k])) e.push(k + ': needs en and hi'); });
    if (!Array.isArray(c.lines) || !c.lines.length || c.lines.length > 4) e.push('lines: 1 to 4');
    else c.lines.forEach((l, i) => { if (!okText(l.name) || !num(l.qty, 1, 1e5) || !num(l.rate, 0.01, 1e7)) e.push(`line ${i + 1}: name, qty and rate`); });
    if (!num(c.trade, 0, 60)) e.push('trade: 0 to 60 (percent)');
    if (c.cash && (!num(c.cash.rate, 0.5, 20) || !Number.isInteger(c.cash.days) || !num(c.cash.days, 1, 60))) e.push('cash: rate 0.5 to 20 and days 1 to 60');
    if (c.gst && (![5, 12, 18, 28, 40].includes(c.gst.rate) || !['same', 'other'].includes(c.gst.place))) e.push("gst: rate 5, 12, 18, 28 or 40 and place 'same' or 'other'");
    if (c.day != null && (!Number.isInteger(c.day) || !num(c.day, 0, 90))) e.push('day: 0 to 90');
    if (!c.trade && !c.gst && !c.cash) e.push('give at least a trade discount, a tax or a cash discount');
    return e;
  }
  const keys = (c) => ({ targets: ['bill:*', ...fields(c).map((f) => 'bill:write:' + f), 'bill:write:*', ...(c.cash ? ['bill:day', ...(c.cash.days * 2 <= 20 ? ['bill:day:to:' + c.cash.days, 'bill:day:to:' + (c.cash.days + 1)] : ['bill:day:less', 'bill:day:more'])] : [])], events: [...fields(c).map((f) => 'filled:' + f), 'figure:wrong', 'bill:done', ...(c.cash ? ['day:intime', 'day:late', 'paid:intime', 'paid:late'] : [])] });
  const css = `
.bild { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); } .bild > * { flex: 0 0 auto; }
.bild-strip { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 14px; padding: 8px; } .bild-strip svg { display: block; width: 100%; max-width: 480px; margin: auto; } .bild-cut { animation: bild-c 1s ease-out; } @keyframes bild-c { from { transform: translate(-14px, -12px); } }
.bild-cal { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; } .bild .bild-cal button { padding: 0; background: #E4F3EA; border-color: #0F766E; border-top-width: 7px; border-radius: 6px; color: #1C1B1A; } .bild .bild-cal button.late { background: #FBE6E3; border-color: #B42318; } .bild .bild-cal button[aria-pressed="true"] { background: #FBF1D3; box-shadow: 0 0 0 3px #E8702A; }
@media (prefers-reduced-motion: reduce) { .bild * { animation: none !important; } }
.bild button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 0 16px; font: inherit; font-weight: 700; cursor: pointer; } .bild button.go { background: #0F766E; border-color: #0F766E; color: #fff; }
.bild-paper { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-top: 6px solid #E8702A; border-radius: 12px; padding: 12px; color: #1C1B1A; }
.bild-paper h3 { margin: 0; font-size: 18px; } .bild-paper p { margin: 2px 0 8px; font-size: 14px; }
.bild table { width: 100%; border-collapse: collapse; font-size: 15px; } .bild th { font-size: 13px; text-align: left; border-bottom: 2px solid #1C1B1A; padding: 4px 2px; } .bild td { border-bottom: 1px solid #E7E1D6; padding: 8px 2px; } .bild th:not(:first-child), .bild td:not(:first-child) { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; } .bild td:last-child { font-weight: 700; }
.bild tr.now td { background: #FBF1D3; } .bild tr.sum td { font-weight: 800; border-top: 2px solid #1C1B1A; }
.bild-ask { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 10px; border: 1.5px dashed #E8702A; border-radius: 14px; } .bild-ask label { flex: 1 1 100%; font-weight: 700; }
.bild input { min-height: 44px; width: 150px; border-radius: 12px; border: 1.5px solid var(--ink-2); background: var(--surface); color: var(--ink); padding: 0 12px; font: inherit; font-size: 18px; font-weight: 700; }
.bild-day { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; } .bild-day span { font-weight: 700; } .bild-day svg { width: 100%; max-width: 460px; flex: 1 1 100%; }
.bild-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; } .bild-note.ok { background: #E4F3EA; color: #1C1B1A; } .bild-note.no { background: #FBE6E3; color: #1C1B1A; }`;

  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), T = (x) => esc(api.t(x));
    const F = fields(c), S = { at: 0, day: c.day != null ? c.day : c.cash ? c.cash.days : 0, note: null, tone: '', typed: '' };
    let dead = false;
    const rateOf = (f) => ({ trade: c.trade, cgst: c.gst && c.gst.rate / 2, sgst: c.gst && c.gst.rate / 2, igst: c.gst && c.gst.rate, cash: c.cash && c.cash.rate })[f];
    const label = (f) => T(FIELD[f].n) + (rateOf(f) ? ` (${rateOf(f)}%)` : '');
    function line() { // the days from sale to payment
      const max = Math.max(c.cash.days * 2, S.day, 10), x = (d) => 20 + (300 * d) / max, ok = S.day <= c.cash.days;
      return `<svg viewBox="0 0 340 74" role="img" aria-label="${t('Days since the sale', 'बिक्री के बाद के दिन')}"><rect x="20" y="26" width="${x(c.cash.days) - 20}" height="16" fill="#E4F3EA" stroke="#0F766E" stroke-width="1.5"/><rect x="${x(c.cash.days)}" y="26" width="${320 - x(c.cash.days)}" height="16" fill="#FBE6E3" stroke="#B42318" stroke-width="1.5"/><text x="20" y="64" font-size="13" font-weight="700" fill="currentColor">0</text><text x="${x(c.cash.days)}" y="64" font-size="13" font-weight="700" text-anchor="middle" fill="currentColor">${c.cash.days}</text><circle cx="${x(S.day)}" cy="34" r="11" fill="${ok ? '#0F766E' : '#B42318'}" stroke="#FFFDF9" stroke-width="3"/><text x="${Math.min(300, Math.max(40, x(S.day)))}" y="16" font-size="13" font-weight="700" text-anchor="middle" fill="currentColor">${ok ? t('in time', 'समय पर') : t('late', 'देर से')}</text></svg>`;
    }
    // the price as a paper strip: each discount is a piece cut off its end
    function strip() {
      const w = work(c, S.day), W = 320, x = (v) => (W * v) / w.list, know = (f) => F.indexOf(f) < S.at && F.includes(f);
      const row = (y, keep, gone, a, b, col) => { const k = x(keep), g = x(gone); return `<rect x="10" y="${y}" width="${k.toFixed(1)}" height="34" fill="${col[0]}" stroke="${col[1]}" stroke-width="2"/><text x="${10 + k / 2}" y="${y + 22}" font-size="14" font-weight="800" text-anchor="middle" fill="#1C1B1A">${a}</text>${g > 0 ? `<g class="bild-cut"><rect x="${(16 + k).toFixed(1)}" y="${y + 6}" width="${Math.max(3, g - 6).toFixed(1)}" height="34" fill="#FBE6E3" stroke="#B42318" stroke-width="2" stroke-dasharray="5 4"/></g><text x="${Math.min(326, 10 + k + g / 2).toFixed(1)}" y="${y + 56}" font-size="13" font-weight="700" text-anchor="end" fill="#B42318">${b}</text>` : ''}`; };
      let y = 8, m = row(y, w.list, 0, t('List price', 'सूची मूल्य') + (know('list') ? ' ' + inr(w.list) : ' ?'), '', ['#E3EEF9', '#0369A1']); y += 46;
      if (know('trade')) { m += row(y, w.price, w.trade, know('price') ? t('Bill', 'बिल') + ' ' + inr(w.price) : '?', '− ' + inr(w.trade), ['#E4F3EA', '#0F766E']); y += 64; }
      if (know('cash') && !c.gst) { m += row(y, w.received, w.cash, know('received') ? t('Received', 'मिला') + ' ' + inr(w.received) : '?', w.cash ? '− ' + inr(w.cash) : '', ['#FBF1D3', '#C2410C']); y += w.cash ? 64 : 46; }
      return `<div class="bild-strip"><svg viewBox="0 0 340 ${y}" role="img" aria-label="${t('The price as a strip; each discount is cut off', 'दाम की पट्टी; हर बट्टा उसमें से कटता है')}">${m}</svg></div>`;
    }
    const cal = () => (c.cash.days * 2 <= 20 ? `<div class="bild-cal">${Array.from({ length: c.cash.days * 2 }, (_, i) => i + 1).map((d) => `<button type="button" data-key="bill:day:to:${d}" class="${d > c.cash.days ? 'late' : ''}" aria-pressed="${d === S.day}" aria-label="${t('Pay on day', 'पैसा इस दिन दो:')} ${d}">${d}</button>`).join('')}</div>` : line());
    function draw() {
      const w = work(c, S.day), f = F[S.at], isDay = c.cash && (f === 'cash' || !f);
      const rows = F.filter((x) => x !== 'cash' && x !== 'received'), pay = F.filter((x) => x === 'cash' || x === 'received');
      const row = (x) => { const i = F.indexOf(x); return `<tr class="${i === S.at ? 'now' : ''} ${['price', 'total', 'received'].includes(x) ? 'sum' : ''}"><td colspan="3" style="text-align:left;white-space:normal">${label(x)}</td><td>${i < S.at ? inr(w[x]) : '…'}</td></tr>`; };
      root.innerHTML = `<div class="bild">${strip()}<div class="bild-paper"><h3>${T(c.seller)}</h3><p>${t('Bill to', 'ख़रीदार')}: ${T(c.buyer)}</p>
        <table><thead><tr><th>${t('Goods', 'माल')}</th><th>${t('Qty', 'मात्रा')}</th><th>${t('Price', 'दाम')}</th><th>${t('Amount', 'रक़म')}</th></tr></thead><tbody>${c.lines.map((l) => `<tr><td>${T(l.name)}</td><td>${l.qty}</td><td>${inr(paise(l.rate))}</td><td>${S.at > 0 ? inr(paise(l.qty * l.rate)) : '…'}</td></tr>`).join('')}${rows.map(row).join('')}</tbody></table></div>
        ${c.cash && S.at >= F.indexOf('cash') ? `<div class="bild-paper" style="border-top-color:#0F766E"><h3>${t('On the day of payment', 'पैसा मिलने के दिन')}</h3><p>${t(`${c.cash.rate}% cash discount if paid within ${c.cash.days} days`, `${c.cash.days} दिन के अंदर पैसा दो तो ${c.cash.rate}% नकद बट्टा`)}</p><table><tbody>${pay.map(row).join('')}</tbody></table></div>
        <div class="bild-day" data-key="bill:day"><div style="flex:1 1 100%">${cal()}</div><span>${t(`Buyer pays on day ${S.day}`, `ख़रीदार ${S.day}वें दिन पैसा देता है`)}</span>${isDay && c.cash.days * 2 > 20 ? `<button type="button" data-key="bill:day:less" aria-label="${t('One day earlier', 'एक दिन पहले')}">−</button><button type="button" data-key="bill:day:more" aria-label="${t('One day later', 'एक दिन बाद')}">+</button>` : ''}</div>` : ''}
        ${f ? `<div class="bild-ask" data-key="bill:write:${f}"><label for="bild-in">${label(f)}</label><input id="bild-in" inputmode="decimal" autocomplete="off" placeholder="₹" value="${esc(S.typed)}"><button type="button" class="go" data-key="bill:write:${f}">${t('Write it', 'लिखो')}</button></div>` : ''}
        <p class="bild-note ${S.tone}" aria-live="polite">${S.note ? T(S.note) : f ? T(FIELD[f].h) : ''}</p></div>`;
    }
    function act(k, typed) {
      const [, a, v, to] = k.split(':'), out = [], w = work(c, S.day);
      if (a === 'write') {
        if (v !== F[S.at]) return;
        const p = read(typed); S.typed = typed;
        if (p !== w[v]) { S.tone = 'no'; S.note = p == null ? t2('Write only the number, such as 1500.', 'सिर्फ़ संख्या लिखो, जैसे 1500।') : t2('Not yet. ' + FIELD[v].h.en, 'अभी नहीं। ' + FIELD[v].h.hi); out.push('figure:wrong'); }
        else {
          S.at++; S.typed = ''; S.tone = 'ok'; api.record(api.t(FIELD[v].n) + ' = ' + inr(p));
          const nx = F[S.at]; S.note = nx ? t2(`Right: ${inr(p)}. Next: ${FIELD[nx].h.en}`, `सही: ${inr(p)}। अब: ${FIELD[nx].h.hi}`) : c.cash ? t2(`The bill said ${inr(w.total)}. The cash discount came only now, with the payment.`, `बिल ${inr(w.total)} का था। नकद बट्टे की बात सिर्फ़ अब, पैसा मिलने पर आई।`) : t2(`Bill complete: ${inr(p)}.`, `बिल पूरा: ${inr(p)}।`);
          out.push('filled:' + v); if (v === 'received') out.push(S.day <= c.cash.days ? 'paid:intime' : 'paid:late'); if (!nx) { out.push('bill:done'); api.celebrate(); }
        }
      } else if (a === 'day') {
        if (S.at < F.indexOf('cash')) return; const n = v === 'to' ? +to : S.day + (v === 'more' ? 1 : v === 'less' ? -1 : 0); if (n < 0 || n > 90 || n === S.day) return;
        S.day = n; if (S.at > F.indexOf('cash')) S.at = F.indexOf('cash'); S.tone = ''; S.note = null; S.typed = ''; out.push(n <= c.cash.days ? 'day:intime' : 'day:late');
      } else return;
      draw(); out.forEach((e) => api.emit(e));
      const f = [...root.querySelectorAll('button')].find((x) => x.dataset.key === k), i = root.querySelector('#bild-in');
      if (a === 'day' && f) f.focus({ preventScroll: true }); else if (i) i.focus({ preventScroll: true });
    }
    const go = (b) => { const k = b.dataset.key; if (!api.allowed(k) && !(k.startsWith('bill:day') && api.allowed('bill:day'))) { api.nudge(k); return; } const i = root.querySelector('#bild-in'); act(k, i ? i.value : ''); };
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (b && !dead) go(b); };
    const key = (ev) => { if (ev.key === 'Enter' && ev.target.id === 'bild-in') { ev.preventDefault(); go(ev.target.parentNode.querySelector('button')); } };
    root.addEventListener('click', click); root.addEventListener('keydown', key); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.removeEventListener('keydown', key); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'billdesk', css, validate, keys, mount,
    demo: { seller: t2('Kaveri Fans, wholesaler', 'कावेरी फ़ैन्स, थोक विक्रेता'), buyer: t2('Asha Electricals', 'आशा इलेक्ट्रिकल्स'), lines: [{ name: t2('Table fans', 'टेबल फ़ैन'), qty: 10, rate: 1000 }], trade: 10, gst: { rate: 18, place: 'same' }, cash: { rate: 2, days: 10 }, day: 8 },
    meta: {
      id: 'billdesk', colour: '#0F766E', tier: 'medium', name: t2('Bill desk', 'बिल डेस्क'),
      about: t2('Make a bill: list price, trade discount, GST, then the cash discount that depends on the day of payment.', 'बिल बनाओ: सूची मूल्य, व्यापारिक बट्टा, GST, फिर नकद बट्टा जो पैसा मिलने के दिन पर टिका है।'),
      subjects: 'accountancy 11, business studies 11, mathematics 7–8 (discount and tax)',
      config: "{ seller: {en,hi}, buyer: {en,hi}, lines: [{ name, qty, rate } ×1–4], trade: percent, cash?: { rate, days }, gst?: { rate: 5|12|18|28|40, place: 'same'|'other' }, day?: starting day of payment }",
      targets: ['bill:*', 'bill:write:<field>', 'bill:day', 'bill:day:to:<n>', 'bill:day:less', 'bill:day:more'],
      events: ['filled:<field>', 'figure:wrong', 'bill:done', 'day:intime', 'day:late', 'paid:intime', 'paid:late'],
      notes: 'Fields in order: list, trade, price, cgst + sgst or igst, total, cash, received (only those the config uses). The child types every figure. bill:* opens the whole desk in a guided step. Moving the day after payment asks for the cash discount again.',
    },
  });
})();
