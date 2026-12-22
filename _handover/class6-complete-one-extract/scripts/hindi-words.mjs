// Hindi word lists shared by both checkers. One object, imported by reader/scripts/check.mjs and
// labs/scripts/check.mjs, so a banned or bookish word cannot be refused in a reader and accepted in a lab.
// A second copy is how the two lists drift apart (18 Dec 2026).
export const BANNED_HI = ['फाटक', 'प्रयोगशाला', 'अध्याय परीक्षा', 'आदर्श उत्तर', 'हल-और-परीक्षण', 'धूसर', 'प्रायः', 'गहरी बोतल', 'रंग का रंग', 'अधोलेख', 'चकाचौंध', 'स्वयं', 'आवश्यक', 'वायुरोधी', 'धूम-कक्ष', 'धुआँ-कक्ष', 'बहुविकल्पी', 'उत्तीर्ण', 'सम्पर्क', 'गतिविधि', 'पीछा करो', 'शुभ संख्या'];
export const SPOKEN_HI = { 'केवल': 'सिर्फ़', 'प्रत्येक': 'हर', 'अधिक': 'ज़्यादा', 'सरल': 'आसान', 'कठिन': 'मुश्किल', 'भोजन': 'खाना', 'वृक्ष': 'पेड़', 'पुष्प': 'फूल', 'नेत्र': 'आँख', 'विद्यालय': 'स्कूल', 'पाठशाला': 'स्कूल', 'सहायता': 'मदद', 'प्रयास': 'कोशिश', 'आरंभ': 'शुरू', 'समाप्त': 'ख़त्म', 'एवं': 'और', 'तथा': 'और', 'किंतु': 'लेकिन', 'परंतु': 'लेकिन', 'अतः': 'इसलिए', 'द्वारा': 'से', 'उपरोक्त': 'ऊपर वाला', 'निम्नलिखित': 'नीचे दिए', 'यद्यपि': 'हालाँकि', 'अत्यंत': 'बहुत', 'हेतु': 'के लिए', 'संपूर्ण': 'पूरा' };
// A technical compound is not a register choice: अधिक कोण is the standard Hindi for an obtuse angle and sits beside
// न्यून कोण and समकोण, with no spoken alternative to substitute. Exempt the compound before the word is tested, so the
// list keeps refusing अधिक as prose while leaving the geometry term alone (18 Dec 2026).
// Words kept out of the everyday-Hindi scan because the everyday word would delete the teaching.
// 'के द्वारा' is here because grammar teaches it as the instrumental case-form itself: the line
// reads "साधन: से, के द्वारा (करण)", so 'fixing' it to से would remove half the lesson (main's ruling, 08:50).
export const TECH_HI = ['अधिक कोण', 'अधिक कोणों', 'अधिक कोणीय', 'अधिक अंश', 'संपूर्ण कोण', 'वंश-वृक्ष', 'जीवन-वृक्ष', 'के द्वारा'];
export const stripTech = (hi) => TECH_HI.reduce((acc, x) => acc.split(x).join(' '), String(hi));
export const spokenHits = (hi) => Object.keys(SPOKEN_HI).filter((w) => new RegExp(`(?<![\u0900-\u097F])${w}(?![\u0900-\u097F])`).test(stripTech(hi)));
