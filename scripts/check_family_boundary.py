#!/usr/bin/env python3
"""The Family app's boundary (docs/family-app/03 §14, C247). Fails CI when:

1. Family code imports anything outside what it may use: its own area, the contracts, the shared UI and app-ui
   components, i18n, the design tokens, time helpers, the AI platform's public interface, the storage interface, and a
   short list of platform services each named with the one family file allowed to use it (the family database
   helper, the token signing, the email sender).
2. School or Control code imports family code. The middleware may import the family session check, nothing else.
3. Family SQL names a table outside family.*, content.* and control.* (school data reaches a family only through
   SchoolLink, from M3), or code outside the family area names a family.* table (Control reads family data only as
   counts, through family.control_counts()).
4. A vendor's AI or video service is called from anywhere but the AI platform's adapters (src/lib/ai/adapters/**):
   no vendor SDK import, no vendor API host.
5. A family.*, content.* or control.* table is created without row level security both enabled and forced.

File-local and regex-based, like check_choke_point.py and check_rls_policies.py: it checks what each file says, not a
data flow.

Usage:
    python3 scripts/check_family_boundary.py
    python3 scripts/check_family_boundary.py --self-test
"""
from __future__ import annotations

import re
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# The family area: everything the Family app is made of.
FAMILY_AREA = ("src/lib/family/", "src/components/family/", "src/app/(family)/", "src/app/api/family/")

