"""Make fast, small copies of the product photos that are Google Drive links.

    python tools/mirror_images.py

Runs by itself on GitHub (.github/workflows/images.yml) every time the Admin Panel saves
docs/data/products.json, and can also be run by hand.

- For every Drive photo link in docs/data/products.json it downloads the photo once (no login,
  exactly what a customer would get) and saves WebP copies in docs/img/<id>-<size>.webp
  at the sizes in SIZES. The site then loads these from its own server instead of Google
  (Google resizes on every request and answers ~2-3x slower).
- A photo that Google does not give out without login is PRIVATE: customers cannot see it.
  It is listed in docs/data/img.json under "private" so the Admin Panel can warn.
- Copies of photos that are no longer used by any product are removed.
- Never changes products.json or settings.json.
"""
import io
import json
import re
import sys
import urllib.request
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
IMG = DOCS / "img"
SIZES = (200, 600, 1200)
DRIVE_RX = re.compile(
    r"(?:drive\.google\.com/(?:file/d/|open\?id=|uc\?(?:export=\w+&)?id=|thumbnail\?id=)"
    r"|docs\.google\.com/uc\?(?:export=\w+&)?id=|lh3\.googleusercontent\.com/d/)([\w-]{20,})")


def drive_ids(products):
    out = []
    for p in products:
        for u in p.get("images") or []:
            m = DRIVE_RX.search(u or "")
            if m and m.group(1) not in out:
                out.append(m.group(1))
    return out


def fetch(fid):
    req = urllib.request.Request(f"https://lh3.googleusercontent.com/d/{fid}=w1600",
                                 headers={"User-Agent": "Mozilla/5.0 (site image copier)"})
    with urllib.request.urlopen(req, timeout=60) as r:
        if not r.headers.get("Content-Type", "").startswith("image/"):
            return None
        return r.read()


def main():
    products = json.loads((DOCS / "data" / "products.json").read_text(encoding="utf-8"))
    ids = drive_ids(products)
    IMG.mkdir(exist_ok=True)
    ready, private, failed = [], [], []
    for fid in ids:
        if all((IMG / f"{fid}-{s}.webp").exists() for s in SIZES):
            ready.append(fid)
            continue
        try:
            data = fetch(fid)
        except Exception as e:  # network trouble: leave for the next run, the site falls back to Google
            print(f"could not download {fid}: {e}")
            failed.append(fid)
            continue
        if data is None:
            private.append(fid)
            continue
        im = ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert("RGB")
        for s in SIZES:
            c = im.copy()
            c.thumbnail((s, s * 4))  # width-limited, keeps the shape
            c.save(IMG / f"{fid}-{s}.webp", "WEBP", quality=80, method=6)
        ready.append(fid)
        print(f"copied {fid} ({im.width}x{im.height})")

    used = set(ids)
    for f in IMG.glob("*.webp"):
        if f.name.rsplit("-", 1)[0] not in used:
            f.unlink()
            print("removed unused", f.name)

    out = {"sizes": list(SIZES), "ready": ready, "private": private}
    path = DOCS / "data" / "img.json"
    old = path.read_text(encoding="utf-8") if path.exists() else ""
    new = json.dumps(out, indent=1) + "\n"
    if new != old:
        path.write_text(new, encoding="utf-8")
    if private:
        print("WARNING: PRIVATE Drive photos (customers cannot see them). "
              "Drive: Share -> General access -> Anyone with the link:")
        for fid in private:
            print("  -", fid)
    print(f"images: {len(ready)} ready, {len(private)} private, {len(failed)} failed")


if __name__ == "__main__":
    sys.exit(main())
