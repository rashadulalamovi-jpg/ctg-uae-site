"""Build the GitHub Pages version of the site into docs/.

    python tools/build_pages.py

- Copies public/ (the same files the Node server uses) into docs/, rewritten for Pages:
  one HTML file per page (about.html is served at /about, p/<slug>.html at /p/<slug>), window.CTG_STATIC = true,
  and the GitHub backend for the Admin Panel (pages/gh-backend.js).
- docs/data/*.json and docs/uploads/ are live data edited from the Admin Panel on GitHub.
  They are created once from the local data/ folder and never overwritten afterwards.
"""
import json
import re
import shutil
import sys
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUB, PAGES, DOCS = ROOT / "public", ROOT / "pages", ROOT / "docs"


def sub_once(text, old, new, name):
    if old not in text:
        sys.exit(f"build_pages: pattern not found in {name}: {old[:60]!r}")
    return text.replace(old, new)


# page -> (tab title, description); the title is also what WhatsApp shows when the link is shared
SITE = "CTG Click Shop UAE"
ROUTES = {
    "stock": "Ready Stock | " + SITE,
    "sourcing": "Sourcing Request | " + SITE,
    "quality": "Quality & QC | " + SITE,
    "how-it-works": "How It Works | " + SITE,
    "about": "About Us — Muhammed Rashadul Alam, Founder & CEO | " + SITE,
    "videos": "Inside Dubai Warehouses | " + SITE,
    "privacy": "Privacy Policy | " + SITE,
}


def page_for(html, path, title):
    t = escape(title, quote=True)
    html = re.sub(r"<title>.*?</title>", lambda m: f"<title>{t}</title>", html, count=1)
    html = re.sub(r'(<meta property="og:title" content=")[^"]*', lambda m: m.group(1) + t, html, count=1)
    if path is not None:
        html = html.replace("</title>", f'</title>\n  <link rel="canonical" href="https://uae.ctgclickshop.com/{path}">', 1)
    return html


