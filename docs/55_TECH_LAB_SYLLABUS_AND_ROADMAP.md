# Tech & AI Lab: the syllabus for Class 1 to 12, and what gets built next

C661, 23 December 2026. Written for the founder, by the build lead. It says what the Tech & AI Lab now teaches in each
class, what changed on the screens, what is still missing, and the order to build it in. The syllabus itself is
`content/tech/syllabus.json`; the rules it must keep are tests in `test/family/tech-course.test.ts`.

## 1. What was wrong

The lessons were good. The way a child reached them was not.

| Found in the app | Why it mattered |
|---|---|
| Class 6, 7 and 8 saw the same 87 lessons; Class 1 to 5 shared 87; Class 9 to 12 shared 130 | No child had a course of their own. A Class 1 child and a Class 5 child started from the same long list. |
| One page about 5,400 pixels tall, with 15 topic buttons and many identical tiles | A child could not see what to do next. |
| The parent's page was 14 tick boxes with technical names and a Save button | A parent could not simply say "teach my child AI". |
| Village examples in 19 of 304 lessons, city examples in 12, never together | Most examples had no place in the child's own life. |
| 36 lessons share one plain flow-chart lab | The hands-on part repeats itself. |
| The labs for older classes are dark navy with neon, which is not the app's look | They look like a different product. |

## 2. How the lab is arranged now

1. **A class has its own course.** Every lesson is taught once, in one class, in an order where each lesson comes after
   the ones it needs. Each class opens with one big question.
2. **Eight topics, in plain words:** Computers, Coding, AI, Internet, Online safety, Data, Robots and circuits, Create and
   careers. A little of most of them comes back every year, one step deeper.
3. **"New to computers? Start here."** Ten short lessons from zero, for a child in Class 3 or above who has never used a
   computer. No class is skipped and nobody is marked as behind.
4. **The parent chooses.** Everything in order (our advice), one topic, or a few. One tap saves it. A topic that is not
   chosen is hidden from the child; its stars are kept.
5. **Village and city, side by side.** The same idea shown in both places, to every child. The app never asks a child
   which one they are, and never labels them.
6. **Each lesson is still one page, read top to bottom** (C558): a question from real life, a guess, the pictures, the
   explanation, the lab, a mission away from the screen, then the practice.

## 3. The syllabus

| Class | Lessons | The big question | By the end the child can | The project, on a phone or on paper |
|---|---|---|---|---|
| 1 | 17 | What is a computer, and what can it do? | Name the parts of a computer, put steps in the right order, and ask a grown-up when something feels wrong. | Draw your home. Circle everything that runs on electricity, and put a star on the ones with a computer inside. |
| 2 | 19 | How do we talk to machines? | Tell input from output, repeat steps with a loop, find a bug, and keep your private details private. | Write the steps to make nimbu paani. Give them to someone at home. Can they make it without asking you anything? |
| 3 | 18 | How does a computer think and remember? | Explain the brain, desk and bag of a computer, use if-then choices, make a strong password, and never share an OTP. | Ask 10 people one question, like their favourite fruit. Draw a picture graph of the answers and show it to them. |
| 4 | 20 | How does a message cross the world in a second? | Follow a message through the internet, write a short program with loops, and spot a fake prize or pop-up. | Be the internet. Cut a message into numbered pieces, pass them through three friends in any order, and join them back. |
| 5 | 18 | Can a machine learn, and can it be wrong? | Make a mini game with a score, explain why AI makes mistakes, and check if a photo or a news message is real. | Make a paper game with a score. Write its rules as steps, then let two people play it and fix what confused them. |
| 6 | 29 | What is inside the phone in your hand? | Open up a computer on screen, write your first Python, tell a rule from learning, and stop a UPI or OTP scam. | Ask three phone users at home or nearby about a strange call or message they got. Make a safety poster in your own language. |
| 7 | 38 | How does AI learn, and when should you not believe it? | Explain how AI learns from examples, groups and rewards, build a page and a Python quiz, and fact-check a chatbot. | Build your first Python quiz about your own village, town or city, and ask your family to play it. |
| 8 | 32 | How can data and code solve a problem near you? | Search and sort with code, ask a database a question, close a sensor loop, and spot a deepfake or a cloned voice. | Pick one real problem: water, traffic, crops or school attendance. Write down numbers for seven days, draw a chart, and suggest one fix. |
| 9 | 30 | How do people build real software and AI? | Write Python functions, build a page that fits a phone, query a table, and take an AI idea through its project cycle. | Make a one-page website for a real shop, farm or tailor near you. Ask the owner what customers want to know first. |
| 10 | 35 | What keeps a system fast, safe and fair? | Explain an operating system and a network, lock data with encryption, test your code, and check a model for bias. | Build the attendance manager in Python and SQLite, then test it with ten made-up names. |
| 11 | 37 | What really happens inside a chatbot? | Follow a sentence through tokens and attention, judge a model by more than accuracy, and design a clean database. | Build a spam detector, then find three messages that fool it and explain why. |
| 12 | 32 | What will you build for your own place? | Plan, build, test and explain a complete system that uses AI, and say honestly what could go wrong with it. | Build one AI-connected app for a need in your own village, town or city, and write a one-page safety check for it. |

