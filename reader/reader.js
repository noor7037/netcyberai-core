// NetCyberAI chapter reader. Each age band follows its own content contract.
// Foundational classes use short, play-led topics and formative checks without pass gates or chapter exams.
// Older classes retain their current reader flow. English or Hindi, read aloud, offline-friendly, progress on this device.
(() => {
  // C657: the lesson fonts load beside the reader, not in front of it (a stylesheet in the page's head held this script
  // back until Google's servers answered); the text shows at once in the phone's font and changes when they arrive.
  try {
    const fonts = document.createElement('link');
    fonts.rel = 'stylesheet';
    fonts.href = 'https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Mukta:wght@400;500;600;700&display=swap';
    document.head.appendChild(fonts);
  } catch (e) {}
  const app = document.getElementById('app');
  const ROOT = 'content/';
  const STORE = 'nca.reader.v1.';
  const S = { lang: 'en', idx: null, ch: null, view: 'home', ti: 0, mode: 'teach', name: '', listen: false, parentOpen: false, answers: {}, check: null, test: null, sheet: null, host: false };
  try { const v = localStorage.getItem(STORE + 'lang'); if (v === 'en' || v === 'hi') S.lang = v; } catch (e) {}
  const qp = new URLSearchParams(location.search); if (qp.get('lang') === 'hi' || qp.get('lang') === 'en') S.lang = qp.get('lang');

  // ---------- words ----------
  const U = {
    brand: { en: 'NetCyberAI Learn', hi: 'NetCyberAI Learn' },
    cls: { en: 'Class', hi: 'कक्षा' }, science: { en: 'Science', hi: 'विज्ञान' }, chapter: { en: 'Chapter', hi: 'चैप्टर' },
    topic: { en: 'Topic', hi: 'टॉपिक' }, of: { en: 'of', hi: 'में से' }, min: { en: 'min', hi: 'मिनट' },
    topics: { en: 'Topics', hi: 'टॉपिक' }, terms: { en: 'Key terms', hi: 'मुख्य शब्द' }, inTopic: { en: 'In this topic', hi: 'इस टॉपिक में' },
    start: { en: 'Start', hi: 'शुरू करो' }, cont: { en: 'Continue', hi: 'आगे बढ़ो' }, next: { en: 'Next topic', hi: 'अगला टॉपिक' }, prev: { en: 'Previous topic', hi: 'पिछला टॉपिक' },
    teach: { en: 'Teach me', hi: 'मुझे सिखाओ' }, read: { en: 'Read all', hi: 'पूरा पढ़ो' }, listen: { en: 'Listen', hi: 'सुनो' }, lang: { en: 'Language', hi: 'भाषा' },
    bigIdea: { en: 'What you will be able to do', hi: 'तुम क्या कर पाओगे' }, hookQ: { en: 'Think about it', hi: 'सोचो' },
    retrieve: { en: 'Remember from before', hi: 'पहले से याद करो' }, hook: { en: 'Look around you', hi: 'अपने आस-पास देखो' },
    explain: { en: 'The idea', hi: 'मुख्य बात' }, inSimple: { en: 'In simple words', hi: 'आसान शब्दों में' }, boardWords: { en: 'Board wording', hi: 'बोर्ड की भाषा में' },
    figure: { en: 'Look closely', hi: 'ध्यान से देखो' }, diagram: { en: 'See the whole idea', hi: 'पूरी बात एक नज़र में' }, notice: { en: 'What to notice', hi: 'क्या ध्यान देना है' }, frame: { en: 'Picture', hi: 'चित्र' },
    equation: { en: 'Equation', hi: 'समीकरण' }, table: { en: 'Compare', hi: 'तुलना करो' },
    activity: { en: 'Activity', hi: 'क्रियाकलाप' }, materials: { en: 'You need', hi: 'सामग्री' }, doThis: { en: 'Do this', hi: 'ऐसे करो' }, observe: { en: 'What you see', hi: 'तुम क्या देखते हो' }, why: { en: 'Why it happens', hi: 'ऐसा क्यों होता है' }, safety: { en: 'Safety', hi: 'सावधानी' },
    worked: { en: 'Worked example', hi: 'हल किया हुआ उदाहरण' }, solution: { en: 'Step by step', hi: 'स्टेप बाय स्टेप' }, answer: { en: 'Answer', hi: 'उत्तर' }, yourTurn: { en: 'Your turn', hi: 'अब तुम्हारी बारी' },
    lab: { en: 'Lab', hi: 'लैब' }, openLab: { en: 'Open the lab', hi: 'लैब खोलो' }, closeLab: { en: 'Close the lab', hi: 'लैब बंद करो' }, labDone: { en: 'Lab finished. Well observed.', hi: 'लैब पूरी हुई। बहुत अच्छा देखा।' }, labAfter: { en: 'What the lab showed', hi: 'लैब ने क्या दिखाया' }, labData: { en: 'The lab loads about 1 MB the first time.', hi: 'पहली बार लैब करीब 1 MB डेटा लेती है।' },
    guided: { en: 'Try it with a hint', hi: 'संकेत के साथ करो' }, showHint: { en: 'Show a hint', hi: 'संकेत दिखाओ' },
    misconception: { en: 'Common mix-up', hi: 'आम ग़लतफ़हमी' }, wrongIdea: { en: 'Many students think', hi: 'कई विद्यार्थी सोचते हैं' }, rightIdea: { en: 'Actually', hi: 'असल में' },
    keypoints: { en: 'Key points', hi: 'मुख्य बातें' }, examtip: { en: 'How the board asks this', hi: 'बोर्ड एग्ज़ाम में यह कैसे पूछा जाता है' }, marks: { en: 'Marks', hi: 'मार्क्स' },
    close: { en: 'Now you can answer', hi: 'अब तुम जवाब दे सकते हो' },
    right: { en: 'Right.', hi: 'सही।' }, notQuite: { en: 'Not quite.', hi: 'पूरी तरह सही नहीं।' }, yourPick: { en: 'Your choice', hi: 'तुम्हारा चुनाव' }, correctIs: { en: 'Correct answer', hi: 'सही उत्तर' },
    assertion: { en: 'Assertion (A)', hi: 'अभिकथन (A)' }, reason: { en: 'Reason (R)', hi: 'कारण (R)' },
    arOpts: [
      { en: 'Both A and R are true, and R explains A.', hi: 'A और R दोनों सही हैं, और R, A की सही व्याख्या करता है।' },
      { en: 'Both A and R are true, but R does not explain A.', hi: 'A और R दोनों सही हैं, पर R, A की सही व्याख्या नहीं करता।' },
      { en: 'A is true, but R is false.', hi: 'A सही है, पर R ग़लत है।' },
      { en: 'A is false, but R is true.', hi: 'A ग़लत है, पर R सही है।' },
    ],
    writeHere: { en: 'Write your answer here (optional), then compare.', hi: 'अपना जवाब यहाँ लिखो (चाहो तो), फिर मिलाओ।' }, showModel: { en: 'Show the model answer', hi: 'मॉडल आंसर दिखाओ' }, model: { en: 'Model answer', hi: 'मॉडल आंसर' }, tick: { en: 'Tick each point your answer has. One mark each.', hi: 'तुम्हारे उत्तर में जो पॉइंट हैं, उन पर टिक लगाओ। हर पॉइंट का एक मार्क।' },
    check: { en: 'Check your understanding', hi: 'अपनी समझ चेक करो' }, checkNote: { en: '5 questions. Get 4 right to open the next topic. You can try again as often as you like.', hi: '5 सवाल। अगला टॉपिक खोलने के लिए 4 सही करो। जितनी बार चाहो, फिर से कोशिश कर सकते हो।' },
    prepCheckNote: { en: '5 questions. Get 3 right to open the next topic. You can try again as often as you like.', hi: '5 सवाल। अगला टॉपिक खोलने के लिए 3 सही करो। जितनी बार चाहो, फिर से कोशिश कर सकते हो।' },
    formativeNote: { en: 'Try three picture questions. There is no pass mark and no lock. Look, think and keep learning.', hi: 'चित्र वाले तीन सवाल आज़माओ। यहाँ पास होने की शर्त या ताला नहीं है। देखो, सोचो और सीखते रहो।' },
    formativeDone: { en: 'You tried every question. Good work! Play again or move on when you are ready.', hi: 'तुमने हर सवाल आज़माया। बढ़िया! फिर से खेलो या तैयार होने पर आगे बढ़ो।' },
    formativeNoTest: { en: 'There is no chapter exam here. Learning grows through play, talk, drawing and trying things.', hi: 'यहाँ चैप्टर का एग्ज़ाम नहीं है। खेल, बातचीत, चित्र बनाने और कोशिश करने से सीखना बढ़ता है।' },
    formativeTried: { en: 'You have tried this picture check.', hi: 'तुमने यह चित्र वाला अभ्यास किया है।' },
    startCheck: { en: 'Start the check', hi: 'चेक शुरू करो' }, score: { en: 'You got {a} of {b}.', hi: 'तुमने {b} में से {a} सही किए।' },
    passed: { en: 'Topic complete. The next topic is open.', hi: 'टॉपिक पूरा हुआ। अगला टॉपिक खुल गया है।' }, again: { en: 'Not yet. Read the explanations above, then try a fresh set. Every try helps you learn.', hi: 'अभी नहीं। ऊपर के जवाब और समझाने वाली बातें पढ़ो, फिर नए सवालों के साथ फिर कोशिश करो। हर कोशिश से कुछ सीखते हो।' },
    tryFresh: { en: 'Try a fresh set', hi: 'नए सवालों से फिर करो' }, reviewTopic: { en: 'Go over the topic again', hi: 'टॉपिक फिर से देखो' },
    locked: { en: 'Finish the topic before to open this one.', hi: 'इसे खोलने के लिए पिछला टॉपिक पूरा करो।' }, done: { en: 'Done', hi: 'पूरा' }, open: { en: 'Open', hi: 'खुला' },
    test: { en: 'Chapter test', hi: 'चैप्टर टेस्ट' }, testNote: { en: '20 questions in the board pattern: case-based, assertion-reason, multiple choice, short and long answers. 70% passes. Mark your written answers honestly against the model.', hi: 'बोर्ड पैटर्न में 20 सवाल: केस-बेस्ड, अभिकथन-कारण, MCQ, छोटे और लंबे उत्तर। 70% पर पास। अपने लिखे उत्तरों को मॉडल आंसर से ईमानदारी से मिलाओ।' },
    chapterCheck: { en: 'Chapter Check', hi: 'चैप्टर चेक' }, chapterCheckNote: { en: 'A short check on what you learned in this chapter. Try your best!', hi: 'इस चैप्टर में सीखी बातों का एक छोटा अभ्यास। अपनी समझ से करो!' },
    startChapterCheck: { en: 'Start the chapter check', hi: 'चैप्टर चेक शुरू करो' },
    written: { en: 'Write your answers', hi: 'लिखकर जवाब दो' }, writtenNote: { en: '4 short and 2 long questions. Write in your notebook or here. Then see the model answer and tick each point you wrote.', hi: '4 छोटे और 2 लंबे सवाल। कॉपी में या यहीं जवाब लिखो। फिर मॉडल आंसर देखो और जो पॉइंट तुमने लिखे हैं, उन पर टिक लगाओ।' },
    startWritten: { en: 'Start writing', hi: 'लिखना शुरू करो' }, writtenDone: { en: 'You have compared {a} of {b} answers.', hi: 'तुमने {b} में से {a} जवाब मिला लिए हैं।' }, shortQ: { en: 'Short answer', hi: 'छोटा जवाब' }, longQ: { en: 'Long answer', hi: 'लंबा जवाब' },
    testLocked: { en: 'Opens when every topic is complete.', hi: 'सारे टॉपिक पूरे होने पर खुलेगा।' }, startTest: { en: 'Start the chapter test', hi: 'चैप्टर टेस्ट शुरू करो' }, finishTest: { en: 'See my result', hi: 'मेरा रिज़ल्ट दिखाओ' },
    testPass: { en: 'Chapter complete. You understood this chapter.', hi: 'चैप्टर पूरा हुआ। तुमने यह चैप्टर समझ लिया।' }, testAgain: { en: 'Not yet. Look at the explanations, revisit the topics you missed, and try again.', hi: 'अभी नहीं। जवाब समझो, जो टॉपिक कमज़ोर रहे उन्हें दोबारा पढ़ो, और फिर कोशिश करो।' },
    answerAll: { en: 'Answer every question first ({n} left).', hi: 'पहले सारे सवालों के जवाब दो ({n} बाक़ी)।' },
    // C673: say or write an answer, have it checked, see stars
    sayOrWrite: { en: 'Tap the mic and say your answer, or write it here.', hi: 'माइक दबाकर अपना जवाब बोलो, या यहाँ लिखो।' }, speak: { en: 'Speak', hi: 'बोलो' }, speakMore: { en: 'Speak more', hi: 'और बोलो' }, stopMic: { en: 'Done', hi: 'हो गया' }, hearing: { en: 'Writing your words…', hi: 'तुम्हारी बात लिखी जा रही है…' },
    micOn: { en: 'Listening. Take your time. Your voice becomes words and is not kept.', hi: 'सुन रहे हैं। आराम से बोलो। आवाज़ सिर्फ़ शब्दों में बदलती है, रखी नहीं जाती।' },
    micSays: { denied: { en: 'The microphone is not allowed on this phone. Allow it, or write your answer.', hi: 'इस फ़ोन पर माइक की अनुमति नहीं है। अनुमति दो, या जवाब लिखो।' }, used_up: { en: 'That is all the speaking time for today. You can write your answer.', hi: 'आज का बोलने का समय पूरा हो गया। तुम जवाब लिख सकते हो।' }, nothing: { en: 'I did not hear anything. Tap the mic and say it again.', hi: 'कुछ सुनाई नहीं दिया। माइक दबाकर फिर से बोलो।' }, parent: { en: 'Ask a parent to allow speaking in the parent area. You can write your answer now.', hi: 'पेरेंट से कहो कि पेरेंट एरिया में बोलने की अनुमति दें। अभी तुम जवाब लिख सकते हो।' }, failed: { en: 'That did not work. Try again, or write your answer.', hi: 'यह नहीं हो पाया। फिर कोशिश करो, या जवाब लिखो।' } },
    checkAnswer: { en: 'Check my answer', hi: 'मेरा जवाब चेक करो' }, checkAgain: { en: 'Check again', hi: 'फिर से चेक करो' }, checking: { en: 'Reading your answer…', hi: 'तुम्हारा जवाब पढ़ा जा रहा है…' }, clearText: { en: 'Clear', hi: 'मिटाओ' }, answerFirst: { en: 'Say or write your answer first.', hi: 'पहले अपना जवाब बोलो या लिखो।' },
    starsN: { en: '{n} of 5 stars', hi: '5 में से {n} तारे' }, bestStars: { en: 'Best: {n} of 5 stars', hi: 'सबसे अच्छा: 5 में से {n} तारे' },
    starSays: [{ en: 'This does not answer the question yet. Read it once more and try again.', hi: 'यह अभी सवाल का जवाब नहीं है। सवाल एक बार और पढ़ो और फिर कोशिश करो।' }, { en: 'Good that you tried. Look at the points and say it again.', hi: 'अच्छा है कि कोशिश की। पॉइंट देखो और फिर से बोलो।' }, { en: 'A good start. Add the points below.', hi: 'अच्छी शुरुआत। नीचे के पॉइंट जोड़ो।' }, { en: 'Good. Now add what is left.', hi: 'बढ़िया। अब जो बाक़ी है, वह जोड़ो।' }, { en: 'Very good. Just a little more.', hi: 'बहुत बढ़िया। बस थोड़ा सा और।' }, { en: 'Excellent! Every point is there.', hi: 'शाबाश! सारे पॉइंट आ गए।' }],
    fixThis: { en: 'Look at this again:', hi: 'इसे फिर से देखो:' }, ptYes: { en: 'You said this', hi: 'यह तुमने बताया' }, ptPartly: { en: 'Say a little more', hi: 'थोड़ा और बताओ' }, ptNo: { en: 'Add this', hi: 'यह जोड़ो' },
    checkSays: { daily_limit: { en: 'That is all the checks for today. Compare with the model answer.', hi: 'आज के सारे चेक पूरे हो गए। मॉडल आंसर से मिलाओ।' }, not_suitable: { en: 'Let us keep to the lesson. If something is worrying you, talk to a grown-up you trust.', hi: 'चलो पढ़ाई की बात करते हैं। अगर कोई बात परेशान कर रही है, तो किसी भरोसेमंद बड़े से बात करो।' }, failed: { en: 'I could not check it just now. Try again in a little while.', hi: 'अभी चेक नहीं हो पाया। थोड़ी देर में फिर कोशिश करो।' } },
    own: { en: 'Tell it in your own words', hi: 'अपने शब्दों में बताओ' }, ownNote: { en: 'Say what you understood about “{t}”, as if you are telling a friend. This is practice, it locks nothing.', hi: '“{t}” के बारे में जो समझा, वह ऐसे बताओ जैसे किसी दोस्त को बता रहे हो। यह अभ्यास है, इससे कुछ लॉक नहीं होता।' },
    writtenNoteCheck: { en: '4 short and 2 long questions. Say or write your answer, then tap “Check my answer” to see your stars and what to add.', hi: '4 छोटे और 2 लंबे सवाल। जवाब बोलो या लिखो, फिर “मेरा जवाब चेक करो” दबाओ। तारे दिखेंगे और क्या जोड़ना है, यह भी।' },
    testNoteCheck: { en: '20 questions in the board pattern: case-based, assertion-reason, multiple choice, short and long answers. 70% passes. Say or write the short and long answers and have them checked.', hi: 'बोर्ड पैटर्न में 20 सवाल: केस-बेस्ड, अभिकथन-कारण, MCQ, छोटे और लंबे उत्तर। 70% पर पास। छोटे और लंबे उत्तर बोलो या लिखो और चेक कराओ।' },
    remember: { en: 'Remember it?', hi: 'याद है?' }, rememberNote: { en: 'You finished “{t}” a week ago. Three quick questions keep it in your memory.', hi: 'तुमने एक हफ़्ता पहले “{t}” पूरा किया था। 3 छोटे सवाल इसे याद रखने में मदद करेंगे।' }, rememberGo: { en: 'Quick review', hi: 'झटपट दोहराओ' }, later: { en: 'Later', hi: 'बाद में' },
    parent: { en: 'Parent or teacher: open every topic', hi: 'पेरेंट या टीचर: सारे टॉपिक खोलो' }, settings: { en: 'Settings', hi: 'सेटिंग्स' }, textSize: { en: 'Text size', hi: 'टेक्स्ट साइज़' },
    back: { en: 'Back', hi: 'वापस' }, home: { en: 'All chapters', hi: 'सारे चैप्टर' }, chOverview: { en: 'Chapter home', hi: 'चैप्टर होम' }, closeX: { en: 'Close', hi: 'बंद करो' },
    loading: { en: 'Loading…', hi: 'लोड हो रहा है…' }, failed: { en: 'This could not load. Check the connection and try again.', hi: 'यह लोड नहीं हो सका। इंटरनेट कनेक्शन चेक करके फिर कोशिश करो।' },
    soon: { en: 'Coming soon', hi: 'जल्द आ रहा है' }, topicsN: { en: '{n} topics', hi: '{n} टॉपिक' }, tapZoom: { en: 'Tap the picture to enlarge it.', hi: 'चित्र बड़ा देखने के लिए उस पर टैप करो।' },
  };
  const t = (x) => (x == null ? '' : typeof x === 'string' ? x : x[S.lang] || x.en || '');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);
  const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- equations ----------
  // Words written over an arrow. A content file can also give its own pair as -[english|हिंदी]->.
  const COND = { heat: 'ऊष्मा', sunlight: 'सूर्य का प्रकाश', light: 'प्रकाश', electricity: 'विद्युत', 'electric current': 'विद्युत धारा', catalyst: 'उत्प्रेरक', 'conc. H2SO4': 'सांद्र H2SO4', 'Ni catalyst': 'Ni उत्प्रेरक', 'sunlight, chlorophyll': 'सूर्य का प्रकाश, क्लोरोफिल', 'alkaline KMnO4': 'क्षारीय KMnO4', 'acidified K2Cr2O7': 'अम्लीकृत K2Cr2O7', 'acid': 'अम्ल', 'enzyme': 'एंज़ाइम', 'yeast': 'यीस्ट', 'chlorophyll': 'क्लोरोफिल', 'high temperature': 'तेज़ गर्मी', 'warm': 'गर्म करना', 'H+': 'H+', 'NaOH': 'NaOH', 'in the absence of oxygen': 'ऑक्सीजन की अनुपस्थिति में', 'in the presence of oxygen': 'ऑक्सीजन की उपस्थिति में', 'lack of oxygen': 'ऑक्सीजन की कमी', 'in yeast': 'यीस्ट में', 'in muscle cells': 'पेशी कोशिकाओं में', 'in mitochondria': 'माइटोकॉन्ड्रिया में', 'in cytoplasm': 'कोशिकाद्रव्य में', 'glucose': 'ग्लूकोज़' };
  const condText = (c) => { const [en, hi] = c.split('|'); return S.lang === 'hi' ? hi || COND[en] || en : en; };
  function species(s) {
    s = s.trim();
    let gas = false, ppt = false;
    if (/\^$/.test(s)) { gas = true; s = s.slice(0, -1).trim(); }
    else if (/(\)|\s)v$/.test(s)) { ppt = true; s = s.slice(0, -1).trim(); }
    if (/^[A-Za-z][a-z]{3,}( [a-z]+)*$/.test(s)) return `<span class="sp">${esc(t({ en: s, hi: s.toLowerCase() === 'heat' || s.toLowerCase() === 'energy' ? (s.toLowerCase() === 'heat' ? 'ऊष्मा' : 'ऊर्जा') : s }))}</span>`;
    const m = s.match(/^(\d+)(?=[A-Z(\[])/);
    const co = m ? `<span class="co">${m[1]}</span>` : '';
    let body = m ? s.slice(m[1].length) : s;
    const states = [];
    body = body.replace(/\((s|l|g|aq)\)/g, (_, x) => { states.push(x); return `\u0000${states.length - 1}\u0000`; });
    body = esc(body).replace(/([A-Za-z\)\]])(\d+)/g, '$1<sub>$2</sub>').replace(/\u0000(\d+)\u0000/g, (_, i) => `<span class="st">(${states[+i]})</span>`);
    return `<span class="sp">${co}${body}${gas ? ' <b aria-label="gas">↑</b>' : ''}${ppt ? ' <b aria-label="precipitate">↓</b>' : ''}</span>`;
  }
  function eq(src) {
    const parts = String(src).split(/\s*(-\[[^\]]+\]->|->|⇌)\s*/);
    let out = '';
    parts.forEach((p, i) => {
      if (i % 2 === 1) {
        const c = p.match(/^-\[([^\]]+)\]->$/);
        const cond = c ? condText(c[1]) : '';
        out += `<span class="ar">${cond ? `<small>${eqText(cond)}</small>` : ''}<i>${p === '⇌' ? '⇌' : '→'}</i></span>`;
      } else out += p.split(/\s+\+\s+/).map(species).join('<span class="pl">+</span>');
    });
    return `<span class="eq" role="math" aria-label="${esc(src)}">${out}</span>`;
  }
  const eqText = (s) => esc(s).replace(/([A-Za-z\)])(\d+)/g, '$1<sub>$2</sub>');
  // Rich text: escape, keep {{eq:...}} as formatted equations, and subscript chemical formulas like H2O or CO2.
  function rt(x) {
    const s = t(x);
    return s.split(/(\{\{eq:[^}]+\}\})/).map((seg) => {
      const m = seg.match(/^\{\{eq:([^}]+)\}\}$/);
      if (m) return eq(m[1]);
      return esc(seg).replace(/\b((?:[A-Z][a-z]?\d*|\((?:[A-Z][a-z]?\d*)+\)\d+){2,})\b/g, (f) => (/\d/.test(f) ? f.replace(/([A-Za-z\)])(\d+)/g, '$1<sub>$2</sub>') : f));
    }).join('');
  }
  Object.assign(U, {
    readPct: { en: '{n}% read · {m}% left', hi: '{n}% पढ़ लिया · {m}% बाकी' },
    chRead: { en: 'Chapter read so far', hi: 'चैप्टर अब तक' },
    yourTurn: { en: 'Your turn. Answer, then tap the speaker to go on.', hi: 'अब तुम्हारी बारी। जवाब दो, फिर आगे सुनने के लिए स्पीकर दबाओ।' },
    endTopic: { en: 'That is the whole topic. Try the check below.', hi: 'पूरा टॉपिक हो गया। अब नीचे चेक करके देखो।' },
    wrong: { en: 'Found a mistake? Tell our teacher', hi: 'कोई गलती दिखी? हमारे टीचर को बताओ' }, wrongSent: { en: 'Thank you. Our teacher can see which lesson it is.', hi: 'धन्यवाद। हमारे टीचर देख सकते हैं कि यह कौन सा पाठ है।' }, wrongFailed: { en: 'That did not send. Please try again later.', hi: 'यह भेजा नहीं जा सका। थोड़ी देर बाद फिर कोशिश करो।' },
    noVoice: { en: 'This phone cannot read aloud right now.', hi: 'इस फ़ोन पर अभी पढ़कर सुनाना नहीं हो पा रहा।' },
    pauseRead: { en: 'Pause reading', hi: 'पढ़ना रोको' },
  });
  const L = (x) => `lang="${S.lang}"`;

  // ---------- storage ----------
  const key = () => STORE + S.ch.chapter_key;
  function prog() {
    if (S._prog && S._prog.k === key()) return S._prog;
    let p = {};
    try { p = JSON.parse(localStorage.getItem(key()) || '{}'); } catch (e) {}
    p = Object.assign({ passed: {}, steps: {}, labs: {}, test: null, reviewed: {}, last: null }, p);
    S._prog = { k: key(), p };
    return S._prog;
  }
  const P = () => prog().p;
  function save() { try { localStorage.setItem(key(), JSON.stringify(P())); } catch (e) {} }
  function setLang(l) { S.lang = l; try { localStorage.setItem(STORE + 'lang', l); } catch (e) {} document.documentElement.lang = l; document.querySelectorAll('iframe.labframe').forEach((f) => { try { f.contentWindow.postMessage({ source: 'nca-reader', type: 'lang', lang: l }, '*'); } catch (e) {} }); }

  // ---------- reading aloud (W22-S2) ----------
  // Inside the Family app the page that frames this reader plays the sentences with the Family voice (the phone's own
  // or the Android app's) and tells us which sentence, and which word, is being said: we highlight it, scroll to it and
  // keep the place. Opened on its own, the browser's own speech engine reads the same sentences. No sentence is cut.
  const CHILD = (qp.get('child') || '').replace(/[^0-9a-zA-Z-]/g, '').slice(0, 48);
  const canSpeak = 'speechSynthesis' in window;
  const post = (m) => { try { if (window.parent !== window) window.parent.postMessage(Object.assign({ source: 'nca-reader' }, m), location.origin); } catch (e) {} };
  const canListen = () => S.host || canSpeak;
  // Phone reading (founder, 26 Nov 2026): reading down moves the bars out of the way, a scroll up (or the top) brings them
  // back. The host page is told, so its own bar steps aside too and the chapter has the whole screen.
  (function chromeOnScroll() {
    let lastY = window.scrollY;
    let hidden = false;
    const set = (h) => {
      if (h === hidden) return;
      hidden = h;
      document.documentElement.classList.toggle('chrome-hidden', h);
      post({ type: 'chrome', hidden: h });
    };
    window.addEventListener('scroll', () => {
      if (window.innerWidth > 999) return set(false);
      const y = window.scrollY;
      const dy = y - lastY;
      if (y < 60) set(false);
      else if (dy > 12) set(true);
      else if (dy < -8) set(false);
      if (Math.abs(dy) > 8 || y < 60) lastY = y;
    }, { passive: true });
  })();
  // Screen furniture is never read aloud (founder, 12 Nov 2026): step tags, chips, progress, pins, credits, the lab's
  // download note and "tap to zoom". The teacher's line (.teach) and the lesson itself are read.
  const SKIP_SEL = 'svg, iframe, textarea, input, script, style, .noread, .sheet, [aria-hidden="true"], .tag, .chip, .eyebrow, .readprog, .pin, .frames, .legend b, .labdone';
  const BLOCK_SEL = 'p, li, h1, h2, h3, h4, div, figcaption, td, th, section, button, summary';
  const Say = { on: false, id: 0, tp: null, step: 0, q: null, el: null, once: false };

  // The reading place and what has been read: on this device, for this child (the id comes in the address), per topic.
  const readKey = () => STORE + 'read.' + (CHILD || 'device') + '.' + S.ch.chapter_key;
  function readAll() {
    if (S._read && S._read.k === readKey()) return S._read.v;
    let v = {};
    try { v = JSON.parse(localStorage.getItem(readKey()) || '{}') || {}; } catch (e) {}
    S._read = { k: readKey(), v };
    return v;
  }
  const saveRead = () => { try { if (S._read) localStorage.setItem(S._read.k, JSON.stringify(S._read.v)); } catch (e) {} };
  const topicRead = (id) => { const a = readAll(); return a[id] || (a[id] = { done: [], step: 0, sent: 0, n: 0 }); };
  // Share of a topic read: steps read to the end, plus the part of the step being read.
  function topicShare(tp) {
    const r = readAll()[tp.id]; if (!r) return 0;
    const whole = r.done.filter((i) => i < tp.steps.length).length;
    const part = !r.done.includes(r.step) && r.n ? Math.min(1, r.sent / r.n) : 0;
    return Math.min(1, (whole + part) / tp.steps.length);
  }
  const chapterShare = () => {
    const all = S.ch.topics.reduce((a, x) => a + x.steps.length, 0) || 1;
    return Math.min(1, S.ch.topics.reduce((a, x) => a + topicShare(x) * x.steps.length, 0) / all);
  };
  const pct = (x) => Math.round(x * 100);
  const pctWords = (x) => fill(t(U.readPct), { n: pct(x), m: 100 - pct(x) });
  function updateProgress() {
    if (!S.ch) return;
    document.querySelectorAll('[data-readpct]').forEach((el) => {
      const id = el.dataset.readpct;
      const x = id === 'chapter' ? chapterShare() : topicShare(S.ch.topics.find((k) => k.id === id) || S.ch.topics[0]);
      const bar = el.querySelector('i'); if (bar) bar.style.width = pct(x) + '%';
      const lab = el.querySelector('.rp'); if (lab) lab.textContent = pctWords(x);
    });
    document.querySelectorAll('[data-topicpct]').forEach((el) => { const tp = S.ch.topics.find((k) => k.id === el.dataset.topicpct); if (tp) el.textContent = topicShare(tp) > 0 ? ' · ' + pctWords(topicShare(tp)) : ''; });
    postState();
  }
  const readBar = (id, x) => `<div class="readprog" data-readpct="${esc(id)}"><div class="progressline"><i style="width:${pct(x)}%"></i></div><span class="rp mini">${esc(pctWords(x))}</span></div>`;

  // Text of the part of the page being read, cut into sentences, each with where it sits in the page.
  function sentSplit(line) {
    const out = []; let st = 0;
    for (let i = 0; i < line.length; i++) {
      if (!'.!?।'.includes(line[i])) continue;
      let j = i; while (j + 1 < line.length && '.!?।'.includes(line[j + 1])) j++;
      const nx = line[j + 1];
      if (nx === undefined || /[\s"')\]”’]/.test(nx)) {
        let k = j + 1; while (k < line.length && /["')\]”’]/.test(line[k])) k++;
        if (line[i] === '.' && /(?:^|\s)(?:e\.g|i\.e|Fig|Eq|vs|Dr|Mr|Mrs|No)$/i.test(line.slice(st, i))) { i = j; continue; }
        out.push([st, k]); st = k; i = k - 1;
      } else i = j;
    }
    if (st < line.length) out.push([st, line.length]);
    // a very long sentence is read in parts, at a comma or semicolon
    return out.flatMap(([a, b]) => {
      const parts = []; let from = a;
      while (b - from > 300) { const cut = Math.max(line.lastIndexOf(', ', from + 260), line.lastIndexOf('; ', from + 260)); if (cut <= from + 80) break; parts.push([from, cut + 1]); from = cut + 1; }
      parts.push([from, b]); return parts;
    });
  }
  function collect(root) {
    const nodes = []; let text = ''; let last = null;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode(n) {
      const p = n.parentElement;
      if (!p || !n.nodeValue.trim() || p.closest(SKIP_SEL)) return NodeFilter.FILTER_REJECT;
      const b = p.closest('button'); if (b && !b.closest('.opts')) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    } });
    while (w.nextNode()) {
      const n = w.currentNode; const blk = n.parentElement.closest(BLOCK_SEL);
      if (nodes.length && blk !== last) text += '\n';
      last = blk; nodes.push({ n, at: text.length }); text += n.nodeValue;
    }
    const items = []; const lines = /[^\n]+/g; let m;
    while ((m = lines.exec(text))) {
      for (const [a, b] of sentSplit(m[0])) {
        const raw = m[0].slice(a, b); const body = raw.trim(); if (!/[\p{L}\p{N}]/u.test(body)) continue;
        const s = m.index + a + (raw.length - raw.trimStart().length);
        items.push({ s, e: s + body.length, text: body.replace(/\s+/g, ' ') });
      }
    }
    return { nodes, text, items };
  }
  const startPos = (nodes, off) => { for (const o of nodes) { if (off < o.at + o.n.nodeValue.length) return [o.n, Math.max(0, off - o.at)]; } const o = nodes[nodes.length - 1]; return [o.n, o.n.nodeValue.length]; };
  const endPos = (nodes, off) => { for (const o of nodes) { if (off > o.at && off <= o.at + o.n.nodeValue.length) return [o.n, off - o.at]; } const o = nodes[nodes.length - 1]; return [o.n, o.n.nodeValue.length]; };
  const rawOff = (raw, c) => { let k = 0; for (let r = 0; r < raw.length; r++) { if (k >= c) return r; if (/\s/.test(raw[r])) { while (r + 1 < raw.length && /\s/.test(raw[r + 1])) r++; } k++; } return raw.length; };
  const wordAt = (s, c) => { let a = Math.min(c, s.length); while (a > 0 && !/\s/.test(s[a - 1])) a--; let b = Math.min(c, s.length); while (b < s.length && !/\s/.test(s[b])) b++; return b > a ? { start: a, end: b } : null; };

  // The highlight (CSS Custom Highlight API; a browser without it rings the block being read) and the scroll that keeps
  // the sentence between the top bar and the bottom bar, instant under reduced motion.
  const HL = typeof Highlight !== 'undefined' && window.CSS && CSS.highlights;
  function clearPaint() {
    if (HL) { CSS.highlights.delete('nca-sent'); CSS.highlights.delete('nca-word'); }
    document.querySelectorAll('.nca-reading').forEach((x) => x.classList.remove('nca-reading'));
  }
  const FOLLOW = qp.get('follow') !== '0'; // the Family app's "follow the voice" setting (W23)
  function follow(r) {
    if (!FOLLOW) return;
    const box = r.getBoundingClientRect(); if (!box.height && !box.width) return;
    const top = (document.getElementById('top') || { getBoundingClientRect: () => ({ bottom: 0 }) }).getBoundingClientRect().bottom + 12;
    const bar = document.querySelector('.bottombar');
    const bottom = (bar ? bar.getBoundingClientRect().top : window.innerHeight) - 16;
    if (box.top < top || box.bottom > bottom) window.scrollTo({ top: Math.max(0, window.scrollY + box.top - Math.round(window.innerHeight * 0.3)), behavior: reduced() ? 'auto' : 'smooth' });
  }
  function ensureQ() { if (Say.el && !document.body.contains(Say.el)) { const el = Say.once ? null : document.getElementById('step-' + Say.step); if (el) { Say.el = el; Say.q = collect(el); } } return Say.q; }
  function paint(i, word) {
    clearPaint();
    const q = ensureQ(); const it = q && q.items[i]; if (!it || !q.nodes.length) return;
    try {
      const a = startPos(q.nodes, it.s), b = endPos(q.nodes, it.e);
      const r = document.createRange(); r.setStart(a[0], a[1]); r.setEnd(b[0], b[1]);
      if (HL) {
        CSS.highlights.set('nca-sent', new Highlight(r));
        if (word) {
          const raw = q.text.slice(it.s, it.e);
          const wa = startPos(q.nodes, it.s + rawOff(raw, word.start)), wb = endPos(q.nodes, it.s + rawOff(raw, word.end));
          const wr = document.createRange(); wr.setStart(wa[0], wa[1]); wr.setEnd(wb[0], wb[1]);
          CSS.highlights.set('nca-word', new Highlight(wr));
        }
      } else { const blk = a[0].parentElement.closest(BLOCK_SEL); if (blk) blk.classList.add('nca-reading'); }
      follow(r);
    } catch (e) {}
  }

  // The voice: the framing page's (hosted), else this browser's.
  function localVoice() { const v = speechSynthesis.getVoices(); return v.find((x) => x.lang && x.lang.toLowerCase().startsWith(S.lang === 'hi' ? 'hi' : 'en-in')) || v.find((x) => x.lang && x.lang.toLowerCase().startsWith(S.lang)) || null; }
  function localSay(id, sentences, offset) {
    let i = 0;
    const next = () => {
      if (Say.id !== id) return;
      if (i >= sentences.length) return onEnd(id);
      const text = sentences[i]; onNow(id, offset + i, null);
      try {
        const u = new SpeechSynthesisUtterance(text); u.lang = S.lang === 'hi' ? 'hi-IN' : 'en-IN';
        const v = localVoice(); if (v) u.voice = v; u.rate = 0.95;
        u.onboundary = (e) => { if (Say.id === id && e.name !== 'sentence') onNow(id, offset + i, wordAt(text, e.charIndex)); };
        u.onend = u.onerror = () => { i++; next(); };
        speechSynthesis.speak(u);
      } catch (e) { sayHalt(); }
    };
    try { speechSynthesis.cancel(); } catch (e) {}
    next();
  }
  function voiceSay(id, sentences, offset) {
    if (S.host) post({ type: 'speak', id, lang: S.lang, sentences, offset });
    else localSay(id, sentences, offset);
  }
  // W23-A: the Listen button in the top bar is the play and pause control: it shows Pause while the voice reads, and the
  // framing page's bar is told (playing, percent of the topic) so its own Play and Pause follows.
  const ICO_SPEAK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>';
  const ICO_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
  const listenBtn = (on) => `<button type="button" class="ib" data-listen aria-pressed="${on}" aria-label="${esc(t(on ? U.pauseRead : U.listen))}">${on ? ICO_PAUSE : ICO_SPEAK}</button>`;
  function postState() {
    if (!S.host) return;
    const tp = S.view === 'topic' && S.ch ? S.ch.topics[S.ti] : null;
    post({ type: 'state', playing: !!Say.on, percent: tp ? pct(topicShare(tp)) : 0, can: !!tp || S.view === 'overview' });
  }
  function setListenUI(on) {
    document.querySelectorAll('[data-listen]').forEach((b) => { b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', t(on ? U.pauseRead : U.listen)); b.innerHTML = on ? ICO_PAUSE : ICO_SPEAK; });
    postState();
  }
  // Stops the voice; the place stays where the last sentence was.
  function sayHalt(fromHost) {
    Say.id++; Say.on = false; Say.once = false; Say.after = null;
    if (S.host) { if (!fromHost) post({ type: 'stop' }); } else if (canSpeak) { try { speechSynthesis.cancel(); } catch (e) {} }
    clearPaint(); setListenUI(false); S.listen = false;
  }
  const shownCount = (tp) => (S.mode === 'read' ? tp.steps.length : Math.min(tp.steps.length, (P().steps[tp.id] || 0) + 1));
  function onNow(id, i, word) {
    if (id !== Say.id || !Say.on) return;
    if (!Say.once && Say.tp) {
      const r = topicRead(Say.tp.id);
      if (r.step !== Say.step || r.sent !== i) { r.step = Say.step; r.sent = i; r.n = Say.q.items.length; saveRead(); updateProgress(); }
    }
    paint(i, word);
  }
  function onEnd(id) {
    if (id !== Say.id || !Say.on) return;
    if (Say.once) { const after = Say.after; Say.after = null; Say.once = false; Say.on = false; clearPaint(); if (S.listen) (after || sayStart)(); return; }
    const tp = Say.tp, step = Say.step, r = topicRead(tp.id);
    if (!r.done.includes(step)) r.done.push(step);
    r.step = step + 1; r.sent = 0; r.n = 0;
    const ns = step + 1;
    if (ns >= tp.steps.length) { r.step = 0; saveRead(); updateProgress(); sayHalt(); toast(U.endTopic); const c = document.getElementById('check'); if (c) c.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); return; }
    saveRead(); updateProgress();
    if (ns >= shownCount(tp)) {
      if (needsAnswer(tp.steps[step], step, tp)) { Say.on = false; Say.id++; clearPaint(); setListenUI(false); toast(U.yourTurn); return; }
      P().steps[tp.id] = ns; save(); renderTopic(false);
    }
    sayStep(ns, 0);
  }
  function sayStep(step, sent) {
    const tp = S.ch.topics[S.ti]; const el = document.getElementById('step-' + step);
    if (!el) return sayHalt();
    const q = collect(el);
    Say.on = true; Say.tp = tp; Say.step = step; Say.q = q; Say.el = el; Say.once = false; S.listen = true; setListenUI(true);
    const id = ++Say.id;
    if (!q.items.length) return onEnd(id);
    if (sent >= q.items.length) sent = 0;
    const r = topicRead(tp.id); r.step = step; r.sent = sent; r.n = q.items.length;
    voiceSay(id, q.items.slice(sent).map((x) => x.text), sent);
  }
  // Starts or continues the topic: from where the child stopped, not from the top.
  // W24 (founder): reading starts on the chapter home. It reads the home (the scene, the big idea, what you will be able
  // to do), then opens the topic the child is on (the first not yet passed) and carries on there.
  function sayHome() {
    const el = document.querySelector('#app .content'); if (!el) return;
    const q = collect(el); if (!q.items.length) return goOn();
    Say.on = true; Say.once = true; Say.tp = null; Say.step = -1; Say.q = q; Say.el = el; S.listen = true; Say.after = goOn;
    setListenUI(true);
    const id = ++Say.id;
    voiceSay(id, q.items.map((x) => x.text), 0);
    function goOn() {
      const i = Math.max(0, S.ch.topics.findIndex((x, k) => unlocked(k) && !passed(x.id)));
      openTopic(i); S.listen = true; sayStart();
    }
  }
  function sayStart() {
    if (S.view === 'overview') return sayHome();
    if (S.view !== 'topic') return;
    const tp = S.ch.topics[S.ti]; const r = topicRead(tp.id);
    let step = r.step || 0, sent = r.sent || 0;
    if (step >= tp.steps.length) { step = 0; sent = 0; }
    if (step >= shownCount(tp)) {
      if (step > 0 && needsAnswer(tp.steps[step - 1], step - 1, tp)) { S.listen = true; toast(U.yourTurn); return; }
      P().steps[tp.id] = step; save(); renderTopic(false);
    }
    sayStep(step, sent);
  }
  function sayWhy(el) {
    const q = collect(el); if (!q.items.length) return sayStart();
    Say.on = true; Say.once = true; Say.tp = null; Say.step = -1; Say.q = q; Say.el = el; S.listen = true;
    const id = ++Say.id;
    voiceSay(id, q.items.map((x) => x.text), 0);
  }
  const sayToggle = () => { if (Say.on) sayHalt(); else sayStart(); };
  // Where the child is, for the tutor on the framing page.
  function whereAmI() {
    if (!S.ch) return;
    const tp = S.view === 'topic' ? S.ch.topics[S.ti] : null;
    post({ type: 'where', chapterKey: S.ch.chapter_key, chapter: t(S.ch.title), topicId: tp ? tp.id : '', topic: tp ? t(tp.title) : '', lang: S.lang });
  }

  // ---------- a tap on a word (W23-A) ----------
  // Inside the Family app a tap on a word, or a selected piece of text, is sent to the framing page with the sentence it
  // came from and, on a topic screen, the step and sentence it fell in: the page shows the tap menu (read from here, say
  // it, meaning, translate) and answers "read from here" with that step and sentence. Opened on its own there is no menu.
  const LET = /[\p{L}\p{N}\p{M}]/u;
  const TAP_SKIP = 'button, a, input, textarea, select, label, summary, iframe, svg, .sheet, .sheet-back, .lightbox, .toast, .top, .bottombar, [data-no-word-tap]';
  function wordIn(s, off) {
    const inW = (i) => i >= 0 && i < s.length && (LET.test(s[i]) || ((s[i] === "'" || s[i] === '’' || s[i] === '-') && i > 0 && i < s.length - 1 && LET.test(s[i - 1]) && LET.test(s[i + 1])));
    let a = Math.min(Math.max(off, 0), s.length);
    if (!inW(a)) { if (inW(a - 1)) a--; else return null; }
    let b = a; while (a > 0 && inW(a - 1)) a--; while (b < s.length && inW(b)) b++;
    return b > a ? [a, b] : null;
  }
  const caretAt = (x, y) => {
    let n = null, o = 0;
    if (document.caretPositionFromPoint) { const p = document.caretPositionFromPoint(x, y); if (p) { n = p.offsetNode; o = p.offset; } }
    else if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(x, y); if (r) { n = r.startContainer; o = r.startOffset; } }
    return n && n.nodeType === 3 ? { n, o } : null;
  };
  function postTap(node, off, text, box) {
    const own = (node.nodeValue || '');
    const sp = sentSplit(own).find(([a, b]) => off >= a && off <= b);
    const context = (sp ? own.slice(sp[0], sp[1]) : own).replace(/\s+/g, ' ').trim().slice(0, 400);
    let step = null, sent = null;
    const stepEl = node.parentElement && node.parentElement.closest('.step');
    if (S.view === 'topic' && stepEl && S.ch) {
      const q = collect(stepEl), e = q.nodes.find((o) => o.n === node);
      if (e) {
        const g = e.at + off;
        let k = q.items.findIndex((it) => g >= it.s && g <= it.e); if (k < 0) k = q.items.findIndex((it) => it.s >= g);
        if (k >= 0) { step = +stepEl.dataset.si; sent = k; }
      }
    }
    post({ type: 'tap', text: text.slice(0, 200), context, lang: S.lang, rect: { left: box.left, top: box.top, width: box.width, height: box.height }, step, sent });
  }
  document.addEventListener('click', (e) => {
    if (!S.host || e.defaultPrevented || !app.contains(e.target) || e.target.closest(TAP_SKIP)) return;
    const sel = window.getSelection(); if (sel && sel.toString().trim()) return;
    const c = caretAt(e.clientX, e.clientY); if (!c || !app.contains(c.n)) return;
    const w = wordIn(c.n.nodeValue, c.o); if (!w) return;
    const r = document.createRange(); r.setStart(c.n, w[0]); r.setEnd(c.n, w[1]);
    postTap(c.n, c.o, c.n.nodeValue.slice(w[0], w[1]), r.getBoundingClientRect());
  });
  let selTimer = 0;
  document.addEventListener('selectionchange', () => {
    clearTimeout(selTimer);
    selTimer = setTimeout(() => {
      if (!S.host) return;
      const sel = window.getSelection(); if (!sel || sel.isCollapsed || !sel.rangeCount) return;
      const r = sel.getRangeAt(0), text = sel.toString();
      if (!app.contains(r.startContainer) || !app.contains(r.endContainer) || r.startContainer.nodeType !== 3 || !text.trim() || text.length > 200) return;
      if (r.startContainer.parentElement && r.startContainer.parentElement.closest(TAP_SKIP)) return;
      postTap(r.startContainer, r.startOffset, text, r.getBoundingClientRect());
    }, 500);
  });

  // ---------- images ----------
  const imgBase = () => `../labs/assets/c${String(S.ch.class).padStart(2, '0')}/${S.ch.subject_id}/`;
  const pic = (name, alt, eager) => `<picture><source media="(min-width: 900px)" srcset="${imgBase()}${esc(name)}.webp"><img src="${imgBase()}${esc(name)}.640.webp" alt="${esc(alt || '')}" ${eager ? '' : 'loading="lazy"'} decoding="async" data-zoom="${esc(name)}"></picture>`;

  // ---------- items ----------
  const letters = ['A', 'B', 'C', 'D'];
  // choice order: start
  // The choices of an item in an order of its own. Authors often put the right answers A, B, C, D in turn down a check,
  // and a child learns to read the answer off its place. The order comes from the item's id with the check's attempt,
  // so it holds while the child answers and changes with a fresh check. Each button keeps the choice's place in the file
  // (data-o), so the answer kept, scored and sent to the app is the file's own. Choices that point at the others ("all of
  // the above", "A and C", "इनमें से कोई नहीं"), the fixed assertion–reason choices and a pair stay as written.
  const CHOICE_FIXED = /\b(all|none|both|neither|any) of (the )?(above|these|them|those)\b|\b[a-d] (and|&|or) [a-d]\b|उपर्युक्त|उपरोक्त|ऊपर के|ऊपर दि|इनमें से|इन सभी|इन दोनों/i;
  function choiceOrder(options, id, fixed) {
    const at = options.map((_, i) => i);
    const words = (op) => (op && typeof op === 'object' ? Object.values(op).join(' ') : String(op == null ? '' : op));
    if (fixed || at.length < 3 || options.some((op) => CHOICE_FIXED.test(words(op)))) return at;
    let h = 2166136261;
    for (let k = 0; k < id.length; k++) { h ^= id.charCodeAt(k); h = Math.imul(h, 16777619); }
    const next = () => {
      h = (h + 0x9e3779b9) | 0;
      let z = h;
      z = Math.imul(z ^ (z >>> 16), 0x85ebca6b); z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35); z ^= z >>> 16;
      return (z >>> 0) / 4294967296;
    };
    for (let i = at.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      const x = at[i]; at[i] = at[j]; at[j] = x;
    }
    return at;
  }
  // choice order: end
  function optsHTML(o, id, chosen) {
    const at = choiceOrder(o.options, id, o.options === U.arOpts);
    return `<div class="opts" role="group">${at.map((i, k) => {
      const cls = chosen == null ? '' : i === o.answer ? 'right' : i === chosen ? 'wrong' : '';
      return `<button type="button" class="opt ${cls}" data-item="${esc(id)}" data-o="${i}" ${chosen != null ? 'disabled' : ''}><span class="k" aria-hidden="true">${letters[k]}</span><span ${L()}>${rt(o.options[i])}</span></button>`;
    }).join('')}</div>${chosen != null ? whyHTML(o, chosen, at) : ''}`;
  }
  function whyHTML(o, chosen, at) {
    const ok = chosen === o.answer;
    return `<div class="why" aria-live="polite"><p class="${ok ? 'ok' : 'no'}">${esc(t(ok ? U.right : U.notQuite))}</p>${ok ? '' : `<p><b>${esc(t(U.yourPick))} (${letters[at.indexOf(chosen)]}):</b> ${rt(o.why[chosen])}</p>`}<p><b>${esc(t(U.correctIs))} (${letters[at.indexOf(o.answer)]}):</b> ${rt(o.why[o.answer])}</p></div>`;
  }
  function itemHTML(it, ns) {
    const id = `${ns}:${it.id}`;
    const a = S.answers[id];
    if (it.type === 'mcq') return `<div class="item" data-box="${esc(id)}"><p class="qq" ${L()}>${rt(it.q)}</p>${optsHTML(it, id, a)}</div>`;
    if (it.type === 'ar') {
      const o = { options: U.arOpts, answer: it.answer, why: it.why };
      return `<div class="item" data-box="${esc(id)}"><div class="ar-box"><div><b>${esc(t(U.assertion))}:</b> ${rt(it.assertion)}</div><div><b>${esc(t(U.reason))}:</b> ${rt(it.reason)}</div></div>${optsHTML(o, id, a)}</div>`;
    }
    if (it.type === 'case') {
      return `<div class="item case" data-box="${esc(id)}">${it.image ? `<div class="hookimg">${pic(it.image, '')}</div>` : ''}<p ${L()}>${rt(it.stem)}</p>${it.parts.map((p, i) => `<div class="casepart"><p class="qq">${i + 1}. ${rt(p.q)}</p>${optsHTML(p, `${id}#${i}`, S.answers[`${id}#${i}`])}</div>`).join('')}</div>`;
    }
    // short / long: write, see the model answer, tick the rubric
    const st = a || {};
    if (S.canCheck) return answerBox(it, id, st);
    return `<div class="item written" data-box="${esc(id)}"><p class="qq" ${L()}>${rt(it.q)} <span class="chip">${it.marks} ${esc(t(U.marks))}</span></p>
      <label class="sr" for="ta-${esc(id)}">${esc(t(U.writeHere))}</label><textarea id="ta-${esc(id)}" data-ta="${esc(id)}" placeholder="${esc(t(U.writeHere))}">${esc(st.text || '')}</textarea>
      ${st.shown ? `<div class="answer"><b>${esc(t(U.model))}:</b> <span ${L()}>${rt(it.model)}</span></div>${rubricHTML(it, id, st)}` : `<div class="row"><button type="button" class="btn" data-model="${esc(id)}">${esc(t(U.showModel))}</button></div>`}</div>`;
  }
  // C673: an answer box in the Family app: say it (the page around us holds the microphone) or write it, have it checked
  // against the points in this file, see stars and what to add. Practice: the phone keeps only the best stars.
  function answerBox(it, id, st) {
    const own = id.startsWith('own:');
    return `<div class="item written" data-box="${esc(id)}">${own ? '' : `<p class="qq" ${L()}>${rt(it.q)} <span class="chip">${it.marks} ${esc(t(U.marks))}</span></p>`}
      <label class="sr" for="ta-${esc(id)}">${esc(t(U.sayOrWrite))}</label><textarea id="ta-${esc(id)}" data-ta="${esc(id)}" maxlength="1500" placeholder="${esc(t(U.sayOrWrite))}">${esc(st.text || '')}</textarea>
      <div data-live="${esc(id)}">${answerLive(it, id, st)}</div></div>`;
  }
  const rubricHTML = (it, id, st) => `<div class="rubric"><p class="mini">${esc(t(U.tick))}</p>${it.rubric.map((r, i) => `<label><input type="checkbox" data-rub="${esc(id)}" data-i="${i}" ${st.ticks && st.ticks[i] ? 'checked' : ''}><span ${L()}>${rt(r)}</span></label>`).join('')}</div>`;
  const starRow = (n) => `<span class="stars" role="img" aria-label="${esc(fill(t(U.starsN), { n }))}">${[1, 2, 3, 4, 5].map((i) => `<span aria-hidden="true" class="${i <= n ? 'on' : ''}">★</span>`).join('')}</span>`;
  function answerLive(it, id, st) {
    const mic = S.mic && S.mic.id === id ? S.mic : null, live = mic && mic.state === 'recording', busy = mic && mic.state === 'sending', r = st.review;
    const say = !S.canMic ? '' : `<button type="button" class="btn mic ${live ? 'live' : ''}" data-mic="${esc(id)}" ${busy || st.checking ? 'disabled' : ''}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">${live ? '<path d="M5 13l5 5L20 7"/>' : '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'}</svg>${live ? `${esc(t(U.stopMic))} <span class="sec" aria-hidden="true">${mic.seconds}s</span>` : esc(t(busy ? U.hearing : st.text ? U.speakMore : U.speak))}</button>`;
    const note = live ? U.micOn : st.note;
    const marks = { yes: ['✓', U.ptYes], partly: ['◐', U.ptPartly], no: ['+', U.ptNo] };
    return `<div class="row">${say}<button type="button" class="btn-go" data-check-answer="${esc(id)}" ${st.checking || live || busy ? 'disabled' : ''}>${esc(t(st.checking ? U.checking : r ? U.checkAgain : U.checkAnswer))}</button><button type="button" class="link" data-clear="${esc(id)}">${esc(t(U.clearText))}</button></div>
      <p class="mini note" aria-live="polite">${note ? esc(t(note)) : ''}</p>
      ${r ? `<div class="review" tabindex="-1" role="status">${r.stars ? starRow(r.stars) : ''}<p class="big">${esc(t(U.starSays[r.stars]))}</p>${r.well ? `<p>👏 ${esc(r.well)}</p>` : ''}${r.fix ? `<p class="fix"><b>${esc(t(U.fixThis))}</b> ${esc(r.fix)}</p>` : ''}${r.stars ? `<ul class="points">${it.rubric.map((p, i) => { const [icon, word] = marks[r.points[i]] || marks.no; return `<li class="${esc(r.points[i] || 'no')}"><span class="ic" aria-hidden="true">${icon}</span><span ${L()}><b>${esc(t(word))}:</b> ${rt(p)}</span></li>`; }).join('')}</ul>` : ''}</div>` : ''}
      ${it.model && !st.shown ? `<div class="row"><button type="button" class="link" data-model="${esc(id)}">${esc(t(U.showModel))}</button></div>` : ''}
      ${it.model && st.shown ? `<div class="answer"><b>${esc(t(U.model))}:</b> <span ${L()}>${rt(it.model)}</span></div>${r ? '' : rubricHTML(it, id, st)}` : ''}`;
  }
  const answerOf = (id) => S.answers[id] || (S.answers[id] = { ticks: [] });
  const ownItem = (tp) => { const points = tp.steps.filter((s) => s.type === 'keypoints').flatMap((s) => s.points || []); return points.length ? { id: tp.id, type: 'own', rubric: points } : null; };
  const boxItem = (id) => { if (!id.startsWith('own:')) return findItem(id); const tp = S.ch.topics.find((x) => x.id === id.slice(4)); return tp && ownItem(tp); };
  // Only the part under the text is drawn again, so the child's typing and place are never lost.
  function redrawBox(id, toReview) {
    const box = document.querySelector(`[data-live="${CSS.escape(id)}"]`), it = S.ch && boxItem(id); if (!box || !it) return;
    const on = box.contains(document.activeElement) ? document.activeElement : null, was = on && ['mic', 'checkAnswer'].find((k) => on.dataset[k] !== undefined);
    box.innerHTML = answerLive(it, id, answerOf(id));
    const r = toReview && box.querySelector('.review');
    if (r) { r.focus({ preventScroll: true }); r.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'nearest' }); }
    else if (was) { const b = box.querySelector(was === 'mic' ? '[data-mic]' : '[data-check-answer]'); if (b) b.focus({ preventScroll: true }); }
  }
  function micTap(id) {
    const st = answerOf(id);
    if (S.canMic === 'ask') { st.note = U.micSays.parent; return redrawBox(id); }
    const live = S.mic && S.mic.state === 'recording';
    if (S.mic && S.mic.state !== 'idle' && S.mic.id !== id) return;
    sayHalt(); st.note = null; S.micIn = S.ch.chapter_key;
    post({ type: 'mic', id, lang: S.lang, on: !live });
  }
  function onMic(m) {
    const old = S.mic; S.mic = { id: m.id, state: m.state, seconds: m.seconds | 0 };
    // The child left this question while speaking: the microphone is switched off.
    if (m.state === 'recording' && !document.querySelector(`[data-live="${CSS.escape(m.id)}"]`)) return post({ type: 'mic', id: m.id, lang: S.lang, on: false });
    if (m.problem && m.state === 'idle') answerOf(m.id).note = U.micSays[m.problem] || U.micSays.failed;
    if (old && old.id === m.id && old.state === m.state && !m.problem) { const s = document.querySelector(`[data-live="${CSS.escape(m.id)}"] .sec`); if (s) s.textContent = `${S.mic.seconds}s`; return; }
    redrawBox(m.id);
  }
  function onHeard(id, words) {
    // Words said in one chapter never land in another opened meanwhile.
    if (!S.ch || S.ch.chapter_key !== S.micIn) return;
    const st = answerOf(id), ta = document.querySelector(`[data-ta="${CSS.escape(id)}"]`);
    st.text = `${(ta ? ta.value : st.text || '').trim()} ${words}`.trim().slice(0, 1500); st.note = null;
    if (ta) ta.value = st.text;
    redrawBox(id);
  }
  function checkAnswer(id) {
    const st = answerOf(id), ta = document.querySelector(`[data-ta="${CSS.escape(id)}"]`); if (ta) st.text = ta.value;
    if (st.checking) return;
    if (!(st.text || '').trim()) { st.note = U.answerFirst; return redrawBox(id); }
    st.checking = true; st.note = null; redrawBox(id);
    post({ type: 'answer', id, chapter: S.ch.chapter_key, text: st.text, lang: S.lang });
  }
  function onReviewed(m) {
    if (!S.ch || m.chapter !== S.ch.chapter_key) return;
    const st = answerOf(m.id); if (!st.checking) return;
    st.checking = false;
    const it = S.ch && boxItem(m.id);
    if (!m.ok || !it || !Array.isArray(m.points) || m.points.length !== it.rubric.length || !U.starSays[m.stars]) { st.note = U.checkSays[m.error] || U.checkSays.failed; return redrawBox(m.id); }
    st.review = { stars: m.stars, points: m.points, well: typeof m.well === 'string' ? m.well : '', fix: typeof m.fix === 'string' ? m.fix : '' };
    const p = P(), key = m.id.startsWith('own:') ? m.id : it.id;
    if (m.stars > ((p.stars || {})[key] || 0)) { p.stars = Object.assign({}, p.stars, { [key]: m.stars }); save(); }
    if (S.view === 'written' && !(p.written && p.written[it.id])) { p.written = Object.assign({}, p.written, { [it.id]: Date.now() }); save(); }
    redrawBox(m.id, true);
  }
  // "Tell it in your own words" (C673): after a topic's last step, from Class 3, against that topic's key points.
  function ownHTML(tp) {
    const it = S.canCheck && S.ch.class >= 3 && ownItem(tp); if (!it) return '';
    const id = `own:${tp.id}`, best = (P().stars || {})[id];
    return `<section class="card own"><h3>🗣️ ${esc(t(U.own))}</h3><p class="mini" ${L()}>${esc(fill(t(U.ownNote), { t: t(tp.title) }))}</p>${best ? `<p class="mini">${esc(fill(t(U.bestStars), { n: best }))}</p>` : ''}${answerBox(it, id, S.answers[id] || {})}</section>`;
  }
  // The chosen option of each choice item (and each case part) of a check: numbers only, never a written answer.
  function checkAnswers(c) {
    const out = [];
    c.items.forEach((it) => {
      if (it.type === 'mcq' || it.type === 'ar') out.push({ id: it.id, choice: S.answers[`${c.ns}:${it.id}`] });
      else if (it.type === 'case') it.parts.forEach((p, i) => out.push({ id: `${it.id}#${i}`, choice: S.answers[`${c.ns}:${it.id}#${i}`] }));
    });
    return out.filter((a) => Number.isInteger(a.choice));
  }
  function itemScore(it, ns) {
    const id = `${ns}:${it.id}`;
    if (it.type === 'mcq' || it.type === 'ar') return { got: S.answers[id] === it.answer ? 1 : 0, of: 1, done: S.answers[id] != null };
    if (it.type === 'case') { let got = 0, done = true; it.parts.forEach((p, i) => { const v = S.answers[`${id}#${i}`]; if (v == null) done = false; else if (v === p.answer) got++; }); return { got, of: it.parts.length, done }; }
    const a = S.answers[id] || {};
    if (a.review) return { got: a.review.points.reduce((n, p) => n + (p === 'yes' ? 1 : p === 'partly' ? 0.5 : 0), 0), of: it.marks, done: true };
    return { got: (a.ticks || []).filter(Boolean).length, of: it.marks, done: !!a.shown };
  }
  const findItem = (id) => {
    const [ns, rest] = id.split(':');
    const iid = rest.split('#')[0];
    const all = [];
    S.ch.topics.forEach((tp) => { tp.steps.forEach((s) => { if (s.item) all.push(s.item); if (s.faded && s.faded.item) all.push(s.faded.item); }); (tp.check.items || []).forEach((x) => all.push(x)); });
    (S.ch.test?.items || []).forEach((x) => all.push(x));
    ((S.ch.written && S.ch.written.items) || []).forEach((x) => all.push(x));
    return all.find((x) => x.id === iid);
  };

  // ---------- the teacher's voice (founder, 12 Nov 2026) ----------
  // "Teach me" teaches like a one-to-one teacher: it greets the child by first name, says why each step is there and what
  // to do next. The name comes from the Family app (hello.name); opened on its own the lines work without a name.
  // Hindi is home Hindi and gender-neutral (no करोगे/करोगी), so it fits every child.
  const TEACH = {
    start: [{ en: '{n}, today we will learn: {t}. Let us begin.', hi: '{n}, आज हम सीखेंगे: {t}। चलो शुरू करते हैं।' },
      { en: 'Ready, {n}? This topic is about {t}.', hi: 'तैयार हो, {n}? यह टॉपिक है: {t}।' }],
    hook: [{ en: 'Let us start with something you have seen, {n}.', hi: '{n}, चलो एक ऐसी चीज़ से शुरू करते हैं जो तुमने देखी है।' },
      { en: 'Look at this, {n}, and think for a moment.', hi: 'यह देखो, {n}, और एक पल सोचो।' }],
    explain: [{ en: 'Now the main idea, {n}. Listen carefully.', hi: 'अब असली बात, {n}। ध्यान से सुनो।' },
      { en: 'Here is how it works, {n}.', hi: 'देखो, {n}, यह ऐसे होता है।' }],
    diagram: [{ en: 'Look at this picture, {n}. It shows the whole idea.', hi: '{n}, यह तस्वीर देखो। इसमें पूरी बात दिखाई गई है।' },
      { en: 'Watch the picture closely, {n}.', hi: 'तस्वीर को ध्यान से देखो, {n}।' }],
    figure: [{ en: 'Look closely, {n}. Tap the picture to see it bigger.', hi: 'ध्यान से देखो, {n}। बड़ा देखना हो तो तस्वीर पर टैप करो।' }],
    equation: [{ en: 'Let us write the idea in short, {n}.', hi: '{n}, अब इसी बात को छोटे में लिखते हैं।' }],
    table: [{ en: 'This table puts it all side by side, {n}.', hi: '{n}, इस टेबल में सब कुछ साथ-साथ दिखा है।' }],
    activity: [{ en: 'Try this at home too, {n}.', hi: '{n}, यह घर पर भी करके देखना।' }],
    worked: [{ en: 'Let us solve one together, {n}, step by step.', hi: 'चलो {n}, एक सवाल साथ में स्टेप बाय स्टेप हल करते हैं।' }],
    lab: [{ en: 'Now try it yourself, {n}. Open the lab when you are ready.', hi: 'अब ख़ुद करके देखो, {n}। तैयार हो तो लैब खोलो।' },
      { en: 'Your turn to play with it, {n}.', hi: '{n}, अब तुम्हारी बारी, ख़ुद करके देखो।' }],
    guided: [{ en: 'Try this one, {n}. Take your time.', hi: '{n}, यह सवाल करके देखो। आराम से सोचो।' }],
    retrieve: [{ en: 'First, a quick question from before, {n}.', hi: '{n}, पहले पिछली बात का एक छोटा-सा सवाल।' }],
    misconception: [{ en: 'Many children slip here, {n}. Let us make sure you do not.', hi: '{n}, यहाँ बहुत से बच्चे गड़बड़ कर देते हैं। चलो देखें कि तुमसे न हो।' }],
    keypoints: [{ en: 'Let us remember the main points, {n}.', hi: 'चलो {n}, मुख्य बातें याद कर लेते हैं।' }],
    examtip: [{ en: 'Here is how the board paper asks this, {n}.', hi: '{n}, देखो बोर्ड के पेपर में यह कैसे पूछा जाता है।' }],
    close: [{ en: 'Well done, {n}!', hi: 'बहुत बढ़िया, {n}!' }],
    check: [{ en: 'Now let us see how much you understood, {n}.', hi: 'अब देखते हैं तुमने कितना समझा, {n}।' }],
    home: [{ en: 'Hello {n}! In this chapter we will learn about {t}.', hi: 'नमस्ते {n}! इस चैप्टर में हम {t} के बारे में सीखेंगे।' }],
  };
  // A first name only: letters, marks, a space, dot, hyphen or apostrophe; at most 24 characters.
  const cleanName = (x) => (typeof x === 'string' ? x : '').replace(/[^\p{L}\p{M} .'-]/gu, '').trim().split(/\s+/)[0].slice(0, 24);
  // Puts the child's name in, or leaves it out cleanly ("Well done, {n}!" → "Well done!").
  function named(str, o, quiet) {
    const n = quiet ? '' : S.name || '';
    let x = n ? str.replace(/\{n\}/g, n) : str.replace(/,\s*\{n\}(?=[\s.!?।])/g, '').replace(/\{n\}\s*[,!]?\s*/g, '').replace(/\s+\{n\}/g, '');
    x = x.replace(/\{t\}/g, (o && o.t) || '');
    return x.charAt(0).toUpperCase() + x.slice(1);
  }
  function teachSay(kind, k, o, quiet) {
    const list = TEACH[kind]; if (!list) return '';
    return named(t(list[k % list.length]), o, quiet);
  }
  const teachBox = (x) => (x.trim() ? `<p class="teach" ${L()}><span class="ico" aria-hidden="true">🧑‍🏫</span>${esc(x.trim())}</p>` : '');
  const teachLine = (kind, k, o, quiet) => teachBox(teachSay(kind, k, o, quiet));

  // ---------- steps ----------
  const tag = (u, extra) => `<span class="tag">${esc(t(u))}${extra ? ' · ' + esc(extra) : ''}</span>`;
  function stepHTML(s, si, tp) {
    const ns = `${tp.id}.s${si}`;
    // A teacher uses the name now and then, not in every sentence: in the topic's opening line and every third step after.
    // The same kind of step twice in a row gets no second line; a kind that comes back gets its next variant.
    const kth = tp.steps.slice(0, si).filter((x) => x.type === s.type).length;
    const again = si > 0 && tp.steps[si - 1].type === s.type;
    const lead = S.mode !== 'teach' ? '' : si === 0 ? teachBox([teachSay('start', S.ti, { t: t(tp.title) }), s.type === 'hook' ? '' : teachSay(s.type, kth, null, true)].join(' '))
      : again ? '' : teachLine(s.type, kth + S.ti, null, si % 3 !== 0);
    const w = (cls, inner) => `<section class="step ${cls}" id="step-${si}" data-si="${si}" ${L()}>${inner.replace(/^(<span class="tag">.*?<\/span>)/, (m) => m + lead)}</section>`;
    switch (s.type) {
      case 'retrieve': return w('retrieve', `${tag(U.retrieve)}<p class="mini">${rt(s.from)}</p>${itemHTML(s.item, ns)}`);
      case 'hook': return w('hook', `${tag(U.hook)}${s.image ? `<div class="hookimg">${pic(s.image, '')}</div>` : ''}<p>${rt(s.scene)}</p><p class="q">${rt(s.question)}</p>`);
      case 'explain': return w('explain', `${tag(U.explain)}<h3>${rt(s.title)}</h3><p class="plain"><span class="sr">${esc(t(U.inSimple))}: </span>${rt(s.plain)}</p>${s.body.map((b) => `<p>${rt(b)}</p>`).join('')}${s.points ? `<ul class="pts">${s.points.map((p) => `<li>${rt(p)}</li>`).join('')}</ul>` : ''}${s.board ? `<div class="board"><b>${esc(t(U.boardWords))}:</b> ${rt(s.board)}</div>` : ''}`);
      case 'figure': {
        const fi = (S.frames && S.frames[ns]) || 0;
        const labels = (s.labels || []).map((l, i) => ({ ...l, n: i + 1 })).filter((l) => (l.img || 0) === fi);
        return w('figure', `${tag(U.figure)}<figure class="fig"><div class="frame" data-zoomwrap>${pic(s.images[fi], t(s.alt))}${labels.map((l) => `<span class="pin" style="left:${l.x}%;top:${l.y}%">${l.n}</span>`).join('')}</div>
          ${s.images.length > 1 ? `<div class="frames" role="group" aria-label="${esc(t(U.frame))}">${s.images.map((_, i) => `<button type="button" data-frame="${esc(ns)}" data-f="${i}" aria-pressed="${i === fi}" aria-label="${esc(t(U.frame))} ${i + 1}">${i + 1}</button>`).join('')}</div>` : ''}
          ${labels.length ? `<ol class="legend">${labels.map((l) => `<li><b>${l.n}</b><span>${rt(l.text)}</span></li>`).join('')}</ol>` : ''}
          <figcaption>${rt(s.caption)}</figcaption>${s.credit ? `<p class="mini noread">${esc(s.credit)}</p>` : ''}<p class="mini noread">${esc(t(U.tapZoom))}</p></figure>
          <div class="notice"><b>${esc(t(U.notice))}</b><ul class="pts">${s.notice.map((n) => `<li>${rt(n)}</li>`).join('')}</ul></div>`);
      }
      case 'diagram': return w('diagram', `${tag(U.diagram)}<h3>${rt(s.title)}</h3><div class="dgm" role="img" aria-label="${esc(t(s.alt))}">${svgFill(s)}</div><p class="dgmcap">${rt(s.caption)}</p>${s.notice && s.notice.length ? `<div class="notice"><b>${esc(t(U.notice))}</b><ul class="pts">${s.notice.map((n) => `<li>${rt(n)}</li>`).join('')}</ul></div>` : ''}`);
      case 'equation': return w('equation', `${tag(U.equation)}<div class="eqbox">${eq(s.eq)}</div><p>${rt(s.say)}</p>${s.note ? `<p class="mini">${rt(s.note)}</p>` : ''}`);
      case 'table': return w('table', `${tag(U.table)}<h3>${rt(s.caption)}</h3><div class="tblwrap"><table class="tbl stack"><thead><tr>${s.head.map((h) => `<th>${rt(h)}</th>`).join('')}</tr></thead><tbody>${s.rows.map((r) => `<tr>${r.map((c, j) => `<td data-h="${esc(t(s.head[j]))}">${rt(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      case 'activity': return w('activity', `${tag(U.activity, s.ncert.replace('Activity', S.lang === 'hi' ? 'क्रियाकलाप' : 'Activity'))}<h3>${rt(s.title)}</h3>${s.image ? `<div class="hookimg">${pic(s.image, '')}</div>` : ''}<div class="cols2"><div><b>${esc(t(U.materials))}</b><ul class="pts">${s.materials.map((m) => `<li>${rt(m)}</li>`).join('')}</ul></div><div><b>${esc(t(U.doThis))}</b><ol>${s.steps.map((m) => `<li>${rt(m)}</li>`).join('')}</ol></div></div><p><b>${esc(t(U.observe))}:</b> ${rt(s.observe)}</p><p><b>${esc(t(U.why))}:</b> ${rt(s.explain)}</p>${s.safety ? `<div class="safety"><b>${esc(t(U.safety))}:</b> ${rt(s.safety)}</div>` : ''}`);
      case 'worked': return w('worked we', `${tag(U.worked)}<p><b>${rt(s.problem)}</b></p><b>${esc(t(U.solution))}</b><ol>${s.steps.map((x) => `<li>${rt(x)}</li>`).join('')}</ol><div class="answer"><b>${esc(t(U.answer))}:</b> ${rt(s.answer)}</div>
        <div class="yourturn"><span class="tag">${esc(t(U.yourTurn))}</span><p><b>${rt(s.faded.problem)}</b></p><ol>${s.faded.shown.map((x) => `<li>${rt(x)}</li>`).join('')}<li>…</li></ol>${itemHTML(s.faded.item, ns)}</div>`);
      case 'lab': {
        const st = P().labs[s.lab];
        const open = S.openLab === s.lab;
        return w('lab', `${tag(U.lab)}<p>${rt(s.before)}</p>${open ? `<iframe class="labframe" title="${esc(t(U.lab))}" src="../labs/index.html?embed=1&lang=${S.lang}#${encodeURIComponent(s.lab)}" data-lab="${esc(s.lab)}" sandbox="allow-scripts allow-same-origin allow-forms"></iframe><div class="row"><button type="button" class="btn" data-closelab>${esc(t(U.closeLab))}</button></div>` : `<div class="row"><button type="button" class="btn-go" data-openlab="${esc(s.lab)}">${esc(t(U.openLab))}</button><span class="mini noread">${esc(t(U.labData))}</span></div>`}
          ${st ? `<p class="labdone">✓ ${esc(t(U.labDone))}</p>` : ''}${st || open ? `<div class="notice"><b>${esc(t(U.labAfter))}</b><p>${rt(s.after)}</p></div>` : ''}`);
      }
      case 'guided': {
        const ns2 = `${ns}`;
        const shown = S.hints && S.hints[ns2];
        return w('guided', `${tag(U.guided)}${shown ? `<div class="hintbox">💡 ${rt(s.hint)}</div>` : `<div class="row" style="margin:0 0 8px"><button type="button" class="btn" data-hint="${esc(ns2)}">💡 ${esc(t(U.showHint))}</button></div>`}${itemHTML(s.item, ns)}`);
      }
      case 'misconception': return w('misconception', `${tag(U.misconception)}<div class="mc-row"><div class="mc-wrong"><strong>${esc(t(U.wrongIdea))}</strong><p>${rt(s.wrong)}</p></div><div class="mc-right"><strong>${esc(t(U.rightIdea))}</strong><p>${rt(s.right)}</p></div></div><p style="margin-top:8px">${rt(s.why)}</p>`);
      case 'keypoints': return w('keypoints', `${tag(U.keypoints)}<ul class="pts">${s.points.map((p) => `<li>${rt(p)}</li>`).join('')}</ul>`);
      case 'examtip': return w('examtip', `${tag(U.examtip)}<p>${rt(s.tip)}</p>${s.marks ? `<p class="mini"><b>${esc(t(U.marks))}:</b> ${rt(s.marks)}</p>` : ''}`);
      case 'close': return w('close', `${tag(U.close)}<p>${rt(s.text)}</p>`);
    }
    return '';
  }
  // A diagram's SVG comes from our own content; still strip anything active, then fill every <text data-t="key"> with
  // the current language's words so labels and equations switch with the toggle.
  // A diagram's own <style> is kept inside that diagram (W24): its rules are prefixed with the diagram's id and its
  // animation names made unique, so nothing it says can reach the page. (Its "@keyframes rise" once replaced the reader's
  // own card animation and faded every lesson card out.)
  let dgmSeq = 0;
  function scopeCss(css, id) {
    const names = {};
    css.replace(/@keyframes\s+([\w-]+)/g, (_, n) => { names[n] = `${id}-${n}`; return _; });
    const rename = (v) => v.replace(/[\w-]+/g, (w) => names[w] || w);
    const scopeSel = (sel) => sel.split(',').map((x) => { const t0 = x.trim(); if (!t0) return t0; return /^svg\b/.test(t0) ? t0.replace(/^svg/, `#${id}`) : `#${id} ${t0}`; }).join(',');
    let out = '', i = 0;
    while (i < css.length) {
      const open = css.indexOf('{', i);
      if (open < 0) { out += css.slice(i); break; }
      const head = css.slice(i, open).trim();
      // the block's end, nested braces included
      let depth = 1, j = open + 1;
      while (j < css.length && depth > 0) { if (css[j] === '{') depth++; else if (css[j] === '}') depth--; j++; }
      const inner = css.slice(open + 1, j - 1);
      if (/^@keyframes/.test(head)) out += `@keyframes ${names[head.replace(/^@keyframes\s+/, '')] || head.replace(/^@keyframes\s+/, '')}{${inner}}`;
      else if (/^@media|^@supports/.test(head)) out += `${head}{${scopeCss(inner, id)}}`;
      else if (head.startsWith('@')) out += '';
      else out += `${scopeSel(head)}{${inner.replace(/(animation(?:-name)?\s*:\s*)([^;]*)/g, (_, a, v) => a + rename(v))}}`;
      i = j;
    }
    return out;
  }
  // Every label stays inside its picture (C672). A line too long for the frame, or for this phone's font, is first made a
  // little smaller where it stands, then moved in; a sentence far too long for one line is set on two or three. A turned label is left alone.
  function fitLabels(svg) {
    const vb = svg.viewBox && svg.viewBox.baseVal; if (!vb || !vb.width) return;
    const pad = vb.width * 0.012, left = vb.x + pad, right = vb.x + vb.width - pad, room = right - left;
    svg.querySelectorAll('text').forEach((el) => {
      if (el.closest('[transform]') || !el.hasAttribute('x') || el.children.length) return;
      const box = () => { try { return el.getBBox(); } catch (e) { return { width: 0 }; } };
      let b = box(); if (!b.width || (b.x >= left - pad && b.x + b.width <= right + pad)) return;
      const size = parseFloat(getComputedStyle(el).fontSize) || 13, x = parseFloat(el.getAttribute('x'));
      const words = el.textContent.trim().split(/\s+/);
      if (b.width * 0.75 > room && words.length > 3) {
        const rows = Math.min(3, Math.ceil(b.width * 0.8 / room)), lines = [''], full = words.join(' ').length / rows;
        words.forEach((w) => { const now = lines[lines.length - 1]; if (now && lines.length < rows && now.length + w.length / 2 > full) lines.push(w); else lines[lines.length - 1] = (now + ' ' + w).trim(); });
        el.textContent = '';
        lines.forEach((w, i) => { const span = document.createElementNS('http://www.w3.org/2000/svg', 'tspan'); span.setAttribute('x', x); span.setAttribute('dy', i ? '1.1em' : (-0.55 * (lines.length - 1)).toFixed(2) + 'em'); span.textContent = w; el.appendChild(span); });
        b = box();
      }
      // how much of the line fits on each side of the point it is set from
      const fits = Math.min(x - b.x > 1 ? (x - left) / (x - b.x) : 9, b.x + b.width - x > 1 ? (right - x) / (b.x + b.width - x) : 9);
      if (fits < 1) { el.style.fontSize = (size * Math.max(fits, 0.8)).toFixed(2) + 'px'; b = box(); }
      if (b.width > room) { el.style.fontSize = Math.max(size * 0.7, parseFloat(el.style.fontSize) * room / b.width).toFixed(2) + 'px'; b = box(); }
      const by = b.x < left ? left - b.x : Math.min(0, right - b.x - b.width);
      if (Math.abs(by) > 0.5) [el, ...el.children].forEach((n) => n.setAttribute('x', (x + by).toFixed(1)));
    });
  }
  const fitAll = () => document.querySelectorAll('.dgm svg:not([data-fit])').forEach((svg) => { if (svg.getBoundingClientRect().width) { svg.setAttribute('data-fit', ''); fitLabels(svg); } });
  new MutationObserver(() => requestAnimationFrame(fitAll)).observe(app, { childList: true, subtree: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { document.querySelectorAll('.dgm svg[data-fit]').forEach((svg) => svg.removeAttribute('data-fit')); fitAll(); });
  function svgFill(s) {
    let svg = String(s.svg || '').replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '').replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, '').replace(/(href|xlink:href)\s*=\s*("(?!#)[^"]*"|'(?!#)[^']*')/gi, '');
    const id = `dgm${++dgmSeq}`;
    svg = svg.replace(/<svg\b([^>]*?)\sid="[^"]*"/i, '<svg$1').replace(/<svg\b/i, `<svg id="${id}"`).replace(/<style>([\s\S]*?)<\/style>/gi, (_, css) => `<style>${scopeCss(css, id)}</style>`);
    return svg.replace(/<text([^>]*?)\sdata-t="([^"]+)"([^>]*?)(\/>|>[^<]*<\/text>)/g, (_, a, k, b) => `<text${a} data-t="${k}"${b}>${esc(t((s.texts || {})[k]))}</text>`);
  }
  const stepTitle = (s) => t(s.title || s.caption || U[s.type] || { en: s.type, hi: s.type });
  const needsAnswer = (s, si, tp) => {
    const ns = `${tp.id}.s${si}`;
    if (s.type === 'retrieve' || s.type === 'guided') return S.answers[`${ns}:${s.item.id}`] == null;
    if (s.type === 'worked') return S.answers[`${ns}:${s.faded.item.id}`] == null;
    return false;
  };

  // ---------- gates ----------
  const passed = (id) => !!P().passed[id];
  // The lesson the app's link names (today's plan, a search, a lesson coming back) opens even when the one before it is not passed.
  const unlocked = (i) => S.ch.class <= 2 || S.parentOpen || i === 0 || passed(S.ch.topics[i - 1].id) || S.asked === `${S.ch.chapter_key}~${S.ch.topics[i].id}`;
  const allPassed = () => S.ch.topics.every((x) => passed(x.id));

  // ---------- views ----------
  // The book on show comes from the address: ?book=c10/science, or the folder at the start of the #chapter link;
  // with neither, the first book in the registry (content/books.json, written by scripts/index.mjs).
  const SUBJ = { english: ['English', 'अंग्रेज़ी'], hindi: ['Hindi', 'हिंदी'], mathematics: ['Mathematics', 'गणित'], sanskrit: ['Sanskrit', 'संस्कृत'], science: ['Science', 'विज्ञान'], social_science: ['Social Science', 'सामाजिक विज्ञान'], evs: ['Environmental Studies (EVS)', 'पर्यावरण अध्ययन (EVS)'],
    // Class 12 subjects (2026-27). Without an entry the chip falls back to the raw id, so the page
    // reads "Computer_science" in English, and in Hindi the same raw English id inside a Hindi chip.
    accountancy: ['Accountancy', 'लेखांकन'], business_studies: ['Business Studies', 'व्यवसाय अध्ययन'],
    economics: ['Economics', 'अर्थशास्त्र'], computer_science: ['Computer Science', 'कंप्यूटर विज्ञान'],
    informatics_practices: ['Informatics Practices', 'सूचना प्रणाली'], geography: ['Geography', 'भूगोल'],
    history: ['History', 'इतिहास'], political_science: ['Political Science', 'राजनीति विज्ञान'],
    sociology: ['Sociology', 'समाजशास्त्र'], psychology: ['Psychology', 'मनोविज्ञान'],
    physics: ['Physics', 'भौतिकी'], chemistry: ['Chemistry', 'रसायन विज्ञान'], biology: ['Biology', 'जीव विज्ञान'] };
  const hashBook = () => ((decodeURIComponent(location.hash.slice(1)).match(/^(c\d\d\/[a-z_]+(?:\.[a-z0-9]+)?)\//) || [])[1]) || '';
  let BOOK = new URLSearchParams(location.search).get('book') || hashBook();
  const subjName = (id) => { const e = SUBJ[id]; return e ? t({ en: e[0], hi: e[1] }) : String(id || '').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()); };
  const bookLabel = () => { const m = BOOK.match(/^c(\d\d)\/([a-z_]+)/); const i = S.idx; return i ? (i.title ? `${i.title} · ${t(U.cls)} ${i.class}` : `${t(U.cls)} ${i.class} · ${subjName(i.subject_id)}`) : m ? `${t(U.cls)} ${+m[1]} · ${subjName(m[2])}` : ''; };
  let ALL_BOOKS = null;
  async function loadBooks() {
    if (ALL_BOOKS) return ALL_BOOKS;
    try {
      const bData = await (await fetch(ROOT + 'books.json')).json();
      ALL_BOOKS = bData.books || [];
    } catch (e) { ALL_BOOKS = []; }
    return ALL_BOOKS;
  }
  async function loadIndex() {
    if (S.idx) return S.idx;
    if (!BOOK) { const b = (await loadBooks())[0]; BOOK = `c${String(b.class).padStart(2, '0')}/${b.subject_id}`; }
    S.idx = await (await fetch(ROOT + BOOK + '/index.json')).json();
    return S.idx;
  }
  async function home() {
    sayHalt();
    S.view = 'home'; S.ch = null; S._prog = null;
    topbar({ title: t(U.brand), sub: bookLabel() });
    app.innerHTML = `<div class="home"><p class="mini">${esc(t(U.loading))}</p></div>`;
    try {
      const [idx, books] = await Promise.all([loadIndex(), loadBooks()]);
      const bookOpts = (books || []).map((b) => {
        const k = `c${String(b.class).padStart(2, '0')}/${b.subject_id}`;
        const lbl = `${t(U.cls)} ${b.class} · ${subjName(b.subject_id)}`;
        return `<option value="${esc(k)}" ${k === BOOK ? 'selected' : ''}>${esc(lbl)}</option>`;
      }).join('');
      const picker = bookOpts ? `<div style="margin:4px 0 16px;display:flex;align-items:center;gap:10px;"><label for="book-select" style="font-weight:700;font-size:0.95rem;">${esc(t(U.cls))}:</label><select id="book-select" style="padding:6px 14px;border-radius:8px;border:1.5px solid #d4d0c8;font-size:0.95rem;background:#fff;cursor:pointer;font-family:inherit;">${bookOpts}</select></div>` : '';
      app.innerHTML = `<div class="home">${picker}<h1 style="margin:4px 0 14px">${esc(bookLabel())}</h1><div class="chgrid">${idx.chapters.map((c) => `<button type="button" class="chcard" data-ch="${esc(c.file)}" ${c.file ? '' : 'disabled'}>${c.image ? `<img src="../labs/assets/${esc(BOOK)}/${esc(c.image)}.640.webp" alt="" loading="lazy">` : ''}<div class="in"><span class="chip">${esc(t(U.chapter))} ${c.number}</span><h3 ${L()}>${esc(t(c.title))}</h3><p class="mini">${c.file ? esc(fill(t(U.topicsN), { n: c.topics })) + ' · ' + c.minutes + ' ' + esc(t(U.min)) : esc(t(U.soon))}</p></div></button>`).join('')}</div></div>`;
    } catch (e) { app.innerHTML = `<div class="home"><p>${esc(t(U.failed))}</p></div>`; }
  }
  async function openChapter(file, ti) {
    app.innerHTML = `<div class="home"><p class="mini">${esc(t(U.loading))}</p></div>`;
    try {
      S.ch = await (await fetch(ROOT + file)).json();
      S.chFile = file; S._prog = null; S.answers = {}; S.check = null; S.test = null; S.openLab = null; S.hints = {}; S.frames = {};
      try { S.parentOpen = localStorage.getItem(STORE + 'parentOpen') === '1'; } catch (e) {}
      if (ti == null) overview(); else openTopic(ti);
    } catch (e) { console.error(e); app.innerHTML = `<div class="home"><p>${esc(t(U.failed))}</p></div>`; }
  }
  function hash(h) { try { history.replaceState(null, '', '#' + h); } catch (e) {} }

  function overview() {
    sayHalt();
    S.view = 'overview'; hash(S.chFile.replace(/\.json$/, ''));
    const ch = S.ch, p = P();
    topbar({ title: `${t(U.chapter)} ${ch.number}`, sub: t(ch.title), back: 'home', listen: true });
    const due = ch.class <= 2 ? null : dueReview();
    const done = ch.topics.filter((x) => passed(x.id)).length;
    const body = `
      <section class="hero">${ch.hook.image ? pic(ch.hook.image, '', true) : ''}<div class="in">${teachLine('home', 0, { t: t(ch.title) })}<span class="chip">${esc(t(U.cls))} ${ch.class} · ${esc(subjName(ch.subject_id))} · ${esc(t(U.chapter))} ${ch.number}</span><h1 class="noread" ${L()}>${esc(t(ch.title))}</h1><p ${L()}>${rt(ch.hook.scene)}</p><p class="q" ${L()}>${esc(t(U.hookQ))}: ${rt(ch.hook.question)}</p></div></section>
      ${due ? `<section class="card remember noread"><h3>🧠 ${esc(t(U.remember))}</h3><p>${esc(fill(t(U.rememberNote), { t: t(due.short) }))}</p><div class="row"><button type="button" class="btn-go" data-review="${due.id}">${esc(t(U.rememberGo))}</button><button type="button" class="btn" data-later="${due.id}">${esc(t(U.later))}</button></div></section>` : ''}
      <section class="card"><div class="eyebrow">${esc(t(U.bigIdea))}</div><p style="font-weight:700" ${L()}>${rt(ch.big_idea)}</p><ul class="pts">${ch.outcomes.map((o) => `<li ${L()}>${rt(o)}</li>`).join('')}</ul></section>
      <section class="card noread"><div class="eyebrow">${esc(t(U.topics))} · ${done}/${ch.topics.length}</div><div class="progressline"><i style="width:${Math.round((done / ch.topics.length) * 100)}%"></i></div><p class="mini" style="margin:0 0 4px">${esc(t(U.chRead))}</p>${readBar('chapter', chapterShare())}${topicList()}</section>
      ${ch.class <= 2 ? `<section class="card noread"><h3>🌱 ${esc(t(U.bigIdea))}</h3><p class="mini">${esc(t(U.formativeNoTest))}</p></section>` : ch.class <= 5 ? `<section class="card noread"><h3>📝 ${esc(t(U.chapterCheck))}</h3><p class="mini">${esc(t(U.chapterCheckNote))}</p>${p.test ? `<p><b>${esc(fill(t(U.score), { a: p.test.got, b: p.test.of }))}</b> (${Math.round((p.test.got / p.test.of) * 100)}%)</p>` : ''}<div class="row"><button type="button" class="btn-go" data-test ${allPassed() || S.parentOpen ? '' : 'disabled'}>${esc(t(U.startChapterCheck))}</button>${allPassed() || S.parentOpen ? '' : `<span class="mini">${esc(t(U.testLocked))}</span>`}</div></section>` : `<section class="card noread"><h3>📝 ${esc(t(U.test))}</h3><p class="mini">${esc(t(U.testNote))}</p>${p.test ? `<p><b>${esc(fill(t(U.score), { a: p.test.got, b: p.test.of }))}</b> (${Math.round((p.test.got / p.test.of) * 100)}%)</p>` : ''}<div class="row"><button type="button" class="btn-go" data-test ${allPassed() || S.parentOpen ? '' : 'disabled'}>${esc(t(U.startTest))}</button>${allPassed() || S.parentOpen ? '' : `<span class="mini">${esc(t(U.testLocked))}</span>`}</div></section>`}
      ${writtenItems().length ? `<section class="card noread"><h3>✏️ ${esc(t(U.written))}</h3><p class="mini">${esc(t(S.canCheck ? U.writtenNoteCheck : U.writtenNote))}</p>${writtenDone() ? `<p><b>${esc(fill(t(U.writtenDone), { a: writtenDone(), b: writtenItems().length }))}</b></p>` : ''}<div class="row"><button type="button" class="btn-go" data-written>${esc(t(U.startWritten))}</button></div></section>` : ''}
      <section class="card noread"><label class="parent"><input type="checkbox" data-parent ${S.parentOpen ? 'checked' : ''}><span>${esc(t(U.parent))}</span></label></section>`;
    layout(body, null);
    whereAmI();
  }
  function topicList() {
    return `<ul class="tlist">${S.ch.topics.map((x, i) => {
      const st = passed(x.id) ? 'done' : unlocked(i) ? (i === S.ti && S.view === 'topic' ? 'now' : '') : '';
      return `<li class="${st}"><button type="button" data-topic="${i}" ${unlocked(i) ? '' : 'disabled'} aria-label="${esc(t(U.topic))} ${i + 1}: ${esc(t(x.title))}${passed(x.id) ? ' (' + esc(t(U.done)) + ')' : ''}"><span class="n">${passed(x.id) ? '✓' : i + 1}</span><span class="tt" ${L()}>${esc(t(x.title))}<small>${x.minutes} ${esc(t(U.min))}<span data-topicpct="${esc(x.id)}">${topicShare(x) > 0 ? ' · ' + esc(pctWords(topicShare(x))) : ''}</span>${unlocked(i) ? '' : ' · 🔒'}</small></span></button></li>`;
    }).join('')}</ul>`;
  }
  function termsHTML(tp) {
    const list = tp ? tp.terms : S.ch.topics.flatMap((x) => x.terms);
    return `<ul class="terms">${list.map((x) => `<li><b>${esc(x.en)}</b><span class="hi" lang="hi">${esc(x.hi)}</span><div class="mini" ${L()}>${rt(x.gloss)}</div></li>`).join('')}</ul>`;
  }
  function inTopicHTML(tp) {
    const n = S.mode === 'read' ? tp.steps.length : Math.min(tp.steps.length, (P().steps[tp.id] || 0) + 1);
    return `<ul class="intopic">${tp.steps.map((s, i) => (i < n ? `<li class="${i < n - 1 ? 'seen' : ''}"><button type="button" data-jump="${i}">${esc(stepTitle(s))}</button></li>` : '')).join('')}<li><button type="button" data-jump="check">✅ ${esc(t(U.check))}</button></li></ul>`;
  }
  function layout(body, tp) {
    app.innerHTML = `<div class="shell chapter">
      <aside class="side-l side" aria-label="${esc(t(U.topics))}"><h4>${esc(t(U.topics))}</h4><button type="button" class="btn" data-overview style="width:100%;margin-bottom:10px">${esc(t(U.chOverview))}</button>${topicList()}</aside>
      <main class="main" id="main"><div class="content">${body}</div></main>
      <aside class="side-r side" aria-label="${esc(t(U.terms))}">${tp ? `<h4>${esc(t(U.inTopic))}</h4>${inTopicHTML(tp)}<div style="height:16px"></div>` : ''}<h4>${esc(t(U.terms))}</h4>${termsHTML(tp)}</aside>
    </div>
    ${tp ? bottomBar() : ''}`;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  function bottomBar() {
    const n = S.ch.topics.length, i = S.ti;
    return `<nav class="bottombar" aria-label="${esc(t(U.topics))}">
      <button type="button" class="ib" data-prevtopic ${i === 0 ? 'disabled' : ''} aria-label="${esc(t(U.prev))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M15 5l-7 7 7 7"/></svg></button>
      <button type="button" class="mid" data-sheet="topics"><b ${L()}>${i + 1}/${n} · ${esc(t(S.ch.topics[i].short))}</b><span class="dots" aria-hidden="true">${S.ch.topics.map((x, k) => `<i class="${k === i ? 'now' : passed(x.id) ? 'done' : ''}"></i>`).join('')}</span></button>
      <button type="button" class="ib" data-nexttopic ${i < n - 1 && unlocked(i + 1) ? '' : 'disabled'} aria-label="${esc(t(U.next))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M9 5l7 7-7 7"/></svg></button></nav>`;
  }

  function openTopic(i) {
    if (!unlocked(i)) return toast(U.locked);
    sayHalt();
    S.view = 'topic'; S.ti = i; S.check = null; S.openLab = null;
    const tp = S.ch.topics[i];
    P().last = i; save();
    hash(`${S.chFile.replace(/\.json$/, '')}~${tp.id}`);
    topbar({ title: `${t(U.topic)} ${i + 1} ${t(U.of)} ${S.ch.topics.length}`, sub: t(tp.title), back: 'overview', topic: true });
    renderTopic(true);
    whereAmI();
  }
  function renderTopic(top) {
    const tp = S.ch.topics[S.ti];
    const seen = P().steps[tp.id] || 0;
    const n = S.mode === 'read' ? tp.steps.length : Math.min(tp.steps.length, seen + 1);
    const lastStep = tp.steps[n - 1];
    const allShown = n >= tp.steps.length;
    const body = `<header class="card"><div class="eyebrow">${esc(t(U.topic))} ${S.ti + 1} · ${tp.minutes} ${esc(t(U.min))}</div><h1 style="font-size:1.45rem" ${L()}>${esc(t(tp.title))}</h1><details class="outc"><summary>${esc(t(U.bigIdea))}</summary><ul class="pts">${tp.outcomes.map((o) => `<li ${L()}>${rt(o)}</li>`).join('')}</ul></details>
        <div class="row"><div class="lang" role="group" aria-label="mode" style="border-color:var(--line)"><button type="button" data-mode="teach" aria-pressed="${S.mode === 'teach'}" style="color:var(--ink)">${esc(t(U.teach))}</button><button type="button" data-mode="read" aria-pressed="${S.mode === 'read'}" style="color:var(--ink)">${esc(t(U.read))}</button></div></div>${readBar(tp.id, topicShare(tp))}</header>
      ${tp.steps.slice(0, n).map((s, si) => stepHTML(s, si, tp)).join('')}
      ${allShown ? ownHTML(tp) + checkHTML(tp) : `<div class="continue"><button type="button" class="btn-go" data-continue ${needsAnswer(lastStep, n - 1, tp) ? 'disabled' : ''}>${esc(t(U.cont))} →</button></div>`}${wrongHTML(tp)}`;
    const y = window.scrollY;
    layout(body, tp);
    if (!top) window.scrollTo({ top: y, behavior: 'auto' });
  }
  // "Found a mistake?" (C649): one tap, only where the Family app's page is there to send it. The page answers 'wrongsent'.
  // Kept by chapter and lesson: every chapter has a t01.
  function wrongHTML(tp) {
    if (!S.host || !S.canReport) return '';
    return `<div class="row" data-wrongbox aria-live="polite" style="margin-top:16px">${wrongInner(tp)}</div>`;
  }
  function wrongInner(tp) {
    const st = (S.wrong || {})[`${S.ch.chapter_key}.${tp.id}`];
    if (st === 'sent') return `<p class="mini">${esc(t(U.wrongSent))}</p>`;
    return `<button type="button" class="btn" data-wrong ${st === 'sending' ? 'disabled' : ''}>${esc(t(U.wrong))}</button>${st === 'failed' ? `<p class="mini">${esc(t(U.wrongFailed))}</p>` : ''}`;
  }
  function setWrong(chapter, id, st) {
    S.wrong = Object.assign({}, S.wrong, { [`${chapter}.${id}`]: st });
    const tp = S.view === 'topic' && S.ch ? S.ch.topics[S.ti] : null, box = document.querySelector('[data-wrongbox]');
    if (tp && box) box.innerHTML = wrongInner(tp);
  }
  function revealNext() {
    const tp = S.ch.topics[S.ti];
    const p = P();
    p.steps[tp.id] = Math.min(tp.steps.length, (p.steps[tp.id] || 0) + 1); save();
    renderTopic(false);
    const el = document.getElementById(`step-${p.steps[tp.id]}`) || document.getElementById('check');
    if (el) { el.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); if (S.listen && !Say.on) sayStart(); }
  }

  // topic check: draw 5 of 8, prefer unseen items on a retry
  function draw(tp) {
    const pool = tp.check.items.slice();
    const seenIds = (S.seenCheck && S.seenCheck[tp.id]) || [];
    pool.sort((a, b) => (seenIds.includes(a.id) - seenIds.includes(b.id)) || (Math.random() - 0.5));
    const pick = pool.slice(0, tp.check.draw);
    S.seenCheck = S.seenCheck || {}; S.seenCheck[tp.id] = [...new Set(seenIds.concat(pick.map((x) => x.id)))].slice(-6);
    return pick;
  }
  function checkHTML(tp) {
    const foundation = S.ch.class <= 2;
    const prep = S.ch.class === 3;
    const prompt = t(foundation ? U.formativeNote : prep ? U.prepCheckNote : U.checkNote);
    if (!S.check || S.check.tp !== tp.id) {
      const done = passed(tp.id);
      const note = foundation ? U.formativeTried : U.passed;
      const next = foundation || done;
      return '<section class="card" id="check"><h3>✅ ' + esc(t(U.check)) + '</h3>' + teachLine('check', 0) + '<p class="mini">' + esc(prompt) + '</p>' +
        (done ? '<p class="labdone">✓ ' + esc(t(note)) + '</p>' : '') +
        '<div class="row"><button type="button" class="btn-go" data-startcheck>' + esc(t(U.startCheck)) + '</button>' +
        (next && S.ti < S.ch.topics.length - 1 ? '<button type="button" class="btn" data-nexttopic>' + esc(t(U.next)) + ' →</button>' : '') +
        '</div></section>';
    }
    const c = S.check;
    const scores = c.items.map((it) => itemScore(it, c.ns));
    const finished = scores.every((s) => s.done);
    const got = scores.reduce((a, s) => a + s.got, 0);
    let res = '';
    if (finished) {
      // The library link (docs/50 §1a): framed in the Family app, the finished check's chosen options go to the app once,
      // which has the server score them from this chapter's file and keep them as the child's checked answers.
      if (S.host && !c.sent) { c.sent = true; post({ type: 'checked', chapter: S.ch.chapter_key, topic: tp.id, answers: checkAnswers(c) }); }
      const ok = got >= tp.check.pass;
      if ((foundation || ok) && !passed(tp.id)) { P().passed[tp.id] = Date.now(); save(); }
      const message = foundation ? U.formativeDone : (ok ? U.passed : U.again);
      let actions = '';
      if (foundation) {
        actions = (S.ti < S.ch.topics.length - 1 ? '<button type="button" class="btn-go" data-nexttopic>' + esc(t(U.next)) + ' →</button>' : '<button type="button" class="btn-go" data-overview>' + esc(t(U.chOverview)) + '</button>') +
          '<button type="button" class="btn" data-startcheck>' + esc(t(U.tryFresh)) + '</button>';
      } else if (ok) {
        actions = S.ti < S.ch.topics.length - 1 ? '<button type="button" class="btn-go" data-nexttopic>' + esc(t(U.next)) + ' →</button>' : '<button type="button" class="btn-go" data-overview>' + esc(t(U.chOverview)) + '</button>';
      } else {
        actions = '<button type="button" class="btn-go" data-startcheck>' + esc(t(U.tryFresh)) + '</button><button type="button" class="btn" data-jump="0">' + esc(t(U.reviewTopic)) + '</button>';
      }
      res = '<div class="card result" aria-live="polite"><div class="big">' + got + '/' + c.items.length + '</div><p><b>' + esc(fill(t(U.score), { a: got, b: c.items.length })) + '</b></p><p>' + esc(t(message)) + '</p><div class="row" style="justify-content:center">' + actions + '</div></div>';
    }
    return '<section class="card" id="check"><h3>✅ ' + esc(t(U.check)) + '</h3>' + c.items.map((it, i) => '<div style="margin-top:12px"><span class="chip">' + (i + 1) + '/' + c.items.length + '</span>' + itemHTML(it, c.ns) + '</div>').join('') + '</section>' + res;
  }
  // chapter test and the 7-day review
  function openTest() {
    if (!S.ch || !Array.isArray(S.ch.test?.items) || !S.ch.test.items.length) return overview();
    S.view = 'test'; S.test = { ns: 'test' + Date.now() };
    hash(`${S.chFile.replace(/\.json$/, '')}~test`);
    const title = S.ch.class <= 5 ? t(U.chapterCheck) : t(U.test);
    topbar({ title, sub: t(S.ch.title), back: 'overview' });
    renderTest(true);
  }
  function renderTest(top, showResult) {
    const items = S.ch.test.items, ns = S.test.ns;
    const scores = items.map((it) => itemScore(it, ns));
    const left = scores.filter((s) => !s.done).length;
    const got = scores.reduce((a, s) => a + s.got, 0), of = scores.reduce((a, s) => a + s.of, 0);
    let res = '';
    if (showResult && !left) {
      const ok = got / of >= S.ch.test.pass;
      const p = P(); if (!p.test || got / of > p.test.got / p.test.of) { p.test = { got, of, at: Date.now() }; save(); }
      res = `<div class="card result" id="result" aria-live="polite"><div class="big">${Math.round((got / of) * 100)}%</div><p><b>${esc(fill(t(U.score), { a: got, b: of }))}</b></p><p>${esc(t(ok ? U.testPass : U.testAgain))}</p><div class="row" style="justify-content:center"><button type="button" class="btn-go" data-overview>${esc(t(U.chOverview))}</button></div></div>`;
    }
    const headerTitle = S.ch.class <= 5 ? esc(t(U.chapterCheck)) : esc(t(U.test));
    const headerNote = S.ch.class <= 5 ? esc(t(U.chapterCheckNote)) : esc(t(S.canCheck ? U.testNoteCheck : U.testNote));
    const body = `<header class="card"><h1 style="font-size:1.45rem">📝 ${headerTitle}</h1><p class="mini">${headerNote}</p></header>
      ${items.map((it, i) => `<section class="card"><span class="chip">${i + 1}/${items.length} · ${esc(it.type === 'ar' ? 'A–R' : it.type)}</span>${itemHTML(it, ns)}</section>`).join('')}
      ${res || `<div class="continue"><button type="button" class="btn-go" data-finishtest>${esc(t(U.finishTest))}</button></div>${left && showResult ? `<p class="mini" style="text-align:center">${esc(fill(t(U.answerAll), { n: left }))}</p>` : ''}`}`;
    const y = window.scrollY;
    layout(body, null);
    if (!top) window.scrollTo({ top: y, behavior: 'auto' });
    if (res) document.getElementById('result').scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' });
  }
  // "Write your answers" (C670, Classes 3–5): short and long questions the child marks against the model answer. Open at
  // any time, never scored and never a gate; the phone keeps only which ones were compared.
  const writtenItems = () => (S.ch && S.ch.written && S.ch.written.items) || [];
  const writtenDone = () => { const w = P().written || {}; return writtenItems().filter((it) => w[it.id]).length; };
  function openWritten() {
    if (!writtenItems().length) return overview();
    sayHalt();
    S.view = 'written'; S.written = { ns: 'wr' + Date.now() };
    hash(`${S.chFile.replace(/\.json$/, '')}~written`);
    topbar({ title: t(U.written), sub: t(S.ch.title), back: 'overview' });
    renderWritten(true);
  }
  function renderWritten(top) {
    const items = writtenItems(), p = P();
    items.forEach((it) => { const a = S.answers[`${S.written.ns}:${it.id}`]; if (a && a.shown && !(p.written && p.written[it.id])) { p.written = Object.assign({}, p.written, { [it.id]: Date.now() }); save(); } });
    const body = `<header class="card"><h1 style="font-size:1.45rem">✏️ ${esc(t(U.written))}</h1><p class="mini">${esc(t(S.canCheck ? U.writtenNoteCheck : U.writtenNote))}</p></header>
      ${items.map((it, i) => `<section class="card"><span class="chip">${i + 1}/${items.length} · ${esc(t(it.type === 'long' ? U.longQ : U.shortQ))}</span>${(p.stars || {})[it.id] ? ` <span class="chip">${esc(fill(t(U.bestStars), { n: p.stars[it.id] }))}</span>` : ''}${itemHTML(it, S.written.ns)}</section>`).join('')}
      <div class="continue"><button type="button" class="btn-go" data-overview>${esc(t(U.chOverview))}</button></div>`;
    const y = window.scrollY; layout(body, null); if (!top) window.scrollTo({ top: y, behavior: 'auto' });
  }
  function dueReview() {
    const p = P(), week = 7 * 864e5;
    return S.ch.topics.find((x) => p.passed[x.id] && Date.now() - p.passed[x.id] >= week && !(p.reviewed[x.id] && Date.now() - p.reviewed[x.id] < week));
  }
  function openReview(id) {
    const tp = S.ch.topics.find((x) => x.id === id);
    S.view = 'review';
    const items = tp.check.items.slice().sort(() => Math.random() - 0.5).slice(0, 3);
    S.review = { tp: id, items, ns: 'rev' + Date.now() };
    topbar({ title: t(U.remember), sub: t(tp.title), back: 'overview' });
    renderReview(true);
  }
  function renderReview(top) {
    const r = S.review, tp = S.ch.topics.find((x) => x.id === r.tp);
    const done = r.items.every((it) => itemScore(it, r.ns).done);
    if (done) { P().reviewed[r.tp] = Date.now(); save(); }
    const body = `<header class="card remember"><h1 style="font-size:1.4rem">🧠 ${esc(t(U.remember))}</h1><p ${L()}>${esc(t(tp.title))}</p></header>${r.items.map((it) => `<section class="card">${itemHTML(it, r.ns)}</section>`).join('')}${done ? `<div class="continue"><button type="button" class="btn-go" data-overview>${esc(t(U.chOverview))}</button></div>` : ''}`;
    const y = window.scrollY; layout(body, null); if (!top) window.scrollTo({ top: y });
  }
  function rerender() {
    if (S.view === 'topic') renderTopic(false);
    else if (S.view === 'test') renderTest(false);
    else if (S.view === 'review') renderReview(false);
    else if (S.view === 'written') { topbar({ title: t(U.written), sub: t(S.ch.title), back: 'overview' }); renderWritten(false); }
    else if (S.view === 'overview') overview();
    else home();
  }

  // ---------- chrome ----------
  function topbar(o) {
    S.bar = o; setTimeout(postState, 0);
    const top = document.getElementById('top');
    top.innerHTML = `<div class="in">
      ${o.back ? `<button type="button" class="ib" data-back="${o.back}" aria-label="${esc(t(U.back))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M15 5l-7 7 7 7"/></svg></button>` : `<span class="ib" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M6 7h9a3 3 0 0 1 3 3v15a2 2 0 0 0-2-2H6zM26 7h-6a3 3 0 0 0-3 3v15a2 2 0 0 1 2-2h7z" fill="none" stroke="#E8702A" stroke-width="2.2" stroke-linejoin="round"/></svg></span>`}
      <div class="title"><b ${L()}>${esc(o.title)}</b><span ${L()}>${esc(o.sub || '')}</span></div>
      ${o.topic ? `<button type="button" class="ib only-narrow" data-sheet="intopic" aria-label="${esc(t(U.inTopic))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg></button><button type="button" class="ib only-narrow" data-sheet="terms" aria-label="${esc(t(U.terms))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M8 7h7M8 11h7"/></svg></button>` : ''}
      ${canListen() && (o.topic || o.listen) ? listenBtn(!!(S.listen && Say.on)) : ''}
      <div class="lang" role="group" aria-label="${esc(t(U.lang))}"><button type="button" data-lang="en" aria-pressed="${S.lang === 'en'}">EN</button><button type="button" data-lang="hi" aria-pressed="${S.lang === 'hi'}" lang="hi">हिं</button></div>
    </div>`;
  }
  function openSheet(kind) {
    closeSheet();
    const tp = S.view === 'topic' ? S.ch.topics[S.ti] : null;
    const head = kind === 'topics' ? U.topics : kind === 'terms' ? U.terms : U.inTopic;
    const inner = kind === 'topics' ? `<button type="button" class="btn" data-overview style="width:100%;margin-bottom:10px">${esc(t(U.chOverview))}</button>${topicList()}` : kind === 'terms' ? termsHTML(tp) : inTopicHTML(tp);
    document.body.insertAdjacentHTML('beforeend', `<div class="sheet-back" data-closesheet></div><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(t(head))}" ${L()}><div class="grab"></div><header><h3>${esc(t(head))}</h3><button type="button" class="ib" data-closesheet aria-label="${esc(t(U.closeX))}" style="color:var(--ink)">✕</button></header>${inner}</div>`);
    const f = document.querySelector('.sheet button'); if (f) f.focus();
  }
  function closeSheet() { document.querySelectorAll('.sheet, .sheet-back').forEach((x) => x.remove()); }
  function toast(x) { const el = document.createElement('div'); el.className = 'toast'; el.textContent = t(x); document.body.appendChild(el); setTimeout(() => el.remove(), 2400); }
  function zoom(name) {
    document.body.insertAdjacentHTML('beforeend', `<div class="lightbox" role="dialog" aria-modal="true" data-closezoom><img src="${imgBase()}${esc(name)}.webp" alt=""><button type="button" class="ib" data-closezoom aria-label="${esc(t(U.closeX))}">✕</button></div>`);
  }

  // ---------- events ----------
  document.addEventListener('click', (e) => {
    const el = e.target.closest('button, [data-closesheet], [data-closezoom], img[data-zoom], input[data-parent], input[data-rub]');
    if (!el) return;
    const d = el.dataset;
    if (el.matches('input[data-parent]')) { S.parentOpen = el.checked; try { localStorage.setItem(STORE + 'parentOpen', el.checked ? '1' : '0'); } catch (x) {} return overview(); }
    if (el.matches('input[data-rub]')) { const a = S.answers[d.rub] || (S.answers[d.rub] = { shown: true, ticks: [] }); a.ticks[+d.i] = el.checked; return; }
    if (d.closezoom !== undefined) { document.querySelectorAll('.lightbox').forEach((x) => x.remove()); return; }
    if (el.matches('img[data-zoom]')) return zoom(d.zoom);
    if (d.closesheet !== undefined) return closeSheet();
    if (d.lang) { sayHalt(); setLang(d.lang); closeSheet(); topbar(Object.assign({}, S.bar, S.view === 'topic' ? { title: `${t(U.topic)} ${S.ti + 1} ${t(U.of)} ${S.ch.topics.length}`, sub: t(S.ch.topics[S.ti].title) } : S.view === 'overview' ? { title: `${t(U.chapter)} ${S.ch.number}`, sub: t(S.ch.title) } : S.view === 'home' ? { title: t(U.brand), sub: bookLabel() } : {})); rerender(); whereAmI(); return; }
    if (d.ch) return openChapter(d.ch);
    if (d.back) { closeSheet(); sayHalt(); return d.back === 'home' ? (hash(''), home()) : overview(); }
    if (d.overview !== undefined) { closeSheet(); return overview(); }
    if (d.topic !== undefined) { closeSheet(); return openTopic(+d.topic); }
    if (d.sheet) return openSheet(d.sheet);
    if (d.nexttopic !== undefined) return openTopic(S.ti + 1);
    if (d.prevtopic !== undefined) return openTopic(S.ti - 1);
    if (d.mode) { sayHalt(); S.mode = d.mode; renderTopic(false); return sayStart(); }
    if (d.wrong !== undefined) { const id = S.ch.topics[S.ti].id; setWrong(S.ch.chapter_key, id, 'sending'); return post({ type: 'wrong', chapter: S.ch.chapter_key, topic: id }); }
    if (d.continue !== undefined) return revealNext();
    if (d.listen !== undefined) return sayToggle();
    if (d.jump !== undefined) { closeSheet(); const tgt = d.jump === 'check' ? document.getElementById('check') : document.getElementById(`step-${d.jump}`); if (tgt) tgt.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); else if (d.jump === 'check') { S.mode = 'read'; renderTopic(false); const c = document.getElementById('check'); if (c) c.scrollIntoView(); } return; }
    if (d.frame) { S.frames[d.frame] = +d.f; return renderTopic(false); }
    if (d.hint) { S.hints[d.hint] = true; return renderTopic(false); }
    if (d.openlab) { sayHalt(); S.openLab = d.openlab; renderTopic(false); const f = document.querySelector('iframe.labframe'); if (f) f.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' }); return; }
    if (d.closelab !== undefined) { S.openLab = null; return renderTopic(false); }
    if (d.item !== undefined && d.o !== undefined) {
      if (S.answers[d.item] != null) return;
      S.answers[d.item] = +d.o;
      const box = el.closest('[data-box]');
      const it = findItem(d.item);
      if (it) {
        const part = d.item.includes('#') ? it.parts[+d.item.split('#')[1]] : it.type === 'ar' ? { options: U.arOpts, answer: it.answer, why: it.why } : it;
        const wrap = el.closest('.opts');
        wrap.outerHTML = optsHTML(part, d.item, +d.o);
        if (S.listen && !Say.on) { const w = box && box.querySelector('.why'); if (w) sayWhy(w); else sayStart(); }
      }
      afterAnswer(); return;
    }
    if (d.mic) return micTap(d.mic);
    if (d.checkAnswer) return checkAnswer(d.checkAnswer);
    if (d.clear) { const a = answerOf(d.clear), ta = document.querySelector(`[data-ta="${CSS.escape(d.clear)}"]`); a.text = ''; a.note = null; if (ta) { ta.value = ''; ta.focus(); } return redrawBox(d.clear); }
    if (d.model) { const a = S.answers[d.model] || (S.answers[d.model] = { ticks: [] }); a.shown = true; const ta = document.querySelector(`[data-ta="${CSS.escape(d.model)}"]`); if (ta) a.text = ta.value; afterAnswer(true); return; }
    if (d.startcheck !== undefined) { const tp = S.ch.topics[S.ti]; S.check = { tp: tp.id, items: draw(tp), ns: 'chk' + Date.now() }; renderTopic(false); const c = document.getElementById('check'); if (c) c.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); return; }
    if (d.test !== undefined) return openTest();
    if (d.written !== undefined) return openWritten();
    if (d.finishtest !== undefined) { document.querySelectorAll('[data-ta]').forEach((ta) => { const a = S.answers[ta.dataset.ta]; if (a) a.text = ta.value; }); return renderTest(false, true); }
    if (d.review) return openReview(d.review);
    if (d.later) { P().reviewed[d.later] = Date.now() - 6 * 864e5; save(); return overview(); }
  });
  document.addEventListener('input', (e) => { const ta = e.target.closest('[data-ta]'); if (ta) { const a = S.answers[ta.dataset.ta] || (S.answers[ta.dataset.ta] = { ticks: [] }); a.text = ta.value; } });
  document.addEventListener('change', (e) => {
    if (e.target && e.target.id === 'book-select') {
      sayHalt();
      BOOK = e.target.value;
      S.idx = null;
      history.replaceState(null, '', '?book=' + encodeURIComponent(BOOK));
      return home();
    }
  });
  function afterAnswer(rerenderAll) {
    if (S.view === 'topic') {
      const c = document.querySelector('[data-continue]'); if (c) c.disabled = false;
      if (S.check || rerenderAll) renderTopic(false);
    } else if (S.view === 'test' && rerenderAll) renderTest(false);
    else if (S.view === 'review') renderReview(false);
    else if (S.view === 'written' && rerenderAll) renderWritten(false);
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeSheet(); document.querySelectorAll('.lightbox').forEach((x) => x.remove()); } });
  window.addEventListener('message', (e) => {
    const m = e.data || {};
    if (e.origin !== location.origin) return;
    if (m.source === 'nca-book') {
      if (m.type === 'hello') {
        S.host = true; S.tutor = !!m.tutor;
        const nm = cleanName(m.name);
        const canReport = m.report === true, canCheck = m.check === true, canMic = m.mic === 'on' || m.mic === 'ask' ? m.mic : null;
        if (nm !== S.name || canReport !== !!S.canReport || canCheck !== !!S.canCheck || canMic !== (S.canMic || null)) { S.name = nm; S.canReport = canReport; S.canCheck = canCheck; S.canMic = canMic; if (['overview', 'topic', 'test', 'written'].includes(S.view)) rerender(); }
        if (S.bar) topbar(S.bar); whereAmI(); postState();
      }
      else if (m.type === 'now') onNow(m.id, m.i, m.word || null);
      else if (m.type === 'wrongsent' && typeof m.chapter === 'string' && typeof m.topic === 'string') setWrong(m.chapter, m.topic, m.ok === true ? 'sent' : 'failed');
      else if (m.type === 'mic' && typeof m.id === 'string') onMic(m);
      else if (m.type === 'heard' && typeof m.id === 'string' && typeof m.text === 'string') onHeard(m.id, m.text);
      else if (m.type === 'reviewed' && typeof m.id === 'string') onReviewed(m);
      else if (m.type === 'end') onEnd(m.id);
      else if (m.type === 'novoice') { if (Say.on) sayHalt(true); toast(U.noVoice); }
      else if (m.type === 'stopped') { if (m.id === Say.id && Say.on) sayHalt(true); }
      else if (m.type === 'toggle') { if (S.view === 'topic' || S.view === 'overview') sayToggle(); }
      else if (m.type === 'readfrom') { if (S.view === 'topic' && S.ch && Number.isInteger(m.step) && Number.isInteger(m.sent) && m.step >= 0 && m.sent >= 0) sayStep(m.step, m.sent); }
      return;
    }
    if (m.source !== 'nca-labs') return;
    const f = [...document.querySelectorAll('iframe.labframe')].find((x) => x.contentWindow === e.source);
    if (m.type === 'height' && f) f.style.height = Math.min(Math.max(560, m.height + 8), 1800) + 'px';
    if (m.type === 'done' && S.ch) { P().labs[m.id] = Date.now(); save(); const st = f && f.closest('.step'); if (st && !st.querySelector('.labdone')) st.insertAdjacentHTML('beforeend', `<p class="labdone">✓ ${esc(t(U.labDone))}</p>`); }
    // A question from a lab's tutor drawer goes on to the Family tutor with where the child is.
    if ((m.type === 'ask' || m.type === 'tutor') && f && S.ch && !(S.host && S.tutor)) { try { f.contentWindow.postMessage({ source: 'nca-reader', type: 'asked', ok: false }, location.origin); } catch (x) {} }
    if ((m.type === 'ask' || m.type === 'tutor') && f && S.ch && S.host && S.tutor) {
      const tp = S.ch.topics[S.ti];
      post({ type: 'ask', open: m.type === 'tutor', question: String(m.question || '').slice(0, 400), context: String(m.context || '').slice(0, 400), lab: String(m.id || ''), chapterKey: S.ch.chapter_key, chapter: t(S.ch.title), topicId: tp ? tp.id : '', topic: tp ? t(tp.title) : '', lang: S.lang });
      try { f.contentWindow.postMessage({ source: 'nca-reader', type: 'asked', ok: true }, location.origin); } catch (x) {}
    }
  });
  // Tell the framing page we are here (it may not be listening yet: say it again until it answers).
  if (window.parent !== window) { let tries = 0; const hi = () => { if (S.host || tries++ > 12) return; post({ type: 'ready' }); setTimeout(hi, 700); }; hi(); }
  window.addEventListener('pagehide', () => { try { if (canSpeak && !S.host) speechSynthesis.cancel(); } catch (e) {} });

  // ---------- start ----------
  document.documentElement.lang = S.lang;
  const h = decodeURIComponent(location.hash.slice(1));
  if (h) {
    const [file, sub] = h.split('~');
    // C657: the book's list and the chapter are asked for together; the chapter does not wait for the list.
    Promise.all([loadIndex().catch(() => null), openChapter(file + '.json', null)]).then(() => {
      if (!S.ch) return;
      if (sub === 'test') openTest();
      else if (sub === 'written') openWritten();
      else if (sub) { const i = S.ch.topics.findIndex((x) => x.id === sub); if (i >= 0) { S.asked = `${S.ch.chapter_key}~${sub}`; openTopic(i); } }
    }).catch(() => home());
  } else home();
})();
