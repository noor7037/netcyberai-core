// Template: Shop book. The step before debit and credit: turning what happens in a business into figures.
//   record: read each event, decide if it belongs in the books, work out its amount in rupees and write it in date order.
//   post:   for each event choose which figures go up or down, and by how much. Nothing is posted until both sides agree.
//   place:  put each figure where it belongs and watch the statement add up by itself, then work out the last figure.
// Whether an event is recorded, and the box an item belongs to, come from the two libraries below, never from a config.
// Money is held in paise. A config cannot state a result; it can only give events and amounts. Config:
//   { mode: 'record', business: text, events: [2-10 of { id, date: 'YYYY-MM-DD', kind: id of KIND, text: {en,hi},
//       amount: rupees | qty + rate, credit?: true }] }            amounts only on kinds that are recorded
//   { mode: 'place', statement: 'position'|'result'|'summary', business: text, opening?: rupees (summary only),
//       items: [3-14 of { id, item: id of ITEM, amount: rupees, name?: {en,hi} }] }
//   { mode: 'post', business: text, items: [3-12 ids of ITEM], start?: { item id: rupees }, events: [1-8 of { id, text: {en,hi},
//       lines: [2-4 of { item, by: rupees, + up or - down }] }] }    every event must keep: assets - liabilities = owner's claim
//   With an opening claim, the figures must agree: assets - liabilities = opening claim + result. validate refuses the rest.
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  // ---- which events are recorded. dir: +1 money comes in, -1 money goes out, 0 no money moves
  const KIND = {
    invest: { rec: true, dir: 1, why: t2('The owner puts money into the business: a money event of this business.', 'मालिक व्यवसाय में पैसा लगाता है: यह इसी व्यवसाय की पैसों वाली घटना है।') },
    loan: { rec: true, dir: 1, why: t2('Borrowed money comes in and must be paid back, so it is recorded.', 'उधार का पैसा आया है और लौटाना है, इसलिए दर्ज होगा।') },
    sell: { rec: true, dir: 1, why: t2('A sale to a customer is an external event with a money value.', 'ग्राहक को बिक्री बाहरी घटना है और उसका पैसों में मूल्य है।') },
    receive: { rec: true, dir: 1, why: t2('Money received from outside is recorded.', 'बाहर से मिला पैसा दर्ज होता है।') },
    buy: { rec: true, dir: -1, why: t2('A purchase from an outsider has a money value, so it is recorded.', 'बाहर वाले से की गई ख़रीद का पैसों में मूल्य है, इसलिए दर्ज होगी।') },
    pay: { rec: true, dir: -1, why: t2('A payment by the business is recorded.', 'व्यवसाय का किया भुगतान दर्ज होता है।') },
    withdraw: { rec: true, dir: -1, why: t2('The owner takes money out of the business, so the business records it.', 'मालिक व्यवसाय से पैसा निकालता है, इसलिए व्यवसाय इसे दर्ज करता है।') },
    transfer: { rec: true, dir: 0, why: t2('Goods move from one wing of the business to another: an internal event with a money value.', 'माल व्यवसाय के एक हिस्से से दूसरे में जाता है: आंतरिक घटना, जिसका पैसों में मूल्य है।') },
    appoint: { rec: false, why: t2('Important, but a person or a promise has no amount in rupees yet. Salary is recorded when it falls due.', 'ज़रूरी है, पर इंसान या वादे की अभी रुपयों में कोई रक़म नहीं। वेतन तब दर्ज होगा जब वह देना बनेगा।') },
    policy: { rec: false, why: t2('A decision or a change of plan is not a money transaction.', 'फ़ैसला या योजना बदलना पैसों का लेन-देन नहीं है।') },
    talk: { rec: false, why: t2('Praise, talk or an enquiry has no amount in rupees.', 'तारीफ़, बातचीत या पूछताछ की रुपयों में कोई रक़म नहीं होती।') },
    personal: { rec: false, why: t2('The owner used personal money for a personal need. The business is a separate entity.', 'मालिक ने अपने निजी पैसे से निजी काम किया। व्यवसाय उससे अलग इकाई है।') },
  };
  // ---- what each item is
  const CLS = {
    nca: { n: t2('Non-current asset', 'ग़ैर-चालू परिसंपत्ति'), d: t2('kept and used for more than a year', 'एक साल से ज़्यादा रखी और इस्तेमाल की जाती है') },
    ca: { n: t2('Current asset', 'चालू परिसंपत्ति'), d: t2('cash, or turns into cash within 12 months', 'नकद है, या 12 महीने में नकद बन जाएगी') },
    ncl: { n: t2('Non-current liability', 'ग़ैर-चालू देयता'), d: t2('owed, but payable after more than 12 months', 'चुकाना है, पर 12 महीने के बाद') },
    cl: { n: t2('Current liability', 'चालू देयता'), d: t2('owed and payable within 12 months', '12 महीने के अंदर चुकाना है') },
    revenue: { n: t2('Revenue', 'आगम'), d: t2('earned from the regular business', 'रोज़ के व्यवसाय से कमाया') },
    expense: { n: t2('Expense', 'व्यय'), d: t2('used up to earn the revenue', 'आगम कमाने में लग गया') },
    gain: { n: t2('Gain', 'अभिलाभ'), d: t2('a profit outside the regular business', 'रोज़ के व्यवसाय से अलग हुआ फ़ायदा') },
    loss: { n: t2('Loss', 'हानि'), d: t2('value gone with nothing received for it', 'मूल्य चला गया और बदले में कुछ नहीं मिला') },
    drawings: { n: t2('Drawings', 'आहरण'), d: t2('taken out by the owner for personal use', 'मालिक ने निजी इस्तेमाल के लिए निकाला') },
    capital: { n: t2('Capital', 'पूँजी'), d: t2('put in by the owner', 'मालिक ने लगाया') },
  };
  const ITEM = {
    cash: ['ca', 'Cash in hand', 'हाथ में नकद'], bank: ['ca', 'Cash at bank', 'बैंक में नकद'], stock: ['ca', 'Closing stock', 'अंतिम स्टॉक'], debtors: ['ca', 'Debtors', 'देनदार'],
    billsreceivable: ['ca', 'Bills receivable', 'प्राप्य बिल'], prepaid: ['ca', 'Rent paid in advance', 'पहले से दिया किराया'],
    furniture: ['nca', 'Furniture', 'फ़र्नीचर'], machinery: ['nca', 'Machinery', 'मशीनरी'], land: ['nca', 'Land and building', 'भूमि और भवन'], vehicle: ['nca', 'Delivery van', 'डिलीवरी वैन'],
    computer: ['nca', 'Computers', 'कंप्यूटर'], ac: ['nca', 'Air-conditioners', 'एयर-कंडीशनर'], software: ['nca', 'Computer software', 'कंप्यूटर सॉफ़्टवेयर'], goodwill: ['nca', 'Goodwill', 'ख्याति'], patents: ['nca', 'Patents', 'पेटेंट'],
    longloan: ['ncl', 'Bank loan for 5 years', '5 साल का बैंक ऋण'], debentures: ['ncl', 'Debentures payable after 7 years', '7 साल बाद देय ऋणपत्र'],
    creditors: ['cl', 'Creditors', 'लेनदार'], billspayable: ['cl', 'Bills payable', 'देय बिल'], overdraft: ['cl', 'Bank overdraft', 'बैंक अधिविकर्ष'], salarydue: ['cl', 'Salary still to be paid', 'बाक़ी वेतन'],
    sales: ['revenue', 'Sales', 'विक्रय'], commission: ['revenue', 'Commission earned', 'कमाया कमीशन'], interestearned: ['revenue', 'Interest earned', 'कमाया ब्याज'], fees: ['revenue', 'Fees earned', 'कमाई फ़ीस'],
    goodssold: ['expense', 'Cost of the goods sold', 'बिके माल की लागत'], rent: ['expense', 'Rent', 'किराया'], salary: ['expense', 'Salary', 'वेतन'], light: ['expense', 'Light and water', 'बिजली और पानी'], phone: ['expense', 'Telephone', 'टेलीफ़ोन'], depreciation: ['expense', 'Depreciation', 'मूल्यह्रास'], interestpaid: ['expense', 'Interest on loan', 'ऋण पर ब्याज'],
    gainasset: ['gain', 'Gain on sale of old furniture', 'पुराने फ़र्नीचर की बिक्री पर अभिलाभ'], courtcase: ['gain', 'Money won in a court case', 'अदालत के केस में मिली रक़म'],
    fire: ['loss', 'Goods lost in a fire', 'आग में नष्ट माल'], theft: ['loss', 'Goods or cash stolen', 'चोरी हुआ माल या नकद'], lossasset: ['loss', 'Loss on sale of old machine', 'पुरानी मशीन की बिक्री पर हानि'],
    drawings: ['drawings', 'Cash taken home by the owner', 'मालिक घर ले गया नकद'], capital: ['capital', 'Capital brought in', 'लगाई गई पूँजी'],
  };
  // ---- the boxes of each statement. of: the classes that belong; col: colour; side: 1 adds, -1 takes away
  const ST = {
    position: { boxes: { nca: ['nca'], ca: ['ca'], ncl: ['ncl'], cl: ['cl'] }, bars: [[['nca', 'ca'], ['ncl', 'cl'], 'claim']] },
    result: { boxes: { revenue: ['revenue'], expense: ['expense'], gain: ['gain'], loss: ['loss'], none: ['nca', 'ca', 'ncl', 'cl', 'drawings', 'capital'] }, bars: [[['revenue', 'gain'], ['expense', 'loss'], 'net']] },
    summary: { boxes: { earned: ['revenue', 'gain'], used: ['expense', 'loss'], owns: ['nca', 'ca'], owes: ['ncl', 'cl'] }, bars: [[['earned'], ['used'], 'net'], [['owns'], ['owes'], 'claim']] },
  };
  const BOX = Object.assign({
    none: { n: t2('Not in the result', 'नतीजे में नहीं'), d: t2('assets, liabilities, capital, drawings', 'परिसंपत्ति, देयता, पूँजी, आहरण') },
    earned: { n: t2('Earned', 'कमाया'), d: t2('income of the month', 'महीने की आय') }, used: { n: t2('Used up', 'ख़र्च हो गया'), d: t2('expenses of the month', 'महीने के व्यय') },
    owns: { n: t2('Owns', 'पास है'), d: t2('assets on the last day', 'आख़िरी दिन की परिसंपत्तियाँ') }, owes: { n: t2('Owes', 'चुकाना है'), d: t2('liabilities on the last day', 'आख़िरी दिन की देयताएँ') },
  }, CLS);
  const FILL = { nca: ['#E3EEF9', '#0369A1'], ca: ['#E4F3EA', '#0F766E'], ncl: ['#FBE6E3', '#B42318'], cl: ['#FBF1D3', '#C2410C'], revenue: ['#E4F3EA', '#0F766E'], gain: ['#E3EEF9', '#0369A1'], expense: ['#FBF1D3', '#C2410C'], loss: ['#FBE6E3', '#B42318'], none: ['#FFFDF9', '#1C1B1A'], earned: ['#E4F3EA', '#0F766E'], used: ['#FBF1D3', '#C2410C'], owns: ['#E3EEF9', '#0369A1'], owes: ['#FBE6E3', '#B42318'] };
  const REM = { claim: [t2("Owner's claim", 'मालिक का दावा'), t2('Owes more than it owns', 'जितना है उससे ज़्यादा चुकाना है')], net: [t2('Profit', 'लाभ'), t2('Loss', 'हानि')] };

  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const paise = (r) => Math.round(r * 100);
  const grp = (n) => { const s = String(n); return s.length < 4 ? s : s.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',') + ',' + s.slice(-3); };
  const inr = (p) => { const a = Math.abs(p), r = Math.floor(a / 100), q = a % 100; return (p < 0 ? '−' : '') + '₹' + grp(r) + (q ? '.' + String(q).padStart(2, '0') : ''); };
  const read = (s) => { const x = String(s).replace(/[₹,\s]/g, ''); return /^\d+(\.\d{1,2})?$/.test(x) ? paise(+x) : null; };
  const valOf = (e) => paise(e.amount != null ? e.amount : e.qty * e.rate);
  const boxOf = (c, id) => { const cl = ITEM[c.items.find((x) => x.id === id).item][0]; return Object.keys(ST[c.statement].boxes).find((b) => ST[c.statement].boxes[b].includes(cl)); };
  const sumOf = (c, cls) => c.items.reduce((s, x) => s + (cls.includes(ITEM[x.item][0]) ? paise(x.amount) : 0), 0);
  const okText = (x) => !!(x && typeof x.en === 'string' && x.en.trim() && typeof x.hi === 'string' && x.hi.trim());
  const okMoney = (v) => typeof v === 'number' && isFinite(v) && v > 0 && v <= 1e9 && Math.abs(v * 100 - Math.round(v * 100)) < 1e-6;
  const ID = /^[a-z0-9][a-z0-9-]{0,30}$/;

  // assets - liabilities - (capital - drawings + revenue - expenses + gains - losses); zero when the books agree
  const SIGN = { nca: 1, ca: 1, ncl: -1, cl: -1, capital: -1, drawings: 1, revenue: -1, expense: 1, gain: -1, loss: 1 };
  const net = (b) => Object.keys(b).reduce((s, k) => s + SIGN[ITEM[k][0]] * b[k], 0);
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    const e = [], ids = new Set(), one = (x, w) => { if (!x || !ID.test(x.id || '')) e.push(w + ': id'); else if (ids.has(x.id)) e.push(w + ': duplicate id ' + x.id); else ids.add(x.id); };
    if (!okText(c.business)) e.push('business: needs en and hi');
    if (c.mode === 'record') {
      if (!Array.isArray(c.events) || c.events.length < 2 || c.events.length > 10) return [...e, 'events: 2 to 10'];
      c.events.forEach((x, i) => {
        const w = `event ${i + 1}`; one(x, w);
        if (!has(KIND, x.kind)) { e.push(`${w}: kind must be one of ${Object.keys(KIND).join(', ')}`); return; }
        if (!/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(x.date || '')) e.push(w + ': date must be YYYY-MM-DD');
        if (!okText(x.text)) e.push(w + ': text needs en and hi');
        if (KIND[x.kind].rec) { if (!(x.amount != null ? okMoney(x.amount) && x.qty == null : okMoney(x.qty) && okMoney(x.rate))) e.push(w + ': give amount, or qty and rate'); }
        else if (x.amount != null || x.qty != null || x.credit) e.push(`${w}: a ${x.kind} event has no amount in the books`);
      });
    } else if (c.mode === 'place') {
      if (!has(ST, c.statement)) return [...e, 'statement must be position, result or summary'];
      if (!Array.isArray(c.items) || c.items.length < 3 || c.items.length > 14) return [...e, 'items: 3 to 14'];
      const allowed = Object.values(ST[c.statement].boxes).flat();
      c.items.forEach((x, i) => {
        const w = `item ${i + 1}`; one(x, w);
        if (!has(ITEM, x.item)) e.push(`${w}: item must be one of ${Object.keys(ITEM).join(', ')}`);
        else if (!allowed.includes(ITEM[x.item][0])) e.push(`${w}: ${x.item} has no box in a ${c.statement} statement`);
        if (!okMoney(x.amount)) e.push(w + ': amount');
        if (x.name && !okText(x.name)) e.push(w + ': name needs en and hi');
      });
      if (c.opening != null) {
        if (c.statement !== 'summary') e.push('opening is only for a summary');
        else if (!e.length) { const lhs = sumOf(c, ['nca', 'ca']) - sumOf(c, ['ncl', 'cl']), rhs = paise(c.opening) + sumOf(c, ['revenue', 'gain']) - sumOf(c, ['expense', 'loss']); if (lhs !== rhs) e.push(`the figures do not agree: owner's claim ${lhs / 100}, opening claim plus result ${rhs / 100}`); }
      }
    } else if (c.mode === 'post') {
      if (!Array.isArray(c.items) || c.items.length < 3 || c.items.length > 12 || new Set(c.items).size !== c.items.length || !c.items.every((x) => has(ITEM, x))) return [...e, 'items: 3 to 12 different ids of ' + Object.keys(ITEM).join(', ')];
      if (!Array.isArray(c.events) || !c.events.length || c.events.length > 8) return [...e, 'events: 1 to 8'];
      const b = {}; c.items.forEach((x) => { b[x] = 0; });
      Object.entries(c.start || {}).forEach(([k, v]) => { if (!c.items.includes(k) || !okMoney(v)) e.push('start: ' + k); else b[k] = paise(v); });
      if (net(b)) e.push('start: assets - liabilities do not equal the owner\'s claim');
      c.events.forEach((x, i) => {
        const w = `event ${i + 1}`; one(x, w); if (!okText(x.text)) e.push(w + ': text needs en and hi');
        if (!Array.isArray(x.lines) || x.lines.length < 2 || x.lines.length > 4 || !x.lines.every((l) => c.items.includes(l.item) && okMoney(Math.abs(l.by)))) { e.push(w + ': 2 to 4 lines of { item, by }'); return; }
        x.lines.forEach((l) => { b[l.item] += paise(l.by); if (b[l.item] < 0) e.push(`${w}: ${l.item} falls below zero`); });
        if (net(b)) e.push(w + ': the two sides do not agree');
      });
    } else e.push('mode must be record, place or post');
    return e;
  }
  const asks = (c) => ST[c.statement].bars.map((b) => b[2]);
  function keys(c) {
    if (c.mode === 'record') return { targets: ['book:*', ...c.events.map((x) => 'book:event:' + x.id), 'book:event:*', 'book:record', 'book:leave', 'book:amount'], events: [...c.events.flatMap((x) => ['picked:' + x.id, (KIND[x.kind].rec ? 'written:' : 'left:') + x.id]), 'decided:right', 'decided:wrong', 'amount:wrong', 'done:all'] };
    if (c.mode === 'post') return { targets: ['post:*', ...c.items.map((x) => 'post:pick:' + x), 'post:pick:*', ...c.items.flatMap((x) => ['post:up:' + x, 'post:down:' + x]), 'post:up:*', 'post:down:*', 'post:amount', 'post:clear', 'post:enter'], events: [...c.items.map((x) => 'looked:' + x), ...c.items.flatMap((x) => ['line:up:' + x, 'line:down:' + x]), 'line:written', ...c.events.map((x) => 'posted:' + x.id), 'posted:all', 'post:wrong'] };
    return { targets: ['place:*', ...c.items.map((x) => 'place:item:' + x.id), 'place:item:*', ...Object.keys(ST[c.statement].boxes).map((b) => 'place:box:' + b), 'place:box:*', ...asks(c).map((a) => 'place:answer:' + a)], events: [...c.items.flatMap((x) => ['picked:' + x.id, 'placed:' + x.id]), 'misplaced', 'placed:all', ...asks(c).map((a) => 'answered:' + a), 'answer:wrong'] };
  }
  const css = `
.shbk { display: flex; flex-direction: column; gap: 12px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); } .shbk > * { flex: 0 0 auto; }
.shbk svg.mini { width: 48px; height: 32px; flex: 0 0 auto; } .shbk .shbk-tray button { width: calc(33.3% - 6px); text-align: center; padding: 6px; font-size: 14px; } .shbk-tray svg { display: block; width: 72px; margin: 0 auto 2px; }
.shbk-cal { display: grid; grid-template-columns: repeat(auto-fill, minmax(64px, 1fr)); gap: 8px; } .shbk .shbk-cal button { padding: 0 0 6px; text-align: center; border-radius: 8px; overflow: hidden; background: #FFFDF9; color: #1C1B1A; } .shbk-cal i { display: block; height: 11px; background: #B42318; } .shbk-cal b { display: block; font-size: 21px; line-height: 1.2; } .shbk-cal small { font-size: 13px; font-weight: 700; } .shbk .shbk-cal button[aria-pressed="true"] { background: #FBF1D3; box-shadow: 0 0 0 2px #E8702A; } .shbk .shbk-cal button:disabled { opacity: 1; background: #E4F3EA; }
.shbk-scene { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 14px; padding: 8px 10px; color: #1C1B1A; } .shbk-scene svg { display: block; width: 100%; max-width: 460px; margin: auto; } .shbk-scene p { margin: 8px 0 2px; font-weight: 700; } .shbk-in { animation: shbk-l 1.1s ease-out; } .shbk-out { animation: shbk-r 1.1s ease-out; } @keyframes shbk-l { from { transform: translateX(70px); } } @keyframes shbk-r { from { transform: translateX(-60px); } }
.shbk-ledger { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-top: 8px solid #B42318; border-radius: 4px 12px 12px 4px; padding: 8px 0 0; color: #1C1B1A; } .shbk-ledger > p { margin: 0 12px 4px; font-weight: 800; } .shbk-ledger table { width: 100%; border-collapse: collapse; font-size: 15px; } .shbk-ledger td { border-bottom: 1px solid #0369A1; padding: 7px 8px; } .shbk-ledger td:first-child { width: 62px; white-space: nowrap; border-right: 2px solid #B42318; } .shbk-ledger td:last-child { text-align: right; font-weight: 800; white-space: nowrap; border-left: 2px solid #B42318; width: 84px; } .shbk-ledger tr.new td { animation: shbk-w .9s ease-out; } @keyframes shbk-w { from { background: #FBF1D3; } }
.shbk-slip { background: #FBF1D3; border: 1.5px solid #C2410C; border-left-width: 7px; border-radius: 4px 12px 12px 4px; padding: 8px 12px; color: #1C1B1A; } .shbk-slip p { margin: 2px 0 8px; font-weight: 800; } .shbk-slip small { font-size: 13px; font-weight: 700; }
.shbk-area { border-radius: 14px; border: 1.5px solid #E7E1D6; background: #FFFDF9; color: #1C1B1A; overflow: hidden; } .shbk-area > p { margin: 0; padding: 6px 10px; font-weight: 800; font-size: 14px; } .shbk-area.pins { background: #E7E1D6; } .shbk-area > div { display: grid; grid-template-columns: repeat(3, 1fr); } .shbk-area.pins > div { gap: 6px; padding: 0 6px 6px; } @media (min-width: 700px) { .shbk-area > div { grid-template-columns: repeat(6, 1fr); } }
.shbk .shbk-area button { position: relative; border: 0; border-radius: 0; background: #FFFDF9; color: #1C1B1A; text-align: center; padding: 6px 2px; font-size: 13px; font-weight: 600; line-height: 1.2; display: flex; flex-direction: column; } .shbk .shbk-area button:disabled { opacity: 1; } .shbk-area.pins button { border-radius: 4px !important; } .shbk-area svg { width: 92%; margin: 0 auto; } .shbk-area.shelf svg { border-bottom: 5px solid #C2410C; } .shbk-area b { font-size: 14px; margin-top: auto; } .shbk-area em { font-style: normal; font-weight: 800; color: #C2410C; } .shbk .shbk-area button[aria-pressed="true"] { background: #FBF1D3; box-shadow: inset 0 0 0 2.5px #E8702A; } .shbk-area svg.moved { animation: shbk-j .7s ease-out; } @keyframes shbk-j { 0% { transform: translateY(-14px); } 60% { transform: translateY(3px); } }
.shbk-sum { margin: 4px 6px; text-align: center; font-weight: 800; color: #1C1B1A; } .shbk-sum small { font-size: 13px; font-weight: 600; }
.shbk button { min-height: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 8px 14px; font: inherit; font-weight: 700; cursor: pointer; text-align: left; }
.shbk button:disabled { opacity: .55; cursor: default; }
.shbk button[aria-pressed="true"] { border-color: #E8702A; background: #FBF1D3; color: #1C1B1A; }
.shbk-row { display: flex; flex-wrap: wrap; gap: 8px; } .shbk-row .go { background: #0F766E; border-color: #0F766E; color: #fff; }
.shbk-h { margin: 0; font-weight: 800; font-size: 17px; }
.shbk-list { display: grid; gap: 8px; } @media (min-width: 700px) { .shbk-list { grid-template-columns: 1fr 1fr; } }
.shbk-list button { font-weight: 600; } .shbk-list small, .shbk-tray small { display: block; font-size: 13px; color: var(--ink-2); font-weight: 600; }
.shbk-list button[aria-pressed="true"] small, .shbk-tray button[aria-pressed="true"] small { color: #1C1B1A; }
.shbk-book { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-left: 6px solid #E8702A; border-radius: 12px; padding: 10px; color: #1C1B1A; }
.shbk-book table { width: 100%; border-collapse: collapse; font-size: 15px; } .shbk-book th { text-align: left; font-size: 13px; padding: 4px; border-bottom: 2px solid #1C1B1A; } .shbk-book td { padding: 7px 4px; border-bottom: 1px solid #E7E1D6; vertical-align: top; }
.shbk-book td:first-child { white-space: nowrap; } .shbk-book td:last-child, .shbk-book th:last-child { text-align: right; white-space: nowrap; font-weight: 700; font-variant-numeric: tabular-nums; }
.shbk-book tr.new td { animation: shbk-in .5s ease-out; } @keyframes shbk-in { from { background: #FBF1D3; transform: translateY(-6px); } }
.shbk-ln { display: flex; gap: 8px; align-items: center; border: 1.5px solid var(--line); border-left: 6px solid; border-radius: 12px; padding: 6px 8px; background: var(--surface); } .shbk-ln span { flex: 1; font-weight: 600; line-height: 1.25; } .shbk-ln span b { display: block; } .shbk-ln button { min-width: 44px; text-align: center; font-size: 18px; padding: 0; }
.shbk-ask { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 10px; border: 1.5px dashed #E8702A; border-radius: 14px; } .shbk-ask label { font-weight: 700; flex: 1 1 100%; }
.shbk input { min-height: 44px; width: 150px; border-radius: 12px; border: 1.5px solid var(--ink-2); background: var(--surface); color: var(--ink); padding: 0 12px; font: inherit; font-size: 18px; font-weight: 700; }
.shbk-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; } .shbk-note.ok { background: #E4F3EA; color: #1C1B1A; } .shbk-note.no { background: #FBE6E3; color: #1C1B1A; }
.shbk-tray { display: flex; flex-wrap: wrap; gap: 8px; }
.shbk-boxes { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.shbk .shbk-box { border-width: 2px; color: #1C1B1A; display: flex; flex-direction: column; align-items: stretch; justify-content: flex-start; font-weight: 600; font-size: 14px; padding: 10px; } .shbk-box b { font-size: 16px; } .shbk-box i { font-style: normal; font-size: 13px; }
.shbk-box span { display: flex; justify-content: space-between; gap: 6px; border-top: 1px solid rgba(28,27,26,.18); padding-top: 4px; margin-top: 4px; } .shbk-box span em { font-style: normal; font-weight: 700; white-space: nowrap; } .shbk-box .sum { font-weight: 800; border-top: 2px solid #1C1B1A; }
.shbk-bars { background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 14px; padding: 8px; } .shbk-bars svg { display: block; width: 100%; max-width: 460px; margin: auto; } .shbk-bars rect { transition: all .4s ease; }
@media (prefers-reduced-motion: reduce) { .shbk * { animation: none !important; transition: none !important; } }`;

  // ---- drawings, each in a 96 x 64 space standing on y = 62; n (0 to 6) is how much there is
  const q = (d, f, st, w) => `<path d="${d}" fill="${f || 'none'}" stroke="${st || '#1C1B1A'}" stroke-width="${w || 1.8}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const rc = (x, y, w, h, f, st) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${f}" stroke="${st || '#1C1B1A'}" stroke-width="1.8"/>`;
  const each = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const rs = (x, y, z) => `<text x="${x}" y="${y}" font-size="${z || 12}" font-weight="800" text-anchor="middle" fill="#1C1B1A">₹</text>`;
  const notes = (n) => each(n, (i) => { const x = 4 + (i % 3) * 31, y = 50 - Math.floor(i / 3) * 20; return rc(x, y, 27, 12, '#E4F3EA', '#0F766E') + rc(x, y - 5, 27, 12, '#E4F3EA', '#0F766E') + rs(x + 13.5, y + 5, 10); });
  const man = (x, y, f) => `<circle cx="${x}" cy="${y}" r="9" fill="#FFFDF9" stroke="#1C1B1A" stroke-width="1.8"/>` + q(`M${x - 16} ${y + 34}v-8c0-9 7-14 16-14s16 5 16 14v8z`, f || '#E3EEF9');
  const paper = (x, y, f, st) => q(`M${x} ${y}h26v36l-4-3-4 3-5-3-5 3-4-3-4 3z`, f, st) + q(`M${x + 5} ${y + 17}h16M${x + 5} ${y + 24}h10`, 'none', st, 1.5) + rs(x + 13, y + 13, 11);
  const papers = (n, f, st) => each(n, (i) => paper(6 + i * (n > 1 ? 56 / (n - 1) : 0) + (n > 1 ? 0 : 28), 14 + (i % 2) * 8, f, st));
  const DRAW = {
    cash: notes, bank: (n) => q('M14 26L48 6l34 20z', '#FBF1D3') + each(4, (i) => rc(20 + i * 17, 28, 6, 24, '#FFFDF9')) + rc(12, 53, 72, 8, '#FBF1D3') + (n ? rs(48, 22, 12) : ''),
    stock: (n) => each(n, (i) => { const x = 5 + (i % 3) * 30, y = 40 - Math.floor(i / 3) * 24; return rc(x, y, 26, 22, '#FBF1D3', '#C2410C') + q(`M${x + 13} ${y}v22`, 'none', '#C2410C'); }),
    furniture: (n) => (n ? q('M8 24h80v8H8zM14 32v30M82 32v30M54 32v18h24V32', '#FBF1D3', '#C2410C', 2) + q('M62 41h8', 'none', '#C2410C') : ''),
    machinery: (n) => (n ? rc(12, 52, 72, 10, '#E3EEF9', '#0369A1') + q('M66 52V20H24v12h8v8M66 20h10v32', '#E3EEF9', '#0369A1', 2) + q('M32 40v12', 'none', '#1C1B1A', 2.4) + '<circle cx="78" cy="30" r="9" fill="#FFFDF9" stroke="#0369A1" stroke-width="2"/>' : ''),
    vehicle: (n) => (n ? q('M8 50V22h48v28zM56 30h18l12 12v8H56z', '#E3EEF9', '#0369A1', 2) + '<circle cx="24" cy="54" r="7" fill="#FFFDF9" stroke="#1C1B1A" stroke-width="2"/><circle cx="70" cy="54" r="7" fill="#FFFDF9" stroke="#1C1B1A" stroke-width="2"/>' : ''),
    land: (n) => (n ? q('M16 62V28L48 8l32 20v34z', '#FBF1D3') + rc(40, 42, 16, 20, '#FFFDF9') : ''),
    debtors: (n) => (n ? man(26, 22, '#E4F3EA') + paper(56, 18, '#E4F3EA', '#0F766E') : ''),
    creditors: (n) => papers(Math.min(n, 4), '#FBF1D3', '#C2410C'),
    longloan: (n) => (n ? q('M10 26L36 10l26 16z', '#FBE6E3', '#B42318') + each(3, (i) => rc(16 + i * 16, 28, 6, 22, '#FFFDF9', '#B42318')) + rc(8, 51, 56, 8, '#FBE6E3', '#B42318') + rc(66, 34, 24, 26, '#FFFDF9', '#B42318') + rs(78, 51, 13) : ''),
    capital: (n) => (n ? man(26, 22, '#EFE9FB') + q('M54 34h34v24H54zM54 34l5-9h24l5 9', '#EFE9FB', '#6D28D9', 2) + rs(71, 51, 13) : ''),
    drawings: (n) => (n ? q('M50 34L72 14l20 20v28H50z', '#EFE9FB', '#6D28D9', 2) + rc(66, 46, 11, 16, '#FFFDF9', '#6D28D9') + q('M6 46h32M30 38l9 8-9 8', 'none', '#C2410C', 3) + rs(20, 38, 13) : ''),
    sales: (n) => papers(Math.min(n, 4), '#E3EEF9', '#0369A1'),
    goodssold: (n) => (n ? q('M14 34h50v26H14zM14 34l-8-11M64 34l8-11', '#FFFDF9', '#B42318', 2) + q('M70 46h20M84 40l7 6-7 6', 'none', '#B42318', 2.6) : ''),
    rent: (n) => (n ? q('M12 62V30h46v32zM8 30l5-14h44l5 14z', '#FBE6E3', '#B42318', 2) + '<circle cx="74" cy="34" r="8" fill="none" stroke="#1C1B1A" stroke-width="2.4"/>' + q('M74 42v18M74 52h7M74 58h6', 'none', '#1C1B1A', 2.4) : ''),
    salary: (n) => (n ? man(28, 22, '#FBE6E3') + rc(54, 38, 34, 18, '#E4F3EA', '#0F766E') + rs(71, 52, 13) : ''),
    light: (n) => (n ? '<circle cx="48" cy="26" r="17" fill="#FBF1D3" stroke="#C2410C" stroke-width="2"/>' + rc(41, 43, 14, 10, '#E7E1D6') + q('M42 57h12', 'none', '#1C1B1A', 2.4) : ''),
    theft: (n) => (n ? rc(26, 32, 34, 28, '#FBE6E3', '#B42318') + q('M34 32V20c0-14 20-14 20 0', 'none', '#B42318', 3) + q('M44 34l-6 9 9 4-6 12', 'none', '#1C1B1A', 2.4) : ''),
    fire: (n) => (n ? q('M48 6c4 14 22 20 22 36a22 20 0 0 1-44 0c0-10 8-12 10-20 6 4 8 8 8 12 6-8 6-18 4-28z', '#FBE6E3', '#B42318', 2) : ''),
    fees: (n) => (n ? '<circle cx="28" cy="42" r="18" fill="none" stroke="#1C1B1A" stroke-width="2.4"/>' + q('M28 24v36M10 42h36M16 30l24 24M40 30L16 54', 'none', '#1C1B1A', 1) + q('M56 58l22-24a9 9 0 1 1 8 8L62 62z', '#E3EEF9', '#0369A1', 2) : ''),
    commission: (n) => (n ? paper(14, 16, '#E3EEF9', '#0369A1') + rc(50, 36, 36, 18, '#E4F3EA', '#0F766E') + rs(68, 50, 13) : ''),
  };
  const BY = { nca: 'furniture', ca: 'cash', ncl: 'longloan', cl: 'creditors', revenue: 'sales', expense: 'salary', gain: 'commission', loss: 'theft', capital: 'capital', drawings: 'drawings' };
  const pic = (item, n, cl) => `<svg viewBox="0 0 96 64" class="${cl || ''}" aria-hidden="true">${(DRAW[item] || DRAW[BY[ITEM[item][0]]])(n)}</svg>`;
  // who stands on the other side of each kind of event, what comes in and what goes out
  const MOVE = { invest: ['capital', 'cash', ''], loan: ['bank', 'cash', 'longloan'], sell: ['', 'cash', 'stock'], receive: ['', 'cash', ''], buy: ['', 'stock', 'cash'], pay: ['', '', 'cash'], withdraw: ['drawings', '', 'cash'], transfer: ['land', '', 'stock'], appoint: ['', '', ''], policy: ['', '', ''], talk: ['', '', ''], personal: ['', '', ''] };
  const put = (item, n, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k || 1})">${(DRAW[item] || DRAW[BY[ITEM[item][0]]])(n)}</g>`;

  function mount(root, c, api) {
    const t = (en, hi) => esc(api.t({ en, hi })), T = (x) => esc(api.t(x));
    const S = { cur: null, ok: {}, said: null, note: null, tone: '', ans: {}, last: null, typed: '', at: 0, lines: [], pick: null };
    let dead = false;
    const btn = (key, html, o = {}) => `<button type="button" data-key="${esc(key)}"${o.on == null ? '' : ` aria-pressed="${!!o.on}"`}${o.off ? ' disabled' : ''}${o.al ? ` aria-label="${esc(o.al)}"` : ''} class="${o.cls || ''}"${o.st ? ` style="${o.st}"` : ''}>${html}</button>`;
    const note = (def) => `<p class="shbk-note ${S.tone}" aria-live="polite">${S.note ? S.note.map(T).join(' ') : def}</p>`;
    const ask = (key, label) => `<div class="shbk-ask" data-key="${key}"><label for="shbk-in">${label}</label><input id="shbk-in" inputmode="decimal" autocomplete="off" value="${esc(S.typed)}" placeholder="₹">${btn(key, t('Write it', 'लिखो'), { cls: 'go' })}</div>`;
    const day = (d) => { const [, m, x] = d.split('-'); return +x + ' ' + api.t(t2('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec', 'जन फ़र मार्च अप्रैल मई जून जुल अग सित अक्टू नव दिस')).split(' ')[+m - 1]; };

    function scene(x) {
      const [who, IN, OUT] = MOVE[x.kind], inn = x.credit && x.kind === 'sell' ? 'debtors' : x.kind === 'buy' && x.thing ? x.thing : IN, out = x.credit && x.kind === 'buy' ? 'creditors' : OUT;
      const shop = q('M8 128V62h92v66z', '#FBF1D3', '#C2410C', 2) + q('M2 62l10-24h84l10 24z', '#E8702A', '#C2410C', 2) + q('M29 62v-24M54 62v-24M79 62v-24', 'none', '#FFFDF9', 3) + rc(20, 84, 28, 44, '#FFFDF9', '#C2410C') + rc(58, 78, 32, 24, '#E3EEF9', '#C2410C');
      const arrow = (y, dir, col, it) => `<g class="${dir < 0 ? 'shbk-in' : 'shbk-out'}">${put(it, 3, 128, y - 48, .82)}</g>` + q(dir < 0 ? `M218 ${y + 12}H116M126 ${y + 5}l-10 7 10 7` : `M116 ${y + 12}H218M208 ${y + 5}l10 7-10 7`, 'none', col, 3);
      let m = '';
      if (inn) m += arrow(out ? 50 : 82, -1, '#0F766E', inn); if (out) m += arrow(out === 'longloan' || inn ? 112 : 82, 1, '#C2410C', out);
      if (x.kind === 'appoint') m = q('M116 92h34l12 8 12-8h34', 'none', '#1C1B1A', 4) + '<circle cx="162" cy="96" r="9" fill="#FBF1D3" stroke="#1C1B1A" stroke-width="2"/>';
      if (x.kind === 'talk' || x.kind === 'policy') m = q('M120 30h98v44h-34l-16 16v-16h-48z', '#FFFDF9', '#1C1B1A', 2) + q('M134 46h70M134 58h46', 'none', '#6D28D9', 3);
      if (x.kind === 'personal') m = put('drawings', 1, 122, 48) ;
      const person = who && who !== 'capital' && who !== 'drawings' ? put(who, 3, 232, 62, 1) : man(278, 70, x.kind === 'invest' || x.kind === 'withdraw' || x.kind === 'personal' ? '#EFE9FB' : '#E3EEF9') + rc(262, 104, 32, 24, '#E7E1D6');
      return `<svg viewBox="0 0 330 140" role="img" aria-label="${T(x.text)}">${m}${person}${shop}${q('M0 129H330')}</svg>`;
    }
    function record() {
      const ev = c.events.find((x) => x.id === S.cur) || c.events.find((x) => x.id === S.seen), live = ev && ev.id === S.cur, all = c.events.every((x) => S.ok[x.id]);
      const rows = c.events.filter((x) => S.ok[x.id] && KIND[x.kind].rec).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
      const tot = (f) => rows.filter(f).reduce((s, x) => s + valOf(x), 0);
      return `<p class="shbk-h">${T(c.business)}</p>
        <div class="shbk-cal" role="group" aria-label="${t('What happened', 'क्या-क्या हुआ')}">${c.events.map((x) => btn('book:event:' + x.id, `<i></i><b>${esc(day(x.date).split(' ')[0])}</b><small>${S.ok[x.id] ? (KIND[x.kind].rec ? t('in ✓', 'बही में ✓') : t('left ✓', 'छोड़ा ✓')) : esc(day(x.date).split(' ')[1])}</small>`, { on: x.id === S.cur, off: !!S.ok[x.id], al: api.t(x.text) })).join('')}</div>
        ${ev ? `<div class="shbk-scene">${scene(ev)}<p>${T(ev.text)}</p></div>` : `<div class="shbk-scene">${scene({ kind: 'talk', text: c.business })}<p>${t('Tap a date to see what happened that day.', 'किसी तारीख़ पर टैप करो और देखो उस दिन क्या हुआ।')}</p></div>`}
        ${live && !S.said ? `<div class="shbk-row">${btn('book:record', t('Record it', 'दर्ज करो'), { cls: 'go' })}${btn('book:leave', t('Leave it out', 'छोड़ दो'))}</div>` : ''}
        ${live && S.said ? ask('book:amount', ev.qty != null ? t('Measure it: what is the amount in rupees?', 'मापो: रुपयों में रक़म कितनी है?') : t('Write the amount in rupees', 'रुपयों में रक़म लिखो')) : ''}
        ${S.note ? note('') : ''}
        <div class="shbk-ledger"><p>${t('Day book', 'रोज़ की बही')}</p><table><tbody>${rows.map((x) => `<tr class="${x.id === S.last ? 'new' : ''}"><td>${esc(day(x.date))}</td><td>${T(x.text)}</td><td>${inr(valOf(x))}</td></tr>`).join('')}${each(Math.max(0, 3 - rows.length), () => '<tr><td>&nbsp;</td><td></td><td></td></tr>')}</tbody></table></div>
        ${all ? `<div class="shbk-ledger" style="border-top-color:#0F766E"><p>${t('Report for the owner', 'मालिक के लिए रिपोर्ट')}</p><table><tbody><tr><td>${pic('cash', 3, 'mini')}</td><td>${t('Money that came in', 'जो पैसा आया')}</td><td>${inr(tot((x) => KIND[x.kind].dir > 0 && !x.credit))}</td></tr><tr><td>${pic('goodssold', 1, 'mini')}</td><td>${t('Money that went out', 'जो पैसा गया')}</td><td>${inr(tot((x) => KIND[x.kind].dir < 0 && !x.credit))}</td></tr><tr><td>${pic('creditors', 2, 'mini')}</td><td>${t('Bought or sold on credit', 'उधार ख़रीदा या बेचा')}</td><td>${inr(tot((x) => x.credit))}</td></tr></tbody></table></div>` : ''}`;
    }

    const sums = () => { const o = {}; Object.keys(ST[c.statement].boxes).forEach((b) => { o[b] = 0; }); c.items.forEach((x) => { if (S.ok[x.id]) o[boxOf(c, x.id)] += paise(x.amount); }); return o; };
    const rem = (o, b) => b[0].reduce((s, k) => s + o[k], 0) - b[1].reduce((s, k) => s + o[k], 0);
    function bars(o, b) {
      const L = b[0].reduce((s, k) => s + o[k], 0), Q = b[1].reduce((s, k) => s + o[k], 0), top = Math.max(L, Q, 1), H = 130, r = L - Q, known = !!S.ans[b[2]];
      const stack = (x, parts) => { let y = 150; return parts.filter((p) => p[1] > 0).map(([k, v, f, st, lab]) => { const h = (v / top) * H; y -= h; return `<rect x="${x}" y="${y.toFixed(1)}" width="150" height="${h.toFixed(1)}" rx="4" fill="${f}" stroke="${st}" stroke-width="2"/>${h > 17 ? `<text x="${x + 75}" y="${(y + h / 2 + 5).toFixed(1)}" font-size="13" font-weight="700" text-anchor="middle" fill="#1C1B1A">${lab}</text>` : ''}`; }).join(''); };
      const part = (k) => [k, o[k], ...FILL[k], T(BOX[k].n)], gap = (v) => ['r', v, '#EFE9FB', '#6D28D9', known ? T(REM[b[2]][r < 0 ? 1 : 0]) : '?'];
      return `<svg viewBox="0 0 340 178" role="img" aria-label="${t('Two bars that balance', 'दो बराबर पट्टियाँ')}">${stack(10, r < 0 ? [...b[0].map(part), gap(-r)] : b[0].map(part))}${stack(180, r > 0 ? [...b[1].map(part), gap(r)] : b[1].map(part))}<path d="M4 151H336" stroke="#1C1B1A" stroke-width="2"/><text x="85" y="171" font-size="14" font-weight="800" text-anchor="middle" fill="#1C1B1A">${inr(L)}</text><text x="255" y="171" font-size="14" font-weight="800" text-anchor="middle" fill="#1C1B1A">${inr(Q)}</text></svg>`;
    }
    const QST = { claim: t2("What is left for the owner? Owns − owes", 'मालिक के लिए क्या बचा? जो पास है − जो चुकाना है'), net: t2('What is the result? Money earned − money used up', 'नतीजा क्या है? जो कमाया − जो ख़र्च हुआ') };
    const nextAsk = () => (c.items.every((x) => S.ok[x.id]) ? ST[c.statement].bars.find((b) => !S.ans[b[2]]) : null);
    function place() {
      const o = sums(), q = nextAsk(), done = c.items.every((x) => S.ok[x.id]) && !q, left = c.items.filter((x) => !S.ok[x.id]);
      const nm = (x) => T(x.name || t2(ITEM[x.item][1], ITEM[x.item][2]));
      return `<p class="shbk-h">${T(c.business)}</p>
        ${left.length ? `<div class="shbk-tray" role="group" aria-label="${t('Figures to place', 'रखने वाली रक़में')}">${left.map((x) => btn('place:item:' + x.id, `${pic(x.item, 3)}${nm(x)}<small>${inr(paise(x.amount))}</small>`, { on: x.id === S.cur })).join('')}</div>` : ''}
        ${note(t('Tap a figure, then tap the box it belongs to.', 'किसी रक़म पर टैप करो, फिर उसके सही डिब्बे पर।'))}
        ${q ? ask('place:answer:' + q[2], T(QST[q[2]])) : ''}
        <div class="shbk-boxes">${Object.keys(ST[c.statement].boxes).map((b) => { const inb = c.items.filter((x) => S.ok[x.id] && boxOf(c, x.id) === b); return btn('place:box:' + b, `<b>${T(BOX[b].n)}</b><i>${T(BOX[b].d)}</i>${inb.map((x) => `<span>${pic(x.item, 3, 'mini')}<em>${inr(paise(x.amount))}</em></span>`).join('')}${inb.length ? `<span class="sum">${t('Total', 'कुल')}<em>${inr(o[b])}</em></span>` : ''}`, { cls: 'shbk-box', st: `background:${FILL[b][0]};border-color:${FILL[b][1]}${b === 'none' ? ';grid-column:1/-1' : ''}` }); }).join('')}</div>
        ${ST[c.statement].bars.map((b) => `<div class="shbk-bars">${bars(o, b)}${S.ans[b[2]] ? `<p class="shbk-h" style="text-align:center;color:#1C1B1A">${T(REM[b[2]][rem(o, b) < 0 ? 1 : 0])}: ${inr(Math.abs(rem(o, b)))}</p>` : ''}</div>`).join('')}
        ${done && c.opening != null ? `<p class="shbk-note ok">${t("Check: owner's claim at the start", 'जाँच लो: शुरू में मालिक का दावा')} ${inr(paise(c.opening))} ${rem(o, ST.summary.bars[0]) < 0 ? '−' : '+'} ${inr(Math.abs(rem(o, ST.summary.bars[0])))} = ${inr(rem(o, ST.summary.bars[1]))} ✓</p>` : ''}`;
    }
    // ---- post
    const bal = {}, top = {}; if (c.mode === 'post') { c.items.forEach((x) => { bal[x] = paise((c.start || {})[x] || 0); }); const b = { ...bal }; const mark = () => c.items.forEach((x) => { top[x] = Math.max(top[x] || 0, b[x]); }); mark(); c.events.forEach((e) => { e.lines.forEach((l) => { b[l.item] += paise(l.by); }); mark(); }); }
    const much = (x) => (bal[x] <= 0 ? 0 : Math.max(1, Math.ceil((6 * bal[x]) / top[x])));
    const AREA = [[t2('In the shop', 'दुकान में'), ['nca', 'ca'], 'shelf'], [t2('Who has a claim', 'किसका दावा है'), ['ncl', 'cl', 'capital', 'drawings'], 'pins'], [t2('This month’s result', 'इस महीने का नतीजा'), ['revenue', 'gain', 'expense', 'loss'], 'pins']];
    const inm = (x) => t2(ITEM[x][1], ITEM[x][2]), clsSum = (l) => c.items.reduce((s, x) => s + (l.includes(ITEM[x][0]) ? bal[x] : 0), 0);
    function post() {
      const x = c.events[S.at], o = { nca: clsSum(['nca']), ca: clsSum(['ca']), ncl: clsSum(['ncl']), cl: clsSum(['cl']) }, b = ST.position.bars[0], r = rem(o, b);
      S.ans.claim = true;
      const pr = clsSum(['revenue', 'gain']) - clsSum(['expense', 'loss']), hasR = c.items.some((i) => ['revenue', 'expense', 'gain', 'loss'].includes(ITEM[i][0]));
      const tile = (i) => { const l = S.lines.find((y) => y.item === i), on = S.sel === i || (S.pick && S.pick.item === i); return btn('post:pick:' + i, `${pic(i, much(i), S.moved && S.moved.includes(i) ? 'moved' : '')}<span>${T(inm(i))}</span><b>${inr(bal[i])}</b>${l ? `<em>${l.p > 0 ? '▲' : '▼'} ${inr(Math.abs(l.p))}</em>` : ''}`, { on, off: !x }); };
      return `<p class="shbk-h">${T(c.business)}</p>
        ${x ? `<div class="shbk-slip"><small>${t('Event', 'घटना')} ${S.at + 1} / ${c.events.length}</small><p>${T(x.text)}</p>${S.pick || S.sel ? '' : `<div class="shbk-row">${btn('post:enter', t('Post the entry', 'प्रविष्टि दर्ज करो'), { cls: 'go', off: S.lines.length < 2 })}${S.lines.length ? btn('post:clear', t('Clear', 'साफ़ करो')) : ''}</div>`}</div>` : ''}
        ${S.sel ? `<div class="shbk-ask"><label>${T(inm(S.sel))}</label>${btn('post:up:' + S.sel, '▲ ' + t('goes up', 'बढ़ा'))}${btn('post:down:' + S.sel, '▼ ' + t('goes down', 'घटा'))}</div>` : ''}
        ${S.pick ? ask('post:amount', T(inm(S.pick.item)) + ' ' + (S.pick.d > 0 ? t('goes up by how much?', 'कितने से बढ़ा?') : t('goes down by how much?', 'कितने से घटा?'))) : ''}
        ${S.pick || S.sel ? '' : note(x ? t('What changed in the shop? Tap it in the picture.', 'दुकान में क्या बदला? तस्वीर में उस पर टैप करो।') : t('All events are posted.', 'सारी घटनाएँ दर्ज हो गईं।'))}
        ${AREA.map(([h, cl, k]) => { const it = c.items.filter((i) => cl.includes(ITEM[i][0])); return it.length ? `<div class="shbk-area ${k}"><p>${T(h)}</p><div>${it.map(tile).join('')}</div></div>` : ''; }).join('')}
        <div class="shbk-bars">${bars(o, b)}<p class="shbk-sum">${c.items.includes('capital') ? `${inr(bal.capital)} <small>${t('capital', 'पूँजी')}</small>` : ''}${hasR ? ` ${pr < 0 ? '−' : '+'} ${inr(Math.abs(pr))} <small>${pr < 0 ? t('loss', 'हानि') : t('profit', 'लाभ')}</small>` : ''}${c.items.includes('drawings') ? ` − ${inr(bal.drawings)} <small>${t('drawings', 'आहरण')}</small>` : ''} = ${inr(r)} <small>${t("owner's claim", 'मालिक का दावा')}</small></p></div>`;
    }
    const draw = () => { root.innerHTML = `<div class="shbk">${{ record, place, post }[c.mode]()}</div>`; };
    const say = (tone, ...n) => { S.tone = tone; S.note = n; };
    function act(k, typed) {
      const [, a, v] = k.split(':'), out = []; let sel = k;
      if (c.mode === 'post') {
        const x = c.events[S.at]; if (!x) return;
        if (a === 'pick') { S.sel = S.sel === v ? null : v; S.pick = null; S.note = null; S.tone = ''; S.moved = null; out.push('looked:' + v); }
        else if (a === 'up' || a === 'down') { S.sel = null; S.pick = { item: v, d: a === 'up' ? 1 : -1 }; S.typed = ''; S.note = null; S.tone = ''; out.push(`line:${a}:${v}`); }
        else if (a === 'clear') { S.lines = []; S.pick = null; S.note = null; S.tone = ''; }
        else if (a === 'amount') {
          const p = read(typed); if (!S.pick) return;
          if (!p) { S.typed = typed; say('no', t2('Write only the number, such as 40000.', 'सिर्फ़ संख्या लिखो, जैसे 40000।')); }
          else { S.lines = S.lines.filter((l) => l.item !== S.pick.item).concat({ item: S.pick.item, p: p * S.pick.d }); S.pick = null; S.typed = ''; S.note = null; S.tone = ''; out.push('line:written'); }
        } else if (a === 'enter') {
          const d = {}; S.lines.forEach((l) => { d[l.item] = l.p; });
          const miss = x.lines.find((l) => !(l.item in d)), dirn = x.lines.find((l) => l.item in d && Math.sign(l.by) !== Math.sign(d[l.item])), extra = S.lines.find((l) => !x.lines.some((q) => q.item === l.item));
          if (!miss && !dirn && !extra && x.lines.every((l) => paise(l.by) === d[l.item])) {
            x.lines.forEach((l) => { bal[l.item] += paise(l.by); }); S.moved = x.lines.map((l) => l.item); S.lines = []; S.at++; say('ok', t2('Posted. Both sides agree.', 'दर्ज हो गई। दोनों तरफ़ बराबर हैं।')); out.push('posted:' + x.id); api.record(api.t(x.text) + ' ✓'); if (S.at === c.events.length) { out.push('posted:all'); api.celebrate(); }
          } else {
            const g = net(d); out.push('post:wrong');
            say('no', extra ? t2(`Did this event really change "${inm(extra.item).en}"? Clear and try again.`, `क्या इस घटना से सच में "${inm(extra.item).hi}" बदला? साफ़ करके फिर कोशिश करो।`) : miss ? t2('One more figure changes. What came in, and what went out or is now owed?', 'एक और रक़म बदलती है। क्या आया, और क्या गया या अब चुकाना है?') : dirn ? t2(`Check the direction of "${inm(dirn.item).en}".`, `"${inm(dirn.item).hi}" बढ़ा या घटा, फिर से सोचो।`) : g ? t2('The two sides do not agree yet. Check the amounts.', 'दोनों तरफ़ अभी बराबर नहीं हैं। रक़में जाँचो।') : t2('The two sides agree, but the amount in the event is different.', 'दोनों तरफ़ बराबर हैं, पर घटना में रक़म कुछ और है।'));
          }
        } else return;
      } else if (a === 'event' || a === 'item') { S.cur = v; S.seen = v; S.said = null; S.note = null; S.tone = ''; S.typed = ''; out.push('picked:' + v); }
      else if (a === 'record' || a === 'leave') {
        const x = c.events.find((q) => q.id === S.cur); if (!x) return;
        const K = KIND[x.kind], right = (a === 'record') === K.rec;
        out.push(right ? 'decided:right' : 'decided:wrong');
        if (!right) say('no', t2('Think again.', 'फिर से सोचो।'), K.why);
        else if (K.rec) { S.said = 'record'; say('ok', t2('Yes.', 'हाँ।'), K.why); sel = null; }
        else { S.ok[x.id] = true; say('ok', t2('Right, leave it out.', 'सही, इसे छोड़ दो।'), K.why); out.push('left:' + x.id); api.record(api.t(x.text) + ' ✗'); S.cur = null; }
      } else if (a === 'amount') {
        const x = c.events.find((q) => q.id === S.cur), p = read(typed); if (!x || !S.said) return;
        S.typed = typed;
        if (p !== valOf(x)) { say('no', p == null ? t2('Write only the number, such as 2200.', 'सिर्फ़ संख्या लिखो, जैसे 2200।') : x.qty != null ? t2('Not yet. Multiply the quantity by the price of one.', 'अभी नहीं। मात्रा को एक के दाम से गुणा करो।') : t2('Not yet. Read the amount in the event again.', 'अभी नहीं। घटना में लिखी रक़म फिर से पढ़ो।')); out.push('amount:wrong'); }
        else { S.ok[x.id] = true; S.last = x.id; S.cur = null; S.said = null; S.typed = ''; say('ok', t2('Written in the book, in date order:', 'तारीख़ के क्रम से बही में लिखा गया:'), t2(inr(p), inr(p))); out.push('written:' + x.id); api.record(api.t(x.text) + ' = ' + inr(p)); }
      } else if (a === 'box') {
        const x = c.items.find((q) => q.id === S.cur); if (!x) { say('', t2('First tap a figure above.', 'पहले ऊपर किसी रक़म पर टैप करो।')); draw(); return; }
        const cl = CLS[ITEM[x.item][0]];
        if (boxOf(c, x.id) === v) { S.ok[x.id] = true; S.cur = null; say('ok', t2(`Yes. ${cl.n.en}: ${cl.d.en}.`, `हाँ। ${cl.n.hi}: ${cl.d.hi}।`)); out.push('placed:' + x.id); api.record(api.t(x.name || t2(ITEM[x.item][1], ITEM[x.item][2])) + ' → ' + api.t(BOX[v].n)); if (c.items.every((q) => S.ok[q.id])) out.push('placed:all'); }
        else { say('no', t2(`Not that box. Ask: is it ${cl.d.en}?`, `यह डिब्बा नहीं। सोचो: क्या यह ऐसी चीज़ है: ${cl.d.hi}?`)); out.push('misplaced'); }
      } else if (a === 'answer') {
        const b = nextAsk(), p = read(typed); if (!b || b[2] !== v) return;
        const r = rem(sums(), b); S.typed = typed;
        if (p === Math.abs(r)) { S.ans[v] = true; S.typed = ''; say('ok', t2(`Yes. ${REM[v][r < 0 ? 1 : 0].en}: ${inr(Math.abs(r))}.`, `हाँ। ${REM[v][r < 0 ? 1 : 0].hi}: ${inr(Math.abs(r))}।`)); out.push('answered:' + v); api.celebrate(); }
        else { say('no', p == null ? t2('Write only the number.', 'सिर्फ़ संख्या लिखो।') : t2('Not yet. Take the total of the right bar from the left bar.', 'अभी नहीं। बाईं पट्टी के कुल में से दाईं पट्टी का कुल घटाओ।')); out.push('answer:wrong'); }
      } else return;
      if (c.mode === 'record' && out.some((x) => /^(written|left):/.test(x)) && c.events.every((x) => S.ok[x.id])) out.push('done:all');
      draw(); out.forEach((e) => api.emit(e));
      const f = [...root.querySelectorAll('button')].find((x) => x.dataset.key === sel && !x.disabled); if (f) f.focus({ preventScroll: true });
      const i = root.querySelector('#shbk-in'); if (i && a !== 'event') i.focus({ preventScroll: true });
    }
    const go = (b) => { const k = b.dataset.key; if (!api.allowed(k) && !(k.startsWith('post:pick:') && (api.allowed('post:up:' + k.slice(10)) || api.allowed('post:down:' + k.slice(10))))) { api.nudge(k); return; } const i = root.querySelector('#shbk-in'); act(k, i ? i.value : ''); };
    const click = (ev) => { const b = ev.target.closest('button[data-key]'); if (b && !dead && !b.disabled) go(b); };
    const key = (ev) => { if (ev.key === 'Enter' && ev.target.id === 'shbk-in') { ev.preventDefault(); go(ev.target.parentNode.querySelector('button')); } };
    root.addEventListener('click', click); root.addEventListener('keydown', key); draw();
    return { destroy() { dead = true; root.removeEventListener('click', click); root.removeEventListener('keydown', key); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'shopbook', css, validate, keys, mount,
    demo: { mode: 'place', statement: 'position', business: t2('Asha Book Shop, 31 March', 'आशा बुक शॉप, 31 मार्च'), items: [{ id: 'cash', item: 'cash', amount: 20000 }, { id: 'furniture', item: 'furniture', amount: 60000 }, { id: 'stock', item: 'stock', amount: 90000 }, { id: 'creditors', item: 'creditors', amount: 40000 }, { id: 'loan', item: 'longloan', amount: 50000 }] },
    meta: {
      id: 'shopbook', colour: '#C2410C', tier: 'medium', name: t2('Shop book', 'दुकान की बही'),
      about: t2('Decide which events a business records, write their amounts in the book, and place figures to find the profit and the owner’s claim.', 'तय करो कि कौन सी घटना बही में आएगी, उसकी रक़म लिखो, और रक़में सही जगह रखकर लाभ और मालिक का दावा निकालो।'),
      subjects: 'accountancy 11 (before debit and credit), business studies 11, economics, financial literacy 6–10',
      config: "{ mode: 'record', business: {en,hi}, events: [{ id, date: 'YYYY-MM-DD', kind, text: {en,hi}, amount | qty + rate, credit?, thing?: item id bought } ×2–10] } | { mode: 'place', statement: 'position'|'result'|'summary', business, opening? (summary), items: [{ id, item, amount, name? } ×3–14] } | { mode: 'post', business, items: [item ids ×3–12], start?: { item: rupees }, events: [{ id, text, lines: [{ item, by: ±rupees } ×2–4] } ×1–8] }. Kinds: " + Object.keys(KIND).join(', ') + '. Items: ' + Object.keys(ITEM).join(', '),
      targets: ['book:*', 'book:event:<id>', 'book:record', 'book:leave', 'book:amount', 'place:*', 'place:item:<id>', 'place:box:<box>', 'place:answer:net', 'place:answer:claim', 'post:*', 'post:pick:<item>', 'post:up:<item>', 'post:down:<item>', 'post:amount', 'post:enter', 'post:clear'],
      events: ['looked:<item>', 'line:up:<item>', 'line:down:<item>', 'line:written', 'posted:<id>', 'posted:all', 'post:wrong', 'picked:<id>', 'decided:right', 'decided:wrong', 'written:<id>', 'left:<id>', 'amount:wrong', 'done:all', 'placed:<id>', 'misplaced', 'placed:all', 'answered:net', 'answered:claim', 'answer:wrong'],
      notes: 'The library decides what is recorded and where an item belongs. Boxes: position nca, ca, ncl, cl; result revenue, expense, gain, loss, none; summary earned, used, owns, owes. post mode is double entry before debit and credit: nothing is posted until assets − liabilities equal the owner’s claim. book:*, place:* and post:* open the whole bench in a guided step.',
    },
  });
})();
