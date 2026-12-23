# Ready-to-paste prompts: chapter, topic and lab (Classes 4–6)

**Who / for whom / what:** Claude Code (build lead), 15 Dec 2026, for Noor and for whoever hands Class 4–6 work to an
outside AI. Three prompts to paste (a whole chapter, one topic, one lab) and a worked example from a real chapter.
**How to work:** fill the `{…}` fields from the class file (`CLASS_4.md`, `CLASS_5.md`, `CLASS_6.md`); never let the AI
choose chapters or keys itself. Use one AI to write and a different one to review
(`docs/family-app/prompts/content-factory/REVIEW.md`). An AI that can open the repository uses the
`netcyber-content` skill; a chat-only AI gets the files listed under "Attach".

---

## 1. Chapter prompt (one chapter, start to finish)

**Attach (chat-only AIs):** `00_UNIVERSAL.md`, `01_LANGUAGE_HINGLISH.md`, the class file, `reader/CONTRACT.md`,
`labs/CONTRACT.md`, `docs/family-app/handover/LESSONS.md`, `skills/netcyber-content/assets/example-topic.json`,
`skills/netcyber-content/assets/example-labs.json`, `examples/c04-mathematics-ch05-t01.json` (this folder),
`skills/netcyber-content/references/lab-library.md`, the chapter's lab file `labs/defs/c0N/<subject>/<key>.json`, and the
NCERT chapter PDF.

```text
You are building one chapter of NetCyberAI's Family app for Indian children: a bilingual (English and city Hinglish)
interactive chapter that teaches like a patient one-to-one teacher, not like a textbook. You write data (JSON), not
app code. Strict checkers will test your files and a reviewer will re-solve every answer.

THE CHAPTER
- Class: {CLASS}            Subject: {SUBJECT_ID}            Book: {BOOK_TITLE} ({BOOK_CODE})
- Chapter key: {CHAPTER_KEY}      Number: {CHAPTER_NO}      Title: {TITLE}
- Band: {Preparatory (Classes 4–5) | Middle (Class 6)} — follow 00_UNIVERSAL.md §4 exactly.
- Starting topics (keep each topic's NCERT id in "ncert"):
{PASTE THE CHAPTER'S TOPIC LINES FROM THE CLASS FILE}
- NCERT text: {TEXT FILE OR "the attached PDF"}. Read it; never copy a sentence, figure or exercise.

READ FIRST, IN ORDER
00_UNIVERSAL.md, 01_LANGUAGE_HINGLISH.md, the class file, reader/CONTRACT.md, labs/CONTRACT.md, LESSONS.md, the two
example files, the lab file of this chapter. Where the contract and 00_UNIVERSAL.md differ on format, the contract
wins; on language, 01_LANGUAGE_HINGLISH.md wins.

WORK IN THIS ORDER (00_UNIVERSAL.md §3)
1. Research: list every NCERT section, activity (real number), exercise theme, new word, and the mistakes children
   of Class {CLASS} make on this chapter.
2. Plan (PLAN.md): the topics; per topic the hook, the full-topic diagram(s) with every key term placed, the lab or
   the honest one-line reason for none, the worked example (where the band needs it), the misconception, the 8 check
   items by outcome and Bloom level; the chapter hook and the topic that answers it; the chapter check blueprint.
   TERMS.md: one line per concept — English term, Hindi-mode word, gloss in both languages.
3. Labs: rewrite the starter labs to TERMS.md and city Hinglish, fix weak ones, add missing ones; every do-step's
   target and expect must be declared by the template for your config.
4. Topics: one at a time, English below the class level first, then Hindi written fresh.
5. Chapter check.
6. Self-review with the QA checklist (00_UNIVERSAL.md §10). Solve every item twice.

NON-NEGOTIABLE
- Every topic: at least one animated full-topic SVG diagram on a ~360-wide viewBox, labels 13+, every word a
  <text data-t> label with {en, hi}, every key term (terms[].en) shown, a CSS prefix unique to the diagram.
- A lab in at least 70% of topics, placed after the idea is explained.
- Every option of every question has its own "why": the right one says why it is right; each wrong one names the
  thinking that leads there and corrects it. Exactly one right option. No answer position above 35% of the chapter.
- Hindi: city Hinglish. Subject terms in English letters, exactly as in TERMS.md, inside the Hindi sentence ("हर
  fraction के दो हिस्से होते हैं"), never spelt in Devanagari and never in brackets; everyday Hindi around them; तुम;
  digits and units as in English; no bookish words.
- No LaTeX, no Markdown in strings, no web address anywhere, no greetings or child's name, no screen notes
  ("tap here"), no founder image names (none exist for Class {CLASS}), nothing unsafe, nothing copied, no invented
  facts. Indian contexts, names from every region, any gender in any role.
- Class 4–5: no exam talk, no assertion-reason, no short/long answers. Class 6: no exam tips (no board exam).

OUTPUT
- If you can open the repository: write reader/content/c{NN}/{SUBJECT_ID}/{CHAPTER_KEY}.json and
  labs/defs/c{NN}/{SUBJECT_ID}/{CHAPTER_KEY}.json, run every command in 00_UNIVERSAL.md §8 until all are clean, and
  paste their output into the pull request. Never merge, never push to main.
- If you are in a chat: answer in parts, each one complete JSON in one code block, with the file name above it, and
  wait for "next" between parts:
  1) PLAN.md and TERMS.md, then the chapter file without topics[].steps, topics[].check and test;
  2) t01.json, t02.json … one full topic object per reply (end at a step boundary if it is too long, and continue);
  3) test.json  { "pass": …, "items": [ … ] };
  4) the labs file, and lab_requests.json if a needed lab template does not exist.
  Never shorten or skip a part to save space.
- End with an honest list: what you are unsure about, any lab you could not build, any NCERT activity not covered.
```

