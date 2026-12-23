#!/usr/bin/env python3
"""Rebrand the founder's self-contained HTML decks for the website (C606).

    python3 -I scripts/showcase/rebrand_deck.py <deck.html> <public/showcase/out.html>

The decks were made when the product was called NetCyberAI. This copies one, renames the product to SchoolingRoot and
the family app to TopperRoot, keeps the real email address, swaps the old wordmark in every slide's footer for the
SchoolingRoot lockup, relabels the one phone screenshot that said "NETCYBERAI FAMILY", and adds a small embed script:
?slide=<id> opens that slide, &embed hides the deck's own controls so a page can show one slide in a frame.
"""
import base64
import hashlib
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent

# Embedded images replaced by sha256 of their base64 text (the founder's deck assets).
IMAGE_SWAPS = {
    'footer wordmark': ('image/png', HERE / 'footer-lockup.png'),
    'family home': ('image/webp', HERE / 'family-home-topperroot.webp'),
}

TEXT = [
    ('NetCyberAI Family', 'TopperRoot'),
    ('NETCYBERAI FAMILY', 'TOPPERROOT'),
    ('the Family app', 'TopperRoot'),
    ('The Family app', 'TopperRoot'),
    ('Family app', 'TopperRoot'),
    ('www.netcyberai.com', 'www.schoolingroot.com'),
]

EMBED = """<script>/* Website embed (C606): ?slide=<id> opens that slide; &embed hides the deck's controls and turns off its
own click and key navigation, so a page can frame one slide and keep its motion. */
(() => {
  const q = new URLSearchParams(location.search);
  const id = q.get('slide');
  if (id && window.DECK && window.__deck) {
    const i = window.DECK.slides.findIndex((s) => s.id === id);
    if (i >= 0) window.__deck.go(i, 99);
  }
  if (q.has('embed')) {
    const css = document.createElement('style');
    css.textContent = '#prog,#notes,#hud,#ui,#bar{display:none!important}';
    document.head.appendChild(css);
    const stop = (e) => { e.stopImmediatePropagation(); };
    addEventListener('click', stop, true);
    addEventListener('keydown', stop, true);
  }
})();
</script>"""


def footer_swap(html: str) -> str:
    """The footer wordmark is the image the footer markup uses; the family home is the first phone image."""
    out = html
    m = re.search(r'class="foot"><img src="(data:image/webp;base64,[A-Za-z0-9+/=]+)"', out)
    if m:
        mime, path = IMAGE_SWAPS['footer wordmark']
        out = out.replace(m.group(1), f'data:{mime};base64,' + base64.b64encode(path.read_bytes()).decode())
    return out


def family_swap(html: str) -> str:
    m = re.search(r'NETCYBERAI FAMILY', html)
    # The screenshot that carries the old label is the image under the student's Home slide.
    k = html.find('"id": "fam-s-home"')
    if k < 0:
        return html
    m = re.search(r'"img":\s*"(data:image/webp;base64,[A-Za-z0-9+/=]+)"', html[k:])
    if not m:
        return html
    old = m.group(1)
    mime, path = IMAGE_SWAPS['family home']
    return html.replace(old, f'data:{mime};base64,' + base64.b64encode(path.read_bytes()).decode())


def rebrand(html: str) -> str:
    html = family_swap(html)
    html = footer_swap(html)
    for a, b in TEXT:
        html = html.replace(a, b)
    html = re.sub(r'(?<![@\w.])netcyberai\.com', 'schoolingroot.com', html)
    html = html.replace('NetCyberAI', 'SchoolingRoot').replace('NETCYBERAI', 'SCHOOLINGROOT')
    i = html.rfind('</body>')
    return html[:i] + EMBED + html[i:]


if __name__ == '__main__':
    src, dst = Path(sys.argv[1]), Path(sys.argv[2])
    out = rebrand(src.read_text(encoding='utf-8'))
    dst.write_text(out, encoding='utf-8')
    print(f'{dst}: {len(out):,} chars, sha {hashlib.sha256(out.encode()).hexdigest()[:12]}')
