// Template: Statecraft bench. The child sets the rules of a group, a court petition or an argument, then tries an event on
// them. Every result is worked out by a short rule that is printed on the same screen ("How this model decides"), and the
// screen says it is a simplified model. Config: { model: 'colony'|'making'|'charter'|'rights'|'equality'|'liberty'|'work'|'faith'|'balance'|'reason'|'system'|'eligible'|'commission'|'executive'|'advice'|'assent'|'cabinet'|'bureau',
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
    // what difference it makes where a right is written
    rights: {
      intro: t('Workers must get at least the minimum wage. Decide where this is written.', 'मज़दूरों को कम से कम न्यूनतम मज़दूरी मिले। तय करो कि यह कहाँ लिखा हो।'),
      levers: { listed: L(t('Written', 'लिखा है'), { no: t('nowhere', 'कहीं नहीं'), law: t('in an ordinary law', 'साधारण क़ानून में'), fr: t('as a Fundamental Right', 'मौलिक अधिकार के रूप में') }) },
      events: {
        violate: { n: t('A contractor pays less', 'ठेकेदार कम पैसे देता है'), run(s) {
          if (s.listed === 'no') return res('bad', 'The workers have no written claim to point to.', 'मज़दूरों के पास दिखाने को कोई लिखा दावा नहीं।');
          if (s.listed === 'law') return res('mid', 'They can use the ordinary law and its courts.', 'वे साधारण क़ानून और उसकी अदालतों का सहारा ले सकते हैं।');
          return res('good', 'They can go straight to a High Court or the Supreme Court to get the right restored.', 'वे अधिकार वापस पाने के लिए सीधे उच्च न्यायालय या सर्वोच्च न्यायालय जा सकते हैं।');
        } },
        repeal: { n: t('A later majority wants to drop it', 'बाद का बहुमत इसे हटाना चाहता है'), run(s) {
          if (s.listed === 'no') return res('bad', 'There is nothing to drop. Nobody was protected.', 'हटाने को कुछ है ही नहीं। कोई सुरक्षित था ही नहीं।');
          if (s.listed === 'law') return res('mid', 'Gone by the ordinary law-making process.', 'साधारण क़ानून बनाने की प्रक्रिया से ख़त्म।');
          return res('good', 'Not by an ordinary law. It needs an amendment of the Constitution.', 'साधारण क़ानून से नहीं। इसके लिए संविधान में संशोधन चाहिए।');
        } },
      },
      rules: [t('An ordinary legal right is protected by ordinary law and can be changed by ordinary law-making.', 'साधारण क़ानूनी अधिकार साधारण क़ानून से बचता है और साधारण तरीक़े से बदल सकता है।'), t('A Fundamental Right is guaranteed by the Constitution; changing it needs an amendment.', 'मौलिक अधिकार की गारंटी संविधान देता है; उसे बदलने के लिए संशोधन चाहिए।'), t('A Fundamental Right can be enforced through the High Courts and the Supreme Court.', 'मौलिक अधिकार उच्च न्यायालयों और सर्वोच्च न्यायालय से लागू कराया जा सकता है।')],
    },
    equality: {
      intro: t('Make two rules for a town, then see who is left out.', 'शहर के दो नियम बनाओ, फिर देखो कौन बाहर रह जाता है।'),
      levers: {
        shops: L(t('At shops and wells', 'दुकान और कुएँ पर'), { any: t('the owner chooses whom to serve', 'मालिक चुने किसे दे'), all: t('no one is turned away for caste, religion or sex', 'जाति, धर्म या लिंग के कारण कोई न लौटाया जाए') }),
        jobs: L(t('For public jobs', 'सरकारी नौकरी में'), { same: t('one test, nothing else', 'बस एक परीक्षा'), special: t('one test, plus reservation for backward classes', 'एक परीक्षा और पिछड़े वर्गों के लिए आरक्षण') }),
      },
      events: {
        tea: { n: t('A Dalit man asks for tea', 'एक दलित आदमी चाय माँगता है'), run(s) {
          if (s.shops === 'any') return res('bad', 'He gets a separate earthen cup. The rule lets caste decide.', 'उसे अलग मिट्टी का कुल्हड़ मिलता है। नियम जाति को तय करने देता है।');
          return res('good', 'Serving him differently breaks the rule, and he can challenge it.', 'उससे अलग बरताव नियम तोड़ता है, और वह इसे चुनौती दे सकता है।');
        } },
        post: { n: t('Fill 100 posts', '100 पद भरो'), run(s) {
          if (s.jobs === 'same') return res('mid', 'Everyone sits the same test. Groups with poor schooling in the past get fewer posts.', 'सब एक परीक्षा देते हैं। जिन समूहों को पहले पढ़ाई कम मिली, उन्हें कम पद मिलते हैं।');
          return res('good', 'Some posts are kept for backward classes that are not adequately represented. Article 16(4) says this does not break equality. People still debate how far it should go.', 'कुछ पद उन पिछड़े वर्गों के लिए रहते हैं जिनका प्रतिनिधित्व पूरा नहीं। अनुच्छेद 16(4) कहता है कि इससे बराबरी नहीं टूटती। यह कहाँ तक हो, इस पर बहस आज भी है।');
        } },
      },
      rules: [t('No discrimination in access to public places only on religion, race, caste, sex or place of birth.', 'सार्वजनिक जगहों पर सिर्फ़ धर्म, नस्ल, जाति, लिंग या जन्म स्थान के आधार पर भेदभाव नहीं।'), t('Equality of opportunity allows special measures; Article 16(4) names reservation for backward classes not adequately represented.', 'अवसर की समानता विशेष उपायों की इजाज़त देती है; अनुच्छेद 16(4) में कम प्रतिनिधित्व वाले पिछड़े वर्गों के लिए आरक्षण का नाम है।')],
    },
    liberty: {
      intro: t('Police have taken a person. Set what happens next.', 'पुलिस ने एक आदमी को पकड़ा है। तय करो कि आगे क्या होता है।'),
      levers: {
        kind: L(t('Type of holding', 'किस तरह पकड़ा'), { offence: t('arrest for a reported offence', 'बताए गए अपराध पर गिरफ़्तारी'), preventive: t('preventive detention', 'निवारक नज़रबंदी') }),
        grounds: L(t('Grounds of arrest', 'गिरफ़्तारी की वजह'), { no: t('not told', 'नहीं बताई'), yes: t('told', 'बताई') }),
        lawyer: L(t('Lawyer of his choice', 'अपनी पसंद का वकील'), { no: t('refused', 'नहीं मिलने दिया'), yes: t('allowed', 'मिलने दिया') }),
        magistrate: L(t('Before a magistrate', 'मजिस्ट्रेट के सामने'), { no: t('after a week', 'हफ़्ते बाद'), yes: t('within 24 hours', '24 घंटे के भीतर') }),
      },
      events: {
        check: { n: t('Is this holding allowed?', 'क्या यह पकड़ना ठीक है?'), run(s) {
          if (s.kind === 'preventive') return res('mid', 'Allowed without the usual steps, but only for three months. Then an advisory board must review it. Many people want stronger safeguards.', 'आम क़दमों के बिना इजाज़त है, पर बस तीन महीने। फिर सलाहकार बोर्ड जाँच करता है। बहुत लोग और सुरक्षा चाहते हैं।');
          const missing = ['grounds', 'lawyer', 'magistrate'].filter((k) => s[k] !== 'yes').length;
          if (missing) return res('bad', `Not allowed. ${missing} of the 3 safeguards are missing.`, `इजाज़त नहीं। 3 में से ${missing} सुरक्षाएँ गायब हैं।`);
          return res('good', 'All three safeguards are there. The magistrate now decides if the arrest is justified.', 'तीनों सुरक्षाएँ हैं। अब मजिस्ट्रेट तय करेगा कि गिरफ़्तारी जायज़ है या नहीं।');
        } },
      },
      rules: [t('An arrested person must be told the grounds, may use a lawyer of choice, and must be taken to the nearest magistrate within 24 hours.', 'गिरफ़्तार आदमी को वजह बताई जाए, वह पसंद का वकील रख सके, और 24 घंटे में पास के मजिस्ट्रेट के सामने ले जाया जाए।'), t('Preventive detention is an exception: up to three months, then review by an advisory board.', 'निवारक नज़रबंदी अपवाद है: तीन महीने तक, फिर सलाहकार बोर्ड की जाँच।')],
    },
    work: {
      intro: t('Set the terms of a job, then test it against the right against exploitation.', 'काम की शर्तें तय करो, फिर शोषण के विरुद्ध अधिकार पर परखो।'),
      levers: {
        will: L(t('The worker', 'मज़दूर'), { forced: t('is forced to work', 'से ज़बरदस्ती काम'), free: t('chose the job', 'ने काम ख़ुद चुना') }),
        pay: L(t('Pay', 'पैसे'), { below: t('below the minimum wage', 'न्यूनतम मज़दूरी से कम'), min: t('minimum wage or more', 'न्यूनतम मज़दूरी या ज़्यादा') }),
        age: L(t('Age', 'उम्र'), { a12: t('12 years', '12 साल'), a25: t('25 years', '25 साल') }),
        place: L(t('Place', 'जगह'), { mine: t('a mine or factory', 'खदान या कारख़ाना'), office: t('a safe office', 'सुरक्षित दफ़्तर') }),
      },
      events: {
        check: { n: t('Test this job', 'इस काम को परखो'), run(s) {
          if (s.age === 'a12' && s.place === 'mine') return res('bad', 'Violation: a child below 14 in a dangerous job.', 'उल्लंघन: 14 से कम उम्र का बच्चा ख़तरनाक काम में।');
          if (s.will === 'forced') return res('bad', 'Violation: forced labour (begar) is prohibited.', 'उल्लंघन: ज़बरदस्ती का काम (बेगार) मना है।');
          if (s.pay === 'below') return res('bad', 'Violation: the Supreme Court accepted that paying less than the minimum wage is like forced labour.', 'उल्लंघन: सर्वोच्च न्यायालय ने माना कि न्यूनतम मज़दूरी से कम देना बेगार जैसा है।');
          if (s.age === 'a12') return res('mid', 'This right speaks of dangerous jobs. A child also has the right to education.', 'यह अधिकार ख़तरनाक कामों की बात करता है। बच्चे को शिक्षा का अधिकार भी है।');
          return res('good', 'No violation of this right.', 'इस अधिकार का कोई उल्लंघन नहीं।');
        } },
      },
      rules: [t('Forced labour (begar) and buying and selling people are prohibited.', 'बेगार और इंसानों की ख़रीद-बिक्री मना है।'), t('Children below 14 may not be employed in dangerous jobs such as factories and mines.', '14 साल से कम के बच्चों से कारख़ानों और खदानों जैसे ख़तरनाक काम नहीं कराए जा सकते।'), t('Pay below the minimum wage was accepted by the Supreme Court as forced labour.', 'न्यूनतम मज़दूरी से कम को सर्वोच्च न्यायालय ने बेगार माना।')],
    },
    faith: {
      intro: t('Choose an act done in the name of religion or community, then see if the Constitution protects it.', 'धर्म या समुदाय के नाम पर कोई काम चुनो, फिर देखो कि संविधान उसे बचाता है या नहीं।'),
      levers: { act: L(t('The act', 'काम'), { preach: t('explaining your faith to others', 'दूसरों को अपना धर्म समझाना'), force: t('forcing someone to convert', 'किसी का ज़बरदस्ती धर्म बदलवाना'), harm: t('a harmful practice like human sacrifice', 'नरबलि जैसी हानिकारक प्रथा'), none: t('following no religion', 'कोई धर्म न मानना'), school: t('a minority opening its own school', 'अल्पसंख्यक का अपना स्कूल खोलना'), aid: t('refusing aid to a school only because a minority runs it', 'सिर्फ़ अल्पसंख्यक के चलाने से स्कूल को मदद न देना') }) },
      events: {
        check: { n: t('Is it protected?', 'क्या इसे संरक्षण है?'), run(s) {
          return {
            preach: res('good', 'Yes: you may profess, follow and propagate a religion, within public order, morality and health.', 'हाँ: धर्म मानना, उस पर चलना और उसका प्रचार करना आज़ाद है, सार्वजनिक व्यवस्था, नैतिकता और स्वास्थ्य की सीमा में।'),
            force: res('bad', 'No. The Constitution gives no right to force a conversion.', 'नहीं। संविधान ज़बरदस्ती धर्म बदलवाने का अधिकार नहीं देता।'),
            harm: res('bad', 'No. The government can ban it to root out a social evil.', 'नहीं। सामाजिक बुराई मिटाने के लिए सरकार इस पर रोक लगा सकती है।'),
            none: res('good', 'Yes. Freedom of conscience includes choosing no religion.', 'हाँ। अंतरात्मा की आज़ादी में कोई धर्म न चुनना भी शामिल है।'),
            school: res('good', 'Yes. Religious and linguistic minorities may set up their own educational institutions.', 'हाँ। धार्मिक और भाषाई अल्पसंख्यक अपने शिक्षण संस्थान खोल सकते हैं।'),
            aid: res('bad', 'The government may not do this: in giving aid it must not discriminate on that ground.', 'सरकार ऐसा नहीं कर सकती: मदद देते समय इस आधार पर भेदभाव नहीं हो सकता।'),
          }[s.act];
        } },
      },
      rules: [t('Freedom of religion is limited by public order, morality and health.', 'धर्म की आज़ादी की सीमा सार्वजनिक व्यवस्था, नैतिकता और स्वास्थ्य है।'), t('Minorities may conserve their language, script and culture and run institutions; aid may not be refused for that reason.', 'अल्पसंख्यक अपनी भाषा, लिपि और संस्कृति बचा सकते हैं और संस्थान चला सकते हैं; इस वजह से मदद नहीं रोकी जा सकती।')],
    },
    balance: {
      intro: t('A government wants to take land from large owners and give it to tillers.', 'सरकार बड़े मालिकों से ज़मीन लेकर जोतने वालों को देना चाहती है।'),
      levers: {
        property: L(t('Property is', 'संपत्ति है'), { fr: t('a Fundamental Right', 'मौलिक अधिकार'), legal: t('a legal right (Article 300A)', 'क़ानूनी अधिकार (अनुच्छेद 300A)') }),
        limit: L(t('Parliament may amend', 'संसद बदल सकती है'), { any: t('any part at all', 'कोई भी हिस्सा'), basic: t('any part except basic features', 'बुनियादी ढाँचे को छोड़कर कोई भी हिस्सा') }),
      },
      events: {
        land: { n: t('Pass the land law', 'ज़मीन का क़ानून पास करो'), run(s) {
          if (s.property === 'fr') return res('mid', 'Owners go to court saying a Fundamental Right is violated. A long legal battle follows.', 'मालिक अदालत जाते हैं कि मौलिक अधिकार टूटा है। लंबी क़ानूनी लड़ाई चलती है।');
          return res('good', 'Owners keep a legal right, but property can be taken by authority of law.', 'मालिकों का क़ानूनी अधिकार रहता है, पर क़ानून के अधिकार से संपत्ति ली जा सकती है।');
        } },
        core: { n: t('A majority amends away a basic feature', 'बहुमत संशोधन से बुनियादी विशेषता हटाता है'), run(s) {
          if (s.limit === 'any') return res('bad', 'The amendment stands. Nothing in the Constitution is safe from a large enough majority.', 'संशोधन टिक जाता है। बड़े बहुमत से संविधान में कुछ भी सुरक्षित नहीं।');
          return res('good', 'The court can strike it down: basic features cannot be changed by Parliament.', 'अदालत इसे रद्द कर सकती है: संसद बुनियादी विशेषताएँ नहीं बदल सकती।');
        } },
      },
      rules: [t('While property was a Fundamental Right, limiting it for a Directive Principle led to long court disputes.', 'जब संपत्ति मौलिक अधिकार थी, तो नीति निदेशक तत्व के लिए उस पर सीमा से लंबे मुक़दमे चले।'), t('The 44th amendment (1978) made property a legal right under Article 300A.', '44वें संशोधन (1978) ने संपत्ति को अनुच्छेद 300A के तहत क़ानूनी अधिकार बनाया।'), t('Kesavananda Bharati: Parliament cannot change the basic features of the Constitution.', 'केशवानंद भारती: संसद संविधान की बुनियादी विशेषताएँ नहीं बदल सकती।')],
    },
    // what a choice of election system does to a legislature and a voter
    system: {
      intro: t('Choose how your country will elect its legislature.', 'तय करो कि तुम्हारा देश विधायिका कैसे चुनेगा।'),
      levers: { method: L(t('Method', 'तरीक़ा'), { fptp: t('one winner per constituency (FPTP)', 'हर निर्वाचन क्षेत्र से एक विजेता (FPTP)'), pr: t('seats in proportion to votes (PR)', 'वोट के अनुपात में सीटें (PR)') }) },
      events: {
        work: { n: t('A voter needs help with a local problem', 'मतदाता को स्थानीय समस्या में मदद चाहिए'), run(s) {
          if (s.method === 'fptp') return res('good', 'She knows her one representative and can hold that person to account.', 'वह अपने एक प्रतिनिधि को जानती है और उससे जवाब माँग सकती है।');
          return res('mid', 'Several members from party lists represent the area; no single one is clearly hers.', 'इलाक़े के कई सदस्य पार्टी सूची से आते हैं; कोई एक साफ़ तौर पर उसका नहीं।');
        } },
        govern: { n: t('Form a government', 'सरकार बनाओ'), run(s) {
          if (s.method === 'fptp') return res('good', 'The largest party often gets extra seats, so a majority government is easier to form.', 'सबसे बड़े दल को अक्सर ज़्यादा सीटें मिलती हैं, इसलिए बहुमत की सरकार आसान होती है।');
          return res('mid', 'No single party may have a majority; parties may need to form a coalition.', 'हो सकता है किसी एक दल को बहुमत न मिले; दलों को गठबंधन करना पड़े।');
        } },
        small: { n: t('A small party gets 10% of votes everywhere', 'छोटे दल को हर जगह 10% वोट मिलते हैं'), run(s) {
          if (s.method === 'fptp') return res('bad', 'It may win no seat at all, since it is first nowhere.', 'हो सकता है उसे एक भी सीट न मिले, क्योंकि वह कहीं आगे नहीं।');
          return res('good', 'It gets about one tenth of the seats.', 'उसे लगभग दसवाँ हिस्सा सीटें मिलती हैं।');
        } },
      },
      rules: [t('FPTP: the candidate with the most votes wins, even without a majority.', 'FPTP: सबसे ज़्यादा वोट वाला जीतता है, बहुमत न हो तब भी।'), t('PR: each party gets seats in the same proportion as its votes.', 'PR: हर दल को उसके वोट के अनुपात में सीटें।')],
    },
    // who may vote and who may stand
    eligible: {
      intro: t('A citizen wants to take part in an election.', 'एक नागरिक चुनाव में हिस्सा लेना चाहता है।'),
      levers: {
        age: L(t('Age', 'उम्र'), { a17: t('17 years', '17 साल'), a19: t('19 years', '19 साल'), a26: t('26 years', '26 साल') }),
        school: L(t('Schooling', 'पढ़ाई'), { none: t('never went to school', 'कभी स्कूल नहीं गया'), college: t('a college degree', 'कॉलेज की डिग्री') }),
        jail: L(t('Past sentence', 'पुरानी सज़ा'), { no: t('none', 'कोई नहीं'), two: t('imprisoned for 2 years for an offence', 'किसी अपराध में 2 साल क़ैद') }),
      },
      events: {
        vote: { n: t('Can this person vote?', 'क्या यह वोट दे सकता है?'), run(s) {
          if (s.age === 'a17') return res('bad', 'Not yet: the voting age is 18.', 'अभी नहीं: वोट की उम्र 18 है।');
          return res('good', 'Yes. Schooling and income make no difference.', 'हाँ। पढ़ाई और आमदनी से फ़र्क़ नहीं पड़ता।');
        } },
        stand: { n: t('Can this person stand for the Lok Sabha?', 'क्या यह लोक सभा चुनाव लड़ सकता है?'), run(s) {
          if (s.age !== 'a26') return res('bad', 'No: a candidate must be at least 25.', 'नहीं: उम्मीदवार कम से कम 25 का हो।');
          if (s.jail === 'two') return res('bad', 'No: imprisonment of two or more years for an offence disqualifies.', 'नहीं: अपराध में दो या ज़्यादा साल की क़ैद से अयोग्यता।');
          return res('good', 'Yes. There is no rule about schooling, income, class or gender.', 'हाँ। पढ़ाई, आमदनी, वर्ग या लिंग पर कोई नियम नहीं।');
        } },
      },
      rules: [t('Every citizen aged 18 or more can vote (since the 1989 amendment; before that 21).', '18 या ज़्यादा का हर नागरिक वोट दे सकता है (1989 के संशोधन से; पहले 21)।'), t('For the Lok Sabha or an Assembly a candidate must be at least 25.', 'लोक सभा या विधान सभा के लिए उम्मीदवार कम से कम 25 का हो।'), t('A legal rule disqualifies a person imprisoned for two or more years for an offence. This model leaves out the other legal restrictions.', 'दो या ज़्यादा साल की क़ैद वाला अयोग्य होता है। यह मॉडल बाक़ी क़ानूनी पाबंदियाँ छोड़ देता है।')],
    },
    // how an election commission is protected
    commission: {
      intro: t('Design the protection of an election commission, then test it.', 'निर्वाचन आयोग की सुरक्षा तय करो, फिर परखो।'),
      levers: {
        remove: L(t('The Chief Election Commissioner is removed', 'मुख्य निर्वाचन आयुक्त हटाया जाता है'), { gov: t('whenever the government likes', 'सरकार जब चाहे'), houses: t('only if both Houses recommend it by special majority', 'तभी जब दोनों सदन विशेष बहुमत से कहें') }),
        control: L(t('During elections, officers report to', 'चुनाव के समय अधिकारी किसके अधीन'), { gov: t('the ruling government', 'सत्ताधारी सरकार'), ec: t('the Election Commission', 'निर्वाचन आयोग') }),
      },
      events: {
        refuse: { n: t('The CEC refuses to favour the ruling party', 'मुख्य आयुक्त सत्ताधारी दल का पक्ष लेने से मना करता है'), run(s) {
          if (s.remove === 'gov') return res('bad', 'He can be removed at once, so the next one may give in.', 'उसे तुरंत हटाया जा सकता है, तो अगला झुक सकता है।');
          return res('good', 'He stays: removing him needs both Houses by special majority.', 'वह बना रहता है: हटाने को दोनों सदनों का विशेष बहुमत चाहिए।');
        } },
        officer: { n: t('An officer helps one side', 'एक अधिकारी एक पक्ष की मदद करता है'), run(s) {
          if (s.control === 'gov') return res('bad', 'The government that gains may protect him.', 'जिस सरकार का फ़ायदा है वही उसे बचा सकती है।');
          return res('good', 'The Commission can transfer him or act against him.', 'आयोग उसका तबादला कर सकता है या कार्रवाई कर सकता है।');
        } },
      },
      rules: [t('The Chief Election Commissioner can be removed by the President only on a special-majority recommendation of both Houses.', 'मुख्य निर्वाचन आयुक्त को राष्ट्रपति बस दोनों सदनों की विशेष बहुमत वाली सिफ़ारिश पर हटा सकता है।'), t('Officers on election duty are under the Commission, which can transfer them or act against them.', 'चुनाव ड्यूटी पर अधिकारी आयोग के अधीन होते हैं, जो उनका तबादला या कार्रवाई कर सकता है।')],
    },
    // on whom the head of government depends
    executive: {
      intro: t('Choose a system, then see who runs the government.', 'व्यवस्था चुनो, फिर देखो सरकार कौन चलाता है।'),
      levers: { system: L(t('System', 'व्यवस्था'), { parl: t('parliamentary', 'संसदीय'), pres: t('presidential', 'अध्यक्षीय') }) },
      events: {
        heads: { n: t('Who heads the government?', 'सरकार का मुखिया कौन?'), run(s) {
          if (s.system === 'parl') return res('good', 'The prime minister. A president or monarch is a mostly ceremonial head of state.', 'प्रधानमंत्री। राष्ट्रपति या राजा ज़्यादातर औपचारिक राष्ट्राध्यक्ष।');
          return res('mid', 'The president, who is head of state and head of government together.', 'राष्ट्रपति, जो राज्य और सरकार दोनों का मुखिया।');
        } },
        lose: { n: t('The legislature stops supporting the government', 'विधायिका सरकार का समर्थन बंद करती है'), run(s) {
          if (s.system === 'parl') return res('good', 'The government depends on that support, so it must resign.', 'सरकार उसी समर्थन पर टिकी है, इसलिए इस्तीफ़ा देना होगा।');
          return res('mid', 'The president\'s office does not rest on a majority in the same way.', 'राष्ट्रपति का पद उस तरह बहुमत पर नहीं टिका।');
        } },
      },
      rules: [t('Parliamentary: the government stays only while the legislature supports it.', 'संसदीय: सरकार विधायिका के समर्थन तक ही।'), t('Presidential: one person heads state and government.', 'अध्यक्षीय: एक व्यक्ति राज्य और सरकार का मुखिया।')],
    },
    // the advice of the Council of Ministers
    advice: {
      intro: t('The Council of Ministers advises the President. Choose what the President does.', 'मंत्रिपरिषद राष्ट्रपति को सलाह देती है। तय करो राष्ट्रपति क्या करें।'),
      levers: { president: L(t('The President', 'राष्ट्रपति'), { accept: t('accepts it', 'मान लेते हैं'), back: t('asks them to reconsider', 'पुनर्विचार को कहते हैं'), refuse: t('refuses for good', 'हमेशा को मना करते हैं') }) },
      events: {
        first: { n: t('The advice arrives', 'सलाह आती है'), run(s) {
          if (s.president === 'accept') return res('good', 'It is carried out: the President acts on the advice.', 'अमल होता है: राष्ट्रपति सलाह पर काम करते हैं।');
          if (s.president === 'back') return res('mid', 'Allowed once: the Council thinks again.', 'एक बार इजाज़त है: परिषद दोबारा सोचती है।');
          return res('bad', 'Not allowed: the advice is binding.', 'इजाज़त नहीं: सलाह बाध्य है।');
        } },
        second: { n: t('The same advice comes again', 'वही सलाह दोबारा आती है'), run(s) {
          if (s.president === 'accept') return res('good', 'The President acts on it.', 'राष्ट्रपति उस पर काम करते हैं।');
          return res('bad', 'The President must accept reconsidered advice; asking again or refusing is not open.', 'दोबारा आई सलाह माननी होगी; फिर लौटाना या मना करना मुमकिन नहीं।');
        } },
      },
      rules: [t('Article 74: the President acts on the advice of the Council of Ministers.', 'अनुच्छेद 74: राष्ट्रपति मंत्रिपरिषद की सलाह पर काम करते हैं।'), t('The President may ask once for reconsideration and must then accept the advice.', 'राष्ट्रपति एक बार पुनर्विचार माँग सकते हैं, फिर सलाह माननी होगी।')],
    },
    // what the President can do with a Bill
    assent: {
      intro: t('Parliament has passed a Bill. Choose the Bill and what the President does.', 'संसद ने विधेयक पास किया। विधेयक और राष्ट्रपति का क़दम चुनो।'),
      levers: {
        bill: L(t('The Bill', 'विधेयक'), { ordinary: t('an ordinary Bill', 'साधारण विधेयक'), money: t('a Money Bill', 'धन विधेयक') }),
        action: L(t('The President', 'राष्ट्रपति'), { sign: t('gives assent', 'मंज़ूरी देते हैं'), back: t('sends it back', 'वापस भेजते हैं'), hold: t('keeps it pending', 'रोके रखते हैं') }),
      },
      events: {
        decide: { n: t('See what happens', 'देखो क्या होता है'), run(s) {
          if (s.action === 'sign') return res('good', 'It becomes a law.', 'वह क़ानून बन जाता है।');
          if (s.bill === 'money') return res('bad', 'The veto does not apply to a Money Bill.', 'धन विधेयक पर वीटो नहीं चलता।');
          if (s.action === 'back') return res('mid', 'Parliament has to think about it again.', 'संसद को दोबारा सोचना होगा।');
          return res('mid', 'No time limit is written, so it can stay pending: a pocket veto.', 'समय-सीमा नहीं लिखी, तो लंबित रह सकता है: पॉकेट वीटो।');
        } },
        again: { n: t('Parliament passes the same Bill again', 'संसद वही विधेयक दोबारा पास करती है'), run(s) {
          if (s.bill === 'money') return res('mid', 'In this model a Money Bill is not sent back in the first place.', 'इस मॉडल में धन विधेयक पहली बार में लौटाया ही नहीं जाता।');
          if (s.action === 'hold') return res('mid', 'A Bill that was never sent back cannot come back; it is still pending.', 'जो लौटाया ही नहीं वह वापस नहीं आता; अब भी लंबित।');
          return res('good', 'Passed again, so the President must give assent.', 'दोबारा पास हुआ, तो राष्ट्रपति को मंज़ूरी देनी होगी।');
        } },
      },
      rules: [t('The veto does not apply to Money Bills.', 'वीटो धन विधेयक पर नहीं।'), t('A Bill sent back and passed again must get assent.', 'लौटाकर दोबारा पास विधेयक को मंज़ूरी देनी होगी।'), t('The Constitution sets no time limit for sending a Bill back.', 'विधेयक लौटाने की समय-सीमा संविधान में नहीं।')],
    },
    // the Council stands and falls together
    cabinet: {
      intro: t('Choose who is in trouble, then see what happens to the Council.', 'चुनो कि मुश्किल में कौन है, फिर देखो परिषद का क्या।'),
      levers: { who: L(t('Who is it about?', 'बात किसकी है?'), { minister: t('one minister', 'एक मंत्री'), pm: t('the Prime Minister', 'प्रधानमंत्री') }) },
      events: {
        resign: { n: t('That person resigns', 'वह इस्तीफ़ा देता है'), run(s) {
          if (s.who === 'minister') return res('good', 'Only that post falls vacant.', 'बस वह पद ख़ाली होता है।');
          return res('bad', 'The whole Council is dissolved.', 'पूरी परिषद भंग हो जाती है।');
        } },
        noconf: { n: t('The Lok Sabha votes no confidence in that person', 'लोक सभा उस पर अविश्वास पास करती है'), run() {
          return res('bad', 'The whole Council must resign: the ministers are responsible together.', 'पूरी परिषद को इस्तीफ़ा देना होगा: मंत्री साथ ज़िम्मेदार हैं।');
        } },
      },
      rules: [t('The Council is collectively responsible to the Lok Sabha.', 'परिषद लोक सभा के प्रति सामूहिक ज़िम्मेदार है।'), t('The Council exists only with the Prime Minister.', 'परिषद प्रधानमंत्री से ही है।')],
    },
    // a civil service: recruitment and political control
    bureau: {
      intro: t('Design a civil service, then test it.', 'सिविल सेवा बनाओ, फिर परखो।'),
      levers: {
        select: L(t('Officials are chosen', 'अधिकारी चुने जाते हैं'), { merit: t('on merit by a commission', 'आयोग से, योग्यता पर'), loyalty: t('for loyalty to a party', 'दल के प्रति वफ़ादारी पर') }),
        control: L(t('Ministers', 'मंत्री'), { ministers: t('direct and check the officials', 'अधिकारियों को निर्देश और निगरानी'), none: t('have no say over officials', 'का अधिकारियों पर बस नहीं') }),
      },
      events: {
        newgov: { n: t('A new government changes a policy', 'नई सरकार एक नीति बदलती है'), run(s) {
          if (s.control === 'none') return res('bad', 'Officials may simply carry on as before, and voters cannot change the policy.', 'अधिकारी पहले जैसा चलाते रहें, और मतदाता नीति न बदल पाएँ।');
          if (s.select === 'loyalty') return res('mid', 'Officials loyal to the old party may drag their feet.', 'पुराने दल के वफ़ादार अधिकारी टालमटोल कर सकते हैं।');
          return res('good', 'Neutral officials help draft and carry out the new policy.', 'तटस्थ अधिकारी नई नीति बनाने और लागू करने में मदद करते हैं।');
        } },
        favour: { n: t('A villager from the other side asks for her ration card', 'दूसरे पक्ष की एक ग्रामीण राशन कार्ड माँगती है'), run(s) {
          if (s.select === 'loyalty') return res('bad', 'She may be turned away for her politics.', 'उसे राजनीति के कारण लौटाया जा सकता है।');
          if (s.control === 'none') return res('mid', 'The official is neutral, but no elected person can answer for delays.', 'अधिकारी तटस्थ है, पर देरी पर कोई चुना व्यक्ति जवाबदेह नहीं।');
          return res('good', 'She is served like anyone else, and the minister answers for the department.', 'उसे बाक़ी सब जैसी सेवा, और विभाग के लिए मंत्री जवाबदेह।');
        } },
      },
      rules: [t('Elected ministers keep political control; officials stay politically neutral.', 'चुने हुए मंत्री नियंत्रण रखें; अधिकारी राजनीतिक रूप से तटस्थ रहें।'), t('Recruitment on merit protects neutrality.', 'योग्यता वाली भर्ती तटस्थता बचाती है।')],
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

  // small drawn objects, 40 × 40, one for each choice; the scene and the choice tiles both use them
  const K = '#1C1B1A', OR = '#E8702A', TE = '#0F766E', PL = '#6D28D9', RE = '#B42318', SK = '#0369A1', PA = '#FFFDF9', GO = '#FBF1D3';
  const P = (d, f, st, w) => `<path d="${d}" fill="${f || 'none'}" stroke="${st || K}" stroke-width="${w || 2}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const R = (x, y, w, h, f, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r == null ? 3 : r}" fill="${f}" stroke="${K}" stroke-width="1.6"/>`;
  const O = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${K}" stroke-width="1.6"/>`;
  const man = (x, y, f, k) => `<g transform="translate(${x} ${y}) scale(${k || 1})">${O(0, -9, 4.5, f)}${P('M-7 8q0-12 7-12t7 12z', f)}</g>`;
  const doc = (mark) => R(8, 4, 24, 32, PA) + P('M13 12h14M13 18h14M13 24h8') + (mark || '');
  const lock = (f) => P('M14 20v-6a6 6 0 0 1 12 0v6', 'none', K, 3) + R(10, 19, 20, 16, f);
  const coin = (x, y, r) => O(x, y, r || 8, '#F2C14E') + P(`M${x - 3} ${y}h6`);
  const house = (f) => P('M5 18L20 6l15 12z', f) + R(9, 18, 22, 18, PA) + R(17, 26, 7, 10, f, 0);
  const temple = P('M4 14L20 4l16 10z', GO) + P('M9 16v16M16 16v16M24 16v16M31 16v16', 'none', K, 3) + R(4, 32, 32, 5, GO);
  const ICON = {
    secret: R(8, 14, 24, 20, '#D8D2C6') + P('M8 16l12 10 12-10') + lock(K).replace('<', '<g transform="translate(14 -2) scale(.5)"><') + '</g>',
    public: P('M6 17v8h6l16 9V8L12 17z', OR) + P('M32 14q5 7 0 14'),
    nothing: `<circle cx="20" cy="20" r="14" fill="none" stroke="${K}" stroke-width="2" stroke-dasharray="4 4"/>`,
    some: coin(13, 26) + man(29, 24, '#C9C3B6'),
    all: coin(10, 30, 6) + coin(20, 30, 6) + coin(30, 30, 6) + man(10, 14, OR, 0.8) + man(20, 14, TE, 0.8) + man(30, 14, PL, 0.8),
    nobody: `<g opacity=".35">${man(20, 24, '#C9C3B6', 1.6)}</g>` + P('M8 34L32 8', 'none', RE, 3),
    crown: man(20, 28, PL, 1.4) + P('M11 12l4 4 5-8 5 8 4-4v10H11z', '#F2C14E'),
    group: man(8, 26, OR) + man(32, 26, PL) + man(20, 24, TE, 1.3),
    army: man(20, 27, '#7A7560', 1.4) + P('M10 16q10-16 20 0z', '#5E6B3B'),
    shut: R(10, 4, 20, 32, '#B9855A') + O(26, 21, 2, K),
    open: R(10, 4, 20, 32, GO) + P('M10 4l13 6v32l-13-6z', '#B9855A'),
    bolt: P('M23 3L9 23h9l-2 14 15-21h-9z', '#F2C14E'),
    march: P('M30 6v30') + P('M30 7l-13 5 13 5', OR) + man(9, 30, TE, 0.9) + man(20, 31, PL, 0.9),
    split: R(3, 20, 10, 16, SK) + R(15, 12, 10, 24, TE) + R(27, 20, 10, 16, PL),
    gov: temple + man(20, 26, RE, 0.7),
    shield: P('M20 4l14 5v10q0 12-14 18Q6 31 6 19V9z', '#E4F3EA', TE, 2.5) + P('M13 20l5 5 9-10', 'none', TE, 3),
    blank: R(8, 4, 24, 32, PA),
    guard: doc(P('M28 20l9 3v7q0 6-9 9-9-3-9-9v-7z', '#E4F3EA', TE)),
    feather: P('M8 34L30 8q8 8-4 18-7 6-15 3z', GO) + P('M8 34l14-15'),
    wall: [0, 1, 2].map((i) => R(4, 9 + i * 9, 15, 9, OR, 1) + R(21, 9 + i * 9, 15, 9, OR, 1)).join(''),
    padlock: lock(RE),
    lawbook: R(8, 6, 25, 29, SK) + P('M13 6v29', 'none', PA) + P('M17 15h11M17 21h11', 'none', PA),
    star: doc(P('M27 22l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z', '#F2C14E')),
    school: house(SK) + P('M20 6V1l8 2-8 2'),
    choosy: house(OR) + P('M4 36L36 8', 'none', RE, 4),
    door: house(TE) + man(3, 28, OR, 0.8) + man(37, 28, PL, 0.8),
    exam: doc(P('M20 29l3 3 6-7', 'none', TE, 3)),
    ladder: P('M13 36V6M27 36V6M13 12h14M13 20h14M13 28h14', 'none', OR, 3) + man(34, 28, TE, 0.8),
    fir: doc(P('M26 30h10M31 25v10', 'none', RE, 3)),
    cage: man(20, 25, OR, 1.3) + P('M8 6v30M16 6v30M24 6v30M32 6v30M5 6h30M5 36h30', 'none', K, 1.6),
    mute: man(20, 28, OR, 1.4) + P('M26 6h10M31 3v0', 'none', RE, 3) + P('M27 3l8 8M35 3l-8 8', 'none', RE, 3),
    told: man(12, 28, OR, 1.2) + P('M21 6h17v13H27l-6 6z', PA),
    alone: man(20, 26, OR, 1.6),
    lawyer: man(12, 28, OR, 1.2) + man(30, 27, K, 1.3) + R(24, 28, 12, 8, '#B9855A'),
    week: R(6, 8, 28, 28, PA) + P('M6 16h28') + `<text x="20" y="31" text-anchor="middle" font-size="13" font-weight="800" fill="${RE}">7+</text>`,
    day: O(20, 20, 15, PA) + P('M20 11v9l7 4', 'none', TE, 3),
    chain: O(12, 24, 7, 'none') + O(22, 20, 7, 'none') + O(30, 14, 7, 'none'),
    free: man(16, 26, TE, 1.5) + P('M26 20h10M32 15l5 5-5 5', 'none', TE, 3),
    onecoin: coin(20, 24, 7) + P('M8 34h24'),
    coins: coin(13, 28) + coin(27, 28) + coin(20, 17),
    child: man(20, 28, OR, 1),
    adult: man(20, 25, TE, 1.9),
    factory: P('M5 36V18l10 6v-6l10 6V8h9v28z', '#C9C3B6') + P('M29 8q-2-5 4-6'),
    desk: R(6, 22, 28, 4, '#B9855A') + P('M10 26v10M30 26v10') + R(13, 9, 14, 11, SK),
    talk: man(8, 30, TE, 0.9) + man(32, 30, OR, 0.9) + P('M8 3h24v11H22l-5 5v-5H8z', PA),
    force: man(26, 28, OR, 1.2) + P('M2 18h14l-3-4M16 18l-3 4', 'none', RE, 4),
    fire: P('M20 4q12 12 8 24-3 8-8 8t-9-8q-3-9 6-14 0 6 4 6 4-6-1-16z', RE),
    noaid: coin(12, 14, 8) + house(SK).replace('<path', '<path transform="translate(8 6) scale(.8)"') + P('M4 36L36 8', 'none', RE, 4),
    land: P('M3 30L15 18h22L25 30z', '#9CBF6A') + house(OR).replace(/<(path|rect)/g, '<$1 transform="translate(12 -1) scale(.55)"'),
    deed: doc(O(27, 30, 6, OR)),
    openbook: P('M4 8q9-4 16 2 7-6 16-2v24q-9-4-16 2-7-6-16-2z', PA) + P('M20 10v24'),
    pillar: R(9, 8, 22, 5, '#C9C3B6') + R(14, 13, 12, 18, '#C9C3B6', 0) + R(9, 31, 22, 5, '#C9C3B6') + P('M20 16v12', 'none', K, 1),
    onewin: [0, 1, 2].map((i) => R(5 + i * 11, 26 - (i === 1 ? 14 : 0), 9, 10 + (i === 1 ? 14 : 0), i === 1 ? '#F2C14E' : '#C9C3B6')).join(''),
    seats: [TE, TE, TE, OR, OR, PL, TE, OR, PL].map((f, i) => O(9 + (i % 3) * 11, 9 + Math.floor(i / 3) * 11, 4.5, f)).join(''),
    age17: `<text x="20" y="28" text-anchor="middle" font-size="22" font-weight="800" fill="${K}">17</text>`,
    age19: `<text x="20" y="28" text-anchor="middle" font-size="22" font-weight="800" fill="${K}">19</text>`,
    age26: `<text x="20" y="28" text-anchor="middle" font-size="22" font-weight="800" fill="${K}">26</text>`,
    noschool: man(20, 26, OR, 1.6),
    degree: man(20, 29, SK, 1.4) + P('M7 9l13-5 13 5-13 5z', K),
    me: man(20, 26, PL, 1.6) + P('M27 9h9', 'none', PL, 3),
    redo: P('M30 16a12 12 0 1 0 1 11', 'none', OR, 4) + P('M31 7v10H21', 'none', OR, 4),
    cross: P('M9 9l22 22M31 9L9 31', 'none', RE, 5),
    owners: man(10, 26, PL, 1.2) + man(30, 26, PL, 1.2) + P('M5 35h30', 'none', PL, 3),
  };
  const ART = {
    known: { secret: 'secret', public: 'public' }, penalty: { none: 'nothing', some: 'some', all: 'all' }, decider: { nobody: 'nobody', one: 'crown', elected: 'group' },
    writer: { army: 'army', ruler: 'crown', assembly: 'group' }, debate: { closed: 'shut', open: 'open' }, movement: { sudden: 'bolt', movement: 'march' },
    power: { one: 'crown', split: 'split' }, elections: { gov: 'gov', indep: 'shield' }, rights: { none: 'blank', written: 'guard' }, amend: { easy: 'feather', harder: 'wall', never: 'padlock' }, duty: { none: 'blank', written: 'school' },
    listed: { no: 'blank', law: 'lawbook', fr: 'star' }, shops: { any: 'choosy', all: 'door' }, jobs: { same: 'exam', special: 'ladder' },
    kind: { offence: 'fir', preventive: 'cage' }, grounds: { no: 'mute', yes: 'told' }, lawyer: { no: 'alone', yes: 'lawyer' }, magistrate: { no: 'week', yes: 'day' },
    will: { forced: 'chain', free: 'free' }, pay: { below: 'onecoin', min: 'coins' }, age: { a12: 'child', a25: 'adult', a17: 'age17', a19: 'age19', a26: 'age26' }, place: { mine: 'factory', office: 'desk' },
    act: { preach: 'talk', force: 'force', harm: 'fire', none: 'alone', school: 'school', aid: 'noaid' },
    property: { fr: 'star', legal: 'deed' }, limit: { any: 'openbook', basic: 'pillar' }, method: { fptp: 'onewin', pr: 'seats' },
    school: { none: 'noschool', college: 'degree' }, jail: { no: 'free', two: 'cage' }, remove: { gov: 'gov', houses: 'shield' }, argument: { me: 'me', group: 'owners', all: 'group' },
    system: { parl: 'group', pres: 'crown' }, president: { accept: 'exam', back: 'redo', refuse: 'cross' }, bill: { ordinary: 'deed', money: 'coins' }, action: { sign: 'exam', back: 'redo', hold: 'week' },
    who: { minister: 'adult', pm: 'crown' }, select: { merit: 'exam', loyalty: 'march' }, control: { gov: 'gov', ec: 'shield', ministers: 'group', none: 'nothing' },
  };
  const icon = (l, o) => ICON[(ART[l] || {})[o]] || ICON.nothing;
  // the scene: the chosen objects stand between the trouble (left) and the people (right); an event travels as far as they let it
  const FACE = { good: ['M-3 -8q3 3 6 0', TE], mid: ['M-3 -7h6', '#C99A2E'], bad: ['M-3 -6q3 -3 6 0', RE] };
  function person(x, y, grade, fill) {
    const [mouth, tint] = FACE[grade] || ['M-3 -8q3 2 6 0', '#8A8578'];
    return `<g transform="translate(${x} ${y})${grade === 'bad' ? ' rotate(16)' : ''}">${P('M-9 22q0-22 9-22t9 22z', fill || tint)}${O(0, -9, 9, GO)}${P(mouth)}${O(-3, -11, 0.8, K)}${O(3, -11, 0.8, K)}</g>`;
  }
  function scene(c, M, S, r, T) {
    const n = c.levers.length, w = 232 / n, size = Math.min(52, w - 6);
    let h = `<rect x="0" y="0" width="360" height="150" rx="14" fill="#E3EEF9"/><rect x="0" y="112" width="360" height="38" fill="#E8D9B5"/>`;
    c.levers.forEach((l, i) => {
      const opts = Object.keys(M.levers[l].opts), next = opts[(opts.indexOf(S[l]) + 1) % opts.length], x = 44 + w * i + w / 2;
      h += `<g class="stc-thing" data-key="pick:${l}:${next}" role="button" tabindex="0" aria-label="${T(M.levers[l].n)}: ${T(M.levers[l].opts[S[l]])}">${R(x - size / 2, 114 - size, size, size, PA, 10)}<g transform="translate(${x - size / 2 + 3} ${117 - size}) scale(${(size - 6) / 40})">${icon(l, S[l])}</g>${R(x - size / 2 + 4, 114, size - 8, 10, '#B9855A', 2)}<text x="${x}" y="142" text-anchor="middle" font-size="11" font-weight="800" fill="${K}">${i + 1}</text></g>`;
    });
    if (M.members) h += M.members.map((m, i) => person(288 + (i % 3) * 27, 46 + Math.floor(i / 3) * 46, r ? (i < r.people ? 'good' : 'bad') : null)).join('');
    else h += [0, 1, 2].map((i) => person(292 + i * 25, 90, r && r.grade)).join('');
    const stop = !r ? 20 : r.grade === 'good' ? 34 : r.grade === 'mid' ? 160 : 270;
    h += `<g class="${r ? 'stc-go' : ''}" transform="translate(${stop} 30)" style="--from:${14 - stop}px">${P('M-14-10H6v-7L22 0 6 17v-7h-20z', r && r.grade === 'good' ? '#C9C3B6' : RE)}<text x="-3" y="5" text-anchor="middle" font-size="13" font-weight="900" fill="${PA}">!</text></g>`;
    if (r && r.grade === 'good') h += P('M62 14v34', 'none', TE, 6);
    return `<svg class="stc-scene" viewBox="0 0 360 150" role="group" aria-label="${T(t('The scene: tap an object to change it', 'दृश्य: किसी चीज़ को बदलने के लिए उस पर टैप करो'))}">${h}</svg>`;
  }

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
.stc > * { flex: 0 0 auto; }
.stc p { margin: 0; }
.stc-scene { display: block; width: 100%; height: auto; } .stc-thing { cursor: pointer; }
.stc-go { animation: stc-go 1.1s ease-out both; } @keyframes stc-go { from { translate: var(--from) 0; } to { translate: 0 0; } }
.stc button svg { width: 34px; height: 34px; flex: 0 0 34px; } .stc .stc-row button { display: flex; align-items: center; gap: 6px; } .stc-h { font-weight: 700; font-size: 16px; }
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
@media (prefers-reduced-motion: reduce) { .stc * { transition: none !important; animation: none !important; } }`;

  function mount(root, c, api) {
    const M = MODELS[c.model], T = (x) => esc(api.t(x));
    const S = {}; let out = null, ran = null, open = true;
    Object.keys(M.levers).forEach((k) => { S[k] = Object.keys(M.levers[k].opts)[0]; });
    function draw() {
      const r = ran ? M.events[ran].run(S) : null;
      root.innerHTML = `<div class="stc"><p class="stc-h">${T(M.intro)}</p>
        ${scene(c, M, S, r, T)}
        ${c.levers.map((l) => `<div class="stc-lever" role="group" aria-label="${T(M.levers[l].n)}"><span>${c.levers.indexOf(l) + 1}. ${T(M.levers[l].n)}</span><div class="stc-row">${Object.entries(M.levers[l].opts).map(([o, n]) => `<button type="button" data-key="pick:${l}:${o}" aria-pressed="${S[l] === o}"><svg viewBox="0 0 40 40" aria-hidden="true">${icon(l, o)}</svg><span>${T(n)}</span></button>`).join('')}</div></div>`).join('')}
        <div class="stc-row">${c.events.map((x) => `<button type="button" class="stc-run" data-key="run:${x}">▶ ${T(M.events[x].n)}</button>`).join('')}</div>
        <div class="stc-out ${r ? r.grade : ''}" aria-live="polite">${r ? `${r.grade === 'good' ? '✓' : r.grade === 'mid' ? '!' : '✗'} ${T(r.text)}` : T(t('Choose, then press an event.', 'चुनो, फिर कोई घटना दबाओ।'))}${r && r.meter != null ? `<div class="stc-meter" aria-hidden="true"><i style="width:${(r.meter / M.max) * 100}%"></i></div>` : ''}</div>
        ${M.members ? `<div class="stc-people">${M.members.map((m, i) => `<div class="${r && i < r.people ? 'yes' : ''}">${r ? (i < r.people ? '✓ ' : '✗ ') : ''}${T(m)}</div>`).join('')}</div>` : ''}
        <details${open ? ' open' : ''}><summary>${T(t('How this simplified model decides', 'यह आसान मॉडल कैसे तय करता है'))}</summary><ul>${M.rules.map((x) => `<li>${T(x)}</li>`).join('')}</ul></details></div>`;
    }
    const click = (ev) => {
      const sum = ev.target.closest('summary'); if (sum) { open = !sum.parentElement.open; return; }
      const b = ev.target.closest('[data-key]'); if (!b) return;
      const k = b.getAttribute('data-key');
      if (!api.allowed(k)) { api.nudge(k); return; }
      const [a, l, o] = k.split(':'), ev2 = [];
      if (a === 'pick') { S[l] = o; ran = null; ev2.push(`picked:${l}:${o}`, 'picked'); }
      else { ran = l; const r = M.events[l].run(S); ev2.push('ran:' + l, r.grade + ':' + l); api.record(api.t(M.events[l].n) + ': ' + api.t(r.text)); }
      draw();
      const f = root.querySelector(`[data-key="${k}"]`); if (f) f.focus({ preventScroll: true });
      if (a === 'run') { const x = root.querySelector('.stc-out'); if (x && x.scrollIntoView) x.scrollIntoView({ block: 'nearest' }); }
      ev2.forEach((e) => api.emit(e));
    };
    const press = (ev) => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.closest('g[data-key]')) { ev.preventDefault(); click(ev); } };
    root.addEventListener('click', click); root.addEventListener('keydown', press); draw();
    return { destroy() { root.removeEventListener('click', click); root.removeEventListener('keydown', press); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'statecraft', css, validate, keys, mount,
    demo: { model: 'charter', levers: ['power', 'elections', 'rights', 'amend'], events: ['seize', 'ban', 'need'] },
    meta: {
      id: 'statecraft', colour: '#0F766E', tier: 'mid', name: t('Statecraft bench', 'संविधान बेंच'),
      about: t('Set the rules of a group or a constitution, try an event on them and see the result a stated rule works out.', 'किसी समूह या संविधान के नियम तय करो, घटना आज़माओ और लिखे नियम से निकला नतीजा देखो।'),
      subjects: 'political science 11–12, social science 6–10 (civics)',
      config: "{ model: 'colony'|'making'|'charter'|'rights'|'equality'|'liberty'|'work'|'faith'|'balance'|'reason'|'system'|'eligible'|'commission'|'executive'|'advice'|'assent'|'cabinet'|'bureau', levers: [lever ids of the model], events: [event ids of the model] }",
      targets: ['pick:<lever>:<option>', 'run:<event>'], events: ['picked:<lever>:<option>', 'ran:<event>', 'good:<event>', 'mid:<event>', 'bad:<event>'],
      notes: 'A simplified teaching model; its rules are printed on screen.',
    },
  });
})();