---

## 2. Topic prompt (one topic, for a topic agent or the "next" reply)

Use after the chapter's `PLAN.md` and `TERMS.md` exist. Attach the same files as §1 plus `PLAN.md` and `TERMS.md`.

```text
Write topic {TOPIC_ID} of chapter {CHAPTER_KEY} (Class {CLASS}, {SUBJECT_ID}), as planned in PLAN.md.

- Title (from the plan): {TOPIC_TITLE}      NCERT id: "ncert": ["{N}"]      Minutes: {8–15}
- Band: {Preparatory | Middle}. Steps in this exact order (00_UNIVERSAL.md §4):
  Preparatory: [retrieve (from t02 on)] hook, explain, diagram (+figure), [worked with faded — Mathematics],
               lab or why_no_lab, guided, misconception, keypoints (2–4), close.
  Middle:      retrieve, hook, explain (plain then board), diagram(s), [figure], [activity], worked with faded,
               lab or why_no_lab, guided, misconception, keypoints (3–6), close.
- Key terms: exactly these from TERMS.md: {TERMS}. Each appears as a label in a diagram.
- Lab: {LAB_ID from the chapter's labs file} — say in "before" what to predict and watch, and in "after" only what
  the simulation really showed. Or why_no_lab: {ONE HONEST LINE}.
- Misconception to confront: {FROM PLAN.md}.
- Check pool: exactly 8 items ({mcq only | mcq or case}), draw 5, pass {3 | 4}; cover every outcome; Bloom mix
  {30/35/25/10 | 20/30/25/20/5}; answer positions spread; ids {c0N-<subject>-chNN-qNN}; none repeats the guided or
  faded item.
- The close step answers this topic's hook{, and answers the chapter hook with "answers": "chapter"}.

Write the English first, below the class reading level (8–12-word sentences for Classes 4–5). Then write every Hindi
string fresh in city Hinglish (01_LANGUAGE_HINGLISH.md). Solve every item twice before writing its key.

Answer with one JSON object: the full topic ({ "id", "title", "short", "minutes", "outcomes", "ncert", "terms",
"steps", "check", ["why_no_lab"] }), in one code block, and nothing else. Model the shape on
examples/c04-mathematics-ch05-t01.json.
```

---

## 3. Lab prompt (one lab, or a new template)

Attach `labs/CONTRACT.md`, `skills/netcyber-content/references/labs.md`, `lab-library.md`,
`skills/netcyber-content/assets/example-labs.json`, the chapter's lab file and `TERMS.md`.

