// CTG Click Shop UAE - Admin > Invoices
// Proforma Invoice, Commercial Invoice and Packing List from one order.
// Every price here belongs to ONE buyer's invoice: nothing on this tab changes the website price.
// Buyer names, prices, bank details and the signature are kept in this browser (localStorage) and in the PRIVATE repo ctg-uae-private.
// They must never go to the website repo: that one is public.
(() => {
  const KEY = 'ctg_invoices';
  const GR = { excellent: 'Excellent', very_good: 'Very Good', good: 'Good' };
  const TYPES = { pi: { code: 'PI', name: 'Proforma Invoice' }, ci: { code: 'CI', name: 'Commercial Invoice' }, pl: { code: 'PL', name: 'Packing List' } };
  const STATUS = { draft: 'Draft', sent: 'Sent', paid: 'Paid', handed: 'Handed over', cancelled: 'Cancelled' };
  const TERMS = ['Goods are released only after full payment is received in our account or in cash at our Sharjah office.', 'Price covers the goods only. Freight, customs duty and destination taxes are paid by the buyer.', 'Stock is reserved after payment is confirmed.', 'Bank details never change by message. If you receive different details, call us before you pay.'].join('\n');
  const SELLER = { name: 'CTG Click Shop UAE', licence: '', trn: '', accName: '', bank: '', iban: '', swift: '', warranty: '', terms: TERMS, usd: 3.6725, sign: '', signer: 'Muhammed Rashadul Alam', role: 'Founder & CEO, CTG Click Shop' };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const n = (v) => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
  const r2 = (v) => Math.round((n(v) + Number.EPSILON) * 100) / 100;
  const money = (v) => r2(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const short = (v) => r2(v).toLocaleString('en-US', { maximumFractionDigits: 2 });
  const pcs = (q) => `${short(q)} ${n(q) === 1 ? 'pc' : 'pcs'}`;
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const day = (s) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? `${+m[3]} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m[2] - 1]} ${m[1]}` : ''; };
  const plus = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return iso(d); };

  // ---------- storage ----------
  let S = { seller: { ...SELLER }, list: [] };
  try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && Array.isArray(j.list)) S = { seller: { ...SELLER, ...j.seller }, list: j.list }; } catch (e) { /* start empty */ }
  if (!S.gone) S.gone = {};
  // Every invoice carries the time of its last change (at). The newer copy wins, so two tabs or a phone and a PC never wipe each other's work.
  const plain = (v) => JSON.stringify({ ...v, at: undefined });
  let snap = new Map(); let snapSeller = '';
  const mark = () => { snap = new Map(S.list.map((v) => [v.id, plain(v)])); snapSeller = plain(S.seller); };
  try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && j.gone) S.gone = j.gone; } catch (e) { /* no deletions yet */ }
  if (!S.seller.at) S.seller.at = plain(S.seller) === plain(SELLER) ? 0 : 1;
  S.list.forEach((v) => { if (!v.at) v.at = 1; });
  mark();
  function touch() { // finds what changed since the last look
    const now = (old) => Math.max(Date.now(), n(old) + 1); let c = false;
    S.list.forEach((v) => { if (snap.get(v.id) !== plain(v)) { v.at = now(Math.max(n(v.at), n(S.gone[v.id]))); delete S.gone[v.id]; c = true; } });
    const ids = new Set(S.list.map((v) => v.id));
    for (const id of snap.keys()) if (!ids.has(id)) { S.gone[id] = now(S.gone[id]); c = true; }
    if (snapSeller !== plain(S.seller)) { S.seller.at = now(S.seller.at); c = true; }
    mark(); return c;
  }
  const fill = (o, v) => { Object.keys(o).forEach((k) => delete o[k]); Object.assign(o, v); };
  function merge(j) { // takes what is newer in j; objects on screen keep their identity
    if (!j || !Array.isArray(j.list)) return false; let c = false;
    for (const [id, at] of Object.entries(j.gone || {})) if (n(at) > n(S.gone[id])) { S.gone[id] = n(at); c = true; }
    const b = blank();
    for (const v of j.list) {
      if (!v || !v.id || !Array.isArray(v.items) || n(S.gone[v.id]) >= Math.max(1, n(v.at))) continue;
      const mine = S.list.find((x) => x.id === v.id); const full = { ...b, ...v, buyer: { ...b.buyer, ...v.buyer }, ship: { ...b.ship, ...v.ship }, at: Math.max(1, n(v.at)) };
      if (!mine) { S.list.push(full); c = true; } else if (n(v.at) > n(mine.at)) { fill(mine, full); c = true; }
    }
    S.list = S.list.filter((v) => !(n(S.gone[v.id]) >= n(v.at)));
    if (j.seller && n(j.seller.at) > n(S.seller.at)) { fill(S.seller, { ...SELLER, ...j.seller }); c = true; }
    if (cur && !S.list.includes(cur)) cur = null;
    mark(); return c;
  }
  const readLocal = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
  const write = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (e) { toast('Browser-এ জায়গা নেই। Backup নামিয়ে সই-এর ছবি ছোট করুন।', true); return false; } };
  const store = () => { const c = touch(); merge(readLocal()); const ok = write(); if (c) later(); return ok; };

  // ---------- private GitHub repo ----------
  const PRIV = () => (window.CTG_BACKEND && window.CTG_BACKEND.priv) || null;
  let sync = { state: 'idle', msg: '', at: 0 }; let busy = false; let again = false; let wait = 0;
  const hhmm = (t) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  function later() { if (!PRIV()) return; again = true; if (sync.state !== 'setup') setSync('wait'); clearTimeout(wait); wait = setTimeout(syncNow, 3000); }
  function setSync(state, msg = '') { sync = { state, msg, at: state === 'ok' ? Date.now() : sync.at }; const el = document.getElementById('ivSync'); if (el) el.innerHTML = syncLine(); }
  function syncLine() {
    const p = PRIV(); if (!p) return 'ক্রেতা আর bank-এর তথ্য শুধু এই browser-এ থাকে। তাই মাঝে মাঝে Backup নামিয়ে রাখুন।';
    const btn = ' <button type="button" class="iv-link" data-ivact="sync">আবার চেষ্টা করুন</button>';
    if (sync.state === 'ok') return `<b style="color:#08783C">✓ Private GitHub-এ সেভ আছে</b> (${hhmm(sync.at)})। ফোন আর PC, দুই জায়গা থেকেই দেখা যাবে।`;
    if (sync.state === 'setup') return `<b style="color:#b42318">এখনো শুধু এই browser-এ সেভ আছে।</b> ${esc(sync.msg)}<br>একবার এই কাজ করুন: ১) <a href="https://github.com/new?name=${p.repo}&visibility=private" target="_blank" rel="noopener">নতুন repo খুলুন ↗</a>, নাম <b>${p.repo}</b>, আর অবশ্যই <b>Private</b> বাছুন। ২) <a href="https://github.com/settings/personal-access-tokens" target="_blank" rel="noopener">আপনার token খুলুন ↗</a> → Edit → Only select repositories-এ <b>${p.repo}</b> যোগ করুন (আগেরটাও থাকবে) → Update।${btn}`;
    if (sync.state === 'err') return `<b style="color:#b42318">GitHub-এ সেভ হয়নি, এই browser-এ সেভ আছে।</b> ${esc(sync.msg)}${btn}`;
    return 'এই browser-এ সেভ আছে, private GitHub-এ সেভ হচ্ছে…';
  }
  async function syncNow() {
    const p = PRIV(); if (!p) return; if (busy) { again = true; return; }
    busy = true; again = false; clearTimeout(wait); setSync('wait');
    try {
      for (let i = 0; ; i += 1) {
        const got = await p.load(); touch();
        const changed = [merge(readLocal()), merge(got.value)].some(Boolean); write();
        if (changed && root && document.getElementById('ivRoot') && !(document.activeElement && inside(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) draw();
        const text = JSON.stringify(S);
        const same = got.value && S.list.length === got.value.list.length && Object.keys(S.gone).length === Object.keys(got.value.gone || {}).length && n(got.value.seller && got.value.seller.at) === n(S.seller.at) && S.list.every((v) => { const o = got.value.list.find((x) => x.id === v.id); return o && n(o.at) === n(v.at); });
        if (same || (!got.value && !S.list.length && !S.seller.at)) break;
        try { await p.save(JSON.parse(text), got.sha); break; } catch (e) { if (i >= 3 || ![409, 422].includes(e.status)) throw e; } // someone else saved first: read again and merge
      }
      setSync('ok');
    } catch (e) { setSync(e.setup ? 'setup' : 'err', e.message === 'Failed to fetch' ? 'Internet নেই।' : e.message); }
    busy = false; if (again && sync.state === 'ok') later();
  }
  window.addEventListener('storage', (e) => { if (e.key !== KEY || !e.newValue) return; touch(); if (merge(readLocal()) && document.getElementById('ivRoot') && document.hidden) draw(); });
  document.addEventListener('visibilitychange', () => { if (!document.getElementById('ivRoot') || !PRIV()) return; if (document.hidden ? again : Date.now() - sync.at > 30000) syncNow(); });
  function toast(msg, err) { const t = document.createElement('div'); t.className = `toast ${err ? 'err' : ''}`; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 3000); }

  let D = { products: [], settings: {} };
  let root = null; let cur = null; let doc = 'pi'; let page = 'edit';
  let bulk = { dir: '-', val: '', unit: '%' };

  // ---------- sums ----------
  const base = (it) => (n(it.base) > n(it.price) ? n(it.base) : n(it.price)); // a raised price is simply the price; only cuts are shown as a discount
  function sums(v) {
    const goods = r2(v.items.reduce((a, it) => a + n(it.qty) * n(it.price), 0));
    const list = r2(v.items.reduce((a, it) => a + n(it.qty) * base(it), 0));
    const total = r2(Math.max(0, goods - n(v.less) + n(v.extra)));
    return { goods, list, total, cut: r2(list - goods), qty: v.items.reduce((a, it) => a + n(it.qty), 0), due: r2(Math.max(0, total - n(v.paid))), over: r2(n(v.paid) - total) };
  }
  function words(num) {
    const A = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '); const B = '- - twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
    const w = (x) => (x < 20 ? A[x] : x < 100 ? B[Math.floor(x / 10)] + (x % 10 ? `-${A[x % 10]}` : '') : x < 1000 ? `${A[Math.floor(x / 100)]} hundred${x % 100 ? ` ${w(x % 100)}` : ''}` : x < 1e6 ? `${w(Math.floor(x / 1000))} thousand${x % 1000 ? ` ${w(x % 1000)}` : ''}` : `${w(Math.floor(x / 1e6))} million${x % 1e6 ? ` ${w(x % 1e6)}` : ''}`);
    const c = Math.round(n(num) * 100); const f = c % 100;
    return `UAE Dirhams ${w(Math.floor(c / 100))}${f ? ` and ${w(f)} fils` : ''} only`;
  }
  const noOf = (v, t = doc) => `${TYPES[t].code}-UAE-${v.no}`;
  function nextNo() { const y = String(new Date().getFullYear()); const m = Math.max(0, ...S.list.filter((x) => String(x.no).startsWith(`${y}-`)).map((x) => n(String(x.no).slice(5)))); return `${y}-${String(m + 1).padStart(4, '0')}`; }
  const blank = () => ({ id: Math.random().toString(36).slice(2, 10), no: nextNo(), date: iso(new Date()), valid: plus(3), status: 'draft', buyer: { company: '', person: '', phone: '', country: '', address: '' }, ship: { cargo: '', address: '', mark: '' }, items: [], less: 0, lessWhy: '', extra: 0, extraWhy: '', paid: 0, showCut: true, cartons: '', weight: '', serials: '' });

  // ---------- products -> invoice lines ----------
  function choices() {
    const out = [];
    for (const p of D.products) {
      const name = `${p.brand || ''} ${p.model || ''}`.trim().replace(/^(\w+)\s+\1\s/i, '$1 ');
      if (p.part) {
        const spec = `${p.part.type}, ${p.part.size}, ${p.part.condition}`;
        if (p.part.mix && p.part.mix.on) out.push({ k: `${p.id}|mix`, name, spec, grade: '', note: '', price: n(p.part.mix.price), stock: n(p.part.mix.stock) });
        else (p.part.rows || []).filter((r) => r.on).forEach((r) => out.push({ k: `${p.id}|${r.v}`, name, spec: `${spec}, ${r.v}${p.kind === 'ssd' ? '%+ health' : ' MHz'}`, grade: '', note: '', price: n(r.price), stock: n(r.stock) }));
        continue;
      }
      for (const g of Object.keys(GR)) {
        const d = (p.grades || {})[g]; if (!d || !d.enabled) continue;
        const spec = [p.processor, p.ram && `${p.ram}${/^ddr/.test(p.ramType || '') ? ` ${p.ramType.toUpperCase()}` : ''} RAM`, p.ssd && `${p.ssd} SSD`, p.screen, p.keyboard && `${p.keyboard} keyboard`].filter(Boolean).join(', ');
        const same = d.cPanel && d.cPanel === d.backCover; const lc = (x) => String(x).charAt(0).toLowerCase() + String(x).slice(1);
        const note = ['Reconditioned', d.topCover && (/top cover/i.test(d.topCover) ? d.topCover : `Top cover: ${lc(d.topCover)}`), same ? `C-panel and back cover: ${lc(d.cPanel)}` : d.cPanel && `C-panel: ${lc(d.cPanel)}`, !same && d.backCover && `Back cover: ${lc(d.backCover)}`, d.ramSsd].filter(Boolean).join('. ');
        out.push({ k: `${p.id}|${g}`, name, spec, grade: GR[g], note: `${note}. Chargers not included.`, price: n(d.price), stock: n(d.stock) });
      }
    }
    return out;
  }
  // what this buyer paid last time for the same product and grade
  function lastPrice(it) {
    const me = (cur.buyer.company || cur.buyer.person || '').trim().toLowerCase(); if (!me || !it.k) return 0;
    const old = S.list.filter((v) => v.id !== cur.id && v.status !== 'cancelled' && (v.buyer.company || v.buyer.person || '').trim().toLowerCase() === me).sort((a, b) => (a.no < b.no ? 1 : -1));
    for (const v of old) { const x = v.items.find((i) => i.k === it.k); if (x) return n(x.price); }
    return 0;
  }
  function diff(it) {
    const d = r2(n(it.price) - n(it.base)); if (!n(it.base)) return '<span class="iv-d">নিজের লেখা দাম</span>';
    if (!d) return '<span class="iv-d">সাইটের দামেই আছে</span>';
    return `<span class="iv-d ${d < 0 ? 'dn' : 'up'}">${d < 0 ? 'কমেছে' : 'বেড়েছে'} ${short(Math.abs(d))} AED (${(Math.abs(d) / it.base * 100).toFixed(1)}%)</span> <button type="button" data-ivset="${cur.items.indexOf(it)}:${it.base}">সাইটের দামে ফেরান</button>`;
  }

  // ---------- printed page (A4) ----------
  const CSS = `@page{size:A4;margin:0}@page long{size:A4;margin:12mm 0}*{box-sizing:border-box;margin:0}:root{--red:#EC1B24;--green:#08783C;--ink:#11151c;--mid:#59606c;--line:#dfe2e7}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font:400 9.6pt/1.45 "Hind Siliguri",Arial,sans-serif;color:var(--ink);background:#fff}
.a4{width:210mm;min-height:296.8mm;padding:9mm 14mm 0;position:relative;display:flex;flex-direction:column;margin:0 auto}.a4::before{content:"";position:absolute;inset:0 0 auto;height:2.4mm;background:linear-gradient(90deg,var(--red) 0 68%,var(--green) 68%)}
body.long{page:long}body.long .a4{display:block;min-height:0;padding-top:6mm}body.long .sign{margin-top:8mm}tr,.pay,.sum,.terms,.sign,.foot{break-inside:avoid}
b,h1,h2{font-weight:700}.num{font-variant-numeric:tabular-nums;white-space:nowrap}
.head{display:flex;justify-content:space-between;align-items:flex-start;gap:6mm}.brand{display:flex;align-items:center;gap:4mm}.brand img{height:15mm;display:block}.brand b{display:block;font-size:13pt;line-height:1.2}.brand span{color:var(--mid);font-size:9pt}.doc{text-align:right}.doc h1{font-size:23pt;line-height:1.1;letter-spacing:-.02em;white-space:nowrap}.doc p{font-size:11pt;font-weight:600;color:var(--red);margin-top:1mm}
.meta{display:grid;grid-template-columns:repeat(4,1fr);margin-top:4mm;border-top:1px solid var(--ink);border-bottom:1px solid var(--line)}.meta div{padding:2.2mm 0 2mm 4mm;border-left:1px solid var(--line)}.meta div:first-child{padding-left:0;border-left:0}.meta span,.lab{display:block;color:var(--mid);font-size:8.4pt}.meta b{font-size:10.4pt;font-weight:600}.meta .ok{color:var(--green)}
.who{display:grid;grid-template-columns:1.15fr 1fr 1fr;gap:7mm;margin-top:3.5mm;font-size:9pt}.who h2{font-size:11pt;line-height:1.3;margin:.4mm 0 .8mm}.who p{color:#333943;overflow-wrap:anywhere}
table{width:100%;border-collapse:collapse;margin-top:4mm}th{background:var(--ink);color:#fff;font-size:8.8pt;font-weight:600;text-align:left;padding:2mm 3mm}td{padding:2.4mm 3mm;vertical-align:top;border-bottom:1px solid var(--line)}th.r,td.r{text-align:right}td .name{font-size:11.5pt;font-weight:700;line-height:1.3}td .spec{color:#333943;font-size:9pt}td .grade{font-size:9pt;margin-top:.6mm}td .grade b{color:var(--green)}td s{display:block;color:var(--mid);font-size:8.8pt}
body.many td{padding:1.6mm 3mm}body.many td .name{font-size:10pt}body.many td .spec,body.many td .grade{font-size:8.5pt;line-height:1.35}i{font-style:normal}body.many th,body.many td{padding-left:2mm;padding-right:2mm}body.many col.q{width:16mm!important}body.many col.m{width:27mm!important}
body.tight .a4{padding-top:6.5mm}body.tight .brand img{height:13mm}body.tight .doc h1{font-size:20pt}body.tight .meta{margin-top:2.5mm}body.tight .meta div{padding-top:1.4mm;padding-bottom:1.2mm}body.tight .who,body.tight table,body.tight .pay,body.tight .terms{margin-top:2.5mm}body.tight .who,body.tight .pay{font-size:8.5pt;line-height:1.35}body.tight td{padding-top:1.3mm;padding-bottom:1.3mm}body.tight td .spec,body.tight td .grade{font-size:8.2pt;line-height:1.3}body.tight .sum{margin-top:2mm}body.tight .pay{padding:2.4mm 4mm}body.tight .terms{font-size:8.1pt;line-height:1.35}body.tight .box .area{height:14mm}body.tight .box img{max-height:14mm}body.tight .sign{padding:1mm 0 3mm}body.tight .foot{padding-top:2.6mm;padding-bottom:3mm}
.sum{display:grid;grid-template-columns:1fr 76mm;gap:8mm;margin-top:3mm;align-items:start}.words{font-size:9pt;padding-top:1mm}.words b{display:block;font-size:10pt;font-weight:600}.words p{margin-top:2mm;color:var(--mid)}.tot div{display:flex;justify-content:space-between;gap:4mm;padding:.9mm 3mm;font-size:9.6pt}.tot .cut{color:var(--green);font-weight:600}.tot .big{background:var(--red);color:#fff;padding:2.4mm 3mm;margin-top:1mm;align-items:baseline;font-weight:700;font-size:11pt}.tot .big.ok{background:var(--green)}.tot .big .num{font-size:16pt;line-height:1.1}.tot .usd{color:var(--mid);font-size:9pt}
.pay{display:grid;grid-template-columns:1fr 1fr;gap:8mm;background:#f5f6f8;padding:3.2mm 4mm;margin-top:3.5mm;font-size:9pt}.pay h2,.terms h2{font-size:10.6pt;margin-bottom:1.4mm}.pay dl{display:grid;grid-template-columns:27mm 1fr;row-gap:.9mm}.pay dt{color:var(--mid)}.pay dd{margin:0;font-weight:500;overflow-wrap:anywhere}.pay ol{padding-left:4.5mm}.pay li{margin-bottom:.8mm}.pay li::marker{font-weight:700;color:var(--red)}.ser{white-space:pre-line;columns:2;font-size:8.6pt}
.terms{margin-top:3.5mm;font-size:8.7pt;color:#333943}.terms h2{color:var(--ink)}.terms ul{padding-left:4mm;columns:2;column-gap:8mm}.terms li{break-inside:avoid;margin-bottom:.8mm}
.sign{display:grid;grid-template-columns:1fr 52mm 52mm;gap:8mm;align-items:end;margin-top:auto;padding:2mm 0 4mm}.qr{display:flex;gap:3.5mm;align-items:center;font-size:8.6pt;color:var(--mid)}.qr svg{width:19mm;height:19mm;flex:none}.qr b{display:block;color:var(--ink);font-size:9.6pt}.box{font-size:8.6pt;color:var(--mid)}.box .area{height:18mm;display:grid;place-items:end center}.box img{max-height:18mm;max-width:50mm;display:block}.box .ln{border-top:1px solid var(--ink);padding-top:1mm}.box b{color:var(--ink);font-size:9.4pt;font-weight:600;display:block}
.foot{margin:0 -14mm;background:var(--ink);color:#c9ccd3;padding:3.6mm 14mm 4mm;display:grid;grid-template-columns:1.25fr 1fr .8fr;gap:7mm;font-size:8.3pt;line-height:1.4}.foot b{color:#fff;display:block;font-weight:600;font-size:8.9pt}`;
  const QR = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 116 116" aria-hidden="true"><path transform="scale(4)" class="qrline" stroke="#11151c" d="M0 0.5h7m2 0h1m1 0h1m2 0h1m2 0h3m2 0h7m-29 1h1m5 0h1m9 0h1m1 0h1m3 0h1m5 0h1m-29 1h1m1 0h3m1 0h1m2 0h1m1 0h1m2 0h2m1 0h1m4 0h1m1 0h3m1 0h1m-29 1h1m1 0h3m1 0h1m2 0h3m1 0h1m4 0h1m3 0h1m1 0h3m1 0h1m-29 1h1m1 0h3m1 0h1m2 0h1m2 0h1m9 0h1m1 0h3m1 0h1m-29 1h1m5 0h1m1 0h3m4 0h1m3 0h1m2 0h1m5 0h1m-29 1h7m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h7m-20 1h1m1 0h3m1 0h3m1 0h1m-20 1h1m2 0h1m1 0h2m1 0h2m4 0h1m1 0h1m1 0h1m1 0h2m1 0h1m-24 1h1m2 0h2m4 0h1m3 0h1m1 0h1m4 0h3m2 0h1m2 0h1m-29 1h4m2 0h1m1 0h1m1 0h1m2 0h2m2 0h1m1 0h1m5 0h3m-26 1h1m1 0h2m1 0h2m2 0h3m1 0h2m3 0h1m1 0h3m1 0h2m-25 1h2m1 0h2m3 0h1m2 0h1m2 0h1m1 0h4m2 0h1m1 0h2m-29 1h1m1 0h1m1 0h2m1 0h1m1 0h3m1 0h2m2 0h1m1 0h2m2 0h1m-22 1h5m4 0h4m3 0h1m1 0h3m1 0h5m-29 1h3m1 0h2m1 0h3m2 0h1m2 0h4m2 0h1m3 0h1m1 0h1m-28 1h1m2 0h1m2 0h1m2 0h5m2 0h2m1 0h3m5 0h1m-27 1h4m2 0h3m1 0h4m1 0h2m3 0h3m1 0h1m2 0h1m-29 1h1m1 0h1m1 0h1m1 0h2m1 0h1m1 0h1m2 0h1m2 0h1m3 0h4m2 0h2m-27 1h3m3 0h1m1 0h1m3 0h1m2 0h2m4 0h1m3 0h2m-29 1h1m2 0h1m1 0h3m1 0h3m3 0h2m2 0h6m1 0h1m-19 1h1m2 0h1m2 0h1m1 0h1m2 0h2m3 0h1m1 0h3m-29 1h7m2 0h1m1 0h2m7 0h1m1 0h1m1 0h1m2 0h1m-28 1h1m5 0h1m1 0h1m5 0h1m3 0h1m1 0h1m3 0h5m-29 1h1m1 0h3m1 0h1m2 0h1m1 0h1m4 0h3m1 0h5m3 0h1m-29 1h1m1 0h3m1 0h1m1 0h4m1 0h1m8 0h6m-28 1h1m1 0h3m1 0h1m3 0h1m1 0h3m4 0h2m3 0h3m1 0h1m-29 1h1m5 0h1m3 0h1m1 0h1m1 0h2m1 0h5m5 0h1m-28 1h7m1 0h2m2 0h2m3 0h1m2 0h5m2 0h1"/></svg>';
  const waNo = () => { const w = String((D.settings || {}).whatsapp || '971568455072'); return /^971\d{9}$/.test(w) ? `+971 ${w.slice(3, 5)} ${w.slice(5, 8)} ${w.slice(8)}` : `+${w}`; };
  function paper(v, t) {
    const s = S.seller; const x = sums(v); const no = noOf(v, t); const br = (a) => a.filter(Boolean).map(esc).join('<br>');
    const paid = x.total > 0 && x.due === 0; const cutOn = v.showCut && x.cut > 0;
    const state = paid ? 'Paid in full' : n(v.paid) > 0 ? 'Part paid' : 'Awaiting payment';
    const terms = String(s.terms || '').split('\n').map((l) => l.trim()).filter(Boolean); if (s.warranty) terms.push(`Warranty: ${s.warranty}`);
    if (t === 'pi') terms.push('This proforma is an offer to supply. It is not a tax invoice or proof of payment.');
    const meta = t === 'pl' ? [['Date', day(v.date)], ['Total quantity', pcs(x.qty)], ['Cartons', v.cartons || '-'], ['Gross weight', v.weight ? `${v.weight} kg` : '-']]
      : [['Issue date', day(v.date)], t === 'pi' ? ['Price valid until', day(v.valid)] : ['Proforma ref.', noOf(v, 'pi')], ['Currency', 'UAE Dirham (AED)'], ['Status', state, paid]];
    const rows = v.items.map((it, i) => `<tr><td>${i + 1}</td><td><div class="name">${esc(it.name)}</div><div class="spec">${esc(it.spec)}</div>${it.grade || it.note ? `<div class="grade">${it.grade ? `<b>Grade: ${esc(it.grade)}.</b> ` : ''}<i>${esc(it.note)}</i></div>` : ''}</td><td class="r num">${pcs(it.qty)}</td>${t === 'pl' ? '' : `<td class="r num">${cutOn && n(it.base) > n(it.price) ? `<s>${money(it.base)}</s>` : ''}${money(it.price)}</td><td class="r num"><b>${money(n(it.qty) * n(it.price))}</b></td>`}</tr>`).join('');
    const bank = [['Account name', s.accName], ['Bank', s.bank], ['IBAN', s.iban], ['SWIFT', s.swift]].filter((b) => b[1]);
    const sum = t === 'pl' ? '' : `<section class="sum"><div class="words"><span class="lab">Amount in words</span><b>${words(x.total)}</b>${n(s.usd) ? `<p>USD figure is for reference at 1 USD = ${esc(s.usd)} AED.${paid ? '' : ' Payment is due in AED.'}</p>` : ''}</div>
      <div class="tot"><div><span>${cutOn ? 'List price' : 'Subtotal'}, ${pcs(x.qty)}</span><span class="num">${money(cutOn ? x.list : x.goods)}</span></div>${cutOn ? `<div class="cut"><span>Your special price saving</span><span class="num">-${money(x.cut)}</span></div>` : ''}${n(v.less) ? `<div class="cut"><span>${esc(v.lessWhy || 'Discount')}</span><span class="num">-${money(v.less)}</span></div>` : ''}${n(v.extra) ? `<div><span>${esc(v.extraWhy || 'Other charges')}</span><span class="num">${money(v.extra)}</span></div>` : ''}${n(v.paid) ? `<div><span><b>Total</b></span><span class="num"><b>${money(x.total)}</b></span></div><div><span>Paid</span><span class="num">-${money(v.paid)}</span></div>` : ''}
      <div class="big ${paid ? 'ok' : ''}"><span>${paid ? 'Paid in full' : n(v.paid) > 0 ? 'Balance due' : 'Total due'}</span><span class="num">AED ${money(paid ? x.total : x.due)}</span></div>${n(s.usd) ? `<div class="usd"><span>Approx. in US dollars</span><span class="num">USD ${money((paid ? x.total : x.due) / n(s.usd))}</span></div>` : ''}</div></section>`;
    const mid = t === 'pi' ? `<section class="pay"><div><h2>Payment details</h2>${bank.length ? '' : `<p style="margin-bottom:1mm">Ask us for payment details on WhatsApp ${esc(waNo())} before you pay.</p>`}<dl>${bank.map((b) => `<dt>${b[0]}</dt><dd>${esc(b[1])}</dd>`).join('')}<dt>Reference</dt><dd class="num">${esc(no)}</dd></dl></div>
      <div><h2>What happens next</h2><ol><li>You approve this proforma and send the payment.</li><li>We confirm when the money has arrived.</li><li>You check a QC video of each laptop and approve.</li><li>We hand over the marked cartons to your cargo company with a commercial invoice and packing list.</li></ol></div></section>`
      : t === 'pl' && String(v.serials).trim() ? `<section class="pay" style="display:block"><h2>Serial numbers</h2><p class="ser">${esc(String(v.serials).trim())}</p></section>` : '';
    return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(`${no} ${v.buyer.company || v.buyer.person || ''}`.trim())}</title><link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&display=swap" rel="stylesheet"><style>${CSS}</style></head><body class="${v.items.length > 1 ? 'many' : ''}"><main class="a4">
      <header class="head"><div class="brand"><img src="https://www.ctgclickshop.com/ctg-click-shop-logo-v2.webp" alt="CTG Click Shop"><div><b>${esc(s.name)}</b><span>Wholesale business laptops, Sharjah</span></div></div><div class="doc"><h1>${TYPES[t].name}</h1><p class="num">${esc(no)}</p></div></header>
      <section class="meta">${meta.map((m) => `<div><span>${m[0]}</span><b class="${m[2] ? 'ok' : ''}">${esc(m[1])}</b></div>`).join('')}</section>
      <section class="who"><div><span class="lab">Seller</span><h2>${esc(s.name)}</h2><p>Office inside Shuaa Al Shams warehouse<br>Industrial Area 5, Sharjah, UAE<br>WhatsApp ${esc(waNo())}${s.licence ? `<br>Trade licence ${esc(s.licence)}` : ''}${s.trn ? `<br>TRN ${esc(s.trn)}` : ''}</p></div>
      <div><span class="lab">Buyer</span><h2>${esc(v.buyer.company || v.buyer.person || '')}</h2><p>${br([v.buyer.company && v.buyer.person && `Attn: ${v.buyer.person}`, v.buyer.address, v.buyer.country, v.buyer.phone])}</p></div>
      <div><span class="lab">Handover</span><h2>${esc(v.ship.cargo || 'Buyer’s cargo company')}</h2><p>${br([v.ship.address])}${v.ship.address ? '<br>' : ''}${v.ship.mark ? `Carton mark: <b>${esc(v.ship.mark)}</b><br>` : ''}Freight arranged by the buyer</p></div></section>
      <table style="table-layout:fixed"><colgroup><col style="width:11mm"><col><col class="q" style="width:22mm">${t === 'pl' ? '' : '<col class="m" style="width:31mm"><col class="m" style="width:31mm">'}</colgroup><thead><tr><th>No.</th><th>Description</th><th class="r">Quantity</th>${t === 'pl' ? '' : '<th class="r">Unit price (AED)</th><th class="r">Amount (AED)</th>'}</tr></thead><tbody>${rows}</tbody></table>
      ${sum}${mid}${t === 'pl' ? '' : `<section class="terms"><h2>Terms</h2><ul>${terms.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></section>`}
      <section class="sign"><div class="qr">${QR}<div><b>Know your seller</b>Scan for our offices and founder, or visit uae.ctgclickshop.com/about</div></div><div class="box"><div class="area">${/^data:image\//.test(s.sign) ? `<img src="${s.sign}" alt="">` : ''}</div><div class="ln"><b>${esc(s.signer)}</b>${esc(s.role)}</div></div><div class="box"><div class="area"></div><div class="ln"><b>${t === 'pl' ? 'Received by' : 'Accepted by buyer'}</b>Name, signature and date</div></div></section>
      <footer class="foot"><div><b>UAE office</b>Shuaa Al Shams warehouse, Industrial Area 5, Sharjah</div><div><b>Bangladesh office</b>Amir Ali Market, Khatungonj, Chattogram</div><div><b>uae.ctgclickshop.com</b>WhatsApp ${esc(waNo())}</div></footer></main></body></html>`;
  }
  // too tall for one page: first tighter spacing, and only then a second page with normal spacing
  const fit = (d) => { const a = d.querySelector('.a4'); if (!a) return; const c = d.body.classList; c.remove('long', 'tight'); const max = 297.6 * a.getBoundingClientRect().width / 210; if (a.scrollHeight > max) c.add('tight'); if (a.scrollHeight > max) { c.remove('tight'); c.add('long'); } };

  // ---------- form ----------
  const F = (path, label, val, attr = '') => `<label class="f">${label}<input data-iv="${path}" value="${esc(val)}" ${attr}></label>`;
  const NUM = 'type="number" min="0" step="any" inputmode="decimal"';
  function itemCard(it, i) {
    const last = lastPrice(it);
    return `<div class="iv-item"><div class="iv-top"><b>${i + 1}. ${esc(it.name || 'নতুন পণ্য')}</b>${it.grade ? `<span class="iv-g">${esc(it.grade)}</span>` : ''}<button type="button" data-ivdel="${i}" aria-label="বাদ দিন">✕</button></div>
      <div class="iv-price"><label class="f">পিস<input data-iv="items.${i}.qty" value="${esc(it.qty)}" ${NUM}></label>
        <div class="f">এই ক্রেতার দাম (AED / pc)<div class="iv-step"><button type="button" data-ivstep="${i}:-10">−10</button><button type="button" data-ivstep="${i}:-5">−5</button><input data-iv="items.${i}.price" value="${esc(it.price)}" ${NUM} aria-label="এই ক্রেতার দাম"><button type="button" data-ivstep="${i}:5">+5</button><button type="button" data-ivstep="${i}:10">+10</button></div></div>
        <div class="iv-line"><small>মোট</small><b data-ivline="${i}">${money(n(it.qty) * n(it.price))}</b></div></div>
      <div class="iv-info">${n(it.base) ? `<span>সাইটের দাম <b>${short(it.base)}</b></span>` : ''}<span data-ivdiff="${i}">${diff(it)}</span>${last ? `<button type="button" data-ivset="${i}:${last}">গতবার দিয়েছেন ${short(last)}</button>` : ''}</div>
      <details ${it.k ? '' : 'open'}><summary>নাম, configuration ও বর্ণনা বদলান</summary>${F(`items.${i}.name`, 'নাম', it.name)}${F(`items.${i}.spec`, 'Configuration', it.spec)}<label class="f">Grade ও অন্য তথ্য<textarea data-iv="items.${i}.note" rows="2">${esc(it.note)}</textarea></label></details></div>`;
  }
  const missing = (v) => { const s = S.seller; const m = []; if (!v.buyer.company && !v.buyer.person) m.push('ক্রেতার নাম'); if (!v.items.length) m.push('পণ্য'); if (v.items.some((it) => !n(it.price))) m.push('কোনো পণ্যের দাম'); if (v.items.some((it) => !n(it.qty))) m.push('কোনো পণ্যের পিস'); if (doc === 'pi' && !s.iban) m.push('Bank-এর তথ্য'); if (!s.licence) m.push('Trade licence নম্বর'); if (!s.sign) m.push('সই ও সিল'); return m; };
  function notes(v) {
    const x = sums(v); const m = missing(v); const out = [];
    if (doc === 'ci' && x.due > 0) out.push(`<div class="warn">টাকা এখনো ${money(x.due)} AED বাকি। Commercial Invoice আর মাল পুরো টাকা পাওয়ার পরে দিন।</div>`);
    if (x.over > 0) out.push(`<div class="warn">মোটের চেয়ে ${money(x.over)} AED বেশি জমা লেখা আছে। টাকা bank-এ নিশ্চিত না হওয়া পর্যন্ত কাউকে ফেরত দেবেন না।</div>`);
    if (v.items.some((it) => n(it.base) && n(it.price) > n(it.base))) out.push('<div class="warn">কোনো পণ্যের দাম সাইটের চেয়ে বেশি। ক্রেতা সাইটে কম দাম দেখতে পাবেন, তাই কারণটা বলে রাখুন (যেমন RAM বা SSD upgrade)।</div>');
    if (S.list.some((o) => o.id !== v.id && o.no === v.no)) out.push(`<div class="warn">${esc(v.no)} নম্বরে আরেকটা invoice আছে। একটার নম্বর বদলান।</div>`);
    if (m.length) out.push(`<div class="iv-miss">এখনো ফাঁকা: ${m.join(', ')}</div>`);
    return out.join('');
  }
  function editor() {
    const v = cur; const ch = choices(); const buyers = [...new Map(S.list.filter((x) => x.id !== v.id && (x.buyer.company || x.buyer.person)).map((x) => [(x.buyer.company || x.buyer.person).toLowerCase(), x])).values()];
    return `<div class="iv-grid"><div>
      <div class="sec"><h3><span>${esc(noOf(v, 'pi'))}</span><select data-ivstatus>${Object.entries(STATUS).map(([k, l]) => `<option value="${k}" ${v.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select></h3><div class="r3">${F('no', 'নম্বর', v.no)}${F('date', 'তারিখ', v.date, 'type="date"')}${F('valid', 'দামের মেয়াদ', v.valid, 'type="date"')}</div></div>
      <div class="sec"><h3>ক্রেতা ${buyers.length ? `<select data-ivbuyer><option value="">আগের ক্রেতা বাছুন</option>${buyers.map((b) => `<option value="${b.id}">${esc(b.buyer.company || b.buyer.person)}</option>`).join('')}</select>` : ''}</h3>
        <div class="iv-2">${F('buyer.company', 'Company', v.buyer.company)}${F('buyer.person', 'নাম', v.buyer.person)}${F('buyer.country', 'দেশ', v.buyer.country)}${F('buyer.phone', 'WhatsApp (country code সহ)', v.buyer.phone, 'inputmode="tel"')}</div>${F('buyer.address', 'ঠিকানা', v.buyer.address)}
        <div class="iv-2">${F('ship.cargo', 'Cargo company', v.ship.cargo)}${F('ship.mark', 'Carton mark', v.ship.mark)}</div>${F('ship.address', 'Cargo office-এর ঠিকানা', v.ship.address)}</div>
      <div class="sec"><h3>পণ্য ও দাম <small>এখানে দাম বদলালে সাইটের দাম বদলায় না</small></h3>
        <div class="spadd"><select id="ivPick" aria-label="Stock থেকে পণ্য"><option value="">Stock থেকে পণ্য বাছুন</option>${ch.map((c) => `<option value="${esc(c.k)}">${esc(c.name)}${c.grade ? `, ${c.grade}` : ''} · ${c.price ? `${short(c.price)} AED` : 'দাম নেই'} · ${short(c.stock)} pc</option>`).join('')}</select><button type="button" class="btn ghost" data-ivact="own">অন্য পণ্য লিখুন</button></div>
        ${v.items.map(itemCard).join('')}
        ${v.items.length > 1 ? `<div class="iv-bulk"><b>সব পণ্যের দাম একসাথে</b><select data-ivb="dir"><option value="-" ${bulk.dir === '-' ? 'selected' : ''}>কমান</option><option value="+" ${bulk.dir === '+' ? 'selected' : ''}>বাড়ান</option></select><input data-ivb="val" value="${esc(bulk.val)}" ${NUM} aria-label="কত"><select data-ivb="unit"><option ${bulk.unit === '%' ? 'selected' : ''}>%</option><option ${bulk.unit === 'AED' ? 'selected' : ''}>AED</option></select><button type="button" class="btn" data-ivact="bulk">বসান</button></div><p class="muted iv-hint">সাইটের দাম থেকে হিসাব হয়, তাই দুবার চাপলে দুবার কমে না।</p>` : ''}
        <label class="iv-check"><input type="checkbox" data-iv="showCut" ${v.showCut ? 'checked' : ''}><span>দাম কমালে invoice-এ আগের দাম আর কত বাঁচল দেখাবে</span></label></div>
      <div class="sec"><h3>হিসাব</h3><div class="iv-2">${F('less', 'মোট থেকে ছাড় (AED)', v.less || '', NUM)}${F('lessWhy', 'ছাড়ের নাম (invoice-এ দেখাবে)', v.lessWhy, 'placeholder="Discount"')}${F('extra', 'বাড়তি খরচ (AED)', v.extra || '', NUM)}${F('extraWhy', 'খরচের নাম (invoice-এ দেখাবে)', v.extraWhy, 'placeholder="Other charges"')}${F('paid', 'কত টাকা পেয়েছেন (AED)', v.paid || '', NUM)}</div></div>
      <div class="sec"><h3>Packing List-এর তথ্য</h3><div class="iv-2">${F('cartons', 'কয়টা carton', v.cartons, NUM)}${F('weight', 'মোট ওজন (kg)', v.weight, NUM)}</div><label class="f">Serial number <span class="bn">প্রতি লাইনে একটা</span><textarea data-iv="serials" rows="3">${esc(v.serials)}</textarea></label></div>
      <div class="iv-btns"><button type="button" class="btn ghost" data-ivact="copy">এটার copy বানান</button><button type="button" class="btn ghost" data-ivact="del" style="color:#b42318">মুছুন</button></div>
    </div><div class="iv-right"><div class="iv-bar"><div class="iv-tabs">${Object.entries(TYPES).map(([k, t]) => `<button type="button" data-ivdoc="${k}" class="${doc === k ? 'on' : ''}">${t.name.replace(' Invoice', '')}</button>`).join('')}</div><button type="button" class="btn accent" data-ivact="pdf">PDF নামান</button><button type="button" class="btn wa" data-ivact="wa">WhatsApp message</button></div>
      <div id="ivNotes">${notes(v)}</div><div class="iv-paper"><iframe id="ivFrame" title="Invoice preview"></iframe></div></div></div>`;
  }
  function sellerForm() {
    const s = S.seller;
    return `<div class="sec" style="max-width:820px"><h3>আমাদের তথ্য <small>একবার লিখলে সব invoice-এ বসবে</small></h3><div class="iv-2">${F('S.name', 'Company-র নাম (trade licence-এ যেমন আছে)', s.name)}${F('S.licence', 'Trade licence নম্বর', s.licence)}${F('S.trn', 'TRN (VAT নম্বর থাকলে)', s.trn)}${F('S.usd', '1 USD = কত AED', s.usd, NUM)}${F('S.accName', 'Bank account-এর নাম', s.accName)}${F('S.bank', 'Bank ও branch', s.bank)}${F('S.iban', 'IBAN', s.iban)}${F('S.swift', 'SWIFT', s.swift)}${F('S.signer', 'কার সই', s.signer)}${F('S.role', 'পদবি', s.role)}</div>
      ${F('S.warranty', 'Warranty (ইংরেজিতে, এক লাইনে)', s.warranty)}<label class="f">শর্ত <span class="bn">ইংরেজিতে, প্রতি লাইনে একটা</span><textarea data-iv="S.terms" rows="6">${esc(s.terms)}</textarea></label>
      <div class="f">সই ও সিলের ছবি <span class="bn">PNG হলে ভালো</span><div class="iv-sign">${s.sign ? `<img src="${esc(s.sign)}" alt="সই"><button type="button" class="btn ghost" data-ivact="nosign">সরান</button>` : ''}<input type="file" id="ivSign" accept="image/*"></div></div></div>`;
  }
  function listView() {
    const rows = [...S.list].sort((a, b) => (a.no < b.no ? 1 : -1));
    return `<div class="iv-list">${rows.length ? rows.map((v) => { const x = sums(v); return `<button type="button" data-ivopen="${v.id}"><span><b>${esc(v.buyer.company || v.buyer.person || 'নাম নেই')}</b><small>${esc(noOf(v, 'pi'))} · ${day(v.date)}${v.buyer.country ? ` · ${esc(v.buyer.country)}` : ''}</small></span><span class="st s-${v.status}">${STATUS[v.status] || ''}</span><span class="iv-amt"><b>${money(x.total)} AED</b><small>${x.due ? `বাকি ${money(x.due)}` : 'পুরো জমা'}</small></span></button>`; }).join('') : '<div class="sec">এখনো কোনো invoice নেই। “নতুন invoice” চাপুন।</div>'}</div>`;
  }
  const STYLE = `<style>.iv-wrap{padding-top:16px;padding-bottom:50px}.iv-head{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px}.iv-head h2{margin:0 auto 0 0;font-size:20px}.iv-link{border:0;background:none;padding:2px 0;font:inherit;font-weight:700;color:var(--accent);text-decoration:underline;cursor:pointer}.iv-note a{color:var(--accent);font-weight:700}.iv-note{font-size:13px;color:var(--muted);margin:-4px 0 12px}.iv-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;align-items:start}.iv-right{position:sticky;top:74px}.iv-2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.iv-wrap .f{margin-bottom:10px;min-width:0}.iv-wrap .f input,.iv-wrap .f textarea,.iv-wrap select,.iv-bulk input{width:100%;min-width:0;font:inherit;font-weight:500;border:1px solid var(--line);border-radius:10px;padding:9px 11px;background:#fff}.iv-wrap h3 select{width:auto;font-size:13.5px}.iv-item{border:1px solid var(--line);border-radius:14px;padding:12px;margin-top:10px}.iv-top{display:flex;gap:8px;align-items:center;margin-bottom:8px}.iv-top b{font-size:15.5px}.iv-top button{margin-left:auto;border:0;background:none;width:32px;height:32px;cursor:pointer;color:#b42318;font-size:15px}.iv-g{font-size:12.5px;font-weight:700;color:#08783C}.iv-price{display:grid;grid-template-columns:78px minmax(0,1fr) auto;gap:10px;align-items:end}.iv-price .f{margin:0;font-weight:600;font-size:14px}.iv-step{display:grid;grid-template-columns:auto auto minmax(64px,1fr) auto auto;gap:4px;margin-top:5px}.iv-step button{border:1px solid var(--line);background:#f5f6f8;border-radius:9px;padding:0 9px;min-height:40px;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer}.iv-step button:hover{border-color:var(--accent);color:var(--accent)}.iv-step input{text-align:center;font-weight:700!important;font-size:16px!important;padding:8px 4px!important}.iv-wrap input[type=number]{-moz-appearance:textfield}.iv-wrap input::-webkit-inner-spin-button{appearance:none}.iv-line{text-align:right;padding-bottom:7px;font-variant-numeric:tabular-nums}.iv-line small{display:block;color:var(--muted)}.iv-info{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin-top:9px;font-size:13.5px;color:var(--ink-2)}.iv-info button{border:0;background:none;padding:4px 0;font:inherit;font-weight:700;color:var(--accent);text-decoration:underline;cursor:pointer}.iv-d{font-weight:700}.iv-d.dn{color:#08783C}.iv-d.up{color:#a35200}.iv-item details{margin-top:8px;font-size:14px}.iv-item summary{cursor:pointer;color:var(--muted);padding:4px 0}.iv-bulk{display:grid;grid-template-columns:1fr auto 80px auto auto;gap:8px;align-items:center;background:#f5f6f8;border-radius:12px;padding:10px 12px;margin-top:12px}.iv-bulk select{width:auto}.iv-hint{font-size:12.5px;margin:6px 2px 0}.iv-check{display:flex;gap:9px;align-items:center;margin-top:12px;font-weight:600;cursor:pointer}.iv-check input{width:20px;height:20px;flex:none;accent-color:var(--accent)}.iv-bar{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}.iv-tabs{display:flex;background:#e7e9ee;border-radius:11px;padding:3px;margin-right:auto}.iv-tabs button{border:0;background:none;font:inherit;font-size:14px;font-weight:700;padding:7px 12px;border-radius:9px;cursor:pointer;white-space:nowrap}.iv-tabs .on{background:#11151c;color:#fff}.iv-miss{font-size:13.5px;color:var(--muted);margin-bottom:8px}.iv-paper{background:#fff;box-shadow:var(--shadow);overflow:hidden;position:relative}.iv-paper iframe{border:0;width:794px;height:1123px;transform-origin:0 0;display:block}.iv-btns{display:flex;gap:8px}.iv-list{display:grid;gap:8px}.iv-list>button{display:grid;grid-template-columns:minmax(0,1fr) auto 150px;gap:14px;align-items:center;text-align:left;font:inherit;background:#fff;border:1px solid var(--line);border-radius:14px;padding:12px 16px;cursor:pointer}.iv-list>button:hover{border-color:var(--accent)}.iv-list small{display:block;color:var(--muted)}.iv-amt{text-align:right;font-variant-numeric:tabular-nums}.st.s-paid,.st.s-handed{background:#e3f3ea;color:#08783C}.st.s-draft,.st.s-cancelled{background:#eceef2;color:#4b5260}.iv-sign{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:6px}.iv-sign img{height:56px}@media(max-width:980px){.iv-grid{grid-template-columns:minmax(0,1fr)}.iv-right{position:static}}@media(max-width:560px){.iv-price{grid-template-columns:70px 1fr}.iv-price>div.f{grid-column:1/-1;grid-row:1}.iv-line{padding:0 0 4px}.iv-list>button{grid-template-columns:minmax(0,1fr) auto}.iv-amt{grid-column:1/-1;text-align:left}.iv-bulk{grid-template-columns:1fr 1fr 1fr}.iv-bulk b{grid-column:1/-1}.iv-bulk .btn{grid-column:1/-1}.iv-tabs{width:100%}.iv-tabs button{flex:1;padding:8px 4px}.iv-bar .btn{flex:1}.spadd{flex-direction:column}.iv-step button{padding:0 7px}}</style>`;
  function view(data) {
    D = data;
    return `${STYLE}<div class="wrap iv-wrap" id="ivRoot"><div class="iv-head"><h2>Invoices</h2>${cur || page === 'seller' ? '<button type="button" class="btn ghost" data-ivact="list">← সব invoice</button>' : ''}<button type="button" class="btn ghost" data-ivact="seller">আমাদের তথ্য</button><button type="button" class="btn ghost" data-ivact="backup">Backup নামান</button><button type="button" class="btn ghost" data-ivact="restore">Backup তুলুন</button><button type="button" class="btn accent" data-ivact="new">+ নতুন invoice</button><input type="file" id="ivFile" accept=".json,application/json" hidden></div>
      <p class="iv-note" id="ivSync">${syncLine()}</p>${page === 'seller' ? sellerForm() : cur ? editor() : listView()}</div>`;
  }

  // ---------- live preview ----------
  let timer = 0;
  function preview() {
    const f = document.getElementById('ivFrame'); if (!f || !cur) return;
    const box = f.parentElement; const k = box.clientWidth / 794;
    const size = () => { const d = f.contentDocument; if (!d || !d.body) return; fit(d); const h = Math.max(1122, d.documentElement.scrollHeight); f.style.height = `${h}px`; f.style.transform = `scale(${k})`; box.style.height = `${Math.floor(h * k)}px`; };
    f.onload = () => { size(); const d = f.contentDocument; if (d && d.fonts) d.fonts.ready.then(size); };
    f.srcdoc = paper(cur, doc);
  }
  function refresh() {
    store(); if (!cur) return;
    cur.items.forEach((it, i) => { const a = document.querySelector(`[data-ivline="${i}"]`); if (a) a.textContent = money(n(it.qty) * n(it.price)); const b = document.querySelector(`[data-ivdiff="${i}"]`); if (b) b.innerHTML = diff(it); });
    const w = document.getElementById('ivNotes'); if (w) w.innerHTML = notes(cur);
    clearTimeout(timer); timer = setTimeout(preview, 250);
  }
  function draw() { const y = window.scrollY; root.innerHTML = view(D); window.scrollTo(0, y); preview(); }
  function mount(el) { root = el; preview(); if (PRIV() && Date.now() - sync.at > 30000) syncNow(); }
  window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(preview, 200); });

  // ---------- actions ----------
  const setP = (it, p) => { it.price = Math.max(0, r2(p)); };
  function pdf() {
    const w = window.open('', '_blank'); if (!w) return toast('Browser popup আটকেছে। Popup allow করুন।', true);
    w.document.open(); w.document.write(paper(cur, doc)); w.document.close();
    const go = async () => { try { await w.document.fonts.ready; await Promise.all([...w.document.images].map((i) => (i.complete ? 0 : new Promise((ok) => { i.onload = i.onerror = ok; })))); } catch (e) { /* print anyway */ } fit(w.document); w.focus(); w.print(); };
    setTimeout(go, 500);
  }
  function waText() {
    const v = cur; const x = sums(v); const who = v.buyer.person || v.buyer.company;
    const lines = v.items.map((it) => `• ${it.name}${it.grade ? ` (${it.grade})` : ''}: ${pcs(it.qty)} x ${short(it.price)} = ${short(n(it.qty) * n(it.price))} AED`);
    const head = { pi: 'here is your proforma invoice', ci: 'here is your commercial invoice', pl: 'here is your packing list' }[doc];
    const tail = doc === 'pi' ? [`Total: ${short(x.total)} AED${n(S.seller.usd) ? ` (about ${money(x.total / S.seller.usd)} USD)` : ''}`, v.valid ? `Price valid until ${day(v.valid)}.` : '', 'Please check the PDF and confirm.'] : doc === 'ci' ? [`Total: ${short(x.total)} AED`, x.due ? `Balance: ${short(x.due)} AED` : 'Payment received in full. Thank you.'] : [`Total: ${pcs(x.qty)}${v.cartons ? ` in ${v.cartons} cartons` : ''}`];
    return [`Hello${who ? ` ${who}` : ''}, ${head} ${noOf(v)}.`, '', ...(doc === 'pl' ? v.items.map((it) => `• ${it.name}: ${pcs(it.qty)}`) : lines), '', ...tail.filter(Boolean), '', 'CTG Click Shop UAE', 'https://uae.ctgclickshop.com/about'].join('\n');
  }
  function save(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
  const act = {
    new() { cur = blank(); S.list.push(cur); page = 'edit'; doc = 'pi'; if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); },
    list() { cur = null; page = 'edit'; }, seller() { page = 'seller'; cur = null; },
    own() { cur.items.push({ k: '', name: '', spec: '', grade: '', note: '', base: 0, price: 0, qty: 1 }); },
    bulk() { const b = n(bulk.val); if (!b) { toast('কত কমাবেন বা বাড়াবেন লিখুন', true); return false; } const s = bulk.dir === '-' ? -1 : 1; let c = 0; cur.items.forEach((it) => { const p = n(it.base); if (!p) return; setP(it, Math.round(bulk.unit === '%' ? p * (1 + s * b / 100) : p + s * b)); c += 1; }); toast(`${c}টা পণ্যের দাম বদলেছে`); return true; },
    copy() { const c = JSON.parse(JSON.stringify(cur)); Object.assign(c, blank(), { buyer: c.buyer, ship: c.ship, items: c.items, showCut: c.showCut }); S.list.push(c); cur = c; toast(`নতুন invoice: ${noOf(c, 'pi')}`); },
    del() { if (!confirm(`${noOf(cur, 'pi')} মুছে ফেলবেন? ফেরত আনা যাবে না।`)) return false; S.list = S.list.filter((x) => x.id !== cur.id); cur = null; return true; },
    sync() { syncNow(); return false; },
    nosign() { S.seller.sign = ''; },
    backup() { save(`ctg-invoices-${iso(new Date())}.json`, JSON.stringify(S, null, 2)); return false; },
    restore() { document.getElementById('ivFile').click(); return false; },
    pdf() { const m = missing(cur).filter((x) => /ক্রেতার|পণ্য/.test(x)); if (m.length) { toast(`আগে দিন: ${m.join(', ')}`, true); return false; } pdf(); return false; },
    wa() { const t = waText(); const ph = String(cur.buyer.phone || '').replace(/\D/g, ''); if (navigator.clipboard) navigator.clipboard.writeText(t).catch(() => {}); window.open(`https://wa.me/${ph}?text=${encodeURIComponent(t)}`, '_blank', 'noopener'); toast('Message তৈরি। PDF-টা chat-এ নিজে যোগ করে পাঠান।'); return false; },
  };
  const inside = (t) => t.closest && t.closest('#ivRoot');
  document.addEventListener('click', (e) => {
    const t = e.target; if (!inside(t)) return; const q = (a) => t.closest(`[${a}]`); let b;
    if ((b = q('data-ivact'))) { if (act[b.dataset.ivact]() !== false) { store(); draw(); } return; }
    if ((b = q('data-ivopen'))) { cur = S.list.find((x) => x.id === b.dataset.ivopen); doc = 'pi'; page = 'edit'; draw(); window.scrollTo(0, 0); return; }
    if ((b = q('data-ivdoc'))) { doc = b.dataset.ivdoc; draw(); return; }
    if ((b = q('data-ivdel'))) { cur.items.splice(+b.dataset.ivdel, 1); store(); draw(); return; }
    if ((b = q('data-ivstep')) || (b = q('data-ivset'))) {
      const step = b.dataset.ivstep; const [i, d] = (step || b.dataset.ivset).split(':').map(Number); const it = cur.items[i]; setP(it, step ? n(it.price) + d : d);
      document.querySelector(`[data-iv="items.${i}.price"]`).value = it.price; refresh();
    }
  });
  document.addEventListener('input', (e) => {
    const t = e.target; if (!inside(t)) return;
    if (t.dataset.ivb) { bulk[t.dataset.ivb] = t.value; return; }
    const p = t.dataset.iv; if (!p) return;
    const keys = p.split('.'); let o = keys[0] === 'S' ? (keys.shift(), S.seller) : cur; while (keys.length > 1) o = o[keys.shift()];
    o[keys[0]] = t.type === 'checkbox' ? t.checked : t.type === 'number' ? (t.value === '' ? '' : Math.max(0, Number(t.value))) : t.value;
    refresh();
  });
  document.addEventListener('change', async (e) => {
    const t = e.target; if (!inside(t)) return;
    if (t.dataset.iv === 'buyer.company') { draw(); return; } // brings up this buyer's last prices
    if (t.dataset.ivstatus !== undefined) { cur.status = t.value; if (t.value === 'paid' && sums(cur).due > 0) toast('“কত টাকা পেয়েছেন” ঘরে টাকার অঙ্ক লিখুন', true); store(); return; }
    if (t.dataset.ivbuyer !== undefined && t.value) { const o = S.list.find((x) => x.id === t.value); cur.buyer = { ...o.buyer }; cur.ship = { ...o.ship }; store(); draw(); return; }
    if (t.id === 'ivPick' && t.value) { const c = choices().find((x) => x.k === t.value); cur.items.push({ k: c.k, name: c.name, spec: c.spec, grade: c.grade, note: c.note, base: c.price, price: c.price, qty: 1 }); store(); draw(); return; }
    if (t.id === 'ivSign' && t.files[0]) {
      const bmp = await createImageBitmap(t.files[0]).catch(() => null); if (!bmp) return toast('ছবিটা পড়া যায়নি', true);
      const k = Math.min(1, 600 / bmp.width); const c = document.createElement('canvas'); c.width = bmp.width * k; c.height = bmp.height * k; c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); S.seller.sign = c.toDataURL('image/png'); store(); draw(); return;
    }
    if (t.id === 'ivFile' && t.files[0]) {
      try {
        const j = JSON.parse(await t.files[0].text()); if (!j || !Array.isArray(j.list) || !j.list.every((v) => v && v.id && v.no && Array.isArray(v.items))) throw new Error('x');
        // merge: invoices already here are replaced only by the same invoice from the file, nothing else is removed
        if (S.list.length && !confirm(`${j.list.length}টা invoice তুলবেন? একই invoice আগে থেকে থাকলে backup-এরটা বসবে, বাকিগুলো থাকবে।`)) return;
        const ids = new Set(j.list.map((v) => v.id)); const b = blank();
        S.list = [...S.list.filter((v) => !ids.has(v.id)), ...j.list.map((v) => ({ ...b, ...v, buyer: { ...b.buyer, ...v.buyer }, ship: { ...b.ship, ...v.ship } }))];
        for (const [k, val] of Object.entries(j.seller || {})) if (k in SELLER && val) S.seller[k] = val;
        cur = null; store(); draw(); toast('Backup তোলা হয়েছে ✓');
      } catch (x) { toast('এটা invoice backup file না', true); }
    }
  });
  window.CTG_INVOICE = { view, mount };
})();