# What any family file may import.
FAMILY_MAY_IMPORT = (
    "@/lib/family/",
    "@/components/family/",
    "@/lib/contracts/",
    "@/components/ui/",
    "@/components/app-ui/",
    "@/components/install/",  # the install button (C546 wave): no database, no session
    "@/lib/install/",
    "@/lib/seo",  # the public install page's metadata and breadcrumbs: no database, no session
    "@/lib/i18n",
    "@/lib/design-tokens",
    "@/lib/time/",
    "@/lib/ai/platform",  # the AI platform's public interface (03 §7)
    "@/lib/ai/prompts/",  # prompt text lives in the repository (08 §7)
    "@/lib/ai/teaching/",  # the teaching plan and chapter retrieval (W9-B, docs/39): content.* reads, no family table
    "@/lib/ai/agents/orchestrator",  # the tutor turn's handoffs (W16-A1): no database, no vendor; the caller hands in the steps
    "@/lib/ai/daily-cap",  # the gateway's cap helpers (W16-B4): testing mode and the uncapped marker, no family table
    "@/lib/storage/file-storage",  # the storage interface
)
# Platform services, each allowed to exactly one family file (the door it goes through).
FAMILY_DOORS = {
    "@/lib/auth/db": {"src/lib/family/db.ts"},
    "@/lib/auth/jwt": {"src/lib/family/session.ts"},
    "@/lib/auth/env": {"src/lib/family/secret.ts"},
    "@/lib/email/sender": {"src/lib/family/sign-in.ts", "src/app/api/family/oauth/consent/route.ts"},
    # The parent MCP (docs/51, C635): its grants, its server and the shared request check live with the staff MCP (their
    # tables are platform tables); the family pages and routes that connect, list and disconnect reach them here, and the
    # parent card names the assistants from the shared list (constants).
    "@/lib/mcp/family-oauth": {
        "src/app/api/family/oauth/consent/route.ts",
        "src/app/api/family/assistants/route.ts",
        "src/app/api/family/mcp/route.ts",
        "src/app/(family)/family/(app)/connect-assistant/page.tsx",
        "src/app/(family)/family/(app)/parent/assistants/page.tsx",
        "src/app/(family)/family/(app)/assistant/page.tsx",
    },
    "@/lib/mcp/family-server": {"src/app/api/family/mcp/route.ts"},
    "@/lib/mcp/assistant-names": {"src/components/family/assistants/FamilyAssistantsSection.tsx", "src/app/(family)/family/(app)/parent/page.tsx"},
    # The assistants' own marks (C620), beside their names on the parent's assistant card (2026-12-16).
    "@/components/mcp/AssistantLogo": {"src/app/(family)/family/(app)/parent/page.tsx", "src/components/family/assistants/FamilyAssistantsSection.tsx"},
    # The homework helper screens a photo with the upload screen every stored file uses (M2-6, C280).
    "@/lib/privacy/upload-check": {"src/lib/family/homework.ts", "src/lib/family/tutor.ts"},
    # The shared tutor window's files (S2, C375): the private family-tutor bucket, through this one family file, which
    # also screens every kept file with the upload check above.
    # A parent asks for a chapter, with the book's chapter as a PDF (S3, C376): kept in the private store from the request
    # route; removing a child or the account takes those PDFs out of the store first (DPDP erasure).
    "@/lib/storage/supabase-file-storage": {
        "src/lib/family/tutor.ts",
        "src/app/api/family/chapter-request/route.ts",
        "src/app/api/family/account/route.ts",
        "src/app/api/family/children/[childId]/route.ts",
        # The server voice's audio for published lesson text (C654): the private family-voice-cache bucket.
        "src/lib/family/voice-cache.ts",
    },
    # Voice input applies the 12-digit rule to the words it hears before they are shown (M2-7, C281).
    "@/lib/privacy/aadhaar": {"src/lib/family/voice.ts"},
    # Staff prepare the explanations of a syllabus version before children ask (C300): the content staff guard (the
    # authenticator) and the platform role's transaction, for this one route only.
    "@/lib/content/route": {"src/app/api/family/prepare/route.ts"},
    "@/lib/control/billing-route": {"src/app/api/family/prepare/route.ts"},
    # The Android shell's own speech engine (C230-Y): the web view has no speechSynthesis, so the English course and the
    # read-aloud button speak through the shell's TextToSpeech plugin, from this one file.
    # C538: the parent area connects NetCyberAI Focus on the same phone through the shell's FocusLink plugin, from this
    # one file.
    # Slice 3 (C614): the Android voice benchmark hears through the shell's SpeechRecognition plugin, from this one file
    # (behind Control's phone_hear, off by default).
    "@capacitor/core": {"src/components/family/english/speech.ts", "src/components/family/focus-link.ts", "src/components/family/voice/phoneHear.ts"},
    "@capgo/capacitor-speech-recognition": {"src/components/family/voice/phoneHear.ts"},
    # School Link (C230-AA): the school's records, read as the guardian, only through this one family file.
    "@/lib/school-link": {"src/lib/family/school.ts"},
    # Online tests (AQ-4, C365): School Link's guardian functions for sitting a test in child mode, as the guardian, only
    # through this one family file.
    "@/lib/online/guardian": {"src/lib/family/online-tests.ts"},
    # A parent's own syllabus from a PDF (C230-AB): the PDF reader and its "title on its page" check, as Control's import.
    "@/lib/content/pdf-import": {"src/app/api/family/syllabus/read/route.ts", "src/app/api/family/chapter-request/route.ts"},
    # The checked paper as a PDF (C366): the same drawing the school's office makes it with, in the parent's browser,
    # from the paper the family is already shown. It draws only; it reads nothing but the page pictures the caller
    # fetches through the family's own route.
    "@/lib/marking/checked-pdf": {"src/components/family/CheckedPaperPdf.tsx"},
    # The call's latency marks (W16-A4): one structured log line of numbers, from this one route; no account, child or words.
    "@/lib/observability/log": {"src/app/api/family/voice/call/marks/route.ts", "src/app/api/family/understand/route.ts"},
    # Tutor videos (C522; C530 records it): the hide rule for a reviewed video, the same rule as content.video_hidden.
    # Constants and one pure function, no server code, so the phone's bundle can use it.
    "@/lib/ai/video-review-rule": {"src/lib/family/videos.ts"},
    # The live tutor call (C656): the call's brief carries the one set of live safety rules, scrubbed of names as every
    # model call is; the relay asks back at the site's own public address (a constant).
    "@/lib/ai/adapters/realtime-safety": {"src/lib/family/live-relay-call.ts"},
    "@/lib/ai/preprocess": {"src/lib/family/live-relay-call.ts"},
    "@/lib/site-config": {"src/lib/family/live-relay-call.ts"},
}
# Packages and the framework, allowed everywhere.
# pdfjs-dist (W4-1, C385): the tutor reads an attached PDF's text layer on the server. A file parser, not a vendor: no
# network, nothing leaves the server.
# three.js (W19-D): the 3D model view, a lazy chunk (components/family/blocks/model-three.ts, lib/family/models/procedural.ts).
EXTERNAL_OK = re.compile(r"^(react|react-dom|next|jose|crypto|util|pg$|node:|pdfjs-dist/|three$|three/examples/jsm/)")