```text
Write lab {LAB_ID} for topic {N} of chapter {CHAPTER_KEY} (Class {CLASS}, {SUBJECT_ID}).

- What the child should discover: {ONE SENTENCE FROM PLAN.md}
- Template: {TEMPLATE_ID}. Use only the config keys, targets and events that lab-library.md (and the template's
  keys() for your config) declare. If none of the 59 templates can model the idea honestly, say so and design a new
  general template instead (labs/CONTRACT.md §2): its id, what family of activities it serves, its config shape,
  targets and events, and its validate rules; Claude Code or an agent with repository access builds it.
- Shape (labs/CONTRACT.md §3): { "id", "topic": "{N}", "template", "title": {en, hi}, "minutes", "level": "core" or
  "stretch", "config", "steps" }.
- Steps, 5–10 in all: one predict (2–4 options with ids, the answer id) → do steps (target = the control the child
  must press; expect = the event the template emits then) → explain (2–4 sentences: what happened and why) → check
  (1–3 items: q, options, answer as an index, why {en, hi}, wrong [one per option: "" at the answer, otherwise
  {en, hi} naming the thinking and correcting it]) → explore (what to try freely).
- Class {CLASS} lab style: {predict → observe → explain | inquiry: question, plan, data, claim}.
- Words: TERMS.md terms only; city Hinglish; short sentences; Indian everyday situations; never show an answer or
  method the topic has not taught yet; never claim what the simulation does not show; never ask a child to do
  anything unsafe for real.

Answer with the lab object as JSON in one code block. Then run (or ask Claude Code to run):
node labs/scripts/check.mjs labs/defs/c{NN}/{SUBJECT_ID}/{CHAPTER_KEY}.json  → 0 problems.
```

---

## 4. Worked example

### 4.1 Where the standard comes from: a real Class 3 topic

`reader/content/c03/mathematics/u.c03.mathematics.cemm1.ch08.json`, topic `t02` "Half of a Roti" (Class 3, Maths
Mela, chapter 8 "Fair Share") passes the Class 3 rules of the checker and is live. Its steps are `hook → explain → diagram → lab →
guided → keypoints → close` and its check has 8 items, draw 5, pass 3. Shortened:

```json
{ "id": "t02", "title": { "en": "Half of a Roti: One of Two Equal Parts", "hi": "रोटी का आधा: दो बराबर भागों में से एक" },
  "minutes": 10, "ncert": ["8.2"],
  "terms": [{ "en": "half", "hi": "आधा (Half)", "gloss": { "en": "One of two equal parts …", "hi": "किसी पूरी वस्तु के दो बराबर भागों में से एक भाग (1/2)" } }],
  "steps": [
    { "type": "hook", "scene": { "en": "Maa makes a hot, round roti. Both siblings are hungry …", "hi": "माँ एक गरम, गोल रोटी बनाती हैं। …" }, "question": { … } },
    { "type": "explain", "plain": { "en": "When a whole thing is divided into two equal parts, each part is called one half …", "hi": "जब किसी पूरी वस्तु को दो बराबर भागों में बाँटा जाता है …" }, "body": [ … ] },
    { "type": "diagram", "svg": "<svg … viewBox=\"0 0 360 330\"> … animated halves sliding together … </svg>", "texts": { "hf": { "en": "half", "hi": "आधा" }, … } },
    { "type": "lab", "lab": "c3-mathematics-cemm1-ch08-half-roti", "before": { … }, "after": { … } },
    { "type": "guided", "item": { "type": "mcq", "q": { "en": "How many halves make a whole orange?" }, "answer": 0, … } },
    { "type": "keypoints", "points": [ … ] },
    { "type": "close", "answers": "hook", "text": { … } } ],
  "check": { "draw": 5, "pass": 3, "items": [ "8 MCQs: half of 12, 18, 50, 100; 200 ml half-full; …" ] } }
```

**Keep from it:** a real home scene as the hook, answered by the close; one idea; an animated diagram on a 360 viewBox
with every word a `data-t` label; the lab placed after the idea; 8 items with a `why` for every option.

**Do not copy from it** (the checker tests these for Classes 4–5, not for Class 3):

