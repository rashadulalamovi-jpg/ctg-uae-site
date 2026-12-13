# CTG Click Shop UAE — B2B laptop stock সাইট

Sharjah-ভিত্তিক পাইকারি ক্রেতাদের জন্য ক্যাটালগ আর WhatsApp enquiry। Online payment নেই।

## চালানো
```
node server.js
```
- সাইট: http://localhost:8080
- Admin: http://localhost:8080/admin
- প্রথমবার চালালে admin password তৈরি হয়ে `ADMIN_PASSWORD.txt`-এ লেখা থাকে। Login করে Settings থেকে password বদলান, তারপর file-টা মুছে দিন।

## পেজ
| পথ | কাজ |
|---|---|
| `/` | হোম: search, series, featured stock, latest |
| `/stock` | Ready Stock: search, series, grade আর sort দিয়ে filter |
| `/p/<slug>` | প্রোডাক্ট: grade বাছাই, Condition Details, AED দাম, পরিমাণ, WhatsApp enquiry |
| `/sourcing` | Sourcing Request form। সার্ভারে সেভ হয়, Admin → Requests-এ দেখা যায় |
| `/quality`, `/how-it-works` | QC আর অর্ডারের ধাপ |

## Data (সার্ভারে সেভ হয়)
- `data/products.json`: পণ্য
- `data/settings.json`: নাম, WhatsApp নম্বর, series তালিকা
- `data/requests.json`: sourcing request
- `data/admin.json`: password hash
- `uploads/`: ছবি আর ভিডিও

Backup নিতে `data/` আর `uploads/` folder copy করলেই হবে।

## Brand
- Logo আর app icon নেওয়া হয় সরাসরি ctgclickshop.com থেকে
- রং: লাল #EC1B24, সবুজ #08783C, ব্যাকগ্রাউন্ড #F4F5F7
- Font: Hind Siliguri

## GitHub Pages সংস্করণ (`docs/`)
- Live: https://rashadulalamovi-jpg.github.io/ctg-uae-site/  ·  Admin: `.../ctg-uae-site/admin.html`
- Server লাগে না। Admin-এ save করলে GitHub API দিয়ে সরাসরি `docs/data/*.json` আর `docs/uploads/`-এ commit হয়, ১–২ মিনিটে সাইটে দেখায়
- Admin login: GitHub fine-grained token (শুধু এই repo, Contents: Read and write)। Token শুধু browser-এ থাকে
- Sourcing Request সার্ভারে জমা হয় না, সরাসরি WhatsApp-এ যায়
- `public/` বদলালে আবার চালাও: `python tools/build_pages.py` (live data ছোঁয় না)
