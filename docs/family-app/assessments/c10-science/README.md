# Class 10 Science — board paper 1 (2026-27)

Built 2026-12-22 for the CBSE Class X Science (086) build. Three files:

- `paper-01.md` — the full paper, 39 questions, 80 marks, bilingual (English and Hindi), with the shape stated in its own header.
- `paper-01-marking-scheme.md` — the marking scheme, with the marks arithmetic table at the end.
- `README.md` — this file.

## Where the shape comes from

| What | Source | Read |
|---|---|---|
| Paper shape: 39 questions, sections A Biology 30, B Chemistry 25, C Physics 25; 16 MCQ + 4 assertion-reason at 1 mark, 6 at 2, 7 at 3, 3 case-based at 4, 3 long at 5 = 80; internal choice about 33 per cent | CBSE Sample Question Paper, Class X 2026-27, Science (Code 086): https://cbseacademic.nic.in/web_material/SQP/ClassX_2026_27/Science-SQP.pdf | 2026-12-22 |
| Marking conventions, sub-part marks, and the "any other correct wording" allowance | CBSE Marking Scheme, same paper: https://cbseacademic.nic.in/web_material/SQP/ClassX_2026_27/Science-MS.pdf | 2026-12-22 |
| Unit marks (I 25, II 25, III 12, IV 13, V 5) and the syllabus content, including what is formative only | CBSE Secondary Curriculum 2026-27, Science: https://cbseacademic.nic.in/web_material/CurriculumMain27/SecPart1/Science_SecP1_2026-27.pdf, pages 4-6 | 2026-12-22 |

The paper was NOT built to the "20 MCQ + 6 assertion-reason + 7 × 2 + 3 × 3 + 3 × 5 + 3 × 4" pattern: that pattern sums to 76, and the 2026-27 SQP does not use it.

## Syllabus decisions

- **Not asked anywhere:** Periodic Classification of Elements and Evolution (the curriculum prints both inside the block of topics "assessed only formatively", pages 4-5, and the Note for Teachers on page 6 repeats it for Periodic Classification).
- **Not asked:** the colour of the Sun at sunrise and sunset, which the curriculum excludes by name on page 6. The paper asks about the blue sky and the rainbow instead.
- **Not asked:** the boxed reading on motor, electromagnetic induction and the electric generator (formative only, page 6).
- **Asked:** Heredity (Q14, Q15) and magnetic effects of current (Q37; the fuse and earth-wire parts of Q38). The curriculum's Note for Teachers says "Heredity and Evolution" and "Electric Effects of Electric Current" will not be assessed, but the 2026-27 SQP examines both (its Q15, Q36 and Q38). Where the note and the paper disagree this paper follows the paper, because the paper is what gets marked.

## What is checked, and what is not

Checked:
- 39 questions; marks per section A 30, B 25, C 25; total 80. Re-derived by script from the paper file, not typed.
- Every numerical answer worked independently and written into the marking scheme: Q35 (mirror formula, m = −0.5, h′ = −2.5 cm), Q36 (2 Ω, 6 A, 2 A), Q39B (4.55 A, 48.4 Ω), Q31 (4 A), Q30 (15 cm), Q34A (40 cm), Q28 (2Ca(OH)2 + 2Cl2 → Ca(OCl)2 + CaCl2 + 2H2O), Q25 (3Fe + 4H2O → Fe3O4 + 4H2).
- Every MCQ and assertion-reason key checked against the science, not against a template.
- Hindi: written to the reader's Hindi conventions and run through the repo's own word lists from `reader/scripts/check.mjs` (banned bookish words and the spoken-Hindi substitutions); zero hits. Numbers in Hindi match the English.

Not checked:
- No native Hindi speaker has read the Hindi. It is machine-checked for banned words, script and number parity, and nothing more.
- No diagrams are drawn in this file. Q16A and Q29A ask the pupil to draw and label; the marking scheme says what the diagram must show.
- The paper is not loaded into the app's paper bank. `docs/36_PAPERS_BUBBLES_ONLINE.md` generates papers from an exam-type blueprint and a question bank; this file is the reference paper and the marking scheme, and the blueprint shape it records is what an exam-type blueprint should be set to.
