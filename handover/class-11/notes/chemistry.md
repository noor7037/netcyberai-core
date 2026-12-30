# Class 11 Chemistry: builder notes (branch claude/c11-chemistry)

## CBSE 2026-27 against our list
Source, opened and read 23 Dec 2026 (Class XI course structure, pages 2-3):
https://cbseacademic.nic.in/web_material/CurriculumMain27/SecPart2/Chemistry_SecP2_2026-27.pdf
- Units 1-9 (70 marks: 7, 9, 6, 7, 9, 7, 4, 11, 10) match kech1 ch01-06 and kech2 ch07-09. No gap there.
- **s & p Block Elements and The Gaseous State ARE in the syllabus**, but a note says they are assessed only formatively
  (no marks in the summative paper) and that schools can teach them inside existing chapters.
  - s & p block: electronic configuration, atomic and ionic radii, ionization enthalpy, hydration enthalpy, general trends in
    physical and chemical properties across periods and down groups, unique behaviour of the first element in each group.
  - Gaseous state: qualitative treatment of the gas laws, ideal gas equation, deviations from it.
- The note says NCERT material "is enclosed", but this 15-page PDF does not hold it and gives no separate link to it. The current
  kech1/kech2 do not have it. So there is no source text yet: both are **blocked** until the lead supplies the source.
  They have no key in chapters.csv; none invented.


## Chapters done
- kech1 ch01, Some Basic Concepts of Chemistry: 9 topics, 72 topic questions, 20 test questions (37 marks), 15 labs (1 sorting), 23 or so diagrams. Source: content-inbox/c11-chemistry/ch01*.mjs in the chemistry worktree (git-ignored).

## New templates (labs/templates/)
factorchain (unit factors), reactionbench (mass, moles, gas volume, limiting reagent), isotopemix (average atomic mass), molebench (mass to moles), formulafinder (per cent to formula), solutionbench (per cent, molality, molarity, dilution). All can be used again by Class 12 and by later Class 11 chapters.

## Dropped old labs
The old ch01 labs were replaced. temperature-scales kept its id and was rewritten.

## NCERT slips; the lesson uses the right values
- Problem 1.8 prints 1250 - 75.5; it should be 1250 - 175.5 = 1074.5 g (2.79 m).
- The prefix for 10^21 is printed zeta; it is zetta.
- Hydrogen in water: 2.016 / 18.02 = 11.19% (book 11.18).
- The box on the platinum-iridium kilogram is out of date; the same chapter's table has the Planck-constant definition.
- Problem 1.5: with unrounded moles the ammonia is 56.2 kg; the book rounds on the way to 56.1 kg. The lesson states both.

## Doubts for the lead
- The catalogue CSV has only unit rows for Chemistry (cbse.c11.chemistry.u1 to u11), and check_books accepts only chapter rows, so book.json has no catalog mapping. Chapter rows are needed to link it to the syllabus (Class 12 Chemistry has the same gap).
- labs/index.json, labs/catalogue.json and books.json must be rebuilt by the lead: six templates and one book are new.
- 6 bookish words remain (counted advisory only), mostly NCERT terms such as saral anupat.