# Outside the family area, these files may import exactly these family modules.
OUTSIDE_MAY_IMPORT_FAMILY = {
    "src/middleware.ts": {"@/lib/family/session"},
    # The parent MCP (docs/51, C635) reads the grant's child only through the family's own reader.
    "src/lib/mcp/family-server.ts": {"@/lib/family/assistant-read"},
    # The preparing job (C316) runs the prepare tool's step with no browser open; staff only, see the file.
    "src/lib/jobs/ai-jobs.ts": {"@/lib/family/prepare"},
    # Future tab (15 Nov 2026): the review queue, the seed importer and the daily expiry work on the same listing rows the family
    # reads, and use the family's one status rule and row reader, so a closed item can never be open on one side and closed on
    # the other. Staff only; no family table is named.
    "src/lib/future/review.ts": {"@/lib/family/future-listings", "@/lib/family/future-status"},
    "src/lib/future/seed-import.ts": {"@/lib/family/future-status"},
    "src/lib/future/expire.ts": {"@/lib/family/future-listings", "@/lib/family/future-status"},
    # Career Hub (15 Nov 2026): Control reviews and imports the same career rows the family reads. The queue writes the
    # audit log, so it lives outside the family module and is allowed to import the family's hash, types and due-date rule.
    "src/lib/content/career-review.ts": {"@/lib/family/careers/hash", "@/lib/family/careers/sql", "@/lib/family/careers/types", "@/lib/family/careers/visibility"},
    "src/app/(admin)/control/content/careers/page.tsx": {"@/lib/family/careers/catalog", "@/lib/family/careers/labels"},
    "src/app/api/control/content/careers/route.ts": {"@/lib/family/careers/catalog", "@/lib/family/careers/importer"},
    # The push job (M3-8b, C339) is registered with the others; it runs inside each account's own family session.
    "src/lib/jobs/handlers.ts": {"@/lib/family/push", "@/lib/family/parent-report", "@/lib/family/quiz", "@/lib/family/quiz-served", "@/lib/family/certificate-ready", "@/lib/family/chat-retention", "@/lib/family/learning-memory"},
    # W16-B4: the gateway meters and caps a child's text turns by the family's cap numbers; Control's Family settings write them.
    "src/lib/ai/platform.ts": {"@/lib/family/tutor-meter"},
    "src/lib/control/family-settings.ts": {"@/lib/family/tutor-meter", "@/lib/family/draw-contract"},
    # The school's view of the tutor (W16-B3) names a chapter and a topic from the showcase chapters' titles (data only).
    "src/lib/parent-ai/doubts.ts": {"@/lib/family/chapters"},
    # C668: an improvement group's two tests are made from the reader's chapter files (questions only: no family table, no child).
    "src/lib/improvement/groups.ts": {"@/lib/family/reader-library"},
    # C649: Control names a lesson a child marked wrong from the book list (titles only, no family table).
    "src/lib/control/content-reports.ts": {"@/lib/family/lessons"},
    # The content studio (S3, C376): chapters are the family's one block schema, checked by the family's own checker, and
    # the reviewer's preview is the family's own reader (the same component, with its place-keeping off).
    "src/lib/content/chapter-studio.ts": {"@/lib/family/blocks", "@/lib/family/chapters"},
    # The quality-check rules (W16-A5) judge an answer by the family's one block schema (types only; no data, no SQL).
    "src/lib/ai/qc/rules.ts": {"@/lib/family/blocks"},
    # The Quality Lab's tutor v16 and v17 set (C521) reads a question's language with the tutor's own detector, so the Lab
    # shows what a child would get (pure functions and types: no data, no SQL).
    "src/lib/ai/lab/cases.ts": {"@/lib/family/question-language"},
    "src/lib/ai/lab/tutor-v17.ts": {"@/lib/family/question-language", "@/lib/family/languages"},
    # Tutor prompt v20 (C530 records it) names the answer's language with the tutor's own detector (a pure function).
    "src/lib/ai/prompts/family.resolver/v20.ts": {"@/lib/family/question-language"},
    # Tutor prompt v22: the intent classifier reads a sum with the tutor's own detector, and the Lab's v21 and v22 set reads a
    # question's language the same way as the v17 set (pure functions: no data, no SQL).
    "src/lib/ai/teaching/intent.ts": {"@/lib/family/maths-solve"},
    "src/lib/ai/lab/tutor-v22.ts": {"@/lib/family/question-language"},
    # The star-marking set (C699) grades a reply with the live marking's own reader and star count, so the Quality Lab and a
    # child's answer can never be marked by two different rules. Pure functions; no family table is read.
    "src/lib/ai/lab/answer-marking.ts": {"@/lib/family/answer-check"},
    "src/app/(admin)/control/content/studio/page.tsx": {
        "@/components/family/reader/ChapterReader",
        "@/lib/family/chapter-test-shape",
        "@/lib/family/chapters",
        "@/lib/family/reader-words",
        "@/lib/family/understand-words",
        "@/lib/family/words",
    },
}

