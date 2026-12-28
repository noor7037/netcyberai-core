# Class 10 Science — where the curriculum and the paper disagree

One line per chapter, so the discrepancy is on the record instead of being silently resolved in one direction. Sources: CBSE Secondary Curriculum 2026-27, Science (https://cbseacademic.nic.in/web_material/CurriculumMain27/SecPart1/Science_SecP1_2026-27.pdf, pages 4-6) and the CBSE Sample Question Paper Class X 2026-27 Science (https://cbseacademic.nic.in/web_material/SQP/ClassX_2026_27/Science-SQP.pdf). Read 2026-12-22.

The curriculum's Note for Teachers (page 6) says: "The topics Periodic Classification of Elements; Heredity and Evolution; and Electric Effects of Electric Current will not be assessed in the year-end examination." The SQP examines two of the three named items. Where they disagree, this build follows the SQP, because the paper is what gets marked.

- **Periodic Classification of Elements** (catalog `cbse.c10.science.u1.ch02`, no reader): formative only. Printed inside the "assessed only formatively" block on page 4 and named again in the Note for Teachers; no SQP question touches it. Kept as a catalog row, no reader built.
- **Evolution** (catalog `cbse.c10.science.u2.ch05`, no reader): formative only, same block on page 5 and named in the Note as part of "Heredity and Evolution"; no SQP question touches it. Kept as a catalog row, no reader built.
- **Heredity** (reader ch08): examined. The Note's "Heredity and Evolution" would read as excluding it, but SQP Q15 carries a 4-mark Mendelian case study on pea plants and SQP Q10/Q14 test inheritance; the chapter stays fully taught and examined.
- **Magnetic effects of current** (reader ch12, catalog `cbse.c10.science.u4.ch01`): examined. The Note's "Electric Effects of Electric Current" would read as excluding it, but SQP Q36 (3 marks, right-hand thumb rule) and Q38 (4 marks, solenoid door lock) both test it; the chapter stays fully taught and examined.
- **The Human Eye and the Colourful World** (reader ch10): the syllabus excludes "colour of the sun at sunrise and sunset" by name (page 6). The chapter's topic t08 carried an assertion-reason item on the red Sun at sunrise and sunset; it was replaced on 2026-12-22 with an item on the blue sky (same topic, allowed content). The chapter's other content on scattering and dispersion is in the syllabus.
- **Electricity** (reader ch11, catalog `cbse.c10.science.u4.ch02`): in syllabus Unit IV, not Unit III. Unit III carries 12 marks and Unit IV 13; the three physics chapters of this build span both units.

## Assertion-reason items: the key is the code

Every AR item in these 13 chapters carries `assertion`, `reason`, `answer` and `why`, and **no `options` array**. The reader supplies the four standard options, so the answer index IS the CBSE code and nothing else:

0 = both A and R true, and R explains A
1 = both A and R true, but R does not explain A
2 = A true, R false
3 = A false, R true

`check.mjs` validates the shape of an AR item but not this mapping, so a key edit that ignores it passes the gate and marks a pupil wrong. Any rekey must rewrite the four `why` entries to argue the new code, and the reason itself should be changed so that the new code is true rather than only the index moving.

Recorded 2026-12-22 after rekeying ch01, ch05, ch08 and ch10, which had been all code 0.

## Deliberate imbalances, not to be "fixed" later

ch05 t03.check[5] ("Why is the tube with only starch and no saliva used?"): the key is "To compare with the saliva tube", 11 characters longer than its distractors. It had been shortened to "As a comparison" during the length pass, which is not a choosable answer, so it was restored. Leave it long. A later pass that trims it back is re-introducing a stub.

## Hindi vocabulary, 2026-12-22

The book used transliterated English as Hindi throughout. Replaced, with the gate run after each:
- "स्टेप" -> "चरण", 324 occurrences.
- standalone "टेस्ट" -> "परीक्षण", 106 occurrences.
- "टेस्ट ट्यूब" / "टेस्ट ट्यूबें" -> "परखनली" / "परखनलियाँ", 222 occurrences, plural where a numeral (दो, तीन) precedes. 15 duplicated "परखनली (परखनली)" glosses cleaned afterwards.

## Accepted stemnear finding, ch12 t02-g1 / t02-q2

The two items are "Outside a bar magnet, magnetic field lines run..." (key: from the north pole to the south pole) and "Inside a bar magnet, the field lines run..." (key: from the south pole to the north pole). The checker flags them because the stems share almost every word and the keys share almost every word; the answers are deliberately opposite, and testing that contrast is the point of the section. Read and kept as a pair. Do not "fix" it by changing either answer.

## Instrument guard

stemdup2 and stemnear were run only after their self-tests passed. Every count in this file came from a run whose distinct-stem total was printed, so a zero is attributable to a real walk rather than to a path that did not open.