def build():
    DOCS.mkdir(exist_ok=True)
    for f in ("style.css", "favicon.svg", "grade-defaults.js", "admin.js", "invoice.js", "founder_cut.webp", "site_bd.webp", "site_uae.webp"):
        shutil.copy2(PUB / f, DOCS / f)
    shutil.copy2(PAGES / "gh-backend.js", DOCS / "gh-backend.js")
    (DOCS / ".nojekyll").write_text("")
    # custom domain for GitHub Pages (DNS: CNAME uae -> rashadulalamovi-jpg.github.io at Namecheap)
    (DOCS / "CNAME").write_text("uae.ctgclickshop.com\n")
    # proves to Google Search Console that the site is ours; must stay online
    gv = "google1f6cf14f52f1b9db.html"
    (DOCS / gv).write_text(f"google-site-verification: {gv}", encoding="utf-8")
    # ---- index.html ----
    h = (PUB / "index.html").read_text(encoding="utf-8")
    h = sub_once(h, 'href="/style.css"', 'href="style.css"', "index.html")
    h = sub_once(h, '<script src="/app.js"></script>', '<script>window.CTG_STATIC = true;</script>\n  <script src="app.js"></script>', "index.html")
    h = sub_once(h, '<script src="/grade-defaults.js"></script>', '<script src="grade-defaults.js"></script>', "index.html")
    h = sub_once(h, '<meta charset="utf-8">', '<meta charset="utf-8">\n  <base href="/">', "index.html")  # assets load from the root on /p/... too
    shell = h
    js = ""
    # stock snapshot inside the page: Ready Stock shows instantly, even if a data file is slow or a CDN edge serves a bad copy
    try:
        snap = {n: json.loads((DOCS / "data" / f"{n}.json").read_text(encoding="utf-8")) for n in ("settings", "products")}
        imgf = DOCS / "data" / "img.json"
        snap["img"] = json.loads(imgf.read_text(encoding="utf-8")) if imgf.exists() else None
        js = json.dumps(snap, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
        h = sub_once(h, '<script>window.CTG_STATIC = true;</script>', '<script>window.CTG_STATIC = true;window.CTG_DATA = ' + js + ';</script>', "index.html")
    except (OSError, ValueError) as e:
        print("warning: no stock snapshot:", e)
    (DOCS / "index.html").write_text(h, encoding="utf-8")

    # ---- app.js ----
    j = (PUB / "app.js").read_text(encoding="utf-8")
    j = sub_once(j, "We save your request and also open WhatsApp with the details, so you can send it to us directly.",
                 "Your request opens in WhatsApp with all details filled in — just press send.", "app.js")
    (DOCS / "app.js").write_text(j, encoding="utf-8")

    # ---- admin.html ----
    a = (PUB / "admin.html").read_text(encoding="utf-8")
    a = sub_once(a, 'href="/style.css"', 'href="style.css"', "admin.html")
    a = sub_once(a, '<script src="/grade-defaults.js"></script>', '<script src="grade-defaults.js"></script>\n  <script src="gh-backend.js"></script>', "admin.html")
    a = sub_once(a, '<script src="/admin.js"></script>', '<script src="admin.js"></script>', "admin.html")
    a = sub_once(a, '<script src="/invoice.js"></script>', '<script src="invoice.js"></script>', "admin.html")
    a = a.replace('href="/"', 'href="./"')
    (DOCS / "admin.html").write_text(a, encoding="utf-8")

    # ---- one file per page, so /about works and opens with status 200 ----
    (DOCS / "snap.js").write_text("window.CTG_DATA = " + (js if js else "null") + ";\n", encoding="utf-8")
    light = sub_once(shell, '<script>window.CTG_STATIC = true;</script>', '<script>window.CTG_STATIC = true;</script>\n  <script src="snap.js"></script>', "index.html")
    pages = ["index.html", "admin.html", "404.html"]
    for r, t in ROUTES.items():
        (DOCS / f"{r}.html").write_text(page_for(h, r, t), encoding="utf-8")
        pages.append(f"{r}.html")
    shutil.rmtree(DOCS / "p", ignore_errors=True)
    (DOCS / "p").mkdir()
    for p in (snap["products"] if js else []):
        if p.get("active") and re.fullmatch(r"[A-Za-z0-9._-]+", p.get("slug", "")):
            name = f'{p.get("brand", "")} {p.get("model", "")}'.strip()
            name = re.sub(r"^(\w+)\s+\1\s", r"\1 ", name, flags=re.I)
            (DOCS / "p" / f'{p["slug"]}.html').write_text(page_for(light, f'p/{p["slug"]}', f"{name} | {SITE}"), encoding="utf-8")
            pages.append(f'p/{p["slug"]}.html')
    # ---- for Google: every page and every active product; Admin and the data files are left out ----
    base = "https://uae.ctgclickshop.com/"
    when = {f'p/{p["slug"]}': str(p.get("updatedAt") or "")[:10] for p in (snap["products"] if js else []) if p.get("slug")}
    urls = [""] + list(ROUTES) + [x[:-5] for x in pages if x.startswith("p/")]
    rows = []
    for u in urls:
        d = when.get(u, "")
        rows.append(f"  <url><loc>{base}{u}</loc>" + (f"<lastmod>{d}</lastmod>" if re.fullmatch(r"\d{4}-\d\d-\d\d", d) else "") + "</url>")
    (DOCS / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "\n".join(rows) + "\n</urlset>\n", encoding="utf-8")
    (DOCS / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {base}sitemap.xml\n", encoding="utf-8")
    # products added in Admin after this build have no file yet: GitHub serves 404.html, which is the same site
    (DOCS / "404.html").write_text(light, encoding="utf-8")

    # ---- cache-busting: each asset URL carries a hash of its content, so browsers fetch new code after every update ----
    import hashlib
    for page in pages:
        t = (DOCS / page).read_text(encoding="utf-8")
        for f in ("style.css", "app.js", "admin.js", "invoice.js", "grade-defaults.js", "gh-backend.js", "snap.js"):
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



if __name__ == "__main__":
    build()
