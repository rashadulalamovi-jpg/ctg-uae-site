"""Build the GitHub Pages version of the site into docs/.

    python tools/build_pages.py

- Copies public/ (the same files the Node server uses) into docs/, rewritten for Pages:
  relative asset paths, hash routes (#/stock, #/p/<slug>), window.CTG_STATIC = true,
  and the GitHub backend for the Admin Panel (pages/gh-backend.js).
- docs/data/*.json and docs/uploads/ are live data edited from the Admin Panel on GitHub.
  They are created once from the local data/ folder and never overwritten afterwards.
"""
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUB, PAGES, DOCS = ROOT / "public", ROOT / "pages", ROOT / "docs"


def sub_once(text, old, new, name):
    if old not in text:
        sys.exit(f"build_pages: pattern not found in {name}: {old[:60]!r}")
    return text.replace(old, new)


def internal_links(html):
    # href="/stock" -> href="#/stock" ; href="/" -> href="#/" (asset paths are handled before this)
    return re.sub(r'href="/(?!/)', 'href="#/', html)


def build():
    DOCS.mkdir(exist_ok=True)
    for f in ("style.css", "favicon.svg", "grade-defaults.js", "admin.js"):
        shutil.copy2(PUB / f, DOCS / f)
    shutil.copy2(PAGES / "gh-backend.js", DOCS / "gh-backend.js")
    (DOCS / ".nojekyll").write_text("")
    # custom domain for GitHub Pages (DNS: CNAME uae -> rashadulalamovi-jpg.github.io at Namecheap)
    (DOCS / "CNAME").write_text("uae.ctgclickshop.com\n")

    # ---- index.html ----
    h = (PUB / "index.html").read_text(encoding="utf-8")
    h = sub_once(h, 'href="/style.css"', 'href="style.css"', "index.html")
    h = sub_once(h, '<script src="/app.js"></script>', '<script>window.CTG_STATIC = true;</script>\n  <script src="app.js"></script>', "index.html")
    h = internal_links(h)
    # stock snapshot inside the page: Ready Stock shows instantly, even if a data file is slow or a CDN edge serves a bad copy
    try:
        snap = {n: json.loads((DOCS / "data" / f"{n}.json").read_text(encoding="utf-8")) for n in ("settings", "products")}
        js = json.dumps(snap, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
        h = sub_once(h, '<script>window.CTG_STATIC = true;</script>', '<script>window.CTG_STATIC = true;window.CTG_DATA = ' + js + ';</script>', "index.html")
    except (OSError, ValueError) as e:
        print("warning: no stock snapshot:", e)
    (DOCS / "index.html").write_text(h, encoding="utf-8")

    # ---- app.js ----
    j = (PUB / "app.js").read_text(encoding="utf-8")
    j = sub_once(j, "const href = `/p/${esc(p.slug)}`;", "const href = `#/p/${esc(p.slug)}`;", "app.js")
    j = sub_once(j, "We save your request and also open WhatsApp with the details, so you can send it to us directly.",
                 "Your request opens in WhatsApp with all details filled in — just press send.", "app.js")
    j = internal_links(j)
    (DOCS / "app.js").write_text(j, encoding="utf-8")

    # ---- admin.html ----
    a = (PUB / "admin.html").read_text(encoding="utf-8")
    a = sub_once(a, 'href="/style.css"', 'href="style.css"', "admin.html")
    a = sub_once(a, '<script src="/grade-defaults.js"></script>', '<script src="grade-defaults.js"></script>\n  <script src="gh-backend.js"></script>', "admin.html")
    a = sub_once(a, '<script src="/admin.js"></script>', '<script src="admin.js"></script>', "admin.html")
    a = a.replace('href="/"', 'href="./"')
    (DOCS / "admin.html").write_text(a, encoding="utf-8")

    # ---- cache-busting: each asset URL carries a hash of its content, so browsers fetch new code after every update ----
    import hashlib
    for page in ("index.html", "admin.html"):
        t = (DOCS / page).read_text(encoding="utf-8")
        for f in ("style.css", "app.js", "admin.js", "grade-defaults.js", "gh-backend.js"):
            v = hashlib.sha1((DOCS / f).read_bytes()).hexdigest()[:10]
            t = t.replace(f'="{f}"', f'="{f}?v={v}"')
        (DOCS / page).write_text(t, encoding="utf-8")

    # ---- live data: create once, never overwrite ----
    data = DOCS / "data"
    data.mkdir(exist_ok=True)
    (DOCS / "uploads").mkdir(exist_ok=True)
    keep = DOCS / "uploads" / ".gitkeep"
    keep.touch()
    if not (data / "settings.json").exists():
        shutil.copy2(ROOT / "data" / "settings.json", data / "settings.json")
        print("created docs/data/settings.json from data/settings.json")
    if not (data / "products.json").exists():
        products = json.loads((ROOT / "data" / "products.json").read_text(encoding="utf-8"))
        for p in products:
            for key in ("images", "videos"):
                fixed = []
                for u in p.get(key, []):
                    if u.startswith("/uploads/"):
                        src = ROOT / u.lstrip("/")
                        if src.exists():
                            shutil.copy2(src, DOCS / "uploads" / src.name)
                        u = u.lstrip("/")
                    fixed.append(u)
                p[key] = fixed
        (data / "products.json").write_text(json.dumps(products, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print("created docs/data/products.json from data/products.json")
    print("docs/ built")
    check_drive_public()


def check_drive_public():
    """Warn when a product photo on Google Drive is not shared as 'Anyone with the link'
    (customers would see a blank photo). Read-only: one small request per photo, no cookies."""
    import urllib.request
    try:
        prods = json.loads((DOCS / "data" / "products.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return
    rx = re.compile(r"(?:/file/d/|[?&]id=|googleusercontent\.com/d/)([\w-]{20,})")
    bad = []
    for p in prods:
        for u in p.get("images") or []:
            m = rx.search(u or "")
            if not m:
                continue
            try:
                with urllib.request.urlopen(f"https://lh3.googleusercontent.com/d/{m.group(1)}=w200", timeout=15) as r:
                    ok = r.headers.get("Content-Type", "").startswith("image/")
            except Exception:
                ok = False
            if not ok:
                bad.append(f"{p.get('model') or p.get('slug')}: {m.group(1)}")
    if bad:
        print("WARNING: these Drive photos are PRIVATE - customers cannot see them. "
              "In Drive: Share -> General access -> Anyone with the link.")
        for b in bad:
            print("  -", b)

if __name__ == "__main__":
    build()
