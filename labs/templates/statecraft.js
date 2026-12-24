// Template: Statecraft bench. The child sets the rules of a group, a court petition or an argument, then tries an event on
// them. Every result is worked out by a short rule that is printed on the same screen ("How this model decides"), and the
// screen says it is a simplified model. Config: { model: 'colony'|'making'|'charter'|'reason',
//   levers: [ids of that model's levers], events: [1-4 ids of its events] }. A lever left out keeps its first option.
(function () {
  const { esc } = window.NCA_LIB;
  const t = (en, hi) => ({ en, hi });
  const res = (grade, en, hi, extra) => Object.assign({ grade, text: t(en, hi) }, extra || {});
  const L = (n, opts) => ({ n, opts });

  const MODELS = {
    // a new colony of 60 families: does a rule get followed?
    colony: {
      intro: t('A colony of 60 families wants to keep its fire lane clear.', '60 परिवारों की कॉलोनी आग वाली गाड़ी का रास्ता खुला रखना चाहती है।'),
      levers: {
        known: L(t('The rule is', 'नियम'), { secret: t('kept by one person', 'एक आदमी के पास'), public: t('announced to all', 'सबको बताया गया') }),
        penalty: L(t('Breaking it', 'तोड़ने पर'), { none: t('nothing happens', 'कुछ नहीं होता'), some: t('only some are fined', 'बस कुछ पर जुर्माना'), all: t('everyone is fined alike', 'सब पर एक जैसा जुर्माना') }),
        decider: L(t('Rules are made by', 'नियम बनाता है'), { nobody: t('nobody in particular', 'कोई तय नहीं'), one: t('one family alone', 'अकेला एक परिवार'), elected: t('an elected committee', 'चुनी हुई समिति') }),
      },
      events: {
        month: { n: t('Run one month', 'एक महीना चलाओ'), run(s) {
          if (s.known === 'secret') return res('bad', '0 of 60 families follow it. Nobody can follow a rule they do not know.', '60 में से 0 परिवार मानते हैं। जो नियम पता ही नहीं, उसे कोई नहीं मान सकता।', { meter: 0 });
          const n = 18 + { none: 0, some: 8, all: 30 }[s.penalty] + { nobody: 0, one: 3, elected: 9 }[s.decider];
          return res(n >= 50 ? 'good' : n >= 30 ? 'mid' : 'bad', `${n} of 60 families follow it.`, `60 में से ${n} परिवार इसे मानते हैं।`, { meter: n });
        } },
      },
      max: 60,
      rules: [t('A family cannot follow a rule it does not know.', 'जो नियम पता न हो, उसे परिवार नहीं मान सकता।'), t('18 families follow any announced rule.', '18 परिवार कोई भी घोषित नियम मान लेते हैं।'), t('A fine for all adds 30: each is sure others will follow. A fine for only some adds 8.', 'सब पर जुर्माना 30 जोड़ता है: हर किसी को भरोसा होता है कि दूसरे भी मानेंगे। बस कुछ पर जुर्माना 8 जोड़ता है।'), t('A committee the families elected adds 9. One family deciding alone adds 3.', 'परिवारों की चुनी समिति 9 जोड़ती है। अकेले एक परिवार का फ़ैसला 3 जोड़ता है।')],
    },
    // how a constitution is made, and whether people stand by it
    making: {
      intro: t('Your country needs a new constitution. Decide how it is made.', 'तुम्हारे देश को नया संविधान चाहिए। तय करो कि वह कैसे बने।'),
      levers: {
        writer: L(t('Written by', 'कौन लिखे'), { army: t('army officers', 'सेना के अफ़सर'), ruler: t('the ruler\'s advisers', 'शासक के सलाहकार'), assembly: t('an assembly of many groups', 'कई समूहों की सभा') }),
        debate: L(t('Discussed', 'चर्चा'), { closed: t('behind closed doors', 'बंद कमरे में'), open: t('openly, with reasons', 'खुले में, वजहों के साथ') }),
        movement: L(t('Before it', 'उससे पहले'), { sudden: t('a sudden order', 'अचानक आदेश'), movement: t('a long popular movement', 'लंबा जन आंदोलन') }),
      },
      events: {
        stand: { n: t('Ten years later: a crisis', 'दस साल बाद: संकट'), run(s) {
          const p = (s.writer === 'assembly' ? 2 : 0) + (s.debate === 'open' ? 1 : 0) + (s.movement === 'movement' ? 1 : 0);
          if (p >= 3) return res('good', 'People stand by it. They see it as their own.', 'लोग उसके साथ खड़े रहते हैं। वे उसे अपना मानते हैं।', { meter: p });
          if (p === 2) return res('mid', 'Some stand by it, many do not care.', 'कुछ लोग साथ देते हैं, बहुतों को परवाह नहीं।', { meter: p });
          return res('bad', 'It stays on paper. Few people defend it.', 'वह काग़ज़ पर रह जाता है। उसे बचाने वाले कम हैं।', { meter: p });
        } },
      },
      max: 4,
      rules: [t('An assembly of many groups gives 2 points of trust.', 'कई समूहों की सभा से भरोसे के 2 पॉइंट मिलते हैं।'), t('Open, reasoned debate gives 1 point. A long popular movement gives 1 point.', 'खुली, वजह वाली बहस से 1 पॉइंट। लंबे जन आंदोलन से 1 पॉइंट।'), t('3 or 4 points: people stand by it. 2: shaky. 0 or 1: it stays on paper.', '3 या 4 पॉइंट: लोग साथ देते हैं। 2: डगमग। 0 या 1: काग़ज़ पर रहता है।')],
    },
    // what the design of a constitution does when something happens
    charter: {
      intro: t('Set the rules of the constitution, then see what happens.', 'संविधान के नियम तय करो, फिर देखो क्या होता है।'),
      levers: {
        power: L(t('Law, government and judging', 'क़ानून, सरकार और न्याय'), { one: t('one leader holds all', 'सब एक नेता के पास'), split: t('three separate bodies', 'तीन अलग संस्थाएँ') }),
        elections: L(t('Elections are run by', 'चुनाव कराता है'), { gov: t('the government itself', 'सरकार ख़ुद'), indep: t('an independent commission', 'स्वतंत्र आयोग') }),
        rights: L(t('Fundamental rights', 'मौलिक अधिकार'), { none: t('not written', 'लिखे नहीं'), written: t('written and protected', 'लिखे और सुरक्षित') }),
        amend: L(t('Changing the constitution', 'संविधान बदलना'), { easy: t('a simple vote, any day', 'साधारण वोट से, कभी भी'), harder: t('needs wide agreement', 'बड़ी सहमति चाहिए'), never: t('never allowed', 'कभी नहीं') }),
        duty: L(t('Social goals', 'सामाजिक लक्ष्य'), { none: t('none written', 'कोई नहीं लिखा'), written: t('government must work for schooling', 'सरकार शिक्षा के लिए काम करे') }),
      },
      events: {
        seize: { n: t('A leader tries to cancel the elections', 'एक नेता चुनाव रद्द करना चाहता है'), run(s) {
          const k = (s.power === 'split' ? 1 : 0) + (s.elections === 'indep' ? 1 : 0);
          if (k === 2) return res('good', 'Stopped. The courts refuse the order and the commission goes on with the elections.', 'रुक गया। अदालत आदेश नहीं मानती और आयोग चुनाव कराता रहता है।');
          if (k === 1) return res('mid', 'Slowed. One body can object, but it stands alone.', 'रफ़्तार रुकी। एक संस्था आपत्ति कर सकती है, पर वह अकेली है।');
          return res('bad', 'He succeeds. Nobody has the power to refuse.', 'वह कामयाब। मना करने की शक्ति किसी के पास नहीं।');
        } },
        ban: { n: t('The majority votes to ban a small group\'s songs', 'बहुमत छोटे समूह के गानों पर रोक का वोट देता है'), run(s) {
          if (s.rights !== 'written') return res('bad', 'The ban becomes law. No right stands in the way.', 'रोक क़ानून बन जाती है। रास्ते में कोई अधिकार नहीं।');
          if (s.amend === 'easy') return res('mid', 'The right blocks the ban at first, but the majority removes the right by a simple vote.', 'पहले अधिकार रोक को रोकता है, पर बहुमत साधारण वोट से अधिकार ही हटा देता है।');
          return res('good', 'Blocked. The group\'s right cannot be taken away by a simple majority.', 'रोक ख़ारिज। साधारण बहुमत उस समूह का अधिकार नहीं छीन सकता।');
        } },
        need: { n: t('Life changes and a rule no longer fits', 'ज़माना बदला और एक नियम अब ठीक नहीं बैठता'), run(s) {
          if (s.amend === 'never') return res('bad', 'The rule cannot change. Pressure builds until the constitution may break.', 'नियम बदल नहीं सकता। दबाव बढ़ता है और संविधान टूट सकता है।');
          if (s.amend === 'easy') return res('mid', 'It changes at once, but so can every other rule tomorrow. Nobody can rely on it.', 'तुरंत बदल जाता है, पर कल हर नियम भी बदल सकता है। उस पर भरोसा नहीं होता।');
          return res('good', 'It changes after wide agreement, and the core stays steady.', 'बड़ी सहमति के बाद बदलता है, और बुनियाद टिकी रहती है।');
        } },
        school: { n: t('Many poor children have no school', 'बहुत से ग़रीब बच्चों के पास स्कूल नहीं'), run(s) {
          if (s.duty !== 'written') return res('bad', 'The constitution asks nothing of the government here. It may or may not act.', 'यहाँ संविधान सरकार से कुछ नहीं माँगता। वह चाहे तो करे, चाहे न करे।');
          return res('good', 'The government is enabled and asked to act: this is a goal written into the constitution.', 'सरकार को शक्ति भी है और काम करने को कहा भी गया है: यह लक्ष्य संविधान में लिखा है।');
        } },
      },
      rules: [t('A seizure is stopped only when other bodies can refuse: separate courts and an independent commission.', 'हथियाना तभी रुकता है जब दूसरी संस्थाएँ मना कर सकें: अलग अदालत और स्वतंत्र आयोग।'), t('A written right blocks a majority, unless a simple vote can remove the right itself.', 'लिखा अधिकार बहुमत को रोकता है, जब तक साधारण वोट अधिकार ही न हटा सके।'), t('A constitution that never changes may break. One that changes too easily gives no security.', 'जो संविधान कभी न बदले वह टूट सकता है। जो बहुत आसानी से बदले वह सुरक्षा नहीं देता।'), t('A written social goal enables and asks the government to act.', 'लिखा सामाजिक लक्ष्य सरकार को शक्ति देता और काम करने को कहता है।')],
    },
    // an argument in an assembly: who can accept it?
    reason: {
      intro: t('You want the assembly to protect land. Choose the reason you give.', 'तुम चाहते हो कि सभा ज़मीन की रक्षा करे। वह वजह चुनो जो तुम दोगे।'),
      members: [t('You (much land)', 'तुम (ज़्यादा ज़मीन)'), t('Landlord', 'ज़मींदार'), t('Small farmer', 'छोटा किसान'), t('Tenant', 'काश्तकार'), t('Weaver', 'बुनकर'), t('Teacher', 'टीचर')],
      levers: {
        argument: L(t('Your argument', 'तुम्हारा तर्क'), { me: t('"Protect my land, because it is mine."', '"मेरी ज़मीन बचाओ, क्योंकि वह मेरी है।"'), group: t('"Protect big holdings, we landowners need it."', '"बड़ी ज़मीनें बचाओ, हम ज़मींदारों को चाहिए।"'), all: t('"No one\'s home or field may be taken without law and fair reason."', '"क़ानून और ठीक वजह के बिना किसी का घर या खेत न लिया जाए।"') }),
      },
      events: {
        ask: { n: t('Ask the members', 'सदस्यों से पूछो'), run(s) {
          const k = { me: 1, group: 2, all: 6 }[s.argument];
          return res(k === 6 ? 'good' : k === 2 ? 'mid' : 'bad', `${k} of 6 members find a reason here that applies to them too.`, `6 में से ${k} सदस्यों को इसमें ऐसी वजह मिलती है जो उन पर भी लागू है।`, { people: k });
        } },
      },
      rules: [t('In this model a member accepts a reason only if it also protects that member.', 'इस मॉडल में सदस्य वजह तभी मानता है जब वह उसे भी बचाती हो।'), t('Public reason speaks to everyone, not only to the speaker or the speaker\'s group.', 'सार्वजनिक विवेक सबसे बात करता है, सिर्फ़ बोलने वाले या उसके समूह से नहीं।')],
    },
  };

  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function validate(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return ['config must be an object'];
    if (!own(MODELS, c.model)) return ['model must be one of ' + Object.keys(MODELS).join(', ')];
    const M = MODELS[c.model], e = [];
    Object.keys(c).forEach((k) => { if (!['model', 'levers', 'events'].includes(k)) e.push('unknown key: ' + k); });
    [['levers', 5], ['events', 4]].forEach(([k, max]) => {
      if (!Array.isArray(c[k]) || !c[k].length || c[k].length > max) e.push(`${k}: 1 to ${max} ids`);
      else c[k].forEach((x) => { if (!own(M[k], x)) e.push(`${k}: "${x}" is not in model ${c.model} (${Object.keys(M[k]).join(', ')})`); });
    });
    return e;
  }
  function keys(c) {
    const M = MODELS[c.model], picks = c.levers.flatMap((l) => Object.keys(M.levers[l].opts).map((o) => `${l}:${o}`));
    return {
      targets: [...picks.map((p) => 'pick:' + p), 'pick:*', ...c.events.map((x) => 'run:' + x), 'run:*'],
      events: [...picks.map((p) => 'picked:' + p), 'picked', ...c.events.flatMap((x) => ['ran:' + x, 'good:' + x, 'mid:' + x, 'bad:' + x])],
    };
  }
  const css = `
.stc { display: flex; flex-direction: column; gap: 10px; padding: 10px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.stc p { margin: 0; } .stc-h { font-weight: 700; font-size: 16px; }
.stc-lever { display: flex; flex-direction: column; gap: 6px; } .stc-lever > span { font-weight: 800; font-size: 14px; }
.stc-row { display: flex; flex-wrap: wrap; gap: 6px; }
.stc button { min-height: 44px; min-width: 44px; border-radius: 12px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 6px 12px; font: inherit; font-size: 14px; font-weight: 700; cursor: pointer; text-align: left; }
.stc button[aria-pressed="true"] { border-color: #0F766E; border-width: 2.5px; background: #E4F3EA; color: #1C1B1A; }
.stc .stc-run { border-color: #C2410C; background: #FBF1D3; color: #1C1B1A; flex: 1 1 140px; text-align: center; }
.stc-out { border-radius: 14px; padding: 10px 12px; font-weight: 700; background: var(--sunk); min-height: 48px; }
.stc-out.good { background: #E4F3EA; color: #1C1B1A; } .stc-out.mid { background: #FBF1D3; color: #1C1B1A; } .stc-out.bad { background: #FBE6E3; color: #1C1B1A; }
.stc-meter { height: 14px; border-radius: 8px; border: 1.5px solid #E7E1D6; background: #FFFDF9; margin-top: 8px; overflow: hidden; } .stc-meter i { display: block; height: 100%; background: #0F766E; transition: width .5s; }
.stc-people { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; } .stc-people div { border-radius: 10px; border: 1.5px solid #E7E1D6; background: #FFFDF9; color: #1C1B1A; text-align: center; font-size: 13px; font-weight: 700; padding: 6px 2px; } .stc-people .yes { border-color: #0F766E; background: #E4F3EA; }
.stc details { font-size: 14px; border: 1.5px solid var(--line); border-radius: 12px; padding: 8px 12px; } .stc summary { font-weight: 800; cursor: pointer; min-height: 28px; } .stc li { margin: 4px 0; }
@media (prefers-reduced-motion: reduce) { .stc * { transition: none !important; } }`;

  function mount(root, c, api) {
    const M = MODELS[c.model], T = (x) => esc(api.t(x));
    const S = {}; let out = null, ran = null, open = true;
    Object.keys(M.levers).forEach((k) => { S[k] = Object.keys(M.levers[k].opts)[0]; });
    function draw() {
      const r = ran ? M.events[ran].run(S) : null;
      root.innerHTML = `<div class="stc"><p class="stc-h">${T(M.intro)}</p>
        ${c.levers.map((l) => `<div class="stc-lever" role="group" aria-label="${T(M.levers[l].n)}"><span>${T(M.levers[l].n)}</span><div class="stc-row">${Object.entries(M.levers[l].opts).map(([o, n]) => `<button type="button" data-key="pick:${l}:${o}" aria-pressed="${S[l] === o}">${T(n)}</button>`).join('')}</div></div>`).join('')}
        <div class="stc-row">${c.events.map((x) => `<button type="button" class="stc-run" data-key="run:${x}">▶ ${T(M.events[x].n)}</button>`).join('')}</div>
        <div class="stc-out ${r ? r.grade : ''}" aria-live="polite">${r ? `${r.grade === 'good' ? '✓' : r.grade === 'mid' ? '!' : '✗'} ${T(r.text)}` : T(t('Choose, then press an event.', 'चुनो, फिर कोई घटना दबाओ।'))}${r && r.meter != null ? `<div class="stc-meter" aria-hidden="true"><i style="width:${(r.meter / M.max) * 100}%"></i></div>` : ''}</div>
        ${M.members ? `<div class="stc-people">${M.members.map((m, i) => `<div class="${r && i < r.people ? 'yes' : ''}">${r ? (i < r.people ? '✓ ' : '✗ ') : ''}${T(m)}</div>`).join('')}</div>` : ''}
        <details${open ? ' open' : ''}><summary>${T(t('How this simplified model decides', 'यह आसान मॉडल कैसे तय करता है'))}</summary><ul>${M.rules.map((x) => `<li>${T(x)}</li>`).join('')}</ul></details></div>`;
    }
    const click = (ev) => {
      const sum = ev.target.closest('summary'); if (sum) { open = !sum.parentElement.open; return; }
      const b = ev.target.closest('button[data-key]'); if (!b) return;
      const k = b.dataset.key;
      if (!api.allowed(k)) { api.nudge(k); return; }
      const [a, l, o] = k.split(':'), ev2 = [];
      if (a === 'pick') { S[l] = o; ran = null; ev2.push(`picked:${l}:${o}`, 'picked'); }
      else { ran = l; const r = M.events[l].run(S); ev2.push('ran:' + l, r.grade + ':' + l); api.record(api.t(M.events[l].n) + ': ' + api.t(r.text)); }
      draw();
      const f = root.querySelector(`[data-key="${k}"]`); if (f) f.focus({ preventScroll: true });
      if (a === 'run') { const x = root.querySelector('.stc-out'); if (x && x.scrollIntoView) x.scrollIntoView({ block: 'nearest' }); }
      ev2.forEach((e) => api.emit(e));
    };
    root.addEventListener('click', click); draw();
    return { destroy() { root.removeEventListener('click', click); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'statecraft', css, validate, keys, mount,
    demo: { model: 'charter', levers: ['power', 'elections', 'rights', 'amend'], events: ['seize', 'ban', 'need'] },
    meta: {
      id: 'statecraft', colour: '#0F766E', tier: 'mid', name: t('Statecraft bench', 'संविधान बेंच'),
      about: t('Set the rules of a group or a constitution, try an event on them and see the result a stated rule works out.', 'किसी समूह या संविधान के नियम तय करो, घटना आज़माओ और लिखे नियम से निकला नतीजा देखो।'),
      subjects: 'political science 11–12, social science 6–10 (civics)',
      config: "{ model: 'colony'|'making'|'charter'|'reason', levers: [lever ids of the model], events: [event ids of the model] }",
      targets: ['pick:<lever>:<option>', 'run:<event>'], events: ['picked:<lever>:<option>', 'ran:<event>', 'good:<event>', 'mid:<event>', 'bad:<event>'],
      notes: 'A simplified teaching model; its rules are printed on screen.',
    },
  });
})();
