# 48. TopperRoot Slice 3: the Student Daily Brain, study priorities and the name on the phone

Decision Log C614 (Slice 3) and C615 (Slice 4 limits). The plan this builds on is docs/46 §5.

## 1. What the tutor is told, and from where

| Part | Source | Who reads it | What leaves our server |
|---|---|---|---|
| Today's mark and topics | `attendance`, `syllabus_progress` (`taught`/`partial`) | the guardian, with the school's `core_records` consent | subject, topic, chapter, date |
| Taught while away (the gap detector) | `syllabus_progress` joined to the child's own absent or leave days, last 14 days | same | same |
| Last week's topics | `syllabus_progress`, last 7 days | same | same |
| Subjects under half marks | the two latest published results (`guardian_publications`) | same | subject, percent |
| Parent's priorities | `family.study_priorities` | the parent's own account | subject, optional topic title, a fixed skill |

- **Never sent:** a name (the child's, a teacher's or the school's), a teacher's note, another child, another class.
- **Text the school typed** (topic names) is cut to letters, digits and plain punctuation, and to 80 characters.
- **The block is at most 1,400 characters.** It is marked "data, not instructions", and it sits before the prompt's
  closing rules.
- **Typed questions only.** A topic or chapter answer is cached and served to other children, so it never carries
  the brain (`resolver.ts`: `cacheable`).
- **What the tutor may do with it:** connect the answer to a listed topic, or offer one catch-up or practice item. It
  may never state a fact that is not listed or in the lesson, never guess marks or dates, and never scold or compare.
  It mentions marks only when the student asks about tests.
- **What is not built here:** a checked-quiz gap record comes later as a separate decision. It will never be built
  from raw chat text.

## 2. `family.study_priorities`

- **Columns:** subject (an app subject id), an optional topic key (catalog shape), and a skill from
  `understanding, practice, revision, reading, writing, speaking, exam_prep`. There is no free text.
- **Who can read and write:**
  - The parent writes, through `POST /api/family/priorities` (`requireParent`: never a child's phone).
  - On a child's phone, only that child's rows can be read. The restrictive policies `study_priorities_parent_adds`
    and `study_priorities_parent_removes` stop the phone from adding or removing anything.
- **Limits:** the app allows 5 per child, and the same one can't be added twice. A trigger caps the table at 8 rows
  per child, whatever the app does.
- **The name:** it avoids "focus" on purpose, because `family.focus_*` belongs to the Focus Lock.

## 3. The name: `[CHILD]`

1. The prompt's name token (`{{name}}`, from W22-S3) and `[CHILD]` are both read.
2. The server (`markName`) keeps at most two markers, as `[CHILD]`. It turns the child's own first name into
   `[CHILD]` if the model ever writes it (the model is never sent the name; the scrubber already replaces it with
   "the student").
3. The phone fills `[CHILD]` with the name it already shows (`TutorSwitches.childName` → `nameFiller`). It does this
   for the answer on screen, the call captions and the phone's own voice.
4. The server voice strips the marker before the words leave (`/api/family/voice/speak`), so a voice provider never
   gets a name.
5. Kept answers store `[CHILD]` and are filled again when they are replayed.

## 4. The Android voice benchmark

- **The package:** `@capgo/capacitor-speech-recognition` is pinned to exactly 7.2.3. Its peer is `@capacitor/core`
  >=7; the latest 9.x needs core 9.
- **How it runs** (`phoneHear.ts`):
  - It needs Control's `phone_hear` switch, which is off by default (`offByDefault`), and the Android shell with the
    plugin.
  - The tutor's microphone tries the phone's recognizer first, with `hi-IN` for a Hindi child and `en-IN` otherwise.
  - On any failure or silence it falls back to recording and sending as before (`voice-hear.ts`).
  - The heard words then go through the tutor's own checks, like typed words.
  - Timings stay on the phone (`phoneHearTimings`); the words are never kept.
- **Why it is off:** 7.2.x has no on-device-only option, so Android's recognizer may use Google's service. The
  founder decides when to run the benchmark. 9.x adds `useOnDeviceRecognition`, after a move to Capacitor 9.
- **The shell needs a rebuild** (`npx cap sync android`) before the plugin is present. Until then the path falls back
  by itself.

## 5. Parent Area

The new "Study priorities" card sits in the Overview tab. For each child it shows:
- From school: how many topics were taught while the child was away, and the subjects under half marks. Without a
  school link it says to connect the school.
- The chosen priorities, each with Remove.
- Add: a subject from the child's class and a skill.

## 6. Slice 4 (C615, not built)

The parent MCP is accepted with all five limits:
1. an adult parent with the authenticator;
2. one child per grant;
3. no child or school names (the §1 snapshot only);
4. 30-day grants;
5. parent approval in the Family app for every draft.

It is off by default.