| In the Class 3 topic | Why it falls short | Rule |
| --- | --- | --- |
| Every one of the 8 check answers and the guided answer is option 0 | A child learns "always tap A" | answer positions spread, ≤ 35% per index (`00_UNIVERSAL.md` §7.1) |
| Wrong-option `why` such as "20 + 20 = 40." (for "What is half of 50?") | States a sum but names no thinking and repairs nothing | each wrong `why` names the mistake and corrects it (`references/questions.md`) |
| No misconception step; no worked example | The "two unequal pieces are halves" mistake is never confronted; no modelled method | Classes 4–5: misconception in every topic, worked + faded in Maths (`00_UNIVERSAL.md` §4) |
| Hindi `वस्तु`, `भागों`, `दर्शाने वाली`, `यदि`, `अर्थ`, `आपके पास`, `सोचें`, `मिली` | Bookish words, `आप` register and a Hindi unit | city Hinglish, तुम, units as in English (`01_LANGUAGE_HINGLISH.md` §2) |
| `"hi": "आधा (Half)"` in `terms` | English inside the Hindi term field | the term's English goes in `en`; the gloss carries the other language's word |

### 4.2 The same idea built to this pack: Class 4, Maths, chapter 5, topic 1

`examples/c04-mathematics-ch05-t01.json` is a complete topic for `u.c04.mathematics.demm1.ch05` ("Sharing and
Measuring"), topic 5.1 "Parts and wholes: halves", using the chapter's existing lab
`c04-mathematics-demm1-ch05-halves` (template `fractions`). Use it as the model for depth, voice and shape. What it
shows:

- **Steps:** hook → explain → diagram → worked (with faded "your turn") → lab → guided → misconception → keypoints →
  close: the Preparatory profile plus this pack's misconception and worked-example rules.
- **Diagram:** a 360 × 320 SVG, ~2 KB: a whole roti, an arrow, the two halves (each marked 1/2) gently moving apart and
  back, `1/2 + 1/2 = 1`, and a crossed-out unequal cut. All words are `data-t` labels; the three key terms (half,
  whole, equal parts) are all labelled; class and keyframe names carry the prefix `m4c5t1d1-`.
- **Hinglish:** the terms half, whole and equal parts stay in English letters inside everyday Hindi: "Half यानी 2 बराबर
  ग्रुप।", "8 का half 4 है।", "2 halves मिलकर 1 whole।", "चेक करो: 4 + 4 = 8।", तुम throughout. Each term's `hi` is
  the English word itself, and its gloss ends with the Hindi book's word: "हिंदी किताब में: आधा".
- **Questions:** 8 check items + 1 guided + 1 faded; answers spread over all four positions (no index above 30%);
  every wrong `why` names the thinking: "8 यानी 10 में से 2 घटाया। आधा मतलब '2 घटाओ' नहीं, बल्कि 2 बराबर ग्रुप बनाओ।"
- **Checked:** placed three times in a test chapter (with the chapter's `quarters` and `fair-share` labs) and run through
  `reader/scripts/check.mjs` under the Class 4 band: it passes, and the band's test
  (`test/content/reader-check-bands.test.ts`) builds its Class 4, 5 and 6 sample chapters from this topic. The diagram was rendered at 360 px in both languages.

### 4.3 The chapter prompt filled in for this chapter

```text
THE CHAPTER
- Class: 4            Subject: mathematics            Book: Math-Mela (demm1)
- Chapter key: u.c04.mathematics.demm1.ch05      Number: 5      Title: Sharing and Measuring
- Band: Preparatory (Classes 4–5) — follow 00_UNIVERSAL.md §4 exactly.
- Starting topics (keep each topic's NCERT id in "ncert"):
- 5.1 Parts and wholes: halves — lab: `fractions`
- 5.2 Quarters: cutting a whole into four equal parts — lab: `fractions`
- 5.3 Many ways to make halves and quarters — **no lab yet** (current reason: Folding paper in different ways …)
- 5.4 Equal sharing: dhokla and dosa — lab: `sort`
- 5.5 Comparing halves and quarters — lab: `fractions`, `fractions`
- NCERT text: demm105.txt. Read it; never copy a sentence, figure or exercise.
```

Note what the writer must still do in this chapter: rewrite the starter lab words to city Hinglish (the `halves` lab's
check says "1 आधा केवल आधी रोटी है" — `केवल` is refused for Classes 1–8), decide whether 5.3 can get a lab (`fractions`
with a `bar` or `pizza` object can show different equal cuts), and use half and quarter, in English letters, across the
chapter and its labs (`TERMS.md`): the starter labs still say आधा and चौथाई.