# Outside the family area, these files may name these family tables: the choke point's live session check (the one
# module allowed to set the family role and account, check_choke_point.py).
OUTSIDE_MAY_NAME_FAMILY_TABLE = {
    # The session check, and School Link's guardian context, which checks the family's own link in the same
    # transaction before reading the school as the guardian (C230-AA).
    # A child's own phone (M2b-2, C342): the session check reads the phone's link, and School Link checks the phone's
    # child is the one matched to that school.
    "src/lib/auth/db.ts": {"accounts", "school_links", "child_devices", "child_links"},
    # The school's office disconnects a guardian's Family app through this one definer function (C230-AA).
    "src/lib/school-link/index.ts": {"revoke_school_links_for_guardian", "linked_children_for_notice"},
    # W16-B3: a school's teacher and office read the tutor's recent doubts and the week's class counts through these two
    # definer functions, which return subjects, chapter keys and counts only, for the caller's own school and classes.
    "src/lib/parent-ai/doubts.ts": {"doubts_for_class", "class_week_summary"},
    # The AI platform's daily cap counts a family's requests in that family's own transaction (C249).
    "src/lib/ai/daily-cap.ts": {"ai_daily"},
    # Control's door to the people (C230-V) returns parents' emails and children's names: only its one reader, which
    # audits every read, may call it.
    "src/lib/control/family-people.ts": {"control_accounts"},
    # C649: what children marked wrong. No name, account or question, but a tutor's answer is read here: only its one
    # reader, which audits every read, may call these two.
    "src/lib/control/content-reports.ts": {"control_content_reports", "control_close_content_report"},
}

# C230-D's school parent home moved out of the family area to /parent (M1-2, C248): nothing is exempt any more.
LEGACY: set[str] = set()

VENDOR_IMPORT = re.compile(r"""from\s+['"](@anthropic-ai/|openai|@google/generative-ai|@google/genai|@google-cloud/|googleapis|groq-sdk|@mistralai/)""")
VENDOR_HOST = re.compile(r"(api\.anthropic\.com|api\.openai\.com|api\.cloudflare\.com|generativelanguage\.googleapis\.com|aiplatform\.googleapis\.com|youtube\.googleapis\.com|www\.googleapis\.com/youtube)")
AI_ADAPTERS = "src/lib/ai/adapters/"

