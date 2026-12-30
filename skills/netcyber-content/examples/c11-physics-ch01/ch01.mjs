import { chapter } from '../../scripts/author.mjs';
import { t1, t2, t3, t4, labsA } from './ch01a.mjs';
import { t5, t6, t7, t8, labsB, test } from './ch01b.mjs';
chapter({ key: 'u.c11.physics.keph1.ch01', title: 'Units and Measurements || मात्रक और मापन',
  big_idea: 'A measurement is a number, a unit and an honest statement of how well you know it. Dimensions let you test and even find a formula. || माप में एक संख्या, एक मात्रक और यह ईमानदार जानकारी होती है कि तुम उसे कितना अच्छी तरह जानते हो। विमाओं से सूत्र को जाँच सकते हो, और निकाल भी सकते हो।',
  outcomes: ['Use SI units and convert between systems || SI मात्रक इस्तेमाल करके एक पद्धति से दूसरी में बदल पाओगे', 'Report results with the right significant figures and uncertainty || सही सार्थक अंक और अनिश्चितता के साथ परिणाम लिख पाओगे', 'Write the dimensional formula of a physical quantity || किसी भौतिक राशि का विमीय सूत्र लिख पाओगे', 'Test equations and find simple formulas with dimensions || विमाओं से समीकरण जाँच और आसान सूत्र निकाल पाओगे'],
  hook: { scene: 'In September 1999 a spacecraft reached Mars after a journey of nine months, and was lost. One team had sent numbers in pound-force second. The other team read them as newton second. || सितंबर 1999 में एक अंतरिक्ष यान नौ महीने के सफ़र के बाद मंगल पहुँचा, और खो गया। एक टीम ने संख्याएँ पाउंड-बल सेकंड में भेजी थीं। दूसरी टीम ने उन्हें न्यूटन सेकंड समझा।', question: 'Every number was correct. How can a correct number lose a spacecraft? || हर संख्या सही थी। सही संख्या से यान कैसे खो सकता है?', answered_in: 't07' },
  topics: [t1, t2, t3, t4, t5, t6, t7, t8], test, labs: [...labsA, ...labsB],
  keep: { 'vernier-sigfigs': '1.3', 'screw-gauge-hair': '1.3', 'pendulum-dimensions': '1.6.2' }, imageTopics: { 1.6: '1.6.2' } });
