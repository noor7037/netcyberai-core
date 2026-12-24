// Template: Statecraft bench. The child sets the rules of a group, a court petition or an argument, then tries an event on
// them. Every result is worked out by a short rule that is printed on the same screen ("How this model decides"), and the
// screen says it is a simplified model. Config: { model: 'colony'|'making'|'charter'|'rights'|'equality'|'liberty'|'work'|'faith'|'balance'|'reason',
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
      config: "{ model: 'colony'|'making'|'charter'|'rights'|'equality'|'liberty'|'work'|'faith'|'balance'|'reason', levers: [lever ids of the model], events: [event ids of the model] }",
      targets: ['pick:<lever>:<option>', 'run:<event>'], events: ['picked:<lever>:<option>', 'ran:<event>', 'good:<event>', 'mid:<event>', 'bad:<event>'],
      notes: 'A simplified teaching model; its rules are printed on screen.',
    },
  });
})();