IMPORT_RE = re.compile(r"""(?:import|export)\s[^'"]*?from\s+['"](?P<mod>[^'"]+)['"]|import\(\s*['"](?P<dyn>[^'"]+)['"]\s*\)""")
TEMPLATE_RE = re.compile(r"`([^`]*)`", re.DOTALL)
SQL_HINT = re.compile(r"\b(select|insert|update|delete)\b", re.IGNORECASE)
TABLE_REF = re.compile(r"\b(?:from|join|into|update)\s+(?P<name>[a-z_][a-z0-9_]*(?:\.[a-z_][a-z0-9_]*)?)\s*(?P<call>\()?", re.IGNORECASE)
# Any call of a family function, in any position (select family.f(...), from family.f(...)).
FAMILY_CALL = re.compile(r"\bfamily\.(?P<fn>[a-z_][a-z0-9_]*)\s*\(", re.IGNORECASE)
# Control's doors to the numbers (definer functions that return counts only, M1-7 and M2-11): any file may call them.
# W16-B4: the day's tutor totals (counts only) for Control's tile row and the daily ops job.
# C522: the children's "See video" taps (totals only) for Control's health tiles.
NUMBER_DOORS = {"control_counts", "m2_counts", "tutor_day_totals", "video_click_summary"}
FAMILY_TABLE_REF = re.compile(r"\b(?:from|join|into|update)\s+family\.(?P<table>[a-z_][a-z0-9_]*)\s*(?P<call>\()?", re.IGNORECASE)
SQL_WORDS = {"select", "set", "lateral", "unnest", "jsonb_array_elements", "jsonb_to_recordset", "generate_series", "jsonb_each", "jsonb_object_keys"}

CREATE_TABLE = re.compile(r"create\s+table\s+(?:if\s+not\s+exists\s+)?(?P<schema>family|content|control)\.(?P<table>\w+)\s*\(", re.IGNORECASE)
RLS_SWITCH = re.compile(r"alter\s+table\s+(?P<schema>family|content|control)\.(?P<table>\w+)\s+(?P<kind>enable|force)\s+row\s+level\s+security", re.IGNORECASE)
SQL_COMMENT = re.compile(r"--[^\n]*")


# `from` inside extract(... from x), substring(x from 2), trim(both ' ' from x) and the like names no table.
FUNCTION_FROM = re.compile(r"\b(extract|substring|trim|overlay|position)\s*\([^()]*$", re.IGNORECASE)


def inside_function_from(literal: str, at: int) -> bool:
    return bool(FUNCTION_FROM.search(literal[:at]))


def in_family_area(rel: str) -> bool:
    return rel.startswith(FAMILY_AREA)


def imports_of(text: str) -> list[str]:
    return [m.group("mod") or m.group("dyn") for m in IMPORT_RE.finditer(text)]


def strip_comments(text: str) -> str:
    return re.sub(r"(?m)^\s*//.*$", "", text)


