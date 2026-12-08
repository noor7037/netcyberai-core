#!/usr/bin/env python3
"""The product is called SchoolingRoot; the company stays NetCyberAI (Decision Log C600).

Words a person reads must say SchoolingRoot where they mean the product. This check
fails when the literal "NetCyberAI" appears in the user-visible strings of
src/lib/i18n/messages/*.ts, src/content/** and src/app/**/page.tsx, unless the line
is a company line on the allowlist below: the founder, "a product of NetCyberAI",
"by NetCyberAI" (the byline). Code comments are not user-visible and are ignored.
Pages take the company name from companyName in src/lib/site-config.ts, not a literal.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# The company lines: where NetCyberAI means the company, not the product.
ALLOWED = [
    re.compile(r"NetCyberAI(’s|'s| के)? (founder|संस्थापक)"),
    re.compile(r"product of NetCyberAI"),
    re.compile(r"SchoolingRoot by NetCyberAI"),
]

WORD = re.compile(r"(?<![A-Za-z0-9_])NetCyberAI(?![A-Za-z0-9_])")  # not inside a key or identifier
COMMENT = re.compile(r"^\s*(//|/\*|\*|\{/\*)")


def targets():
    yield from sorted((ROOT / "src/lib/i18n/messages").glob("*.ts"))
    for p in sorted((ROOT / "src/content").rglob("*")):
        if p.suffix in {".ts", ".tsx", ".json"} and ".test." not in p.name:
            yield p
    for p in sorted((ROOT / "src/app").rglob("page.tsx")):
        yield p


def main() -> int:
    bad = []
    for p in targets():
        for n, line in enumerate(p.read_text(encoding="utf8").splitlines(), 1):
            if "NetCyberAI" not in line or COMMENT.match(line):
                continue
            head = line.split(" // ", 1)[0]
            rest = head
            for rx in ALLOWED:
                rest = rx.sub("", rest)
            if WORD.search(rest):
                bad.append(f"{p.relative_to(ROOT)}:{n}: {line.strip()[:120]}")
    if bad:
        print("check_brand: the product is SchoolingRoot (C600). Say SchoolingRoot, or use companyName for the company:")
        print("\n".join(bad))
        return 1
    print("check_brand: ok")
    return 0


if __name__ == "__main__":
    sys.exit(main())
