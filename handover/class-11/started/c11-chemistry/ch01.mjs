import { chapter } from '../../skills/netcyber-content/scripts/author.mjs';
import { t1, t2, labsA } from './ch01a.mjs';
import { t3, t4, labsB } from './ch01b.mjs';
import { t5, t6, labsC } from './ch01c.mjs';
import { t7, t8, labsD } from './ch01d.mjs';
import { t9, test, labsE } from './ch01e.mjs';
chapter({ key: 'u.c11.chemistry.kech1.ch01', title: 'Some Basic Concepts of Chemistry || रसायन विज्ञान की कुछ मूल अवधारणाएँ',
  big_idea: 'Atoms are far too small to count, so chemists weigh them. The mole joins the balance to the number of particles. || परमाणु इतने छोटे हैं कि गिने नहीं जा सकते, इसलिए रसायनज्ञ उन्हें तौलते हैं। मोल तराज़ू को कणों की संख्या से जोड़ता है।',
  outcomes: ['Classify matter and measure it with SI units and correct significant figures || द्रव्य को बाँट पाओगे और उसे SI मात्रक और सही सार्थक अंकों में नाप पाओगे', 'Use the laws of chemical combination and Dalton’s theory || रासायनिक संयोजन के नियम और डाल्टन का सिद्धांत लगा पाओगे', 'Move between mass, moles and number of particles || द्रव्यमान, मोल और कणों की संख्या के बीच आ-जा पाओगे', 'Find formulas, reacting masses and concentrations || सूत्र, अभिक्रिया के द्रव्यमान और सांद्रता निकाल पाओगे'],
  hook: { scene: 'A fever tablet holds 500 mg of medicine. The machine that pressed it cannot see a single molecule, and yet every tablet in the strip carries almost the same number of them. || बुख़ार की एक गोली में 500 mg दवा है। जिस मशीन ने उसे दबाया, वह एक भी अणु नहीं देख सकती, फिर भी पत्ते की हर गोली में अणुओं की संख्या लगभग बराबर है।', question: 'How do you count what you can never see? || जिसे कभी देख नहीं सकते, उसे गिनोगे कैसे?', answered_in: 't09' },
  topics: [t1, t2, t3, t4, t5, t6, t7, t8, t9], test, labs: [...labsA, ...labsB, ...labsC, ...labsD, ...labsE],
  keep: {}, imageTopics: { 1.1: '1.2' } });