def check_sources(root: Path) -> list[str]:
    problems: list[str] = []
    src = root / "src"
    if not src.exists():
        return problems
    for path in sorted(src.rglob("*")):
        if path.suffix not in (".ts", ".tsx") or not path.is_file():
            continue
        rel = path.relative_to(root).as_posix()
        text = path.read_text(encoding="utf-8")
        code = strip_comments(text)
        family = in_family_area(rel) and rel not in LEGACY

        # 4. Vendors only through the AI platform's adapters.
        if not rel.startswith(AI_ADAPTERS):
            if VENDOR_IMPORT.search(code):
                problems.append(f"{rel}: imports a vendor AI or video SDK; call the AI platform instead (03 §7)")
            if VENDOR_HOST.search(code):
                problems.append(f"{rel}: calls a vendor AI or video host directly; only src/lib/ai/adapters/** may")

        mods = imports_of(code)
        if family:
            # 1. What family code may import.
            for mod in mods:
                # A relative import is judged by where it lands (C230-AB): "../../content/x" from family code is
                # "@/lib/content/x", and gets no free pass for being written relatively.
                if mod.startswith("."):
                    landed = (Path(rel).parent / mod).as_posix()
                    landed = str(Path(landed)).replace("\\", "/")
                    parts: list[str] = []
                    for part in landed.split("/"):
                        if part == "..":
                            if parts:
                                parts.pop()
                        elif part not in ("", "."):
                            parts.append(part)
                    landed = "/".join(parts)
                    if not landed.startswith("src/"):
                        # The chapter reader's own content data (founder, 9 Nov 2026): a JSON file under reader/content/
                        # holds chapter text only, no code; src/lib/family/books.ts reads the book's index from it.
                        if landed.startswith("reader/content/") and landed.endswith(".json"):
                            continue
                        # The tutor's animation list (v21; C530 records it): public/anim/index.json names the app's own
                        # animation files and their tags, data only; src/lib/family/visuals/anim-source.ts reads it.
                        if landed == "public/anim/index.json":
                            continue
                        # The live tutor call's relay (C656): its pure logic has one copy, beside the Edge Function that
                        # runs it, with no imports of its own; this one file re-exports it.
                        if landed == "supabase/functions/live-relay/core" and rel == "src/lib/family/live-relay-core.ts":
                            continue
                        problems.append(f"{rel}: family code may not import {mod}")
                        continue
                    mod = "@/" + landed[len("src/"):]
                    if in_family_area("src/" + mod[2:] + ".ts") or in_family_area("src/" + mod[2:] + "/"):
                        continue
                if EXTERNAL_OK.match(mod):
                    continue
                if mod.startswith(FAMILY_MAY_IMPORT):
                    continue
                door = FAMILY_DOORS.get(mod)
                if door is not None and rel in door:
                    continue
                problems.append(f"{rel}: family code may not import {mod}")
            # 3. Family SQL stays in family.*, content.* and control.*.
            for literal in TEMPLATE_RE.findall(code):
                if not SQL_HINT.search(literal):
                    continue
                for m in TABLE_REF.finditer(literal):
                    name = m.group("name").lower()
                    if m.group("call") or name in SQL_WORDS or inside_function_from(literal, m.start()):
                        continue
                    schema = name.split(".")[0] if "." in name else None
                    if schema not in ("family", "content", "control"):
                        problems.append(f"{rel}: family SQL names {name}; only family.*, content.* and control.* (school data only through SchoolLink)")
        elif rel not in LEGACY:
            # 2. Nothing else imports family code.
            allowed = OUTSIDE_MAY_IMPORT_FAMILY.get(rel, set())
            for mod in mods:
                if mod.startswith(("@/lib/family/", "@/components/family/")) or mod in ("@/lib/family", "@/components/family"):
                    if mod not in allowed:
                        problems.append(f"{rel}: imports family code ({mod}); the family app is a bounded module (03 §14)")
            # 3. Family tables and functions only through the number doors, or a door listed for that one file above (the
            #    people door has exactly one reader, which audits every read).
            listed = OUTSIDE_MAY_NAME_FAMILY_TABLE.get(rel, set())
            for literal in TEMPLATE_RE.findall(code):
                for m in FAMILY_TABLE_REF.finditer(literal):
                    if m.group("call") or m.group("table") in listed:
                        continue
                    problems.append(f"{rel}: names family.{m.group('table')}; outside the family app only family.control_counts() and family.m2_counts() may be used")
                for m in FAMILY_CALL.finditer(literal):
                    fn = m.group("fn").lower()
                    if fn in NUMBER_DOORS or fn in listed:
                        continue
                    problems.append(f"{rel}: names family.{fn}(); outside the family app only family.control_counts() and family.m2_counts() may be called")
    return problems


def check_migrations(root: Path) -> list[str]:
    created: dict[str, None] = {}
    state: dict[str, set[str]] = {}
    mig = root / "supabase" / "migrations"
    if not mig.exists():
        return []
    for path in sorted(mig.glob("*.sql")):
        text = SQL_COMMENT.sub("", path.read_text(encoding="utf-8"))
        for m in CREATE_TABLE.finditer(text):
            created[f"{m.group('schema').lower()}.{m.group('table').lower()}"] = None
        for m in RLS_SWITCH.finditer(text):
            state.setdefault(f"{m.group('schema').lower()}.{m.group('table').lower()}", set()).add(m.group("kind").lower())
    problems = []
    for table in created:
        lacks = [k for k in ("enable", "force") if k not in state.get(table, set())]
        if lacks:
            problems.append(f"{table}: row level security not {' and '.join(lacks)}d (03 §14)")
    return problems


def run(root: Path) -> list[str]:
    return check_sources(root) + check_migrations(root)


def main() -> int:
    problems = run(ROOT)
    if problems:
        print("FAIL: the Family app's boundary (docs/family-app/03 §14):")
        for p in problems:
            print(f"  {p}")
        return 1
    print("PASS: family code imports only its allowed areas and doors, writes SQL only on family/content/control, nothing "
          "else imports it, vendors are reached only through the AI adapters, and every family/content/control table has "
          "row level security enabled and forced.")
    return 0