Nursery to UKG get the earliest Class 1 and 2 lessons, with a grown-up. All 325 lessons are in Hinglish, English and Hindi.

### Lessons in each class, by topic

| Class | Computers | Coding | AI | Internet | Online safety | Data | Robots and circuits | Create and careers |
|---|---|---|---|---|---|---|---|---|
| 1 | 5 | 3 | 2 | 1 | 2 | 1 | 2 | 1 |
| 2 | 3 | 3 | 3 | 3 | 2 | 1 | 3 | 1 |
| 3 | 4 | 4 | 1 | 1 | 2 | 1 | 3 | 2 |
| 4 | 4 | 3 | 1 | 4 | 2 | 1 | 3 | 2 |
| 5 | 2 | 4 | 2 | 2 | 1 | 1 | 2 | 4 |
| 6 | 6 | 3 | 6 | 2 | 7 | 2 | 2 | 1 |
| 7 | 9 | 5 | 8 | 5 | 5 | 2 | 3 | 1 |
| 8 | 6 | 4 | 6 | 4 | 2 | 3 | 6 | 1 |
| 9 | 4 | 4 | 8 | 3 | 4 | 4 | 2 | 1 |
| 10 | 8 | 2 | 8 | 6 | 4 | 4 | 2 | 1 |
| 11 | 2 | 6 | 10 | 6 | 3 | 5 | 3 | 2 |
| 12 | 2 | 5 | 11 | 4 | 1 | 1 | 2 | 6 |

Every class now has at least one new lesson in every topic (stage 2, C662; before it, six boxes were empty). If a parent's
choice still leaves a topic empty, its page opens the nearest class that has lessons and says so.

## 4. What the research says, and what we took from it

