# 54 — The live tutor call (premium)

Build lead, 23 Dec 2026, for the founder and the supervisor. The founder's brief: a live one-to-one tutor inside the
call that teaches better than a teacher and clears any doubt at once, for any question the child speaks; a large
memory per student (the founder suggested 500k tokens and left the size to the build lead); the call is a premium
subscription. Inputs read: the GPT blueprint (`NetCyberAI AI Tutor — Reverse-Engineering & Production Engineering
Blueprint`, 24 Nov), the call code on `main`, the AI ledger on TEST, and Google's and OpenAI's public docs. Nothing here
is built yet; the founder's decisions are in §7.

## 1. What exists today (checked, 23 Dec)

- **The call is a relay, not a live voice.** Listen (Whisper on Workers AI) → the typed tutor (`/api/family/understand`)
  → speak each sentence (Gemini TTS, or the phone's own voice). Since C511 (13 Nov) the call screen no longer opens the
  live leg: `RealtimeLeg.ts`, the token route and the Gemini Live wire format are built and tested but unused. The
  ledger shows 20 live-voice calls up to 13 Nov and none since; the relay's listening ran 124 times up to today.
- **The relay inherited the tutor's failure.** From 14 Dec to 23 Dec every tutor answer was empty (C653), so a call heard
  the child and then said nothing. Fixed on TEST today (route revision 120; PR #565 adds the check).
- **The relay's voice is unreliable.** Of the Gemini TTS attempts on record, 253 succeeded, 197 were rate-limited and
  196 skipped while its circuit was open: about half. That pattern is a free-tier key's limit.
- **The live voice is told very little.** `REALTIME_CONTEXT_MAX` is 1,800 characters and the day's brain 1,400: about
  half a page. It has no tools, so its board stays empty ("Pictures and steps appear here…" in the founder's
  screenshot) and it cannot open the book, check a sum or remember last week.
- **There is no learning memory.** The app keeps the chat (90 days, C652), answers, topic progress and revisits, but no
  per-child, per-subject summary of what the child knows, gets wrong and prefers.
- **Paying families already have a lane.** `control.ai_paid_customers`, paid routes and the monthly limit (C504, C507)
  exist for text. Voice is not covered by them yet. There is no family checkout.

## 2. The decision: two calls, one tutor

| | Free call | Premium call (new) |
|---|---|---|
| Voice | The relay: listen → tutor → speak, as today | **Live speech to speech** (Gemini Live): the child talks over the tutor at any time, the answer starts in about a second |
| Board | The tutor's checked blocks | The same checked blocks, which the live tutor asks for through tools (§3) |
| Memory | The learning memory (§4) | The learning memory, plus the whole call |
| Limit | Today's speaking seconds | Premium minutes a day, then the free call takes over in the same call |

**Why live speech for premium, and not for everyone.** The GPT blueprint is right that a relay is cheaper and easier to
control, and that a live voice is not needed to match the reference app (it is turn-based). But the brief is a live
one-to-one tutor, and only a live voice gives interruption and near-instant replies. Live voice costs more per minute
(§5), so it is the premium product. The relay stays, fixed, as the free call and the fallback.

**Why Gemini Live.** It is already integrated (token mint, socket, captions, barge-in, prepaid seconds), and Gemini is
the provider Control has cleared for minors. OpenAI Realtime is the alternative; it is about 3 to 10 times dearer per
minute on the public prices found (§9) and is not cleared in Control.

## 3. The board and the facts: the live tutor uses tools

The live model never draws or writes HTML. It calls tools (Gemini Live function calling). The phone forwards each tool
call to the server, with the child's own session, and sends back what the server returns. The audio still goes
straight between the phone and Google.

| Tool | What the server does |
|---|---|
| `show_on_board` | Turns a short request (a topic, a worked example, a figure the book has, an equation) into the tutor's existing checked blocks, the same ones the typed tutor shows, and sends them to the board |
| `search_book` | Searches the child's own published book (the C505 search) and returns at most 3 passages |
| `check_maths` | Checks a sum, an equation or a child's answer with the app's own arithmetic check, so the tutor never confirms a wrong number |
| `recall` | Returns the learning memory for a subject, or the summary of an earlier call |
| `end_or_hand_over` | Ends the call kindly, or hands it to the free call when the minutes run out |

Each tool answer is checked on the server: the child's board, class and subject only, size-limited, and treated as
data, never as instructions.

## 4. Memory: not 500k tokens; a better design

**500k tokens cannot be used in a live call.** Google's live models hold at most 128k tokens (about 85 minutes of
speech). And the whole conversation is billed again on every turn, so a large memory sent at the start would be paid for
every time the child speaks. It would also slow the first word and make the tutor worse at finding the one fact that
matters.

**The design: memory in four layers, so the tutor remembers everything but reads only what it needs.**

1. **The opening brief, about 12k to 15k tokens, sent once:** the safety rules and the tutor's manner (about 1k); the
   child's learning memory for this subject (at most 2k); the open chapter, or the topic asked about (at most 8k); the
   last three call summaries (at most 1.5k); today's school day (the daily brain).
2. **The call itself, up to 128k tokens:** Google's sliding-window compression keeps the call going past the 15-minute
   limit with the brief kept, and session resumption carries it across a dropped connection.
3. **Everything else, on demand:** the whole book through `search_book`, and every earlier summary through `recall`.
4. **After each call or chat:** a short summary updates the child's learning memory for that subject: what was learnt,
   what was wrong and why, what helped (an example, a picture, Hindi words), and what is next. It is kept per child and
   per subject, shown to the parent, and deleted with the child.

The typed tutor gets the same learning memory (layer 1 without the call), within about 16k tokens a reply. If real
calls show the brief is too small, it grows. It never grows to the point where every turn re-reads a book.

## 5. Cost of a premium minute (an estimate, to be measured)

Google's published Gemini 3.8 Live price (Vertex AI): audio in $3.00 per million tokens, text in $0.75, at 25 tokens a
second. The audio-out price could not be confirmed. The largest part is re-reading the conversation on each turn.
With a 12k to 15k opening brief and compression, the estimate is **about ₹1 to ₹9 a minute**: the low end if Google's
caching applies, the high end if it does not. A 20-minute call would then cost ₹20 to ₹180. That range is too wide to
price on, so the first 20 test calls will give the real figure from Google's own token counts, recorded per call in
the ledger, before any price is set. A 500k brief would cost about 30 times as much as this design.

## 6. Safety for a live voice

- The safety rules sit inside the locked setup the server mints; the phone cannot change them.
- After each turn, both sides' words (the captions) go to the server's moderation. An unsafe turn ends the call,
  shows a calm message and is listed in Control. A live voice cannot be checked before it speaks; this is the closest
  check, and it is said plainly to the parent in the premium terms.
- No audio is stored. Captions are kept as the chat is (90 days).
- The prompt asks the tutor to stop and say so when it is unsure, to question a false premise rather than agree with it,
  and to ask back when a question is vague (the faults found in the stored answers, 23 Dec).

## 7. Decisions for the founder

**Decided (founder, 23 Dec): Vertex AI, and the call stays open to every child while testing (no premium lock).** The
premium gate of S3 waits until the real cost a minute is measured. Built as C654–C657 (PRs #568–#572).

The questions as first asked:

1. **The Google account.** Live voice needs a paid Google account, for two reasons. The free tier is rate-limited (the
   call's voice already fails about half the time), and under the free tier's terms Google may use what is sent to
   improve its products. Two ways:
   - **Vertex AI (recommended):** Google Cloud's enterprise terms, data not used for training, and the same model. The
     phone may not be able to connect to Vertex directly, so audio would pass through a small relay of ours (a
     Cloudflare Worker; nothing stored). This is about one extra slice.
   - **A paid Gemini API key:** works with the live leg already built. Google's Gemini API terms say it is not for
     services directed at under-18s.
2. **The premium price and minutes a day.** Suggested start: set after the first 20 test calls give the real cost a
   minute. Until then premium is switched on by hand in Control for test families only.
3. **The monthly AI limit for premium voice** (the C504 limit, extended to voice).

## 8. Build order (each a PR; the founder's phone is the test after S2)

| Slice | What | Needs the founder |
|---|---|---|
| S1 | Learning memory: the table, summaries after each call and chat, the parent's view and delete; the typed tutor and the call read it | No |
| S2 | The live call is back for premium families: the tools of §3 (the board fills), the opening brief of §4, compression and resumption, the free call taking over when minutes end | A paid Google key or Vertex project (§7.1) |
| S3 | Premium: minutes a day, voice under the monthly AI limit, Control's switch per family, the ledger counting live tokens per call | The price and limits (§7.2, §7.3) |
| S4 | Vertex relay, if §7.1 chooses Vertex | No |
| S5 | Quality: 30 spoken test questions (maths, science, Hindi, a vague one, a false premise), scored; first spoken word under 1.5 s on 4G | His phone, once |

Payment for families (Razorpay) comes after S5, once the price is set.

## 9. Sources

- Google, Live API capabilities and best practices (context window 128k for native audio models; 15-minute sessions
  without compression; compression for longer sessions): https://ai.google.dev/gemini-api/docs/live-api/capabilities,
  https://ai.google.dev/gemini-api/docs/live-api/best-practices
- Google Cloud, Vertex AI generative AI pricing (Gemini 3.8 Live API rows; 25 tokens a second of audio):
  https://cloud.google.com/vertex-ai/generative-ai/pricing
- Google, ephemeral tokens for the Live API (browser-direct sessions on the Gemini API):
  https://ai.google.dev/gemini-api/docs/live-api/ephemeral-tokens
- OpenAI, Realtime API costs: https://developers.openai.com/api/docs/guides/realtime-costs