def self_test() -> int:
    def write(root: Path, rel: str, text: str) -> None:
        p = root / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(text, encoding="utf-8")

    cases = [
        ("family imports school code", "src/lib/family/x.ts", "import { a } from '@/lib/fees/family';\n", "may not import"),
        ("family uses a door it was not given", "src/lib/family/x.ts", "import { withFamilyContext } from '@/lib/auth/db';\n", "may not import"),
        ("family reaches outside by a relative path", "src/lib/family/x.ts", "import { a } from '../content/pdf-import';\n", "may not import @/lib/content/pdf-import"),
        ("family SQL on a school table", "src/lib/family/x.ts", "const q = `select * from students where x = 1`;\n", "family SQL names students"),
        ("family SQL on public.*", "src/app/api/family/x/route.ts", "const q = `select 1 from public.users`;\n", "family SQL names public.users"),
        ("school code imports family code", "src/lib/fees/x.ts", "import { y } from '@/lib/family/session';\n", "imports family code"),
        ("school code reads a family table", "src/lib/control/x.ts", "const q = `select count(*) from family.children`;\n", "names family.children"),
        ("the people door outside its audited reader", "src/app/api/control/x/route.ts", "const q = `select family.control_accounts($1, $2, $3, $4)`;\n", "names family.control_accounts"),
        ("family imports the reader's code, not its data", "src/lib/family/x.ts", "import r from '../../../reader/reader.js';\n", "may not import ../../../reader/reader.js"),
        ("a vendor SDK outside the adapters", "src/lib/family/x.ts", "import Anthropic from '@anthropic-ai/sdk';\n", "vendor AI or video SDK"),
        ("a vendor host outside the adapters", "src/lib/copilot/x.ts", "fetch('https://api.openai.com/v1/x');\n", "vendor AI or video host"),
        ("a family table without forced RLS", "supabase/migrations/1_x.sql", "create table family.t (id int);\nalter table family.t enable row level security;\n", "not forced"),
    ]
    clean = [
        ("src/lib/family/db.ts", "import { withFamilyContext } from '@/lib/auth/db';\n"),
        ("src/lib/family/y.ts", "import { t } from '@/lib/i18n';\nimport { Card } from '@/components/ui/Card';\nconst q = `select c.first_name, extract(epoch from c.created_at) from family.children c join content.topics t on true`;\nconst r = `select * from family.sign_in($1, $2, $3)`;\n"),
        ("src/lib/control/family-counts.ts", "const q = `select family.control_counts() as c`;\n"),
        ("src/lib/control/family-people.ts", "const q = `select family.control_accounts($1, $2, $3, $4) as people`;\n"),
        ("src/lib/ai/adapters/anthropic.ts", "fetch('https://api.anthropic.com/v1/messages');\n"),
        ("src/middleware.ts", "import { verifyFamilySession } from '@/lib/family/session';\n"),
        ("src/lib/family/books.ts", "import idx from '../../../reader/content/index.json';\n"),
        ("supabase/migrations/1_ok.sql", "create table content.t (id int);\nalter table content.t enable row level security;\nalter table content.t force row level security;\n"),
    ]
    with tempfile.TemporaryDirectory() as tmp:
        base = Path(tmp) / "clean"
        for rel, text in clean:
            write(base, rel, text)
        got = run(base)
        if got:
            print("SELF-TEST FAILED: a clean tree was flagged:", got)
            return 1
        for i, (label, rel, text, expect) in enumerate(cases):
            root = Path(tmp) / f"case{i}"
            for crel, ctext in clean:
                write(root, crel, ctext)
            write(root, rel, text)
            got = run(root)
            if not any(expect in g for g in got):
                print(f"SELF-TEST FAILED: {label}: expected '{expect}', got {got}")
                return 1
    print(f"SELF-TEST PASSED ({len(cases)} violations caught, a clean tree passes)")
    return 0


if __name__ == "__main__":
    sys.exit(self_test() if "--self-test" in sys.argv else main())