- **CBSE now teaches this.** Computational Thinking and AI is in Class 3 to 8 from 2026-27: 50 hours a year in Class 3
  to 5, inside Maths and "The World Around Us", and 100 hours a year in Class 6 to 8 (40 thinking, 20 AI, 40 projects).
  [Circular 15/2026](https://cbseacademic.nic.in/web_material/Circulars/2026/15_Circular_2026.pdf),
  [curriculum](https://cbseacademic.nic.in/web_material/CurriculumMain27/CTAI_Pri_2026-27.pdf),
  [CBSE page](https://cbseacademic.nic.in/ct-ai.html). We read the
  Class 3 to 8 curriculum line by line and compared it with our lessons (C662). What it asks for and we did not teach is now
  taught:

  | Class | CBSE asks for | New lesson |
  |---|---|---|
  | 3 | Breaking a problem into parts | Break a big job into small jobs |
  | 4 | Patterns with a changing rule; tables with several clues | Find the rule in a pattern; One table, many answers |
  | 5 | Ordering from clues; abstract thinking | Clue puzzles; Keep what matters, leave the rest |
  | 6 | Kinds of data; AI and automation; projects | Numbers, text, pictures, sound; AI, or just automatic?; Start with someone's problem |
  | 7 | Regression, classification, clustering; AI in industries; organising data; informed consent | Predict a number, or choose a group?; AI at work; Neat data, messy data; Ask before you take; Make a short video |
  | 8 | The AI project cycle; fairness; best-choice problems | An AI project, from start to finish; Is the data fair?; The best choice: pack the bag; Test it with real people |

  Class 11 and 12 had no lesson on the computer itself. They now have four: From your code to machine code, Deleted is not
  gone, Threads and race conditions, and Read the spec sheet.
- **A phone, not a computer.** In rural India about 90% of 14 to 16 year olds have a smartphone at home, 82% can use one
  and 57% had used it to study in the past week. Fewer girls than boys own one.
  [ASER 2024](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/feb/doc202524496701.pdf). So every lesson
  and lab must work on a small phone, and every class project can be done on paper.
- **School computers cannot be assumed.** 64.7% of schools have computers and 63.5% have internet.
  [UDISE+ 2024-25](https://pib.gov.in/PressReleasePage.aspx?PRID=2161543).
- **Predict, run, then change.** In a study of 493 students aged 11 to 14, classes that predicted what code does before
  changing it did better than classes that did not.
  [PRIMM study](https://qmro.qmul.ac.uk/xmlui/handle/123456789/57800). Our lessons already ask for a guess first; stage 4
  does the same inside the code labs.
- **Games without a screen** are promising, but the evidence is mixed.
  [Review](https://link.springer.com/10.1186/s40594-023-00434-7). We use them as a mission next to the lab, not instead.

## 5. What gets built, in order

| Stage | What the child or parent gets | Size | Waits on |
|---|---|---|---|
| **1. The new course** (this change) | Class courses, eight topics, the start-from-zero pack, the parent's choice, village and city examples for Class 1, Class 2 and the start pack | Done | Nothing |
| **2. The missing lessons** (C662) | 21 new lessons for the empty boxes in the table and the CBSE gaps, each with its own activity in one new lab, and a village and a city example | Done; a subject teacher still has to read them | Nothing |
| **3. Village and city everywhere** | The pair of examples in the lessons that do not have it yet, a class at a time from Class 3 | Four pull requests | Nothing |
| **4. Better labs** | The labs for older classes in the app's own colours, and a real lab in place of the shared flow chart, starting with the lessons most children open | Four to six pull requests | Nothing |
| **5. Projects that stay** | The class project as a page with steps, a photo or a few lines of work kept for the child, and the parent sees it | One pull request, with a database change | The founder's yes on keeping children's photos |
| **6. Remembering** | Two quick questions from last week's lessons before a new one, chosen from what this child got wrong | One pull request | Nothing |

One check runs through all of them: a teacher and a Hindi speaker read each class before it is shown to a school. The
lessons were written with AI help, and there is no record in the project of a person reading all 325.

## 6. What we did not take from the reference plan, and why

| Suggested | Decision |
|---|---|
| Robot and circuit kits, sensors, micro:bit boards | No. Hardware is out of scope (founder). Circuits and robots stay on the screen, in the labs. |
| A City / Village switch | No. It asks a child to label themselves. Both examples are shown to everyone. |
| Accounts on GitHub and other outside tools for children | No. Children's data stays with us; the labs run inside the app. |
| Level badges like "Tier 2 Explorer" as the way in | No. Parents and children think in classes. |
| A tutor that only asks questions | Already here: the Ask button opens the tutor, and every lesson has "explain it in your own words". |
| Printed teacher kits | Later, only if a school asks. The missions already work on paper. |
| 22-week plan | Replaced by the stages above, each one useful on its own. |

## 7. How to change the syllabus

Edit `content/tech/syllabus.json` (which lesson is in which class, the class question, goal and project) or add
`content/tech/around/class-NN.json` (village and city examples). The tests refuse a lesson that is missing, taught twice,
placed in a class it was not written for, or placed before a lesson it needs.
