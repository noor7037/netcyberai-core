import { chapter } from './kit.mjs';
import { t1, t2, labsA } from './ch03a.mjs';
import { t3, t4, labsB } from './ch03b.mjs';
import { t5, t6, labsC } from './ch03c.mjs';
import { t7, labsD, test } from './ch03d.mjs';
chapter({ key: 'u.c11.physics.keph1.ch03', title: 'Motion in a Plane || समतल में गति',
  big_idea: 'In a plane, motion has a size and a direction, so we use vectors. Split it along two perpendicular axes and it becomes two easy straight-line motions that share one clock. || समतल में गति का परिमाण भी है और दिशा भी, इसलिए हम सदिश लेते हैं। उसे दो लंबवत अक्षों में बाँट दो, तो वह दो आसान सीधी गतियाँ बन जाती है जिनकी घड़ी एक है।',
  outcomes: ['Add, subtract and resolve vectors by drawing and by components || चित्र और घटकों से सदिश जोड़, घटा और तोड़ पाओगे', 'Find velocity and acceleration in a plane || समतल में वेग और त्वरण निकाल पाओगे', 'Derive and use the results for projectile motion || प्रक्षेप्य गति के नतीजे निकालकर इस्तेमाल कर पाओगे', 'Explain and calculate centripetal acceleration || अभिकेंद्र त्वरण समझा और निकाल पाओगे'],
  hook: { scene: 'In the school break, friends hold a contest: who can throw a cricket ball the farthest? The strongest boy throws almost straight at the sky. A smaller girl throws at a slant, and her ball lands farther. || आधी छुट्टी में दोस्तों में शर्त लगती है: क्रिकेट की गेंद सबसे दूर कौन फेंकेगा? सबसे ताक़तवर लड़का लगभग सीधा आसमान की तरफ़ फेंकता है। उससे छोटी लड़की तिरछा फेंकती है, और उसकी गेंद ज़्यादा दूर गिरती है।', question: 'What besides strength decides how far a ball goes? || ताक़त के अलावा और क्या तय करता है कि गेंद कितनी दूर जाएगी?', answered_in: 't06' },
  topics: [t1, t2, t3, t4, t5, t6, t7], test, labs: [...labsA, ...labsB, ...labsC, ...labsD], keep: {}, imageTopics: { 3.1: '3.2' } });
