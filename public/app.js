// CTG Click Shop UAE — public site (single page app, no framework)
(() => {
  const GRADES = [
    { key: 'excellent', label: 'Excellent', letter: 'A' },
    { key: 'very_good', label: 'Very Good', letter: 'B' },
    { key: 'good', label: 'Good', letter: 'C' },
  ];
  const COND = [['topCover', 'Top Cover'], ['cPanel', 'C-Panel'], ['backCover', 'Back Cover'], ['ramSsd', 'RAM & SSD']];
  // STATIC = GitHub Pages build (no server): plain paths like /about (tools/build_pages.py writes about.html etc.), data from data/*.json, requests go to WhatsApp only
  const STATIC = !!window.CTG_STATIC;
  const pageURL = (slug) => `${location.origin}/p/${slug}`;
  // links shared before 26 Dec 2026 look like /#/about: turn them into /about
  const oldLink = () => { if (/^#\//.test(location.hash)) history.replaceState(null, '', location.hash.slice(1)); };
  oldLink();

  // ---------- visitors (Google Analytics property "Ctg Click Shop UAE Website") ----------
  // People only: known robots and automated browsers never load it; everyone else is counted from the first
  // touch, mouse move, wheel or key press. Page views are sent from here, so GA's own "browser history" page views are off.
  // Links shared with ?from=whatsapp (or facebook, card, ...) show that name as the source.
  // an email address or phone number typed by mistake never goes to Analytics
  const privateText = (t) => /@/.test(t) || t.replace(/[^0-9]/g, '').length > 8;
  const track = (() => {
    const ID = 'G-P06ZB1GQ2Z', none = { view() {}, wa() {}, search() {} }, ua = navigator.userAgent || '';
    if (location.hostname !== 'uae.ctgclickshop.com') return none;
    // our own devices: open the site once with ?me=off and this browser is never counted again (?me=on counts it again). Opening Admin does the same.
    let mine = false;
    try {
      const u = new URLSearchParams(location.search); const me = u.get('me');
      if (me === 'off') localStorage.setItem('ctg_no_count', '1'); else if (me === 'on') localStorage.removeItem('ctg_no_count');
      mine = localStorage.getItem('ctg_no_count') === '1';
      if (me === 'off' || me === 'on') {
        u.delete('me'); history.replaceState(null, '', location.pathname + (u.toString() ? `?${u}` : ''));
        const n = document.createElement('div'); n.setAttribute('role', 'status');
        n.style.cssText = 'position:fixed;left:16px;right:16px;top:84px;z-index:9999;max-width:420px;margin:0 auto;padding:14px 18px;border-radius:12px;background:#11151c;color:#fff;font-weight:600;text-align:center';
        n.textContent = mine ? '✓ Your visits on this browser are not counted' : 'Your visits on this browser are counted again';
        document.body.appendChild(n); setTimeout(() => n.remove(), 7000);
      }
    } catch (e) { /* storage blocked: count as normal */ }
    if (mine) return none;
    if (navigator.webdriver || /headless|crawl|spider|slurp|lighthouse|pagespeed|phantom|puppeteer|playwright|selenium|facebookexternalhit|python|curl|wget|gtmetrix|pingdom|monitor/i.test(ua) || (/bot/i.test(ua) && !/cubot/i.test(ua))) return none;
    const q = new URLSearchParams(location.search);
    let src = (q.get('from') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30), med = '';
    if (q.has('from')) { q.delete('from'); history.replaceState(null, '', location.pathname + (q.toString() ? `?${q}` : '')); }
    src = { wa: 'whatsapp', fb: 'facebook', ig: 'instagram' }[src] || src;
    if (src) med = /^(whatsapp|facebook|instagram|tiktok|youtube|linkedin|telegram)$/.test(src) ? 'social' : 'link';
    else if (/^https?:\/\/(www\.)?ctgclickshop\.com(\/|$)/.test(document.referrer)) { src = 'ctgclickshop.com'; med = 'referral'; } // GA would call our own Bangladesh site "direct"
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    // Europe: no analytics or advertising cookies and no remarketing (needs the visitor's consent there, and we do not ask for it)
    gtag('consent', 'default', { ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', region: 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH'.split(' ') });
    // must come before 'js': the tag sends its own page view on load and ignores send_page_view in the config line
    gtag('set', { send_page_view: false });
    gtag('js', new Date()); gtag('config', ID, { send_page_view: false });
    const on = ['pointerdown', 'pointermove', 'touchstart', 'wheel', 'keydown'];
    const human = (e) => {
      if (!e.isTrusted) return;
      on.forEach((n) => window.removeEventListener(n, human, true));
      const t = document.createElement('script'); t.async = true; t.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`; document.head.appendChild(t);
    };
    on.forEach((n) => window.addEventListener(n, human, { capture: true, passive: true }));
    let last = '', sent = document.referrer;
    const view = () => {
      const qs = new URLSearchParams(location.search);
      if (privateText(qs.get('q') || '')) qs.delete('q');
      if (qs.has('model')) qs.delete('model');
      const u = location.origin + location.pathname + (qs.toString() ? `?${qs}` : '');
      if (u === last) return;
      const loc = !last && src && !q.has('utm_source') ? `${u}${u.includes('?') ? '&' : '?'}utm_source=${src}&utm_medium=${med}` : u;
      gtag('set', { page_location: loc, page_title: document.title, page_referrer: sent }); gtag('event', 'page_view');
      last = u; sent = u;
    };
    // whatsapp_click = one per press, with the model. For a multi-lot enquiry each model also gets its own whatsapp_lot.
    // Only model names are sent, never what a buyer typed.
    const wa = (href, place) => {
      let text = ''; try { text = new URL(href).searchParams.get('text') || ''; } catch (e) { /* no text */ }
      const name = (slug) => { const p = (S.products || []).find((x) => x.slug === slug); return p ? title(p) : ''; };
      let m = [...new Set([...text.matchAll(/\/p\/([\w-]+)/g)].map((x) => name(x[1])).filter(Boolean))];
      if (!m.length && location.pathname.startsWith('/p/')) m = [name(decodeURIComponent(location.pathname.slice(3)))].filter(Boolean);
      const model = place === 'Sourcing form' ? 'Sourcing request' : m.length > 1 ? 'Several models' : m[0] || 'No model (general chat)';
      gtag('event', 'whatsapp_click', { model, button_place: place });
      if (m.length > 1) m.forEach((x) => gtag('event', 'whatsapp_lot', { model: x, button_place: place }));
    };
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href^="https://wa.me/"]'); if (!a) return;
      wa(a.href, a.closest('#enqBar') ? 'Selected lots' : a.closest('.vm-b') ? 'Video' : a.closest('.card') ? 'Stock card' : a.closest('.tk') ? 'Home highlight' : a.matches('.js-wa') ? 'General button' : location.pathname.startsWith('/p/') ? 'Product page' : 'Other');
    }, true);
    // what buyers look for: stock_search = we have it, search_not_found = we do not. Each term once per visit.
    const asked = new Set();
    const search = (q) => {
      const term = q.toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 60);
      if (term.length < 2 || asked.has(term) || privateText(term)) return;
      asked.add(term);
      gtag('event', S.products.some((p) => matchQ(p, term)) ? 'stock_search' : 'search_not_found', { search_term: term });
    };
    return { view, wa, search };
  })();
  let S = { settings: {}, products: [] };
  const app = document.getElementById('app');

  // ---------- utils ----------
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Number(n || 0).toLocaleString('en-US');
  const cur = () => S.settings.currency || 'AED';
  const enabledGrades = (p) => GRADES.filter((g) => p.grades && p.grades[g.key] && p.grades[g.key].enabled);
  const minPrice = (p) => { if (isPart(p)) return partMin(p); const v = enabledGrades(p).map((g) => p.grades[g.key].price).filter((x) => x > 0); return v.length ? Math.min(...v) : 0; };
  const hasVideo = (p) => (p.videos || []).length > 0;
  const filmed = (p) => { if (!p.videoDate) return ''; const d = new Date(p.videoDate + 'T00:00:00'); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
  // ---------- RAM & SSD (p.kind = 'ram' | 'ssd', details in p.part) ----------
  // Each product sells one way only: part.mix.on = one mixed lot at one price ; otherwise the buyer picks speed (RAM) or minimum health (SSD) from part.rows
  const PARTS = 'RAM & SSD';
  const isPart = (p) => !!p && (p.kind === 'ram' || p.kind === 'ssd') && !!p.part;
  const partMix = (p) => { const d = p.part; const o = (d.rows || []).filter((r) => r.mix); return d.mix && d.mix.on && o.length ? { ...d.mix, opts: o.map((r) => r.v) } : null; };
  const partRows = (p) => (p.part.pickOn && !partMix(p) ? (p.part.rows || []).filter((r) => r.on) : []);
  const partUnit = (p) => (p.kind === 'ram' ? ' MHz' : '%+');
  const partMixText = (p, m) => (p.kind === 'ram' ? `${m.opts.join(' + ')} MHz` : m.opts.map((v) => `${v}%+`).join(' + '));
  const partOffers = (p) => [partMix(p), ...partRows(p)].filter(Boolean);
  const partMin = (p) => { const v = partOffers(p).map((x) => x.price).filter((x) => x > 0); return v.length ? Math.min(...v) : 0; };
  const partMoq = (p) => { const v = partOffers(p).map((x) => x.moq).filter((x) => x > 0); return v.length ? Math.min(...v) : 0; };
  const partStock = (p) => partOffers(p).reduce((a, r) => a + (r.stock || 0), 0);
  const partBrand = (p) => p.brand || 'Mixed brands';
  const partChips = (p) => {
    const m = partMix(p); const r = partRows(p).map((x) => x.v);
    const o = p.kind === 'ssd' && r.length ? `Health ${r.map((v) => `${v}%+`).join(' · ')}` : m ? `${partMixText(p, m)} mixed` : r.length ? `${r.join(' / ')} MHz` : '';
    return [partBrand(p), o].filter(Boolean);
  };
  const specChips = (p) => (isPart(p) ? partChips(p) : [...cpuParts(p.processor), p.ram, ssdText(p.ssd)].filter(Boolean));
  function partArt(p) {
    const pins = (n, skip, x) => Array.from({ length: n }, (_, i) => (i === skip ? '' : x(i))).join('');
    if (p.kind === 'ssd') return `<svg viewBox="0 0 200 84" aria-hidden="true"><rect x="6" y="18" width="182" height="48" rx="4" fill="#15325c"/><g fill="#1b1d22"><rect x="22" y="26" width="40" height="32" rx="2"/><rect x="70" y="26" width="40" height="32" rx="2"/><rect x="122" y="30" width="24" height="24" rx="2"/></g><g fill="#e3b645">${pins(10, 7, (i) => `<rect x="182" y="${20.5 + i * 4.5}" width="13" height="2.8"/>`)}</g></svg>`;
    const d5 = /5/.test(p.part.type || '');
    return `<svg viewBox="0 0 200 84" aria-hidden="true"><rect x="6" y="8" width="188" height="58" rx="4" fill="${d5 ? '#16181d' : '#0d6b3c'}"/><g fill="${d5 ? '#343842' : '#1b1d22'}">${[18, 58, 110, 150].map((x) => `<rect x="${x}" y="18" width="32" height="30" rx="2"/>`).join('')}</g><g fill="#e3b645">${pins(44, d5 ? 21 : 17, (i) => `<rect x="${(11 + i * 4.1).toFixed(1)}" y="58" width="2.6" height="15"/>`)}</g></svg>`;
  }
  // multi-lot enquiry list (kept in this browser)
  const ENQ = new Set((() => { try { return JSON.parse(localStorage.getItem('ctg_enq') || '[]'); } catch { return []; } })());
  const saveEnq = () => { try { localStorage.setItem('ctg_enq', JSON.stringify([...ENQ])); } catch {} };
  const totalStock = (p) => isPart(p) ? partStock(p) : enabledGrades(p).reduce((a, g) => a + (p.grades[g.key].stock || 0), 0);
  // "Intel Core i5 11th Gen" -> ["Intel Core i5", "11th Gen"] ; "AMD Ryzen 5 PRO 5000 Series" -> ["AMD Ryzen 5 PRO", "5000 Series"]
  const cpuParts = (s) => {
    const m = /^(Intel\s+(?:Core\s+i[3579]|Core\s+Ultra\s+[579]|Celeron|Pentium)|AMD\s+Ryzen\s+[3579](?:\s+PRO)?)\s+(.+)$/i.exec((s || '').trim());
    return m ? [m[1], m[2]] : [s].filter(Boolean);
  };
  // ---------- category icons (line style, 24px grid) ----------
  const ICON = {
    all: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
    laptop: '<rect x="4.5" y="5" width="15" height="10" rx="1.6"/><path d="M2.5 18.5h19"/><path d="M10 18.5l.6-1.2h2.8l.6 1.2"/>',
    business: '<rect x="4.5" y="5" width="15" height="10" rx="1.6"/><path d="M2.5 18.5h19"/><path d="M8 9.5h5M8 12h8"/>',
    workstation: '<rect x="4.5" y="5" width="15" height="10" rx="1.6"/><path d="M2.5 18.5h19"/><rect x="9.5" y="7.8" width="5" height="4.4" rx=".8"/><path d="M11 6.6v1.2M13 6.6v1.2M11 12.2v1.2M13 12.2v1.2"/>',
    thin: '<path d="M5 6.5h14a1 1 0 0 1 1 1V15H4V7.5a1 1 0 0 1 1-1z"/><path d="M2 17.2h20l-1 1.3H3z"/>',
    tablet: '<rect x="4" y="4" width="13" height="16" rx="2"/><path d="M20 6.5v10.5l-1 2-1-2V6.5z"/><circle cx="10.5" cy="17.2" r=".5"/>',
    mini: '<rect x="4" y="8" width="16" height="9" rx="2.5"/><circle cx="8" cy="12.5" r="1"/><path d="M12 12.5h5"/><path d="M7 19.5h10"/>',
    tower: '<rect x="7" y="2.8" width="10" height="18.4" rx="1.8"/><circle cx="12" cy="7" r="1.6"/><path d="M9.5 11.5h5M9.5 14h5M9.5 16.5h5"/>',
    desktop: '<rect x="3" y="4" width="18" height="12" rx="1.8"/><path d="M9.5 20h5M12 16v4"/>',
    ram: '<path d="M3 7.5h18v8H3z"/><path d="M6 10h2v3H6zM10 10h2v3h-2zM14 10h2v3h-2z"/><path d="M5 15.5v2M8 15.5v2M11 15.5v2M14 15.5v2M17 15.5v2M19 15.5v2"/>',
    ssd: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h6M7 13.5h4"/><circle cx="17" cy="12" r="1.6"/>',
    charger: '<rect x="6" y="9" width="12" height="9" rx="2.2"/><path d="M9.5 9V5.5M14.5 9V5.5"/><path d="M12 18v3"/><path d="M12.6 11.5l-1.8 2.4h2.4l-1.8 2.4"/>',
  };
  const catIcon = (name) => {
    const n = (name || '').toLowerCase();
    const k = !n ? 'all' : /surface/.test(n) ? 'tablet' : /macbook/.test(n) ? 'thin' : /zbook|precision|workstation/.test(n) ? 'workstation'
      : /elitebook|latitude|thinkpad/.test(n) ? 'business' : /mini/.test(n) ? 'mini' : /brand pc|tower/.test(n) ? 'tower' : /desktop|monitor|all.in.one/.test(n) ? 'desktop'
      : /\bram\b|memory/.test(n) ? 'ram' : /ssd|storage|hdd/.test(n) ? 'ssd' : /charger|adapter/.test(n) ? 'charger' : 'laptop';
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
  };
  const catSub = (name) => /\b(ram|ssd|charger)\b/i.test(name) ? 'Parts & accessories' : /mini pc|brand pc|desktop/i.test(name) ? 'Desktop computers' : 'Laptops';

  const ssdText = (s) => (s || '').replace(/\s*(NVMe|SSD|M\.2|SATA)\b/gi, '').trim();
  // condition text in Title Case for easy reading ("original pulled RAM and SSD" -> "Original Pulled RAM and SSD")
  const condCase = (t) => (t || '').trim().split(/(\s+)/).map((w, i) => (/^\s+$/.test(w) || /[A-Z]/.test(w.slice(1)) || (i > 0 && /^(and|or|of|the|with|to|in|on|for|a)$/i.test(w))) ? (i > 0 && /^(and|or|of|the|with|to|in|on|for|a)$/i.test(w) ? w.toLowerCase() : w) : w.charAt(0).toUpperCase() + w.slice(1)).join('').replace(/\b(ram|ssd|hdd|nvme|lcd|fhd|oem)\b/gi, (m) => ({ nvme: 'NVMe' }[m.toLowerCase()] || m.toUpperCase()));
  const specLine = (p) => [p.processor, [p.ram, ssdText(p.ssd)].filter(Boolean).join(' / '), p.screen].filter(Boolean).join(' · ');
  const title = (p) => [p.brand, p.model].filter(Boolean).join(' ').replace(/^(\w+)\s+\1\s/i, '$1 ');
  // Where this buyer came from, as a short code for the WhatsApp message ("Ref: FB-5530"), so an order can be traced to its source.
  // Remembered for 30 days: someone who found us on Facebook and comes back directly is still FB. WEB = came directly / unknown.
  const srcCode = (() => {
    const CODE = { whatsapp: 'WA', wa: 'WA', facebook: 'FB', fb: 'FB', instagram: 'IG', ig: 'IG', google: 'GG', youtube: 'YT', tiktok: 'TT', linkedin: 'LI', telegram: 'TG' };
    const q = new URLSearchParams(location.search);
    const name = (q.get('from') || q.get('utm_source') || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10);
    let code = name ? CODE[name] || name.toUpperCase() : q.has('gclid') ? 'GG' : q.has('fbclid') ? 'FB' : '';
    if (!code && document.referrer) {
      let h = ''; try { h = new URL(document.referrer).hostname; } catch (e) { /* unreadable */ }
      if (h && h !== location.hostname) code = /(^|\.)ctgclickshop\.com$/.test(h) ? 'BD' : (/(^|\.)(facebook|instagram|google|youtube|tiktok|linkedin|whatsapp)\./.exec(h) || [])[2] || 'SITE';
      code = CODE[code] || code;
    }
    try {
      if (code) localStorage.setItem('ctg_src', JSON.stringify({ c: code, t: Date.now() }));
      else { const o = JSON.parse(localStorage.getItem('ctg_src') || 'null'); if (o && Date.now() - o.t < 30 * 864e5 && /^[A-Z0-9]{1,10}$/.test(o.c)) code = o.c; }
    } catch (e) { /* storage blocked */ }
    return code || 'WEB';
  })();
  const refLine = (text) => {
    const m = [...new Set([...text.matchAll(/\/p\/([\w-]+)/g)].map((x) => x[1]))];
    const p = m.length === 1 && (S.products || []).find((x) => x.slug === m[0]);
    const n = p ? /(?:\b([A-Z]+)\s+(?=\d{1,2}\b))?\b([A-Z]*\d+[A-Z]*)\b(?:\s+(G\d+|Gen\s*\d+|DDR\d)\b)?/i.exec(p.model || '') : null; // Firefly 14 G9 -> FIREFLY14G9
    return `Ref: ${srcCode}${m.length > 1 ? `-${m.length}LOTS` : n ? `-${((n[1] || '') + n[2] + (n[3] || '').replace(/^Gen\s*/i, 'G')).toUpperCase()}` : ''}`;
  };
  const waLink = (text) => (S.settings.whatsapp ? `https://wa.me/${S.settings.whatsapp}${text ? `?text=${encodeURIComponent(`${text}\n\n${refLine(text)}`)}` : ''}` : '');
  // WhatsApp enquiry text (WhatsApp shows *text* as bold). qty empty -> "___" for the buyer to fill in
  const enqText = (p, cond, price, qty, adds) => {
    if (isPart(p)) return partMsg(p, null);
    adds = adds || []; const addT = adds.reduce((a, x) => a + x.q * x.price, 0);
    const spec = [p.processor, p.ram, ssdText(p.ssd)].filter(Boolean).join(' · ');
    return [
      `Hello ${S.settings.companyName || 'CTG Click Shop UAE'},`,
      "I'd like a quotation for:",
      '',
      `*${title(p)}*`,
      spec || null,
      '',
      cond ? `Condition: *${cond}*` : null,
      price ? (adds.length ? `Laptop price: ${cur()} ${fmt(price)} / unit` : `Price: *${cur()} ${fmt(price)}* / unit`) : 'Price: please share',
      adds.length ? `Upgrade: ${adds.map((x) => `${addLabel(p, x)}: +${cur()} ${fmt(x.q * x.price)}`).join(', ')}` : null,
      adds.length && price ? `Total per unit: *${cur()} ${fmt(price + addT)}*` : null,
      `Quantity: ${qty ? `*${fmt(qty)} pcs*` : '___ pcs'}`,
      '',
      pageURL(p.slug),
    ].filter((x) => x !== null).join('\n');
  };
  const ytId = (u) => { const m = /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/.exec(u || ''); return m ? m[1] : ''; };
  // YouTube pictures: try the best size first. A missing size comes back as a 120px grey placeholder, so onYtPic moves to the next one.
  // On phones a vertical video uses its own vertical picture (oardefault), so there are no black sides.
  const YTOK = {};
  const isPhone = () => window.innerWidth <= 760;
  function ytPic(id, kind, alt, lazy) {
    const chain = isPhone() ? { card: ['oardefault', 'hq720', 'mqdefault'], vid: ['oardefault', 'hq720', 'hqdefault'], main: ['oardefault', 'maxresdefault', 'hqdefault'], thumb: ['oardefault', 'mqdefault'] }[kind]
      : { card: ['hqdefault'], vid: ['oardefault', 'hq720', 'hqdefault'], main: ['maxresdefault', 'hqdefault'], thumb: ['mqdefault'] }[kind];
    const from = Math.max(0, chain.indexOf(YTOK[id + kind]));
    return `<img src="https://i.ytimg.com/vi/${id}/${chain[from]}.jpg" data-yt="${id}" data-ytk="${kind}" data-next="${chain.slice(from + 1).join(',')}" alt="${esc(alt || '')}"${lazy ? ' loading="lazy" decoding="async"' : ''}>`;
  }
  function onPic(e) {
    const im = e.target; if (!im || im.tagName !== 'IMG') return;
    if (im.dataset.yt) {
      const next = (im.dataset.next || '').split(',').filter(Boolean);
      if ((e.type === 'error' || im.naturalWidth <= 120) && next.length) { im.dataset.next = next.slice(1).join(','); im.src = `https://i.ytimg.com/vi/${im.dataset.yt}/${next[0]}.jpg`; return; }
      YTOK[im.dataset.yt + im.dataset.ytk] = /\/(\w+)\.jpg/.exec(im.src)[1];
      im.classList.add('ok');
      if (im.dataset.ytk === 'vid') VTALL[im.dataset.yt] = im.naturalHeight > im.naturalWidth;
    }
    // phones: the product page frame follows the shape of the video or photo
    const box = im.closest('#mediaMain'); if (!box || e.type === 'error' || !PP) return;
    const shape = im.naturalHeight > im.naturalWidth ? 'tall' : im.dataset.yt ? 'wide' : '';
    PP.shape = PP.shape || {}; PP.shape[PP.mi] = shape; box.classList.remove('tall', 'wide'); if (shape) box.classList.add(shape);
    const bg = box.querySelector('.yt-bg'); if (bg) bg.style.backgroundImage = `url('${im.src}')`;
  }
  document.addEventListener('load', onPic, true); document.addEventListener('error', onPic, true);
  // Google Drive share link -> light thumbnail URL at the needed width (keeps the site fast)
  const driveId = (u) => { const m = /(?:drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=|thumbnail\?id=)|docs\.google\.com\/uc\?(?:export=\w+&)?id=|lh3\.googleusercontent\.com\/d\/)([\w-]{20,})/.exec(u || ''); return m ? m[1] : ''; };
  // Drive photos: the site's own small WebP copy when GitHub has made one (docs/img, see tools/mirror_images.py), else Google's image server
  let IMGOK = new Set();
  const imgSrc = (u, w = 1600) => { const id = driveId(u); if (!id) return u; if (IMGOK.has(id)) return `img/${id}-${w <= 200 ? 200 : w <= 600 ? 600 : 1200}.webp`; return `https://lh3.googleusercontent.com/d/${id}=w${w}`; };
  const thumbOf = (p) => (p.images && p.images[0] && imgSrc(p.images[0], 600)) || ((p.videos || []).map(ytId).find(Boolean) ? `https://i.ytimg.com/vi/${(p.videos || []).map(ytId).find(Boolean)}/hqdefault.jpg` : '');

  function setWaLinks() {
    const href = waLink(`Hello ${S.settings.companyName || 'CTG Click Shop UAE'}, I'd like to ask about your laptop stock.`);
    document.querySelectorAll('.js-wa').forEach((a) => {
      if (href) { a.href = href; a.classList.remove('hidden'); }
      else { a.removeAttribute('href'); a.title = 'WhatsApp number not set yet'; a.style.opacity = '.5'; }
    });
  }

  // ---------- card ----------
  // Card media priority: YouTube video > first image > model name (default)
  function card(p) {
    const mp = minPrice(p);
    const yt = (p.videos || []).map(ytId).find(Boolean);
    const img = (p.images && p.images[0] && imgSrc(p.images[0], 600)) || '';
    const href = `/p/${esc(p.slug)}`;
    const chips = specChips(p); const part = isPart(p);
    const gs = enabledGrades(p);
    const best = gs.filter((g) => p.grades[g.key].price > 0).sort((a, b) => p.grades[a.key].price - p.grades[b.key].price)[0] || gs[0];
    const msg = enqText(p, best ? best.label : '', mp, 0);
    const wa = waLink(msg);
    let media;
    const fd = filmed(p);
    const spb = spotOf(p.slug);
    if (yt) media = `${ytPic(yt, 'card', `${title(p)} stock video`, true)}<span class="watch"><span class="pl">▶</span>Lot video</span>`;
    else if (img) media = `<img src="${esc(img)}" alt="${esc(title(p))}" loading="lazy" decoding="async">`;
    else if (part) media = `<span class="pt-art">${partArt(p)}</span>`;
    else media = `<span class="ph2"><svg viewBox="0 0 48 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="3" width="32" height="21" rx="2.5"/><path d="M3 28h42l-3-4H6z"/></svg><b>${esc(p.brand || '')}</b><small>Lot photos &amp; video soon</small></span>`;
    const gchips = gs.map((g) => { const s = p.grades[g.key].stock || 0; return `<span class="gs ${g.key}" title="${g.label}${s ? ` · ${fmt(s)} pcs` : ''}"><i>${g.label}</i><b>${s ? `${fmt(s)}<small>pcs</small>` : '<small>Ask</small>'}</b></span>`; }).join('');
    const moqs = gs.map((g) => p.grades[g.key].moq || 0).filter(Boolean);
    const moq = part ? partMoq(p) : moqs.length ? Math.min(...moqs) : 0;
    const WAI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>';
    return `<div class="card">
      <a class="thumb ${yt ? 'is-video' : ''} ${!yt && !img ? (part ? 'is-part' : 'is-name') : ''}" href="${href}" data-link>
        ${media}
        <span class="tl"><span class="avail">● In stock · Sharjah</span>${spb ? `<span class="cbadge ${SPOTL[spb.label] ? SPOTL[spb.label][0] : 'r'}">${(SPOTL[spb.label] || SPOTL.best)[1]}</span>` : ''}</span>
        ${(yt || img) && fd ? `<span class="mmeta"><span>Filmed ${esc(fd)}</span></span>` : ''}
      </a>
      <button class="pick ${ENQ.has(p.slug) ? 'on' : ''}" data-pick="${esc(p.slug)}" aria-pressed="${ENQ.has(p.slug)}" title="Add to multi-lot enquiry"><span class="pk-box"></span><span class="pk-t">${ENQ.has(p.slug) ? 'Added' : 'Select'}</span></button>
      <div class="body">
        <a href="${href}" data-link><h3>${esc(title(p))}</h3></a>
        ${part && p.part.condition ? `<div class="pt-ou">✓ ${esc(p.part.condition)}</div>` : ''}
        ${chips.length ? `<div class="schips">${chips.map((c) => `<span>${esc(c)}</span>`).join('')}</div>` : ''}
        ${gchips ? `<div class="gstock${gs.length === 1 ? ' one' : ''}" style="--n:${gs.length}">${gchips}</div>` : ''}
        <div class="cprice">${mp ? `<span class="cp-from">From</span><b>${cur()} ${fmt(mp)}</b><span class="cp-u">/ ${part ? 'pc' : 'unit'}</span>` : '<span class="cp-ask">Price on WhatsApp</span>'}${moq ? `<span class="cp-moq">MOQ ${fmt(moq)} pcs</span>` : ''}</div>
        <div class="cbtns">
          <a class="btn cdet" href="${href}" data-link>Details</a>
          ${wa ? `<a class="btn cwa" href="${esc(wa)}" target="_blank" rel="noopener" aria-label="${mp ? 'Enquire' : 'Get price'} on WhatsApp">${WAI}${mp ? 'Enquire' : 'Get price'}</a>` : ''}
        </div>
      </div>
    </div>`;
  }
  const grid = (list, q) => (list.length ? `<div class="grid">${list.map(card).join('')}</div>` : `<div class="empty">No stock matches yet. Send a <a href="/sourcing${q ? `?model=${encodeURIComponent(q)}` : ''}" data-link style="color:var(--accent);font-weight:700">Sourcing Request</a> and we will find it.</div>`);

  function seriesList() {
    const counts = {};
    S.products.forEach((p) => { if (p.series) counts[p.series] = (counts[p.series] || 0) + 1; });
    let names = [...new Set([...(S.settings.series || []), ...Object.keys(counts)])];
    // once RAM / SSD lots exist they live in one category; the empty "RAM" and "SSD" placeholders step aside
    if (counts[PARTS]) {
      const at = names.findIndex((n) => /^(ram|ssd)$/i.test(n) && !counts[n]);
      names = names.filter((n) => n !== PARTS && !(/^(ram|ssd)$/i.test(n) && !counts[n]));
      names.splice(at < 0 ? names.length : at, 0, PARTS);
    }
    return names.map((n) => ({ name: n, n: counts[n] || 0 }));
  }

  // ---------- pages ----------
  // Home: one row per series (every product shown); lots with photos first, then most quantity. Rows scroll sideways.
  const hasPhoto = (p) => (p.images || []).length > 0;
  function seriesRows() {
    const rows = seriesList().filter((x) => x.n).sort((a, b) => ((a.name === PARTS) - (b.name === PARTS)) || (b.n - a.n)); // laptops first, RAM & SSD as its own row after them
    const arr = (d, dir) => `<button type="button" class="rs-arr ${dir}" data-rs="${dir === 'l' ? -1 : 1}" aria-label="${dir === 'l' ? 'Previous' : 'More'} lots"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M${d}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
    return rows.map((x) => {
      const list = S.products.filter((p) => p.series === x.name).sort((a, b) => (hasPhoto(b) - hasPhoto(a)) || (totalStock(b) - totalStock(a)));
      const mins = list.map(minPrice).filter((v) => v > 0); const from = mins.length ? Math.min(...mins) : 0;
      const href = `/stock?series=${encodeURIComponent(x.name)}`;
      return `<section class="block srow">
        <div class="srow-h"><span class="srow-ic">${catIcon(x.name)}</span>
          <h2>${esc(x.name)}</h2>
          <div class="srow-m"><span><b>${x.n}</b> ${x.name === PARTS ? 'item' : 'model'}${x.n > 1 ? 's' : ''}</span>${from ? `<span class="pr">from <b>${cur()} ${fmt(from)}</b></span>` : ''}</div>
          <a class="srow-all" href="${href}" data-link>See all ${x.n}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></a></div>
        <div class="rail-in">${arr('15 5l-7 7 7 7', 'l')}<div class="rail">${list.map(card).join('')}</div>${arr('9 5l7 7-7 7', 'r')}</div>
      </section>`;
    }).join('');
  }
  function railArrows(r) { const box = r.parentElement; const max = r.scrollWidth - r.clientWidth; box.classList.toggle('can-l', r.scrollLeft > 4); box.classList.toggle('can-r', r.scrollLeft < max - 4); }
  function railsInit() { document.querySelectorAll('.rail').forEach((r) => { r.addEventListener('scroll', () => railArrows(r), { passive: true }); railArrows(r); }); }


  // Spotlight: up to 4 lots picked in Admin (settings.spotItems), shown as ticket cards above the series rows
  const SPOTL = { best: ['r', '★ BEST OFFER'], new: ['g', 'NEW ARRIVAL'], sourcing: ['y', 'SOURCING NOW'] };
  const spotList = () => {
    const sp = S.settings.spotlight || {};
    if (sp.enabled === false) return [];
    return (S.settings.spotItems || []).map((x) => ({ x, p: S.products.find((p) => p.slug === x.slug && p.active !== false) })).filter((o) => o.p).slice(0, 4);
  };
  const spotOf = (slug) => { const o = spotList().find((y) => y.p.slug === slug); return o ? o.x : null; };
  function weekRange() {
    const d = new Date(); const mon = new Date(d); mon.setDate(d.getDate() - ((d.getDay() + 6) % 7)); const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
    const m = (x) => x.toLocaleString('en-GB', { month: 'short' });
    return mon.getMonth() === sun.getMonth() ? `${mon.getDate()} – ${sun.getDate()} ${m(sun)}` : `${mon.getDate()} ${m(mon)} – ${sun.getDate()} ${m(sun)}`;
  }
  function spotSection() {
    const L = spotList(); if (!L.length) return '';
    const n = L.length;
    const WAI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm4.5 12.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>';
    const tiles = L.map(({ x, p }, i) => {
      const [lc, lt] = SPOTL[x.label] || SPOTL.best;
      const src = x.label === 'sourcing';
      const href = `/p/${esc(p.slug)}`;
      const yt = (p.videos || []).map(ytId).find(Boolean);
      const img = (p.images && p.images[0] && imgSrc(p.images[0], 1200)) || '';
      const gs = enabledGrades(p);
      const q = totalStock(p);
      const mp = minPrice(p);
      const moqs = isPart(p) ? [partMoq(p)].filter(Boolean) : gs.map((g) => p.grades[g.key].moq || 0).filter(Boolean);
      const best = gs.filter((g) => p.grades[g.key].price > 0).sort((a, b) => p.grades[a.key].price - p.grades[b.key].price)[0] || gs[0];
      const wa = waLink(enqText(p, best ? best.label : '', mp, 0));
      const spec = specChips(p).join(' · ');
      const cls = `tk${i === 0 && n > 1 ? ' big' : ''}${(n === 4 && i === 3) || n === 1 ? ' wide' : ''}`;
      const meter = q ? `<div class="xmt">${isPart(p) ? '<span class="excellent" style="width:100%"></span>' : gs.map((g) => `<span class="${g.key}" style="width:${(100 * (p.grades[g.key].stock || 0)) / q}%"></span>`).join('')}</div><div class="xml"><span><b>${fmt(q)} pcs</b> ${src ? 'expected' : 'ready in Sharjah'}</span>${moqs.length ? `<span>MOQ ${fmt(Math.min(...moqs))} pcs</span>` : ''}</div>` : '<div class="xml"><span><b>Stock on request</b></span></div>';
      return `<div class="${cls}">
        <a class="xim" href="${href}" data-link>${img ? `<img src="${esc(img)}" alt="${esc(title(p))}" loading="lazy" decoding="async">` : yt ? ytPic(yt, 'card', title(p), true) : isPart(p) ? `<span class="pt-art">${partArt(p)}</span>` : `<span class="xph">${esc(p.brand || '')}</span>`}
          <span class="xlb ${lc}">${lt}</span><span class="xno">0${i + 1}</span>
          ${src && x.eta ? `<span class="xstamp"><span>ETA<b>${esc(x.eta)}</b></span></span>` : ''}
          <span class="xptag${src ? ' y' : ''}">${mp ? `<small>${src ? 'PRE-BOOK' : 'FROM / UNIT'}</small><b><i>${cur()}</i>${fmt(mp)}</b>` : '<small>PRICE</small><b>Ask</b>'}</span></a>
        <div class="xcut"></div>
        <div class="xbd"><a href="${href}" data-link><h4>${esc(title(p))}</h4></a>${spec ? `<div class="xsp">${esc(spec)}</div>` : ''}${meter}
          <div class="xft">${x.note ? `<span class="xnote ${lc}">${esc(x.note)}</span>` : ''}${wa ? `<a class="go2" href="${esc(wa)}" target="_blank" rel="noopener">${WAI}${src ? 'Pre-book' : 'Get offer'}</a>` : ''}</div></div></div>`;
    }).join('');
    return `<section class="block sx"><div class="sx-in">
      <div class="sx-h"><span class="sx-badge">✦ SPOTLIGHT</span><div><b>This week's highlights</b><span class="s">${n} lot${n > 1 ? 's' : ''} picked by our team · best prices &amp; new arrivals</span></div><span class="gap"></span><span class="sx-wk">${weekRange()}</span></div>
      <div class="sx-g n${n}">${tiles}</div></div></section>`;
  }

  // ---------- warehouse videos (Admin > Videos, settings.videos) ----------
  // One row on Home and all of them on /videos. The pinned one stays first, the rest get a new order on every page load.
  const VRND = {}; const vRnd = (id) => (VRND[id] = VRND[id] || Math.random());
  const VTALL = {}; // YouTube id -> true when the video is vertical (known once its picture has loaded)
  const vidList = () => (S.settings.videos || []).filter((v) => v && v.active !== false && ytId(v.url)).sort((a, b) => (!!b.pin - !!a.pin) || (vRnd(a.id) - vRnd(b.id)));
  // where the video links to: a lot, a category, or nothing. A lot that is hidden or deleted falls back to its category.
  function vidTo(v) {
    const p = v.link === 'product' && S.products.find((x) => x.slug === v.slug);
    if (p) return { p, name: title(p), href: `/p/${encodeURIComponent(p.slug)}`, price: minPrice(p) };
    const list = v.link && v.series ? S.products.filter((x) => x.series === v.series) : [];
    if (!list.length) return null;
    const mins = list.map(minPrice).filter((n) => n > 0);
    return { series: v.series, n: list.length, unit: `${v.series === PARTS ? 'item' : 'model'}${list.length === 1 ? '' : 's'}`, name: v.series, href: `/stock?series=${encodeURIComponent(v.series)}`, price: mins.length ? Math.min(...mins) : 0 };
  }
  const vHref = (h) => `${h}`;
  const vWhere = (v) => [v.place, v.month].filter(Boolean).join(' · ');
  const VPLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
  function vidCard(v) {
    const t = vidTo(v); const w = vWhere(v);
    return `<div class="vcard"><button type="button" class="vc-im" data-vid="${esc(v.id)}" aria-label="Play video: ${esc(v.name)}">${ytPic(ytId(v.url), 'vid', '', true)}<span class="vc-pl">${VPLAY}</span>${w ? `<span class="vc-w">${esc(w)}</span>` : ''}</button>
      <div class="vc-tx"><b class="vc-n">${esc(v.name)}</b>${t ? `<a class="vc-lk${t.p ? ' p' : ''}" href="${esc(vHref(t.href))}" data-link><span><b>${esc(t.name)}</b><small>${t.p ? (t.price ? `From ${cur()} ${fmt(t.price)}` : 'Price on WhatsApp') : `${t.n} ${t.unit}`}</small></span><i aria-hidden="true">→</i></a>` : ''}</div></div>`;
  }
  const VICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="12" height="12" rx="2.5"/><path d="M15 11l6-3.5v9L15 13z"/></svg>';
  function vidRow() {
    const L = vidList(); if (!L.length) return '';
    const arr = (d, n, c, l) => `<button type="button" class="rs-arr ${c}" data-rs="${n}" aria-label="${l} videos"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M${d}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
    return `<section class="block srow vrow">
        <div class="srow-h"><span class="srow-ic">${VICO}</span><h2><span class="v-lg">Inside </span>Dubai Warehouses</h2>
          <div class="srow-m"><span><b>${L.length}</b> video${L.length > 1 ? 's' : ''}</span></div>
          ${L.length > 1 ? `<a class="srow-all" href="${vHref('/videos')}" data-link>See all ${L.length}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></a>` : ''}</div>
        <div class="rail-in">${arr('15 5l-7 7 7 7', -1, 'l', 'Previous')}<div class="rail">${L.map(vidCard).join('')}</div>${arr('9 5l7 7-7 7', 1, 'r', 'More')}</div>
      </section>`;
  }
  function videosPage() {
    const L = vidList();
    return `<div class="page-head"><div class="wrap"><h1>Inside Dubai Warehouses</h1><p>Clips from the warehouses where we source. Tap a video to play it.</p></div></div>
    <div class="wrap" style="padding-top:18px">${L.length ? `<div class="vgrid">${L.map(vidCard).join('')}</div>` : '<div class="empty">No videos yet. <a href="/stock" data-link style="color:var(--accent);font-weight:700">See ready stock</a></div>'}</div>`;
  }
  // the opened video: player on one side, the linked lot with price and WhatsApp on the other
  let vOpen = ''; let vFrom = null;
  function openVid(id) {
    const L = vidList(); const i = L.findIndex((v) => v.id === id); if (i < 0) return;
    const v = L[i]; const t = vidTo(v); const y = ytId(v.url);
    let d = document.getElementById('vm');
    if (!d) { vFrom = document.activeElement; d = document.createElement('div'); d.id = 'vm'; d.className = 'vm'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); document.body.appendChild(d); document.body.style.overflow = 'hidden'; }
    vOpen = id; d.setAttribute('aria-label', v.name);
    let text; let info = '';
    if (t && t.p) {
      const p = t.p; const g = isPart(p) ? null : enabledGrades(p).filter((x) => p.grades[x.key].price > 0).sort((a, b) => p.grades[a.key].price - p.grades[b.key].price)[0] || enabledGrades(p)[0];
      const moq = isPart(p) ? partMoq(p) : g ? p.grades[g.key].moq : 0; const spec = specChips(p).join(' · ');
      text = enqText(p, g ? g.label : '', t.price, 0);
      info = `<h4>${esc(t.name)}</h4>${spec ? `<div class="vm-sp">${esc(spec)}</div>` : ''}<div class="vm-pr">${t.price ? `<span>From <b>${cur()} ${fmt(t.price)}</b></span>` : '<span><b>Ask price</b></span>'}${moq ? `<em>MOQ ${fmt(moq)} pcs</em>` : ''}</div>`;
    } else if (t) {
      text = `Hello ${S.settings.companyName || 'CTG Click Shop UAE'},\nI'd like prices for *${t.name}*.`;
      info = `<h4>${esc(t.name)}</h4><div class="vm-pr"><span><b>${t.n}</b> ${t.unit} in stock</span>${t.price ? `<em>From ${cur()} ${fmt(t.price)}</em>` : ''}</div>`;
    } else text = `Hello ${S.settings.companyName || 'CTG Click Shop UAE'},\nI'd like to know more about your stock.`;
    const wa = waLink(`${text}\n\nI saw your video: ${v.name}`);
    const btns = `${wa ? `<a class="btn pt-wa" href="${esc(wa)}" target="_blank" rel="noopener">${t ? 'Enquire' : 'Chat'} on WhatsApp</a>` : ''}${t ? `<a class="btn ghost" href="${esc(vHref(t.href))}" data-link data-vclose>${t.p ? 'View product' : `See all ${t.n}`}</a>` : ''}`;
    d.innerHTML = `<div class="vm-b ${VTALL[y] === false ? 'wide' : 'tall'}">
      <div class="vm-v"><iframe src="https://www.youtube-nocookie.com/embed/${y}?autoplay=1&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&color=white" title="${esc(v.name)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>
      <div class="vm-s"><button type="button" class="vm-x" data-vclose aria-label="Close">✕</button><h3>${esc(v.name)}</h3>${vWhere(v) ? `<div class="vm-w">${esc(vWhere(v))}</div>` : ''}<div class="vm-c">${info ? `<small>In this video</small>${info}` : ''}${btns}</div>
      ${L.length > 1 ? `<div class="vm-n"><button type="button" data-vid="${esc(L[(i - 1 + L.length) % L.length].id)}">← Previous</button><button type="button" data-vid="${esc(L[(i + 1) % L.length].id)}">Next video →</button></div>` : ''}</div></div>`;
    d.scrollTop = 0; d.querySelector('.vm-x').focus({ preventScroll: true });
  }
  function closeVid() { const d = document.getElementById('vm'); if (!d) return; d.remove(); vOpen = ''; document.body.style.overflow = ''; if (vFrom && vFrom.isConnected) vFrom.focus({ preventScroll: true }); }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeVid(); });

  function home() {
    const s = S.settings;
    return `
    <div class="hero"><div class="wrap">
      <h1>Wholesale Business Laptops in Sharjah, UAE</h1>
      <p class="lead">Browse ready stock by model and grade, with ${cur()} unit prices and minimum order. Need a specific model? Send a sourcing request on WhatsApp.</p>
      <form class="search" id="homeSearch"><input name="q" type="search" enterkeyhint="search" placeholder="${innerWidth < 640 ? 'e.g. EliteBook 840 G8' : 'Search model, e.g. EliteBook 840 G8, Latitude 5420, T14'}" aria-label="Search model" autocomplete="off"><button class="btn accent">Search stock</button></form>
      <div class="quick">
        <a href="/stock" data-link><span class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg></span><b>Ready Stock</b><span>Lots available now</span></a>
        <a href="/sourcing" data-link><span class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg></span><b>Sourcing Request</b><span>Tell us the model &amp; qty</span></a>
        <a href="/quality" data-link><span class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg></span><b>Quality &amp; QC</b><span>How we grade &amp; QC every laptop</span></a>
        <a class="q-wa js-wa" href="#" target="_blank" rel="noopener"><span class="ico"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.6-.1 1.7-.7 1.9-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3M12 21.8a9.9 9.9 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8m8.4-18.3A11.8 11.8 0 0 0 1.7 17.7L0 24l6.4-1.7A11.8 11.8 0 0 0 24 12a11.7 11.7 0 0 0-3.6-8.5"/></svg></span><b>WhatsApp</b><span>Talk to us directly</span></a>
      </div>
    </div></div>

    <div class="wrap">
      ${vidRow()}
      <section class="block">
        <div class="head"><h2>Browse by series</h2><a href="/stock" data-link>All stock →</a></div>
        <div class="cats">${seriesList().map((x) => `<a class="cat" href="/stock?series=${encodeURIComponent(x.name)}" data-link><span class="cat-ic">${catIcon(x.name)}</span><span class="cat-tx"><b>${esc(x.name)}</b><small>${x.n ? `${x.n} lot${x.n > 1 ? 's' : ''} ready` : catSub(x.name)}</small></span>${x.n ? `<span class="cat-n">${x.n}</span>` : ''}</a>`).join('')}</div>
      </section>
      ${spotSection()}
      ${seriesRows()}
      <section class="block">
        <div class="spot" style="border-left-color:var(--g-verygood)"><div style="flex:1"><div class="tag" style="color:var(--g-verygood)">Can't find your model?</div><b>Send a sourcing request — model, specs and quantity.</b><div class="muted">We check our supply and come back with stock and a quotation.</div></div><a class="btn" href="/sourcing" data-link>Request</a></div>
      </section>
    </div>`;
  }

  // every word must match; "840g8" and "840-g8" also find "840 G8"
  function matchQ(p, q) {
    const hay = [p.brand, p.series, p.model, p.processor, p.ram, ssdText(p.ssd), p.screen, ...(isPart(p) ? [p.kind, p.part.condition, ...partChips(p)] : [])].join(' ').toLowerCase();
    const tight = hay.replace(/[\s-]+/g, '');
    return q.toLowerCase().split(/\s+/).filter(Boolean).every((t) => hay.includes(t) || (t.length > 3 && tight.includes(t.replace(/-/g, ''))));
  }
  function stock(params) {
    const q = params.get('q') || '';
    const series = params.get('series') || '';
    const grade = params.get('grade') || '';
    const sort = params.get('sort') || 'new';
    const vid = params.get('video') === '1';
    let list = S.products.filter((p) => {
      if (!matchQ(p, q)) return false;
      if (series && p.series !== series) return false;
      if (grade && !(p.grades[grade] && p.grades[grade].enabled)) return false;
      if (vid && !hasVideo(p)) return false;
      return true;
    });
    if (sort === 'price') list.sort((a, b) => (minPrice(a) || 1e12) - (minPrice(b) || 1e12));
    else if (sort === 'qty') list.sort((a, b) => totalStock(b) - totalStock(a));
    else list.sort((a, b) => (hasVideo(b) - hasVideo(a)) || (b.updatedAt || '').localeCompare(a.updatedAt || ''));
    const sl = seriesList();
    const slMain = sl.filter((x) => x.n || x.name === series).sort((a, b) => b.n - a.n);
    const slMore = sl.filter((x) => !x.n && x.name !== series);
    const qs = (o) => { const u = new URLSearchParams(); const v = { q, series, grade, sort: sort === 'new' ? '' : sort, video: vid ? '1' : '', ...o }; Object.entries(v).forEach(([k, x]) => { if (x) u.set(k, x); }); const s = u.toString(); return `/stock${s ? `?${s}` : ''}`; };
    const active = [q && ['Search: ' + q, { q: '' }], series && [series, { series: '' }], grade && [gInfo(grade).label + ' grade', { grade: '' }], vid && ['With lot video', { video: '' }]].filter(Boolean);
    const pill = (x) => `<a class="pill ${x.name === series ? 'on' : ''} ${x.n ? '' : 'empty'}" href="${qs({ series: x.name })}" data-link><span class="pill-ic">${catIcon(x.name)}</span>${esc(x.name)}${x.n ? `<span class="pill-n">${x.n}</span>` : ''}</a>`;
    return `
    <div class="page-head"><div class="wrap"><h1>Ready Stock</h1><p>${list.length} ${series === PARTS ? 'item' : 'model'}${list.length === 1 ? '' : 's'}${series ? ` in ${esc(series)}` : ''}. Prices are per unit in ${cur()}. Tick <b>Select</b> on several lots to ask all their prices in one WhatsApp message.</p></div></div>
    <div class="wrap" style="padding-top:16px">
      <form class="filters" id="stockFilters">${vid ? '<input type="hidden" name="video" value="1">' : ''}
        <input name="q" value="${esc(q)}" type="search" enterkeyhint="search" aria-label="Search model or spec" placeholder="Search model or spec">
        <select name="series" aria-label="Series"><option value="">All series</option>${sl.map((x) => `<option ${x.name === series ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
        <select name="grade" aria-label="Grade"><option value="">Any grade</option>${GRADES.map((g) => `<option value="${g.key}" ${g.key === grade ? 'selected' : ''}>${g.label}</option>`).join('')}</select>
        <select name="sort" aria-label="Sort by"><option value="new">Recommended</option><option value="price" ${sort === 'price' ? 'selected' : ''}>Lowest price</option><option value="qty" ${sort === 'qty' ? 'selected' : ''}>Most quantity</option></select>
      </form>
      <div class="cat-stick" id="catStick"><div class="cs-in"><button type="button" class="cs-arr l" data-cs="-1" aria-label="Previous categories"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="pills scroll" id="seriesPills"><a class="pill ${!series ? 'on' : ''}" href="${qs({ series: '' })}" data-link><span class="pill-ic">${catIcon('')}</span>All</a><a class="pill vidpill ${vid ? 'on' : ''}" href="${qs({ video: vid ? '' : '1' })}" data-link><span class="pill-ic">▶</span>With lot video</a>${slMain.map(pill).join('')}${slMore.length ? `<button type="button" class="pill more" data-more>More +${slMore.length}</button><span class="more-set">${slMore.map(pill).join('')}</span>` : ''}</div><button type="button" class="cs-arr r" data-cs="1" aria-label="Next categories"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div></div>
      ${active.length ? `<div class="afilters"><span>${list.length} result${list.length === 1 ? '' : 's'}</span>${active.map(([t, o]) => `<a class="af" href="${qs(o)}" data-link>${esc(t)}<b aria-label="Remove">×</b></a>`).join('')}<a class="af-clear" href="/stock" data-link>Clear all</a></div>` : ''}
      ${grid(list, q)}
      <div class="src-band"><div><b>Can't find your model?</b><span>Tell us the model, specs and quantity. We source it and send a quotation with a lot video.</span></div><a class="btn" href="/sourcing" data-link>Send sourcing request</a></div>
    </div>`;
  }

  // product page state
  let PP = null;
  const gInfo = (k) => GRADES.find((x) => x.key === k);

  // Add-ons (Admin → Add-ons): extra RAM / SSD per laptop. Only added when the buyer adds them on the product page.
  const DEF_ADDONS = [{ id: 'ram4', name: '8GB RAM', tag: 'DDR4', price: 100, fits: 'ddr4', kind: 'ram', gb: 8 }, { id: 'ram5', name: '8GB RAM', tag: 'DDR5', price: 350, fits: 'ddr5', kind: 'ram', gb: 8 }, { id: 'ssd256', name: '256GB SSD', tag: '', price: 95, fits: 'all', kind: 'ssd', gb: 256 }];
  const addonsFor = (p) => (Array.isArray(S.settings.addons) ? S.settings.addons : DEF_ADDONS).filter((a) => {
    if (!a || !a.name || !(a.price > 0) || a.on === false) return false;
    if (a.kind === 'ram') return !!p.ram && (p.ramType === 'ddr4' || p.ramType === 'ddr5') && a.fits === p.ramType;
    if (a.kind === 'ssd' && !p.ssd) return false;
    return a.fits === 'all' || a.fits === p.ramType;
  });
  const gbNum = (t) => { const m = /(\d+(?:\.\d+)?)\s*(TB|GB)/i.exec(t || ''); return m ? Number(m[1]) * (/TB/i.test(m[2]) ? 1024 : 1) : 0; };
  const gbText = (n) => (n >= 1024 && n % 1024 === 0 ? `${n / 1024}TB` : `${n}GB`);
  const ppAdds = () => (PP ? addonsFor(PP.p).filter((a) => (PP.add[a.id] || 0) > 0).map((a) => ({ ...a, q: PP.add[a.id] })) : []);
  const ADI = { ram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="2.5" y="7" width="19" height="9" rx="1.5"/><path d="M6 10.5h2M10 10.5h2M14 10.5h2M5 16v2.5M9 16v2.5M15 16v2.5M19 16v2.5"/></svg>', ssd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8" cy="12" r="2"/><path d="M13 10h5M13 14h3"/></svg>', other: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>' };
  // RAM / SSD dropdowns under Choose Condition: the buyer picks one RAM stick and/or one SSD (Admin → Add-ons). Nothing changes until they pick.
  const addLabel = (p, a) => { const now = a.kind === 'ram' ? gbNum(p.ram) : a.kind === 'ssd' ? gbNum(p.ssd) : 0; return a.gb && now ? `${a.kind === 'ram' ? 'RAM' : 'SSD'} ${gbText(now)} → ${gbText(now + a.gb)}${a.tag ? ` ${a.tag}` : ''}${a.kind === 'ram' ? ` (+${gbText(a.gb)} stick)` : ''}` : `${a.name}${a.tag ? ` ${a.tag}` : ''}`; };
  function addRow() {
    const p = PP.p; const all = addonsFor(p);
    const box = (kind) => {
      const list = all.filter((a) => a.kind === kind).sort((x, y) => (x.gb || 0) - (y.gb || 0)); if (!list.length) return '';
      const now = kind === 'ram' ? gbNum(p.ram) : gbNum(p.ssd);
      const sel = list.find((a) => PP.add[a.id]);
      const size = (a) => (!a ? (now ? gbText(now) : 'As listed') : now && a.gb ? gbText(now + a.gb) : a.name);
      const hint = (a) => (now && a.gb ? `<em>+${esc(a.name.replace(/\s*(RAM|SSD)$/i, ''))}</em>` : '');
      const tag = list.find((a) => a.tag); const tg = kind === 'ram' && tag ? `<small class="${/ddr5/i.test(tag.tag) ? 'd5' : 'd4'}">${esc(tag.tag)}</small>` : '';
      const open = PP.dd === kind;
      const opts = [`<button class="dd-o${!sel ? ' sel' : ''}" data-ddo="${kind}:" role="option" aria-selected="${!sel}"><b>${size(null)}</b><span class="inc">included</span></button>`]
        .concat(list.map((a) => `<button class="dd-o${sel === a ? ' sel' : ''}" data-ddo="${kind}:${esc(a.id)}" role="option" aria-selected="${sel === a}"><b>${size(a)}${hint(a)}</b><span>+${cur()} ${fmt(a.price)}</span></button>`)).join('');
      return `<div class="dd"><button class="dd-b${sel ? ' on' : ''}" data-dd="${kind}" aria-haspopup="listbox" aria-expanded="${open}"><span><span class="k">${kind === 'ram' ? 'RAM' : 'SSD'}${tg}</span><span class="v">${size(sel)}</span></span><span class="p">${sel ? `+${cur()} ${fmt(sel.price)}` : 'included'}</span><span class="cv">▾</span></button>${open ? `<div class="dd-l" role="listbox">${opts}</div>` : ''}</div>`;
    };
    const items = ['ram', 'ssd'].map(box).filter(Boolean);
    if (!items.length) return '';
    const kinds = ['ram', 'ssd'].filter((k) => all.some((a) => a.kind === k)).map((k) => k.toUpperCase());
    return `<div class="ddr">${items.join('')}</div><div class="ddn">Optional · extra ${kinds.join(' / ')} price is added per laptop</div>`;
  }

  function product(slug) {
    const p = S.products.find((x) => x.slug === slug);
    if (!p) return `<div class="wrap"><div class="empty" style="margin-top:30px">This model is not in stock any more. <a href="/stock" data-link style="color:var(--accent);font-weight:700">See ready stock</a> or send a <a href="/sourcing" data-link style="color:var(--accent);font-weight:700">Sourcing Request</a>.</div></div>`;
    if (isPart(p)) return partPage(p);
    const gs = enabledGrades(p);
    const media = [...(p.videos || []).map((u) => ({ kind: 'video', u })), ...(p.images || []).map((u) => ({ kind: 'image', u }))];
    PP = { p, grade: gs[0] ? gs[0].key : null, qty: 0, media, mi: 0, add: {}, dd: '' };
    PP.qty = PP.grade ? p.grades[PP.grade].moq || 1 : 1;
    document.title = `${title(p)} — ${S.settings.companyName || 'CTG Click Shop UAE'}`;
    const quick = [...cpuParts(p.processor), p.ram, ssdText(p.ssd)].filter(Boolean);
    const cp = cpuParts(p.processor);
    const specs = [['Processor', cp[0]], [/Series/i.test(cp[1] || '') ? 'Series' : 'Generation', cp[1]], ['Display', p.screen], ['Memory', p.ram], ['Storage', ssdText(p.ssd)], ['Keyboard', p.keyboard], ['Series', p.series]].filter((x) => x[1]);
    const yt = (p.videos || []).map(ytId).find(Boolean);
    return `
    <div class="wrap pd">
      <div class="crumbs"><a href="/" data-link>Home</a> / <a href="/stock" data-link>Ready Stock</a>${p.series ? ` / <a href="/stock?series=${encodeURIComponent(p.series)}" data-link>${esc(p.series)}</a>` : ''}</div>
      <div class="pd-top">
        <div class="pd-left">
          <h1 class="pd-title">${esc(title(p))}</h1>
          ${specIcons(p)}
          <div class="gal ${media.length > 1 ? 'has-rail' : ''}" id="gal">
            <div class="gal-stage"><div id="mediaMain"></div>
              ${media.length > 1 ? '<button class="gal-nav prev" data-step="-1" aria-label="Previous">‹</button><button class="gal-nav next" data-step="1" aria-label="Next">›</button><span class="gal-count" id="galCount"></span>' : ''}
              <span class="gal-kind" id="galKind"></span>
            </div>
            <div class="gal-rail" id="mediaThumbs"></div>
          </div>
          ${media.length ? `<div class="gal-tabs">${(p.videos || []).length ? `<button data-mi="0"><span class="gt-ic">▶</span>${(p.videos || []).length > 1 ? `${p.videos.length} videos` : 'Lot video'}</button>` : ''}${(p.images || []).length ? `<button data-mi="${(p.videos || []).length}"><span class="gt-ic">▦</span>${p.images.length} photo${p.images.length > 1 ? 's' : ''}</button>` : ''}</div>` : ''}
        </div>
        <div class="pd-right">
          <div class="pd-badges"><span class="pd-avail"><i></i>UAE Ready Stock</span>${filmed(p) ? `<span class="pd-filmed">▶ Lot filmed ${esc(filmed(p))}</span>` : ''}</div>
          ${gs.length ? `
          <h2 class="pd-h2">Choose Condition</h2>
          <div class="gseg${gs.length === 1 ? ' one' : ''}" id="gcards" role="radiogroup" aria-label="Condition" style="--n:${gs.length}"></div>
          <div id="addRow"></div>
          <h2 class="pd-h2">Condition Details</h2>
          <div id="condBox"></div>
          <div id="buyBox"></div>` : `
          <h2 class="pd-h2">Condition &amp; price on request</h2>
          <p class="muted">Grades for this model are being updated. Ask us on WhatsApp for the current lot.</p>
          <a class="btn accent block" target="_blank" rel="noopener" href="${esc(waLink(`Hello, I'm interested in ${title(p)}. Please share available grades, price and quantity.`) || '#')}">Ask on WhatsApp</a>`}
        </div>
      </div>
      <h2 class="pd-h">Specifications</h2>
      ${specSheet(p)}
      ${p.notes ? `<h2 class="pd-h">Notes</h2><div class="panel" style="white-space:pre-line;color:var(--ink-2)">${esc(p.notes)}</div>` : ''}
      ${hbwBlock()}
    </div>
    <div class="pd-sticky" id="pdSticky"></div>`;
  }

  // ---------- RAM / SSD product page ----------
  function partPage(p) {
    const vids = p.videos || []; const imgs = p.images || [];
    const media = [...vids.map((u) => ({ kind: 'video', u })), ...imgs.map((u) => ({ kind: 'image', u }))];
    const m = partMix(p); const rows = partRows(p);
    PP = { p, grade: null, qty: 0, media, mi: 0, add: {}, dd: '', pt: { mode: m ? 'mix' : 'pick', mq: m ? m.moq || 1 : 1, rows: rows.map((r, i) => ({ on: i === 0, q: r.moq || 1 })) } };
    document.title = `${title(p)} — ${S.settings.companyName || 'CTG Click Shop UAE'}`;
    return `
    <div class="wrap pd pt">
      <div class="crumbs"><a href="/" data-link>Home</a> / <a href="/stock" data-link>Ready Stock</a> / <a href="/stock?series=${encodeURIComponent(PARTS)}" data-link>${esc(PARTS)}</a></div>
      <div class="pd-top">
        <div class="pd-left">
          <h1 class="pd-title">${esc(title(p))}</h1>
          <div class="pt-sub">${p.part.condition ? `<span class="pt-ou">✓ ${esc(p.part.condition)}</span>` : ''}<span>${esc(partBrand(p))} · Wholesale lot</span></div>
          <div class="gal ${media.length > 1 ? 'has-rail' : ''}" id="gal">
            <div class="gal-stage"><div id="mediaMain"></div>
              ${media.length > 1 ? '<button class="gal-nav prev" data-step="-1" aria-label="Previous">‹</button><button class="gal-nav next" data-step="1" aria-label="Next">›</button><span class="gal-count" id="galCount"></span>' : ''}
              ${media.length ? '<span class="gal-kind" id="galKind"></span>' : ''}
            </div>
            <div class="gal-rail" id="mediaThumbs"></div>
          </div>
          ${p.brand ? '' : '<div class="pt-note"><b>Mixed brands</b>Brands vary by lot and cannot be selected.</div>'}
        </div>
        <div class="pd-right">
          <div class="pd-badges"><span class="pd-avail"><i></i>UAE Ready Stock</span>${filmed(p) ? `<span class="pd-filmed">▶ Lot filmed ${esc(filmed(p))}</span>` : ''}</div>
          <div id="partBox"></div>
        </div>
      </div>
      <h2 class="pd-h">Specifications</h2>
      ${specSheet(p)}
      ${p.notes ? `<h2 class="pd-h">Notes</h2><div class="panel" style="white-space:pre-line;color:var(--ink-2)">${esc(p.notes)}</div>` : ''}
    </div>
    <div class="pd-sticky" id="pdSticky"></div>`;
  }
  // what the buyer has chosen: [{ t: '2666 MHz', q, price }]
  function partPicked(p) {
    const st = PP.pt; const m = partMix(p);
    if (st.mode === 'mix' && m) return [{ t: `${partMixText(p, m)} mixed`, q: st.mq, price: m.price }];
    return partRows(p).map((r, i) => ({ t: `${p.kind === 'ssd' ? 'Health ' : ''}${r.v}${partUnit(p)}`, q: st.rows[i].q, price: r.price, on: st.rows[i].on })).filter((x) => x.on);
  }
  // WhatsApp text; picked = null (from a card) leaves the quantity for the buyer to fill in
  function partMsg(p, picked) {
    const head = [`Hello ${S.settings.companyName || 'CTG Click Shop UAE'},`, "I'd like a quotation for:", '', `*${title(p)}*`, `${[p.part.condition, partBrand(p)].filter(Boolean).join(', ')}`];
    const one = picked && picked.length === 1 && PP.pt.mode === 'mix' ? picked[0] : null;
    let body;
    if (!picked) body = [partChips(p)[1] || null, partMin(p) ? `Price: from ${cur()} ${fmt(partMin(p))} / pc` : 'Price: please share', 'Quantity: ___ pcs'];
    else {
      const q = picked.reduce((a, x) => a + x.q, 0); const all = picked.every((x) => x.price > 0); const sum = picked.reduce((a, x) => a + x.q * x.price, 0);
      const at = (x) => (x.price ? ` @ ${cur()} ${fmt(x.price)}` : '');
      body = one ? [`${p.kind === 'ram' ? 'Speed' : 'Health'}: ${one.t}`, `Quantity: *${fmt(one.q)} pcs*${at(one)}`] : picked.map((x) => `• ${x.t} × ${fmt(x.q)} pcs${at(x)}`);
      body.push(all ? `Total: *${one ? '' : `${fmt(q)} pcs · `}${cur()} ${fmt(sum)}*` : `${one ? '' : `Total: ${fmt(q)} pcs. `}Please share the price`);
    }
    return [...head, ...body.filter((x) => x !== null), '', pageURL(p.slug)].join('\n');
  }
  const partClamp = (o, q) => { const lo = o.moq || 1; return Math.max(lo, o.stock ? Math.min(q, o.stock) : q); };
  const partStep = (o) => ((o.moq || 1) >= 50 ? 10 : (o.moq || 1) >= 10 ? 5 : 1);
  function partBuy() {
    const p = PP.p; const st = PP.pt; const box = document.getElementById('partBox'); if (!box) return;
    const m = partMix(p); const rows = partRows(p); const ram = p.kind === 'ram';
    const WA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>';
    if (!m && !rows.length) {
      const h = waLink(partMsg(p, null));
      box.innerHTML = `<h2 class="pd-h2">Price on request</h2><p class="muted">Ask us on WhatsApp for the current lot.</p>${h ? `<a class="btn pt-wa" target="_blank" rel="noopener" href="${esc(h)}">${WA}Ask on WhatsApp</a>` : ''}`; return;
    }
    if (m) st.mq = partClamp(m, st.mq);
    rows.forEach((r, i) => { st.rows[i].q = partClamp(r, st.rows[i].q); });
    const stepper = (id, q, name) => `<div class="stepper pt-st"><button data-pq="${id}:-1" aria-label="Less ${name}">−</button><input data-pin="${id}" inputmode="numeric" value="${q}" aria-label="Quantity ${name}"><button data-pq="${id}:1" aria-label="More ${name}">+</button></div>`;
    const info = (o) => `${o.stock ? `${fmt(o.stock)} pcs in stock` : 'Stock on request'} · ${o.moq ? `MOQ ${fmt(o.moq)}` : 'MOQ on request'}`;
    const what = ram ? 'speed' : 'minimum health';
    let mid;
    if (st.mode === 'mix' && m) {
      mid = `<h2 class="pd-h2">${ram ? 'Memory speed' : 'Minimum health'}</h2>
        <div class="pt-two">${m.opts.map((v) => `<span>${esc(v)}${partUnit(p)}</span>`).join('<i>+</i>')}</div>
        ${m.opts.length > 1 ? `<p class="pt-hint">Supplied together as one mixed lot. Same price for ${m.opts.length === 2 ? 'both' : 'all'}${ram ? ' speeds' : ''}.</p>` : ''}
        <div class="pt-one"><div><small>Wholesale price</small><b>${m.price ? `${cur()} ${fmt(m.price)}<em>/ pc</em>` : 'Ask price'}</b></div><div class="r"><small>${m.stock ? `${fmt(m.stock)} pcs in stock` : 'Stock on request'}</small><small>${m.moq ? `MOQ ${fmt(m.moq)} pcs` : 'MOQ on request'}</small></div></div>
        <div class="pt-q"><b>Quantity</b>${stepper('m', st.mq, '')}</div>`;
    } else {
      const col = (v) => (v >= 90 ? '#08783c' : v >= 80 ? '#1d4ed8' : '#c2410c');
      mid = `<h2 class="pd-h2">Choose ${what}</h2><p class="pt-hint">${rows.length > 1 ? 'Select one or more. Set the quantity for each.' : 'Set the quantity.'}</p>
        ${rows.map((r, i) => { const o = st.rows[i]; const t = `${r.v}${partUnit(p)}`; return `<div class="pt-ln ${o.on ? 'on' : ''}"><button class="pt-ck" data-ptick="${i}" role="checkbox" aria-checked="${o.on}" aria-label="${esc(t)}"><i>${o.on ? '✓' : ''}</i><span><b>${esc(t)}${ram ? '' : `<em class="pt-hb" style="--w:${Number(r.v) || 0}%;--c:${col(Number(r.v))}"></em>`}</b><small>${info(r)}</small></span></button><span class="pt-pr">${r.price ? `${cur()} ${fmt(r.price)}` : 'Ask'}</span>${stepper(i, o.q, t)}</div>`; }).join('')}`;
    }
    const pk = partPicked(p); const q = pk.reduce((a, x) => a + x.q, 0); const sum = pk.reduce((a, x) => a + x.q * x.price, 0);
    const priced = pk.length > 0 && pk.every((x) => x.price > 0);
    const href = pk.length ? waLink(partMsg(p, pk)) : '';
    const sub = !pk.length ? `Select at least one ${ram ? 'speed' : 'health level'}` : st.mode === 'mix' ? `${fmt(q)} pcs${priced ? ` × ${cur()} ${fmt(m.price)}` : ''}` : `${fmt(q)} pcs · ${pk.length} ${ram ? 'speed' : 'health level'}${pk.length > 1 ? 's' : ''}`;
    box.innerHTML = `${mid}
      <div class="pt-tot"><div>Lot total<small>${sub}</small></div><b>${priced ? `${cur()} ${fmt(sum)}` : pk.length ? 'On quotation' : '—'}</b></div>
      ${href ? `<a class="btn pt-wa" target="_blank" rel="noopener" href="${esc(href)}">${WA}Send enquiry on WhatsApp</a>` : `<button class="btn pt-wa" disabled>${pk.length ? 'WhatsApp number not set yet' : 'Send enquiry on WhatsApp'}</button>`}
      <div class="note" style="margin-top:8px">Your selection and quantity are filled in for you. Final price is confirmed by quotation.</div>`;
    const bar = document.getElementById('pdSticky');
    if (bar) bar.innerHTML = href ? `<div class="ps-info"><b>${priced ? `${cur()} ${fmt(sum)}` : 'Price on WhatsApp'}</b><span class="ps-q">${fmt(q)} pcs</span></div><a class="btn ps-wa" target="_blank" rel="noopener" href="${esc(href)}">${WA}Enquire</a>` : '';
  }
  const partOf = (id) => (id === 'm' ? partMix(PP.p) : partRows(PP.p)[Number(id)]);
  function partSetQty(id, q) { const v = partClamp(partOf(id), q); if (id === 'm') PP.pt.mq = v; else { PP.pt.rows[Number(id)].q = v; PP.pt.rows[Number(id)].on = true; } partBuy(); }
  function partClick(e) {
    const tk = e.target.closest('[data-ptick]'); if (tk) { const r = PP.pt.rows[Number(tk.dataset.ptick)]; r.on = !r.on; partBuy(); return true; }
    const st = e.target.closest('[data-pq]');
    if (st) { const [id, d] = st.dataset.pq.split(':'); const now = id === 'm' ? PP.pt.mq : PP.pt.rows[Number(id)].q; partSetQty(id, id !== 'm' && !PP.pt.rows[Number(id)].on ? now : now + Number(d) * partStep(partOf(id))); return true; }
    return false;
  }

  // one line under the title: small icon + value (CPU · generation, RAM, SSD)
  function specIcons(p) {
    const ic = { cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5" rx=".6"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>',
      ram: '<path d="M3 7.5h18v8H3z"/><path d="M6.5 10h2v3h-2zM11 10h2v3h-2zM15.5 10h2v3h-2z"/><path d="M6 15.5v2M10 15.5v2M14 15.5v2M18 15.5v2"/>',
      ssd: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h6M7 13.5h4"/><circle cx="17" cy="12" r="1.5"/>' };
    const svg = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic[k]}</svg>`;
    const cp = cpuParts(p.processor); const ssd = ssdText(p.ssd);
    const items = [cp[0] ? ['cpu', cp.filter(Boolean).join(' · ')] : null, p.ram ? ['ram', `${p.ram} RAM`] : null, ssd ? ['ssd', `${ssd} SSD`] : null].filter(Boolean);
    return items.length ? `<div class="pd-spec2">${items.map(([k, v]) => `<span>${svg(k)}${esc(v)}</span>`).join('')}</div>` : '';
  }

  // grouped spec sheet + reseller tools (copy / share)
  function specSheet(p) {
    const cp = cpuParts(p.processor); const ssd = ssdText(p.ssd); const d = p.part || {};
    const groups = (isPart(p) ? [
      ['Product', [['Type', p.kind === 'ram' ? `${d.type} laptop RAM` : `${d.type} SSD`], ['Size', `${d.size} per piece`], ['Brand', partBrand(p)]]],
      ['Condition', [['Condition', d.condition], [p.kind === 'ram' ? 'Memory speed' : 'Minimum health', [...new Set([...((partMix(p) || {}).opts || []), ...partRows(p).map((r) => r.v)])].map((v) => v + partUnit(p)).join(' · ')], ['Stock', partStock(p) ? `${fmt(partStock(p))} pcs` : '']]],
    ] : [
      ['Performance', [['Processor', cp.filter(Boolean).join(' · ')], ['Memory', p.ram ? `${p.ram} RAM` : ''], ['Storage', ssd ? `${ssd} SSD` : '']]],
      ['Display & build', [['Display', p.screen], ['Keyboard', p.keyboard], ['Brand', p.brand], ['Series', p.series]]],
    ]).map(([t, rows]) => [t, rows.filter((r) => r[1])]).filter((g) => g[1].length);
    return `<div class="ss">
      <div class="ss-grid">${groups.map(([t, rows]) => `<div class="ss-g"><div class="ss-t">${t}</div>${rows.map(([k, v]) => `<div class="ss-r"><span>${k}</span><b>${esc(v)}</b></div>`).join('')}</div>`).join('')}</div>
      <div class="ss-act"><button class="ss-btn" data-copyspec><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg><span>Copy specs</span></button>
      <button class="ss-btn" data-sharespec><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4M8.2 13.2l7.6 4"/></svg><span>Share lot</span></button>
      <span class="ss-note">For resellers: send this lot to your buyers with one tap.</span></div>
    </div>`;
  }
  function specText(p) {
    if (isPart(p)) return [title(p), `• Condition: ${p.part.condition}`, `• ${partChips(p).join(' | ')}`, partMin(p) ? `• From ${cur()} ${fmt(partMin(p))} / pc` : '', partMoq(p) ? `• MOQ: ${fmt(partMoq(p))} pcs` : '', '• UAE Ready Stock', pageURL(p.slug)].filter(Boolean).join('\n');
    const cp = cpuParts(p.processor); const ssd = ssdText(p.ssd);
    const gs = enabledGrades(p);
    return [
      `${title(p)}`,
      cp[0] ? `• Processor: ${cp.filter(Boolean).join(' · ')}` : '', p.ram ? `• RAM: ${p.ram}` : '', ssd ? `• Storage: ${ssd} SSD` : '',
      p.screen ? `• Display: ${p.screen}` : '', p.keyboard ? `• Keyboard: ${p.keyboard}` : '',
      gs.length ? `• Grades: ${gs.map((x) => `${x.label}${p.grades[x.key].price ? ` ${cur()} ${fmt(p.grades[x.key].price)}` : ''}`).join(' | ')}` : '',
      `• UAE Ready Stock`,
      pageURL(p.slug),
    ].filter(Boolean).join('\n');
  }

  // small line icons for the price box
  const PBSVG = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const PBI = {
    ok: PBSVG('<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>'),
    moq: PBSVG('<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>'),
    stock: PBSVG('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    lot: PBSVG('<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>'),
  };
  function hbwBlock() {
    return `<section class="hbw">
        <div class="hbw-head"><div><span class="hbw-kick">Simple, transparent process</span><h2>How Buying Works</h2></div><p class="hbw-sub">From choosing a lot to handover in Dubai, in 5 steps.</p></div>
        <ol class="hbw-steps">
          ${[
            ['lot', 'Choose Your Lot', 'Model · Grade · Qty', 'Browse Ready Stock and select your laptop model, preferred condition grade, and quantity.'],
            ['video', 'Watch the Lot Video', 'See the real lot', 'Watch the video on the product page to see the actual lot before placing your order.'],
            ['chat', 'Confirm Your Order', 'On WhatsApp', 'Contact us on WhatsApp to confirm your chosen model, grade, quantity, and price.'],
            ['qc', 'Review and Approve Unit QC', 'QC video per laptop', 'Once your order is confirmed, we send you a separate quality-check video for each laptop. Review the videos and let us know when you approve the lot for handover.'],
            ['truck', 'Handover to Your Dubai Cargo Office', 'Your nominated office', 'After you approve the QC videos, we hand over your lot to your nominated cargo office in Dubai.'],
          ].map(([ic, t, k, d], i) => `<li><div class="hbw-card"><div class="hbw-top"><span class="hbw-ic">${hIcon(ic)}</span><span class="hbw-n">0${i + 1}</span></div><b>${t}</b><span class="hbw-key">${k}</span><p>${d}</p></div></li>`).join('')}
        </ol>
      </section>`;
  }

  function hIcon(k) {
    const d = { lot: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><path d="M14.5 17l2 2 3.5-4"/>',
      video: '<rect x="2.5" y="5.5" width="14" height="13" rx="2.5"/><path d="M16.5 10l5-3v10l-5-3z"/><path d="M8 9.5v5l4-2.5z"/>',
      chat: '<path d="M4 19.5l1.3-3.6A8 8 0 1 1 8.4 19z"/><path d="M9 12l2 2 4-4"/>',
      qc: '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
      truck: '<path d="M2.5 6.5h11v10h-11zM13.5 9.5h4.2l3.3 3.6v3.4h-7.5z"/><circle cx="6.5" cy="17.5" r="1.9"/><circle cx="17" cy="17.5" r="1.9"/>' }[k];
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  }

  function tIcon(k) {
    const d = { video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>', grade: '<path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/>',
      check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16.5 9.5"/>', truck: '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/>' }[k];
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  }

  function ppMedia() {
    const box = document.getElementById('mediaMain');
    const th = document.getElementById('mediaThumbs');
    if (!box) return;
    const m = PP.media;
    if (!m.length && isPart(PP.p)) { box.className = 'media-main pt-art'; box.innerHTML = partArt(PP.p); th.innerHTML = ''; return; }
    if (!m.length) {
      box.className = 'media-main none';
      box.innerHTML = `<div><div class="mn-brand">${esc(PP.p.brand || '')}</div><div class="mn-model">${esc(PP.p.model || title(PP.p))}</div><div class="mn-note">Lot photos &amp; video on request</div></div>`;
      th.innerHTML = ''; return;
    }
    const c = m[PP.mi];
    // keep the current shape until the new picture has loaded, so the page does not jump twice
    const shp = PP.shape && PP.shape[PP.mi]; box.className = `media-main ${shp !== undefined ? shp : ['tall', 'wide'].find((k) => box.classList.contains(k)) || ''}`.trim();
    const yt = c.kind === 'video' && ytId(c.u);
    // YouTube: our own poster + play button first (no YouTube title / "Watch on YouTube" bar); the player loads and starts on click
    box.innerHTML = yt ? `<button class="yt-poster" data-ytplay="${yt}" aria-label="Play lot video"><span class="yt-bg"></span>${ytPic(yt, 'main')}<span class="yt-play"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></span><span class="yt-cap">Watch lot video</span></button>`
      : c.kind === 'video' ? `<video src="${esc(c.u)}" controls playsinline preload="metadata"></video>` : `<img src="${esc(imgSrc(c.u, mainW()))}" alt="${esc(title(PP.p))}" fetchpriority="high" decoding="async">`;
    if (c.kind === 'image') box.innerHTML = `<button class="zoom" data-zoom aria-label="View full size"><span class="zbg" style="background-image:url('${esc(imgSrc(c.u, 200))}')"></span>${box.innerHTML}<span class="zoom-ic">⤢</span></button>`;
    const k = document.getElementById('galKind'); if (k) k.textContent = c.kind === 'video' ? '▶ Lot video' : 'Photo';
    const n = document.getElementById('galCount'); if (n) n.textContent = `${PP.mi + 1} / ${m.length}`;
    th.innerHTML = m.length > 1 ? m.map((x, i) => `<button class="${i === PP.mi ? 'on' : ''} ${x.kind}" data-mi="${i}" aria-label="${x.kind === 'video' ? 'Video' : 'Photo'} ${i + 1}">${x.kind === 'video' ? (ytId(x.u) ? ytPic(ytId(x.u), 'thumb') : `<video src="${esc(x.u)}#t=0.5" muted preload="metadata"></video>`) + '<span class="play">▶</span><span class="tag">VIDEO</span>' : `<img src="${esc(imgSrc(x.u, 200))}" alt="" decoding="async">`}</button>`).join('') : '';
    const on = th.querySelector('.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    // warm the next and previous photos so swiping feels instant
    [1, -1, 2].forEach((d) => { const x = m[(PP.mi + d + m.length) % m.length]; if (x && x.kind === 'image') { const im = new Image(); im.decoding = 'async'; im.src = imgSrc(x.u, mainW()); } });
  }
  function mainW() { const b = document.getElementById('mediaMain'); const w = (b && b.clientWidth) || window.innerWidth; return Math.min(1600, Math.max(400, Math.ceil(w * (window.devicePixelRatio || 1) / 200) * 200)); }

  const tone = (t) => /original/i.test(t) ? 'ok' : /refinish|premium/i.test(t) ? 'ref' : /repaint|replace|chinese/i.test(t) ? 'chg' : 'na';
  const partPic = { top: '<rect x="4" y="4" width="16" height="11" rx="1.6"/><path d="M2.5 18.5h19"/>', cpanel: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M6.5 9.5h1M9.5 9.5h1M12.5 9.5h1M15.5 9.5h1M6.5 12h1M9.5 12h1M12.5 12h1M15.5 12h1M8 15h8"/>',
    back: '<path d="M3 16.5h18l-1.5 2.5h-15z"/><path d="M5 16.5V8.5a1.5 1.5 0 0 1 1.5-1.5h11A1.5 1.5 0 0 1 19 8.5v8"/><circle cx="8" cy="12" r=".6"/><circle cx="16" cy="12" r=".6"/>',
    ramssd: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5" rx=".6"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>' };
  const picOf = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${partPic[k] || partPic.top}</svg>`;
  const keyOf = (k) => /top/i.test(k) ? 'top' : /c.?panel|palm/i.test(k) ? 'cpanel' : /back|bottom/i.test(k) ? 'back' : 'ramssd';

  function ppGrade() {
    const p = PP.p; const gk = PP.grade; if (!gk) return;
    const g = p.grades[gk]; const gi = gInfo(gk);
    const gs = enabledGrades(p);
    document.getElementById('gcards').innerHTML = gs.map((x) => {
      const d = p.grades[x.key];
      return `<button class="gsb ${x.key} ${x.key === gk ? 'on' : ''}" data-grade="${x.key}" role="radio" aria-checked="${x.key === gk}">
        <span class="gsb-ck" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        <span class="gl">${x.label}</span>
        <span class="gm">${d.price ? `<small>${cur()}</small>${fmt(d.price)}` : '<small>Ask price</small>'}</span>
        ${d.stock ? `<span class="gq">${fmt(d.stock)} pcs</span>` : ''}
      </button>`;
    }).join('');
    // All grades side by side; the chosen grade's column is highlighted, so buyers see where the price difference comes from
    const table = `<div class="cmp" style="--cols:${gs.length}">
      <div class="cmp-h"><span></span>${gs.map((x) => `<button class="cmp-g ${x.key} ${x.key === gk ? 'on' : ''}" data-grade="${x.key}">${x.label}</button>`).join('')}</div>
      ${COND.map(([k, l]) => `<div class="cmp-r"><b>${l}</b>${gs.map((x) => { const t = p.grades[x.key][k] || ''; return `<span class="${x.key === gk ? 'on' : ''}"><i class="cdot ${tone(t)}"></i>${esc(condCase(t)) || '<em>Ask</em>'}</span>`; }).join('')}</div>`).join('')}
      <div class="cmp-key"><span><i class="cdot ok"></i>Original</span><span><i class="cdot ref"></i>Refinished</span><span><i class="cdot chg"></i>Repainted / replaced</span></div>
    </div>`;
    const list = `<div class="cl">${COND.map(([k, l]) => { const t = g[k] || ''; return `<div class="cl-r"><span class="cl-ic">${picOf(keyOf(k))}</span><span class="cl-tx"><span class="cl-n">${l}</span><span class="cl-p ${tone(t)}"><i class="cdot ${tone(t)}"></i>${esc(condCase(t)) || 'Ask for details'}</span></span></div>`; }).join('')}</div>`;
    // phone layout for the comparison: one small card per part, grades stacked inside (no squeezed columns)
    const tableM = `<div class="cmpm">${COND.map(([k, l]) => `<div class="cmpm-c"><div class="cmpm-h"><span class="cl-ic">${picOf(keyOf(k))}</span>${l}</div>${gs.map((x) => { const t = p.grades[x.key][k] || ''; return `<button class="cmpm-r ${x.key} ${x.key === gk ? 'on' : ''}" data-grade="${x.key}"><span class="cmpm-g">${x.letter}</span><span class="cmpm-t"><i class="cdot ${tone(t)}"></i>${esc(condCase(t)) || 'Ask'}</span></button>`; }).join('')}</div>`).join('')}</div>`;
    document.getElementById('condBox').innerHTML = `${PP.cmp ? table + tableM : list}
      <button class="cmp-toggle" data-cmp>${PP.cmp ? `‹ Show ${gi.label} only` : `Compare all conditions ›`}</button>`;
    ppBuy();
  }

  function ppBuy() {
    const p = PP.p; const g = p.grades[PP.grade]; const gi = gInfo(PP.grade);
    const moq = g.moq || 1; const max = g.stock || 0;
    PP.qty = Math.max(moq, max ? Math.min(PP.qty, max) : PP.qty);
    const adds = g.price ? ppAdds() : []; const addT = adds.reduce((a, x) => a + x.q * x.price, 0);
    const unit = g.price ? g.price + addT : 0;
    const total = unit * PP.qty;
    const msg = enqText(p, gi.label, g.price, PP.qty, adds);
    const href = waLink(msg);
    document.getElementById('buyBox').innerHTML = `${g.price ? `
      <div class="pbox2 ${PP.grade}">
        <div class="pb-top"><div class="pb-price"><span class="pb-cur">${cur()}</span>${fmt(unit)}<small>/ unit</small>${addT ? '<span class="pb-inc">incl. add-ons</span>' : ''}</div><span class="pb-tag">${PBI.ok}Wholesale price</span></div>
        <div class="pb-chips"><span>${PBI.moq}Min. order <b>${fmt(moq)} pcs</b></span><span>${PBI.stock}${max ? `<b>${fmt(max)} pcs</b> in stock` : 'Stock on request'}</span><span>${PBI.lot}Lot basis</span></div>
        ${addT ? `<div class="abk"><div><span>Laptop · ${gi.label}</span><b>${cur()} ${fmt(g.price)}</b></div>${adds.map((x) => `<div class="ad"><span>+ ${esc(addLabel(p, x))}</span><b>+${fmt(x.q * x.price)}</b></div>`).join('')}</div>` : ''}
        <div class="pb-tot"><span class="pb-tot-l"><em>Lot total</em><span id="lotCalc">${fmt(PP.qty)} pcs × ${cur()} ${fmt(unit)}</span></span><b id="lotTot">${cur()} ${fmt(total)}</b></div>
      </div>` : `
      <div class="pbox2 ask ${PP.grade}">
        <div class="pb-ask"><div class="pb-ask-t">Today's price on WhatsApp</div><div class="pb-ask-s">Send the model, grade and quantity. We reply with the current lot price.</div></div>
        <div class="pb-chips"><span>${PBI.moq}Min. order <b>${fmt(moq)} pcs</b></span><span>${PBI.stock}${max ? `<b>${fmt(max)} pcs</b> in stock` : 'Stock on request'}</span><span>${PBI.lot}Lot basis</span></div>
      </div>`}
      <div class="buyrow">
        <div class="stepper"><button data-q="-1" aria-label="Less">−</button><input id="qtyIn" inputmode="numeric" value="${PP.qty}" aria-label="Quantity"><button data-q="1" aria-label="More">+</button></div>
        ${href ? `<a class="btn buybtn wabtn" target="_blank" rel="noopener" href="${esc(href)}" aria-label="${g.price ? 'Send wholesale enquiry on WhatsApp' : 'Get today\'s price on WhatsApp'}"><span class="wa-badge"><svg class="wa-ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg></span><span class="wa-txt"><b>${g.price ? 'Send enquiry on WhatsApp' : 'Get today\'s price on WhatsApp'}</b><small>Opens WhatsApp chat · message pre-filled</small></span><span class="wa-go" aria-hidden="true">›</span></a>` : '<button class="btn buybtn" disabled>WhatsApp number not set yet</button>'}
      </div>
      <div class="note" style="margin-top:8px">Model, grade, condition and quantity are filled in for you. Final price is confirmed by quotation.</div>
`;
    const ar = document.getElementById('addRow'); if (ar) ar.innerHTML = g.price ? addRow() : '';
    const st = document.getElementById('pdSticky');
    if (st) st.innerHTML = `<div class="ps-info"><span class="ps-g ${PP.grade}">${gi.label}</span><b>${g.price ? `${cur()} ${fmt(unit)}<small> / unit</small>` : 'Price on WhatsApp'}</b><span class="ps-q">${fmt(PP.qty)} pcs</span></div>${href ? `<a class="btn ps-wa" target="_blank" rel="noopener" href="${esc(href)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>${g.price ? 'Enquire' : 'Get price'}</a>` : ''}`;
  }

  // ---------- image lightbox (photos only) ----------
  function lbImages() { return PP.media.map((x, i) => ({ ...x, i })).filter((x) => x.kind === 'image'); }
  function openLightbox() {
    closeLightbox();
    const d = document.createElement('div'); d.className = 'lb'; d.id = 'lb';
    document.body.appendChild(d); document.body.style.overflow = 'hidden'; drawLightbox();
  }
  function drawLightbox() {
    const d = document.getElementById('lb'); if (!d) return;
    const imgs = lbImages(); const pos = imgs.findIndex((x) => x.i === PP.mi);
    d.innerHTML = `<button class="lb-x" data-lbclose aria-label="Close">✕</button>${imgs.length > 1 ? '<button class="lb-nav prev" data-lbstep="-1" aria-label="Previous">‹</button><button class="lb-nav next" data-lbstep="1" aria-label="Next">›</button>' : ''}
      <img src="${esc(imgSrc(PP.media[PP.mi].u, 2400))}" alt="${esc(title(PP.p))}"><div class="lb-c">${pos + 1} / ${imgs.length}</div>`;
  }
  function lbStep(s) {
    const imgs = lbImages(); const pos = imgs.findIndex((x) => x.i === PP.mi);
    PP.mi = imgs[(pos + s + imgs.length) % imgs.length].i; drawLightbox(); ppMedia();
  }
  function closeLightbox() { const d = document.getElementById('lb'); if (d) d.remove(); document.body.style.overflow = ''; }
  // swipe left / right: product photos and the full-size view
  let sw0 = null;
  document.addEventListener('touchstart', (e) => {
    const t = e.touches[0]; const z = e.touches.length === 1 && e.target.closest('.lb, #mediaMain');
    sw0 = z ? { x: t.clientX, y: t.clientY, lb: z.classList.contains('lb') } : null;
  }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (!sw0 || !PP) return; const t = e.changedTouches[0]; const dx = t.clientX - sw0.x; const dy = t.clientY - sw0.y; const lb = sw0.lb; sw0 = null;
    if (window.visualViewport && window.visualViewport.scale > 1.05) return; // zoomed in: the finger is moving the photo
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const s = dx < 0 ? 1 : -1; const L = PP.media.length;
    if (lb) { if (lbImages().length > 1) lbStep(s); } else if (L > 1) { PP.mi = (PP.mi + s + L) % L; ppMedia(); }
  }, { passive: true });
  document.addEventListener('keydown', (e) => {
    if (!document.getElementById('lb')) return;
    if (e.key === 'Escape') closeLightbox(); else if (e.key === 'ArrowRight') lbStep(1); else if (e.key === 'ArrowLeft') lbStep(-1);
  });

  function sourcing(params) {
    const model = params.get('model') || '';
    return `
    <div class="page-head"><div class="wrap"><h1>Sourcing Request</h1><p>Looking for a model or lot that is not in Ready Stock? Tell us the model, specs and quantity. We check our supply and come back with stock and a quotation.</p></div></div>
    <div class="wrap two">
      <div class="panel">
        <form class="form" id="srcForm">
          <div class="r2"><label class="f"><span>Your name <span class="req">*</span></span><input name="name" autocomplete="name" required maxlength="120"></label>
          <label class="f">Company<input name="company" autocomplete="organization" maxlength="120"></label></div>
          <div class="r2"><label class="f"><span>WhatsApp / phone <span class="req">*</span></span><input name="contact" type="tel" autocomplete="tel" required maxlength="120" placeholder="+971…"></label>
          <label class="f">Country<input name="country" autocomplete="country-name" maxlength="80" placeholder="UAE, Bangladesh, …"></label></div>
          <label class="f"><span>Model(s) needed <span class="req">*</span></span><input name="model" required maxlength="200" value="${esc(model)}" placeholder="e.g. Dell Latitude 5420 / 5430"></label>
          <label class="f">Specification<input name="specs" maxlength="1000" placeholder="e.g. i5 11th Gen, 16GB, 256GB SSD, touch"></label>
          <div class="r2"><label class="f">Grade<select name="grade"><option value="">Any</option>${GRADES.map((g) => `<option>${g.label}</option>`).join('')}<option>Mixed lot</option></select></label>
          <label class="f"><span>Quantity (pcs) <span class="req">*</span></span><input name="quantity" type="number" inputmode="numeric" min="1" required></label></div>
          <label class="f">Target price per unit (${cur()})<input name="targetPrice" maxlength="60" placeholder="Optional"></label>
          <label class="f">Notes<textarea name="notes" rows="3" maxlength="2000" placeholder="Keyboard layout, delivery time, cargo office…"></textarea></label>
          <div id="srcMsg"></div>
          <button class="btn accent block">Send sourcing request</button>
          <div class="note">We save your request and also open WhatsApp with the details, so you can send it to us directly.</div>
        </form>
      </div>
      <div class="steps">
        <div class="step"><h3>Send your requirement</h3><p>Model, specification, grade and quantity.</p></div>
        <div class="step"><h3>We check supply</h3><p>Our stock and partner stock in Sharjah.</p></div>
        <div class="step"><h3>Quotation &amp; photos</h3><p>Price per unit, real photos or video of the lot.</p></div>
        <div class="step"><h3>QC approval &amp; handover</h3><p>Approve the QC video of each laptop, and we hand over at your cargo office in Dubai.</p></div>
      </div>
    </div>`;
  }

  // Same wording as "Condition Details" on the product pages (grade-defaults.js), so the two never disagree
  function quality() {
    const gd = window.GRADE_DEFAULTS || {};
    const about = { topCover: 'The lid', cPanel: 'Palm rest and keyboard area', backCover: 'The bottom case', ramSsd: 'Memory and storage' };
    const sum = { excellent: 'Original body and parts', very_good: 'Original, with a refinished top cover', good: 'Repainted body, replacement RAM and SSD' };
    const cell = (g, k) => { const t = (gd[g.key] || {})[k] || ''; return `<i class="cdot ${tone(t)}"></i>${esc(condCase(t)) || 'Ask for details'}`; };
    return `
    <div class="page-head"><div class="wrap"><h1>Quality &amp; QC</h1><p>We grade every laptop on four parts, so you know exactly where the price difference comes from.</p></div></div>
    <div class="wrap qc">
      <h2>Condition Details</h2>
      <div class="qg" role="table" aria-label="Condition details by grade">
        <div class="qg-r qg-h" role="row"><span role="columnheader">Part</span>${GRADES.map((g) => `<div class="qg-g ${g.key}" role="columnheader"><b>${g.label}</b><small>${sum[g.key]}</small></div>`).join('')}</div>
        ${COND.map(([k, l]) => `<div class="qg-r" role="row"><div class="qg-p" role="rowheader"><span class="cl-ic">${picOf(keyOf(k))}</span><span><b>${l.replace('&', '&amp;')}</b><small>${about[k]}</small></span></div>${GRADES.map((g) => `<div class="qg-c ${g.key}" role="cell"><em>${g.label}</em><span>${cell(g, k)}</span></div>`).join('')}</div>`).join('')}
        <div class="cmp-key"><span><i class="cdot ok"></i>Original</span><span><i class="cdot ref"></i>Refinished</span><span><i class="cdot chg"></i>Repainted / replaced</span></div>
      </div>
      <p class="qc-n">Each product page shows the condition details for that lot.</p>
      <div class="panel qc-v">
        <div><h3>QC video of every laptop</h3>
        <p>Once your order is confirmed, we send you a separate quality-check video for each laptop. You review the videos and approve the lot, and only then do we hand it over to your nominated cargo office in Dubai.</p></div>
        <a class="btn wa js-wa" href="#" target="_blank" rel="noopener">Ask about QC videos</a>
      </div>
    </div>`;
  }

  function privacy() {
    let off = false; try { off = localStorage.getItem('ctg_no_count') === '1'; } catch (e) { /* storage blocked */ }
    const wa = '<a class="js-wa" href="#" target="_blank" rel="noopener">WhatsApp</a>';
    const row = (h, p) => `<section class="pv-r"><h2>${h}</h2><div>${p}</div></section>`;
    return `
    <div class="page-head"><div class="wrap"><h1>Privacy Policy</h1><p>What this website collects, why, and how to switch it off. Last updated 28 December 2026.</p></div></div>
    <div class="wrap pv">
      ${row('Who we are', '<p>CTG Click Shop UAE, Industrial Area 5, Sharjah, UAE. This policy covers uae.ctgclickshop.com.</p>')}
      ${row('What we collect', `<ul><li><b>Your visit:</b> pages opened, models searched, WhatsApp buttons pressed, device type, approximate country and city, and the site or link that brought you here.</li><li><b>Your enquiry:</b> what you write to us on WhatsApp, such as your name, number, model and quantity.</li></ul><p>There is no account, checkout or online payment on this site. The Sourcing Request form opens in WhatsApp. Nothing reaches us until you press send there.</p>`)}
      ${row('Why we use it', '<ul><li>To answer your enquiry and arrange your order.</li><li>To see which models buyers want and improve our stock.</li><li>To show our ads to people who visited this site before.</li></ul><p>We do not sell your information.</p>')}
      ${row('Google Analytics &amp; ads', '<p>We use Google Analytics, which sets cookies to count visits. Google may use these visits to show our ads to you on Google, YouTube and other sites. What you type in the Sourcing Request form is not sent to Google Analytics.</p><p>See <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener">how Google uses this data</a>, or change your choices in <a href="https://myadcenter.google.com/" target="_blank" rel="noopener">Google My Ad Center</a>.</p>')}
      ${row('Europe', '<p>If you visit from the EU, EEA, UK or Switzerland, Google Analytics and advertising cookies are off, and we do not use your visit for ads.</p>')}
      ${row('Saved in your browser', '<p>We keep a few small notes in your own browser: the lots you selected, and the link that brought you here (used for 30 days). A short “Ref” code in your WhatsApp message tells us that source. You can delete the code before sending.</p>')}
      ${row('Other services', '<p>WhatsApp, YouTube videos, Google Maps and Facebook links are run by those companies under their own privacy policies.</p>')}
      ${row('Your choice', `<p>Switch off visit counting on this browser at any time. The site works the same.</p><button type="button" class="btn ${off ? 'ghost' : 'accent'}" data-optout="${off ? 'on' : 'off'}">${off ? 'Counting is off. Turn it on' : 'Do not count my visits'}</button><p>To see, correct or delete the details you sent us, message us on ${wa}.</p>`)}
    </div>`;
  }
  function how() {
    return `
    <div class="page-head"><div class="wrap"><h1>How It Works</h1><p>No checkout and no online payment. You choose a lot, see the real stock on video, confirm on WhatsApp, approve a QC video of every laptop, and we hand over at your cargo office in Dubai.</p></div></div>
    <div class="wrap">${hbwBlock()}</div>
    <div class="wrap two">
      <div class="steps">
        <div class="step"><h3>Not in Ready Stock?</h3><p>Send a <a href="/sourcing" data-link style="color:var(--accent)">Sourcing Request</a> with model, specification, grade and quantity. We check supply and reply with a quotation and lot video.</p></div>
        <div class="step"><h3>Price &amp; payment terms</h3><p>Unit price, quantity and payment terms are confirmed with you on WhatsApp before the order.</p></div>
      </div>
      <div class="panel">
        <h3 style="margin-top:0">Who we work with</h3>
        <p class="muted">Laptop shops, resellers, wholesalers and importers. Business quantities only — see the minimum order on each lot.</p>
        <a class="btn accent block" href="/stock" data-link>See Ready Stock</a>
        <div style="height:8px"></div>
        <a class="btn wa block js-wa" href="#" target="_blank" rel="noopener">WhatsApp us</a>
      </div>
    </div>
`;
  }

  // ---------- about ----------
  function about() {
    const ic = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const way = [
      ['2011', 'Technology & Digital Business', 'Started our journey in technology, freelancing, and digital business, building a strong foundation in the digital economy.'],
      ['2016', 'Laptop Retail Business', 'Entered the laptop retail industry in Bangladesh, gaining practical experience in product quality, customer requirements, and market demand.'],
      ['2021', 'Wholesale Distribution in Bangladesh', 'Expanded into B2B wholesale laptop distribution, building business relationships with laptop retailers and resellers across Bangladesh.'],
      ['2024', 'UAE Sourcing Operations', 'Established sourcing operations in the UAE to connect directly with suppliers and warehouses, improve product selection, and strengthen quality control.'],
      ['2026', 'International B2B Platform', 'Launched CTG Click Shop UAE, a dedicated digital platform connecting international business buyers with the UAE wholesale laptop market through transparent pricing, real product videos, and individual quality control.'],
      ['Future', 'Global Sourcing Network', 'Our vision is to build a technology-driven global sourcing network connecting reliable suppliers with business buyers across international markets.']];
    const why = [
      ['<path d="M3 21V9l9-5 9 5v12"/><path d="M7 21v-8h10v8M7 17h10"/>', 'Multiple Suppliers', 'More models, grades and prices to compare, through one contact.'],
      ['<rect x="2.5" y="6" width="13" height="12" rx="2.5"/><path d="M15.500 10.500l6-3v9l-6-3z"/>', 'Real Product Videos', 'We visit the warehouses and film the actual laptops before you confirm.'],
      ['<path d="M12 3l7.500 3v5.500c0 4.600-3.200 8.300-7.500 9.500-4.300-1.200-7.500-4.900-7.500-9.500V6z"/><path d="M8.500 12l2.500 2.500 4.500-5"/>', 'Individual QC', 'Each laptop is checked and filmed for your review before handover.'],
      ['<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.500" cy="8.500" r="1.400"/>', 'Transparent Pricing', 'AED prices, grades and minimum quantities on the site, confirmed by quotation.'],
      ['<circle cx="11" cy="11" r="7"/><path d="M16.200 16.200L21 21"/>', 'Custom Sourcing', 'Not in stock? Send the model, grade and quantity you need.'],
      ['<path d="M2.500 6.500h11v10h-11zM13.500 9.500h4.200l3.300 3.600v3.400h-7.500z"/><circle cx="6.500" cy="17.500" r="1.900"/><circle cx="17" cy="17.500" r="1.900"/>', 'Cargo Handover', 'Collect in Sharjah, or we deliver to your cargo office in the UAE.']];
    // the journey as one drawn scene: the same man in a red shirt walks through all six stages (ground at y=220)
    const man = (x, arm = '') => `<g transform="translate(${x} 142)"><rect x="-10" y="46" width="8.500" height="32" rx="3" fill="#2b313b"/><rect x="1.500" y="46" width="8.500" height="32" rx="3" fill="#2b313b"/><rect x="-12" y="18" width="24" height="34" rx="8" fill="#ec1b24"/><rect x="-3.500" y="12" width="7" height="9" fill="#b97a50"/><circle cy="6" r="9.500" fill="#c98a5e"/><path d="M-10 5C-11-6 11-6 10 5C6 0-5 0-10 5Z" fill="#11151c"/>${arm}</g>`;
    const armR = '<path d="M9 25L24 36" stroke="#d3121b" stroke-width="7" stroke-linecap="round"/><circle cx="26" cy="37" r="4" fill="#c98a5e"/>';
    const wave = '<path d="M9 25L22 12" stroke="#d3121b" stroke-width="7" stroke-linecap="round"/><circle cx="24" cy="10" r="4" fill="#c98a5e"/><path d="M-9 25L-14 42" stroke="#d3121b" stroke-width="7" stroke-linecap="round"/>';
    const box = (x, y, w = 28, h = 24) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#d9a56b"/><rect x="${x + w / 2 - 3}" y="${y}" width="6" height="${h}" fill="#b98447"/>`;
    const lap = (x, y) => `<rect x="${x + 3}" y="${y}" width="22" height="15" rx="2" fill="#11151c"/><rect x="${x + 5}" y="${y + 2}" width="18" height="11" fill="#8fd0ff"/><rect x="${x}" y="${y + 15}" width="28" height="3" rx="1.500" fill="#9aa1ad"/>`;
    const site = (src) => `<rect x="40" y="72" width="148" height="106" rx="8" fill="#11151c"/><image href="${src}" x="46" y="78" width="136" height="91.500" preserveAspectRatio="xMidYMid slice"/><path d="M24 178h180l-10 12H34z" fill="#c4cad4"/><path d="M96 178h36l-3 5h-30z" fill="#9aa1ad"/>`;
    const scenes = [
      // 2011: a desk and a computer
      `<rect x="20" y="70" width="52" height="46" rx="3" fill="#fff" stroke="#c9cdd6" stroke-width="3"/><path d="M46 70v46M20 93h52" stroke="#c9cdd6" stroke-width="3"/><path d="M104 152h62M120 152V94" stroke="none"/>
       <rect x="82" y="172" width="104" height="7" rx="2" fill="#8d5f38"/><rect x="90" y="179" width="6" height="41" fill="#74492a"/><rect x="172" y="179" width="6" height="41" fill="#74492a"/>
       <rect x="112" y="122" width="62" height="42" rx="4" fill="#11151c"/><rect x="116" y="126" width="54" height="34" fill="#1d2632"/><path d="M121 134h16M121 141h28M127 148h20M127 155h12" stroke="#ec1b24" stroke-width="3" stroke-linecap="round"/><path d="M143 134h14M153 141h9" stroke="#fff" stroke-width="3" stroke-linecap="round"/><rect x="139" y="164" width="8" height="5" fill="#6b7280"/><rect x="129" y="168" width="28" height="4" rx="2" fill="#6b7280"/>
       <rect x="34" y="158" width="7" height="38" rx="3" fill="#474e5a"/><rect x="36" y="192" width="38" height="7" rx="3" fill="#474e5a"/><rect x="51" y="198" width="6" height="22" fill="#474e5a"/>
       <path d="M56 188h26v26" fill="none" stroke="#2b313b" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/><rect x="44" y="150" width="25" height="42" rx="9" fill="#ec1b24"/><path d="M60 162l22 11 12-3" fill="none" stroke="#d3121b" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="96" cy="169" r="4" fill="#c98a5e"/><rect x="54" y="143" width="7" height="9" fill="#b97a50"/><circle cx="58" cy="136" r="10" fill="#c98a5e"/><path d="M47 137C45 121 68 121 68 133C62 129 53 129 50 139Z" fill="#11151c"/>`,
      // 2016: the retail shop
      `<rect x="40" y="96" width="148" height="124" fill="#fff" stroke="#c9cdd6" stroke-width="2"/><rect x="40" y="66" width="148" height="32" rx="3" fill="#11151c"/><text x="114" y="88" text-anchor="middle" font-size="18" font-weight="700" letter-spacing="1" fill="#fff">LAPTOP</text>
       ${[0, 1, 2, 3, 4, 5, 6, 7].map((k) => `<path d="M${34 + k * 20} 98h20v14a10 10 0 0 1-20 0z" fill="${k % 2 ? '#fff' : '#ec1b24'}" stroke="#d9dce2" stroke-width=".6"/>`).join('')}
       <rect x="94" y="134" width="84" height="56" fill="#dceefb" stroke="#11151c" stroke-width="3"/>${lap(101, 164)}${lap(137, 164)}<path d="M96 158h80" stroke="#11151c" stroke-width="2"/>${lap(119, 138)}<rect x="52" y="134" width="32" height="86" fill="#474e5a"/><rect x="56" y="139" width="24" height="42" fill="#dceefb"/><circle cx="78" cy="190" r="2.500" fill="#fff"/>${man(22, armR)}`,
      // 2021: the Bangladesh wholesale site, with a delivery truck in front
      `${site('site_bd.webp')}<rect x="58" y="190" width="112" height="30" fill="#e3e6ec"/><g transform="translate(74 98) scale(.590)"><rect x="66" y="120" width="86" height="82" rx="4" fill="#ec1b24" stroke="#f4f5f7" stroke-width="4"/><text x="109" y="172" text-anchor="middle" font-size="32" font-weight="700" fill="#fff">CTG</text><path d="M154 146h22l16 26v30h-38z" fill="#2b313b"/><path d="M160 152h14l11 19h-25z" fill="#bfe1f7"/><rect x="66" y="200" width="127" height="6" fill="#11151c"/><circle cx="90" cy="194" r="13" fill="#11151c" transform="translate(0 0)"/><circle cx="90" cy="194" r="5" fill="#c9cdd6"/><circle cx="171" cy="194" r="13" fill="#11151c"/><circle cx="171" cy="194" r="5" fill="#c9cdd6"/></g>${box(50, 200, 23, 20)}${man(20, armR)}`,
      // 2024: UAE skyline and warehouse, a plane coming in
      `<path d="M0 220V150h16v-24h15v94zM36 220V104l5-10V72l4-22 2-34 2 34 4 22v22l5 10v116zM64 220V132h20v88zM150 220V112h18v108zM172 220V88q24 34 26 132z" fill="#ccd2dc"/>
       <path d="M62 220v-72l62-28 66 28v72z" fill="#fff" stroke="#aab1bd" stroke-width="2.500" stroke-linejoin="round"/><path d="M58 150l66-30 70 30" fill="none" stroke="#ec1b24" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><rect x="88" y="162" width="78" height="58" fill="#2b313b"/><path d="M88 170h78M88 178h78" stroke="#474e5a" stroke-width="3"/>${[0, 1, 2, 3, 4].map((k) => `<rect x="${98 + (k % 2) * 2}" y="${210 - k * 6}" width="30" height="5" rx="1.500" fill="${k % 2 ? '#9aa1ad' : '#e3e6ec'}"/><rect x="${133 - (k % 2) * 2}" y="${210 - k * 6}" width="28" height="5" rx="1.500" fill="${k % 2 ? '#e3e6ec' : '#9aa1ad'}"/>`).join('')}<rect x="94" y="215" width="70" height="5" fill="#b98447"/><text x="126" y="153" text-anchor="middle" font-size="17" font-weight="700" fill="#11151c">UAE</text>${man(42, armR)}
       <path class="ab-fly" d="M-94 64Q-30 4 66 40" fill="none" stroke="#ec1b24" stroke-width="2.500" stroke-dasharray="2 8" stroke-linecap="round"/><g transform="translate(86 47) rotate(16) scale(1.250)"><path d="M-22-3C-10-6 8-6 17-2C20 0 20 2 16 3L-18 4Z" fill="#11151c"/><path d="M-20-2l-6-11h5l9 10zM-3 1l-10 13h6L8 2zM0-4l-7-9h5L9-4z" fill="#ec1b24"/></g>`,
      // 2026: this website
      `${site('site_uae.webp')}<rect x="58" y="190" width="112" height="30" fill="#e3e6ec"/><circle cx="184" cy="64" r="21" fill="#1fa855"/><path d="M170 78l-5 12 14-6z" fill="#1fa855"/><path d="M174 64l7 7 13-14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>${man(20, armR)}`,
      // future: the world, still dotted
      `<circle cx="112" cy="118" r="78" fill="#fde9ea" stroke="#ec1b24" stroke-width="3" stroke-dasharray="7 7"/><path d="M34 118h156M112 40v156M112 40c-48 40-48 116 0 156M112 40c48 40 48 116 0 156M46 78h132M46 158h132" fill="none" stroke="#ec1b24" stroke-opacity=".38" stroke-width="2" stroke-dasharray="4 6"/><path d="M122 104Q90 66 74 92M122 104Q150 66 164 90M122 104Q92 124 86 154M122 104Q150 128 146 162" fill="none" stroke="#11151c" stroke-width="2.500"/>${[[74, 92], [164, 90], [86, 154], [146, 162]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#11151c"/><circle cx="${x}" cy="${y}" r="2.500" fill="#fff"/>`).join('')}<path d="M122 106c-13-15-15-20-15-26a15 15 0 0 1 30 0c0 6-2 11-15 26z" fill="#ec1b24"/><circle cx="122" cy="80" r="5.500" fill="#fff"/><path d="M112 198v22" stroke="#ec1b24" stroke-width="3" stroke-dasharray="4 5"/>${man(24, wave)}`];
    return `<div class="ab-hero"><div class="wrap">
        <div class="ab-me"><h1>Muhammed Rashadul Alam</h1><p class="ab-role">Founder &amp; CEO, CTG Click Shop</p>
          <p class="ab-line">Your Trusted Laptop Sourcing Partner in the UAE.</p>
          <p class="ab-say">I help business buyers source quality used laptops directly from UAE suppliers.</p>
          <ul class="ab-facts"><li><b>15 years</b>in technology</li><li><b>10 years</b>in laptops</li><li><b>Since 2024</b>sourcing in the UAE</li></ul>
          <div class="ab-bt"><a class="btn pt-wa js-wa" href="#" target="_blank" rel="noopener"><svg class="ab-ic" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.6-.1 1.7-.7 1.9-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3M12 21.8a9.9 9.9 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8m8.4-18.3A11.8 11.8 0 0 0 1.7 17.7L0 24l6.4-1.7A11.8 11.8 0 0 0 24 12a11.7 11.7 0 0 0-3.6-8.5"/></svg>WhatsApp</a><a class="btn ab-fb" href="https://www.facebook.com/profile.php?id=61596406262845" target="_blank" rel="noopener"><svg class="ab-ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.100V12h3V9.400c0-3 1.800-4.700 4.500-4.700 1.300 0 2.700.2 2.700.2v3h-1.500c-1.500 0-2 .9-2 1.900V12h3.400l-.5 3.500h-2.900v8.400A12 12 0 0 0 24 12z"/></svg>Facebook</a><a class="btn ghost" href="/stock" data-link>Explore wholesale stock</a></div></div>
        <div class="ab-stage"><i class="ab-sun"></i><img class="ab-cut" src="founder_cut.webp" alt="Muhammed Rashadul Alam" width="987" height="918"></div>
      </div></div>
    <section class="ab-jr"><div class="wrap"><h2>From Local Retail to Global Wholesale</h2>
      <ol>${way.map(([a, b, c], i) => `<li${i === way.length - 1 ? ' class="nx"' : i === way.length - 2 ? ' class="now"' : ''}><svg class="ab-sc" viewBox="0 0 200 222" aria-hidden="true">${scenes[i]}</svg><b>${a}</b><h3>${esc(b)}</h3><p>${c}</p>${a === '2021' ? '<a class="ab-ln" href="https://www.ctgclickshop.com/" target="_blank" rel="noopener">www.CtgClickShop.com ↗</a>' : a === '2026' ? '<a class="ab-ln" href="/" data-link>uae.CtgClickShop.com</a>' : ''}</li>`).join('')}</ol></div></section>
    <section class="ab-q"><div class="wrap"><h2><span>Price Starts the Deal.</span> <span>Trust Keeps It Going.</span></h2>
      <dl><div><dt>Transparency</dt><dd>See the real lot video before you order.</dd></div><div><dt>Consistent Quality</dt><dd>Get a separate QC video for every laptop.</dd></div><div><dt>Mutual Growth</dt><dd>When your business grows, ours grows too.</dd></div></dl></div></section>
    <section class="ab-two"><div class="wrap">
      <div class="ab-hl" id="abHl"><h2><span>Two Countries.</span> <span>One Team.</span> <span>Working for You.</span></h2>
        <div class="ab-mp"><svg id="abMap" viewBox="0 0 630 432" aria-hidden="true"><path class="ab-ld" d="M70 5h0M127 5h0M175 5h0M184 5h0M194 5h0M203 5h0M213 5h0M222 5h0M232 5h0M241 5h0M250 5h0M260 5h0M269 5h0M279 5h0M288 5h0M298 5h0M307 5h0M317 5h0M326 5h0M336 5h0M345 5h0M355 5h0M364 5h0M374 5h0M383 5h0M393 5h0M402 5h0M411 5h0M421 5h0M430 5h0M440 5h0M449 5h0M459 5h0M468 5h0M478 5h0M487 5h0M497 5h0M506 5h0M516 5h0M525 5h0M535 5h0M544 5h0M554 5h0M563 5h0M572 5h0M582 5h0M591 5h0M601 5h0M610 5h0M620 5h0M66 14h0M75 14h0M123 14h0M170 14h0M179 14h0M189 14h0M198 14h0M208 14h0M217 14h0M227 14h0M236 14h0M246 14h0M255 14h0M265 14h0M274 14h0M284 14h0M293 14h0M303 14h0M312 14h0M321 14h0M331 14h0M340 14h0M350 14h0M359 14h0M369 14h0M378 14h0M388 14h0M397 14h0M407 14h0M416 14h0M426 14h0M435 14h0M445 14h0M454 14h0M464 14h0M473 14h0M482 14h0M492 14h0M501 14h0M511 14h0M520 14h0M530 14h0M539 14h0M549 14h0M558 14h0M568 14h0M577 14h0M587 14h0M596 14h0M606 14h0M615 14h0M625 14h0M52 23h0M70 23h0M80 23h0M108 23h0M118 23h0M127 23h0M137 23h0M146 23h0M156 23h0M165 23h0M175 23h0M184 23h0M194 23h0M203 23h0M213 23h0M222 23h0M232 23h0M241 23h0M250 23h0M260 23h0M269 23h0M279 23h0M288 23h0M298 23h0M307 23h0M317 23h0M326 23h0M336 23h0M345 23h0M355 23h0M364 23h0M374 23h0M383 23h0M393 23h0M402 23h0M411 23h0M421 23h0M430 23h0M440 23h0M449 23h0M459 23h0M468 23h0M478 23h0M487 23h0M497 23h0M506 23h0M516 23h0M525 23h0M535 23h0M544 23h0M554 23h0M563 23h0M572 23h0M582 23h0M591 23h0M601 23h0M610 23h0M620 23h0M66 33h0M75 33h0M94 33h0M104 33h0M113 33h0M123 33h0M132 33h0M142 33h0M151 33h0M160 33h0M170 33h0M179 33h0M189 33h0M198 33h0M208 33h0M217 33h0M227 33h0M236 33h0M246 33h0M255 33h0M265 33h0M274 33h0M284 33h0M293 33h0M303 33h0M312 33h0M321 33h0M331 33h0M340 33h0M350 33h0M359 33h0M369 33h0M378 33h0M388 33h0M397 33h0M407 33h0M416 33h0M426 33h0M435 33h0M445 33h0M454 33h0M464 33h0M473 33h0M482 33h0M492 33h0M501 33h0M511 33h0M520 33h0M530 33h0M539 33h0M549 33h0M558 33h0M568 33h0M577 33h0M587 33h0M596 33h0M606 33h0M615 33h0M625 33h0M70 42h0M80 42h0M89 42h0M99 42h0M108 42h0M118 42h0M127 42h0M137 42h0M146 42h0M156 42h0M165 42h0M175 42h0M184 42h0M194 42h0M203 42h0M213 42h0M222 42h0M232 42h0M241 42h0M250 42h0M260 42h0M269 42h0M279 42h0M288 42h0M298 42h0M307 42h0M317 42h0M326 42h0M336 42h0M345 42h0M355 42h0M364 42h0M374 42h0M383 42h0M393 42h0M402 42h0M411 42h0M421 42h0M430 42h0M440 42h0M449 42h0M459 42h0M468 42h0M478 42h0M487 42h0M497 42h0M506 42h0M516 42h0M525 42h0M535 42h0M544 42h0M554 42h0M563 42h0M572 42h0M582 42h0M591 42h0M601 42h0M610 42h0M620 42h0M85 52h0M94 52h0M104 52h0M113 52h0M123 52h0M132 52h0M142 52h0M151 52h0M160 52h0M170 52h0M179 52h0M189 52h0M198 52h0M208 52h0M217 52h0M227 52h0M246 52h0M255 52h0M265 52h0M274 52h0M284 52h0M293 52h0M303 52h0M312 52h0M321 52h0M331 52h0M340 52h0M350 52h0M359 52h0M369 52h0M378 52h0M388 52h0M397 52h0M407 52h0M416 52h0M426 52h0M435 52h0M445 52h0M454 52h0M464 52h0M473 52h0M482 52h0M492 52h0M501 52h0M511 52h0M520 52h0M530 52h0M539 52h0M549 52h0M558 52h0M568 52h0M577 52h0M587 52h0M596 52h0M606 52h0M615 52h0M625 52h0M80 61h0M89 61h0M99 61h0M108 61h0M118 61h0M127 61h0M137 61h0M146 61h0M156 61h0M165 61h0M175 61h0M184 61h0M194 61h0M203 61h0M250 61h0M260 61h0M269 61h0M279 61h0M317 61h0M326 61h0M336 61h0M345 61h0M355 61h0M364 61h0M374 61h0M383 61h0M393 61h0M402 61h0M411 61h0M421 61h0M430 61h0M440 61h0M449 61h0M459 61h0M468 61h0M478 61h0M487 61h0M497 61h0M506 61h0M516 61h0M525 61h0M535 61h0M544 61h0M554 61h0M563 61h0M572 61h0M582 61h0M591 61h0M601 61h0M610 61h0M620 61h0M47 71h0M56 71h0M66 71h0M75 71h0M85 71h0M94 71h0M132 71h0M142 71h0M151 71h0M160 71h0M170 71h0M179 71h0M189 71h0M198 71h0M265 71h0M274 71h0M284 71h0M312 71h0M321 71h0M331 71h0M340 71h0M350 71h0M359 71h0M369 71h0M378 71h0M388 71h0M397 71h0M407 71h0M416 71h0M426 71h0M435 71h0M445 71h0M454 71h0M464 71h0M473 71h0M482 71h0M492 71h0M501 71h0M511 71h0M520 71h0M530 71h0M539 71h0M549 71h0M558 71h0M568 71h0M577 71h0M587 71h0M596 71h0M606 71h0M615 71h0M625 71h0M52 80h0M61 80h0M70 80h0M80 80h0M89 80h0M146 80h0M156 80h0M175 80h0M184 80h0M194 80h0M203 80h0M213 80h0M222 80h0M232 80h0M241 80h0M250 80h0M260 80h0M269 80h0M279 80h0M288 80h0M307 80h0M317 80h0M326 80h0M336 80h0M345 80h0M355 80h0M364 80h0M374 80h0M383 80h0M393 80h0M402 80h0M411 80h0M421 80h0M430 80h0M440 80h0M449 80h0M459 80h0M468 80h0M478 80h0M487 80h0M497 80h0M506 80h0M516 80h0M525 80h0M535 80h0M544 80h0M554 80h0M563 80h0M572 80h0M582 80h0M591 80h0M601 80h0M610 80h0M620 80h0M47 89h0M56 89h0M66 89h0M75 89h0M151 89h0M179 89h0M198 89h0M208 89h0M217 89h0M227 89h0M236 89h0M246 89h0M255 89h0M265 89h0M274 89h0M284 89h0M312 89h0M321 89h0M331 89h0M340 89h0M350 89h0M359 89h0M369 89h0M378 89h0M388 89h0M397 89h0M407 89h0M416 89h0M426 89h0M435 89h0M445 89h0M454 89h0M464 89h0M473 89h0M482 89h0M492 89h0M501 89h0M511 89h0M520 89h0M530 89h0M539 89h0M549 89h0M558 89h0M568 89h0M577 89h0M606 89h0M615 89h0M61 99h0M89 99h0M99 99h0M108 99h0M118 99h0M241 99h0M250 99h0M260 99h0M269 99h0M279 99h0M288 99h0M298 99h0M307 99h0M317 99h0M326 99h0M336 99h0M345 99h0M355 99h0M364 99h0M374 99h0M383 99h0M393 99h0M402 99h0M411 99h0M421 99h0M430 99h0M440 99h0M449 99h0M459 99h0M468 99h0M478 99h0M487 99h0M497 99h0M506 99h0M516 99h0M525 99h0M535 99h0M544 99h0M554 99h0M563 99h0M572 99h0M582 99h0M591 99h0M620 99h0M56 108h0M66 108h0M75 108h0M85 108h0M94 108h0M104 108h0M113 108h0M123 108h0M236 108h0M246 108h0M255 108h0M265 108h0M274 108h0M284 108h0M293 108h0M303 108h0M312 108h0M321 108h0M331 108h0M340 108h0M350 108h0M359 108h0M369 108h0M378 108h0M388 108h0M397 108h0M407 108h0M416 108h0M426 108h0M435 108h0M445 108h0M454 108h0M464 108h0M473 108h0M482 108h0M492 108h0M501 108h0M511 108h0M520 108h0M530 108h0M539 108h0M549 108h0M558 108h0M568 108h0M577 108h0M52 118h0M61 118h0M70 118h0M80 118h0M89 118h0M99 118h0M108 118h0M118 118h0M127 118h0M137 118h0M146 118h0M232 118h0M241 118h0M250 118h0M260 118h0M269 118h0M279 118h0M288 118h0M298 118h0M307 118h0M317 118h0M326 118h0M336 118h0M345 118h0M355 118h0M364 118h0M374 118h0M383 118h0M393 118h0M402 118h0M411 118h0M421 118h0M430 118h0M440 118h0M449 118h0M459 118h0M468 118h0M478 118h0M487 118h0M497 118h0M506 118h0M516 118h0M525 118h0M535 118h0M544 118h0M554 118h0M563 118h0M572 118h0M582 118h0M591 118h0M47 127h0M56 127h0M66 127h0M75 127h0M85 127h0M94 127h0M104 127h0M113 127h0M123 127h0M132 127h0M142 127h0M151 127h0M160 127h0M170 127h0M179 127h0M189 127h0M198 127h0M208 127h0M217 127h0M236 127h0M246 127h0M255 127h0M265 127h0M274 127h0M284 127h0M293 127h0M303 127h0M312 127h0M321 127h0M331 127h0M340 127h0M350 127h0M359 127h0M369 127h0M378 127h0M388 127h0M397 127h0M407 127h0M416 127h0M426 127h0M435 127h0M445 127h0M454 127h0M464 127h0M473 127h0M482 127h0M492 127h0M501 127h0M511 127h0M520 127h0M530 127h0M539 127h0M549 127h0M558 127h0M568 127h0M577 127h0M587 127h0M23 137h0M33 137h0M42 137h0M52 137h0M61 137h0M70 137h0M80 137h0M89 137h0M99 137h0M108 137h0M118 137h0M127 137h0M137 137h0M146 137h0M156 137h0M165 137h0M175 137h0M184 137h0M194 137h0M203 137h0M213 137h0M222 137h0M232 137h0M241 137h0M250 137h0M260 137h0M269 137h0M279 137h0M288 137h0M298 137h0M307 137h0M317 137h0M326 137h0M336 137h0M345 137h0M355 137h0M364 137h0M374 137h0M383 137h0M393 137h0M402 137h0M411 137h0M421 137h0M430 137h0M440 137h0M449 137h0M459 137h0M468 137h0M478 137h0M487 137h0M497 137h0M506 137h0M516 137h0M525 137h0M535 137h0M544 137h0M554 137h0M563 137h0M572 137h0M582 137h0M18 146h0M28 146h0M37 146h0M47 146h0M56 146h0M66 146h0M75 146h0M85 146h0M94 146h0M104 146h0M113 146h0M123 146h0M132 146h0M142 146h0M151 146h0M160 146h0M170 146h0M179 146h0M189 146h0M198 146h0M208 146h0M217 146h0M227 146h0M236 146h0M246 146h0M255 146h0M265 146h0M274 146h0M284 146h0M293 146h0M340 146h0M350 146h0M359 146h0M369 146h0M378 146h0M388 146h0M397 146h0M407 146h0M416 146h0M426 146h0M435 146h0M445 146h0M454 146h0M464 146h0M473 146h0M482 146h0M492 146h0M501 146h0M511 146h0M520 146h0M530 146h0M539 146h0M549 146h0M558 146h0M568 146h0M577 146h0M23 155h0M33 155h0M42 155h0M52 155h0M61 155h0M70 155h0M80 155h0M89 155h0M99 155h0M108 155h0M118 155h0M127 155h0M137 155h0M146 155h0M156 155h0M165 155h0M175 155h0M184 155h0M194 155h0M203 155h0M213 155h0M222 155h0M232 155h0M241 155h0M250 155h0M260 155h0M269 155h0M279 155h0M288 155h0M298 155h0M307 155h0M317 155h0M326 155h0M374 155h0M383 155h0M393 155h0M402 155h0M411 155h0M421 155h0M430 155h0M440 155h0M449 155h0M459 155h0M468 155h0M478 155h0M487 155h0M497 155h0M506 155h0M516 155h0M525 155h0M535 155h0M544 155h0M554 155h0M563 155h0M572 155h0M18 165h0M28 165h0M37 165h0M47 165h0M56 165h0M66 165h0M75 165h0M85 165h0M94 165h0M104 165h0M113 165h0M123 165h0M132 165h0M142 165h0M151 165h0M160 165h0M170 165h0M179 165h0M189 165h0M198 165h0M208 165h0M217 165h0M227 165h0M236 165h0M246 165h0M255 165h0M265 165h0M274 165h0M284 165h0M293 165h0M303 165h0M312 165h0M321 165h0M331 165h0M388 165h0M397 165h0M407 165h0M416 165h0M426 165h0M435 165h0M445 165h0M454 165h0M473 165h0M482 165h0M492 165h0M501 165h0M511 165h0M520 165h0M530 165h0M539 165h0M549 165h0M14 174h0M23 174h0M33 174h0M42 174h0M52 174h0M61 174h0M70 174h0M80 174h0M89 174h0M99 174h0M108 174h0M118 174h0M127 174h0M137 174h0M146 174h0M156 174h0M165 174h0M175 174h0M184 174h0M194 174h0M203 174h0M213 174h0M222 174h0M232 174h0M241 174h0M250 174h0M260 174h0M269 174h0M279 174h0M288 174h0M298 174h0M307 174h0M317 174h0M393 174h0M402 174h0M411 174h0M421 174h0M430 174h0M440 174h0M478 174h0M487 174h0M497 174h0M506 174h0M516 174h0M525 174h0M535 174h0M18 184h0M28 184h0M37 184h0M47 184h0M56 184h0M66 184h0M75 184h0M85 184h0M94 184h0M104 184h0M113 184h0M123 184h0M132 184h0M142 184h0M151 184h0M160 184h0M170 184h0M179 184h0M189 184h0M198 184h0M208 184h0M217 184h0M227 184h0M236 184h0M246 184h0M255 184h0M265 184h0M274 184h0M284 184h0M293 184h0M303 184h0M312 184h0M397 184h0M407 184h0M416 184h0M426 184h0M482 184h0M492 184h0M501 184h0M511 184h0M520 184h0M530 184h0M596 184h0M14 193h0M23 193h0M33 193h0M42 193h0M52 193h0M61 193h0M70 193h0M80 193h0M89 193h0M99 193h0M108 193h0M118 193h0M127 193h0M137 193h0M146 193h0M156 193h0M165 193h0M175 193h0M184 193h0M194 193h0M203 193h0M213 193h0M222 193h0M232 193h0M241 193h0M260 193h0M269 193h0M279 193h0M288 193h0M298 193h0M402 193h0M411 193h0M421 193h0M497 193h0M506 193h0M516 193h0M525 193h0M535 193h0M591 193h0M18 203h0M28 203h0M37 203h0M47 203h0M56 203h0M66 203h0M75 203h0M85 203h0M94 203h0M104 203h0M113 203h0M123 203h0M132 203h0M142 203h0M151 203h0M160 203h0M170 203h0M179 203h0M189 203h0M198 203h0M208 203h0M217 203h0M227 203h0M236 203h0M246 203h0M255 203h0M265 203h0M274 203h0M397 203h0M407 203h0M416 203h0M501 203h0M511 203h0M520 203h0M530 203h0M539 203h0M23 212h0M33 212h0M42 212h0M52 212h0M61 212h0M70 212h0M80 212h0M89 212h0M99 212h0M108 212h0M118 212h0M127 212h0M137 212h0M146 212h0M156 212h0M165 212h0M175 212h0M184 212h0M194 212h0M203 212h0M213 212h0M222 212h0M232 212h0M241 212h0M250 212h0M260 212h0M288 212h0M298 212h0M402 212h0M411 212h0M497 212h0M506 212h0M516 212h0M525 212h0M535 212h0M601 212h0M28 221h0M37 221h0M47 221h0M56 221h0M66 221h0M75 221h0M85 221h0M94 221h0M104 221h0M113 221h0M123 221h0M132 221h0M142 221h0M151 221h0M160 221h0M170 221h0M179 221h0M189 221h0M198 221h0M208 221h0M217 221h0M227 221h0M236 221h0M246 221h0M255 221h0M265 221h0M274 221h0M284 221h0M293 221h0M407 221h0M416 221h0M501 221h0M596 221h0M606 221h0M42 231h0M52 231h0M61 231h0M70 231h0M80 231h0M89 231h0M99 231h0M108 231h0M118 231h0M127 231h0M137 231h0M146 231h0M156 231h0M165 231h0M175 231h0M184 231h0M194 231h0M203 231h0M213 231h0M222 231h0M232 231h0M241 231h0M250 231h0M260 231h0M269 231h0M279 231h0M288 231h0M421 231h0M506 231h0M610 231h0M47 240h0M56 240h0M66 240h0M75 240h0M85 240h0M113 240h0M123 240h0M132 240h0M142 240h0M151 240h0M160 240h0M170 240h0M179 240h0M189 240h0M198 240h0M208 240h0M217 240h0M227 240h0M236 240h0M246 240h0M255 240h0M265 240h0M274 240h0M284 240h0M511 240h0M568 240h0M127 250h0M137 250h0M146 250h0M156 250h0M165 250h0M175 250h0M184 250h0M194 250h0M203 250h0M213 250h0M222 250h0M232 250h0M241 250h0M250 250h0M260 250h0M269 250h0M279 250h0M516 250h0M563 250h0M572 250h0M132 259h0M142 259h0M151 259h0M160 259h0M170 259h0M179 259h0M189 259h0M198 259h0M208 259h0M217 259h0M227 259h0M236 259h0M246 259h0M255 259h0M265 259h0M501 259h0M549 259h0M558 259h0M568 259h0M577 259h0M127 269h0M137 269h0M146 269h0M156 269h0M165 269h0M175 269h0M184 269h0M194 269h0M203 269h0M213 269h0M222 269h0M232 269h0M241 269h0M250 269h0M260 269h0M506 269h0M554 269h0M563 269h0M572 269h0M591 269h0M132 278h0M142 278h0M151 278h0M160 278h0M170 278h0M179 278h0M189 278h0M198 278h0M208 278h0M217 278h0M227 278h0M236 278h0M246 278h0M255 278h0M511 278h0M520 278h0M549 278h0M558 278h0M568 278h0M137 287h0M146 287h0M156 287h0M165 287h0M175 287h0M184 287h0M194 287h0M203 287h0M213 287h0M222 287h0M232 287h0M241 287h0M250 287h0M525 287h0M591 287h0M142 297h0M151 297h0M160 297h0M170 297h0M179 297h0M189 297h0M198 297h0M208 297h0M217 297h0M227 297h0M236 297h0M246 297h0M530 297h0M146 306h0M156 306h0M165 306h0M175 306h0M184 306h0M194 306h0M203 306h0M213 306h0M222 306h0M232 306h0M241 306h0M563 306h0M142 316h0M151 316h0M160 316h0M170 316h0M179 316h0M189 316h0M198 316h0M208 316h0M217 316h0M227 316h0M236 316h0M246 316h0M146 325h0M156 325h0M165 325h0M175 325h0M184 325h0M194 325h0M203 325h0M213 325h0M222 325h0M232 325h0M241 325h0M250 325h0M142 335h0M151 335h0M160 335h0M170 335h0M179 335h0M189 335h0M198 335h0M208 335h0M217 335h0M227 335h0M236 335h0M246 335h0M284 335h0M293 335h0M137 344h0M146 344h0M156 344h0M165 344h0M175 344h0M184 344h0M194 344h0M203 344h0M213 344h0M222 344h0M232 344h0M241 344h0M279 344h0M288 344h0M142 354h0M151 354h0M160 354h0M170 354h0M179 354h0M189 354h0M198 354h0M208 354h0M217 354h0M227 354h0M274 354h0M284 354h0M146 363h0M156 363h0M165 363h0M175 363h0M184 363h0M194 363h0M203 363h0M213 363h0M222 363h0M269 363h0M279 363h0M151 372h0M160 372h0M170 372h0M179 372h0M189 372h0M198 372h0M208 372h0M217 372h0M227 372h0M274 372h0M284 372h0M156 382h0M165 382h0M175 382h0M184 382h0M194 382h0M203 382h0M213 382h0M222 382h0M160 391h0M170 391h0M179 391h0M189 391h0M198 391h0M208 391h0M217 391h0M165 401h0M175 401h0M184 401h0M194 401h0M203 401h0M213 401h0M160 410h0M170 410h0M179 410h0M189 410h0M198 410h0M208 410h0M165 420h0M175 420h0M184 420h0M194 420h0"/><g class="ab-rt2"></g><circle class="ab-pu" cx="317" cy="150" r="9"/><circle cx="317" cy="150" r="7.5" fill="#ec1b24" stroke="#fff" stroke-width="2.5"/><g class="ab-lt"><rect x="-10" y="-14" width="20" height="14" rx="1.5" fill="#fff"/><path d="M-14 1h28l-3 4h-22z" fill="#c4cad4"/></g></svg><span class="ab-fl ab-hb"><i class="ut-flag"></i>Sharjah, UAE</span></div></div>
      <div class="ab-2t"><div>
        <h3 class="ab-2h">Your Team in the UAE</h3>
        <p class="ab-2l">You Run Your Business. We Handle Your Sourcing.</p>
        <p class="ab-2p">Imagine having your own laptop sourcing team in the UAE: visiting warehouses, finding suitable products, checking quality, and preparing your orders while you focus on growing your business.</p>
        <p class="ab-2n">You don't need to be in the UAE. We're here to assist you.</p>
        <div class="ab-2a"><span class="ab-fl"><i class="ut-flag" aria-hidden="true"><em></em><em></em><em></em></i>Sharjah, UAE</span><p>Inside Shuaa Al Shams Warehouse, Industrial Area 5</p><a href="https://share.google/aViLQCxcoeHrMHIas" target="_blank" rel="noopener">Open in Google Maps ↗</a></div>
      </div>
      <div class="ab-2r" id="abWay"><i class="ab-2f"></i><ol>
        <li>You send your requirement</li><li>We visit multiple laptop warehouses</li><li>We find products that match it</li><li>We compare available prices and conditions</li><li>We share real product and warehouse videos</li><li>We quality-check each laptop individually</li><li>We prepare your order</li><li>Delivered to your cargo office</li></ol>
        <svg class="ab-2m" viewBox="0 0 68 52" aria-hidden="true">
          <g class="lp"><rect x="8" y="2" width="52" height="38" rx="4" fill="#fff"/><rect x="11" y="5" width="46" height="32" rx="2" fill="#fdeaea"/><path d="M2 41h64l-5 7H7z" fill="#c4cad4"/><path d="M27 41h14l-2 3H29z" fill="#8f96a3"/>
            <g class="sc" transform="translate(22 9)" fill="none" stroke="#d3121b" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <g><path d="M3 4h18v12H11l-5 5v-5H3z"/><path d="M8 10h8"/></g>
              <g><path d="M2 10l10-7 10 7v11H2z"/><path d="M7 21v-8h10v8M7 17h10"/></g>
              <g><circle cx="10.5" cy="10.5" r="7"/><path d="M16 16l5.500 5.500"/></g>
              <g><path d="M3 3h9l10 10-9 9L3 12z"/><circle cx="8" cy="8" r="1.300"/></g>
              <g><circle cx="12" cy="12" r="9.500"/><path d="M10 8l6 4-6 4z" fill="#d3121b"/></g>
              <g stroke="#0c8a45" stroke-width="3.2"><path d="M3 13l6 6L21 5"/></g>
            </g></g>
          <g class="bx"><rect x="11" y="6" width="46" height="42" rx="3" fill="#d9a35f"/><path d="M11 18h46" stroke="#b98343" stroke-width="2"/><rect x="29" y="6" width="10" height="42" fill="#b98343"/><rect x="15" y="34" width="11" height="8" rx="1" fill="#fff"/></g>
          <g class="ok"><circle cx="55" cy="12" r="11" fill="#1fa855" stroke="#11151c" stroke-width="3"/><path d="M50 12l3.500 3.500 6-7" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></g>
        </svg></div></div>
    </div></section>
    <section class="ab-why"><div class="wrap"><h2>Why Business Buyers Choose Us</h2><div>${why.map(([d, a, b]) => `<div><span>${ic(d)}</span><div><h3>${a}</h3><p>${b}</p></div></div>`).join('')}</div></div></section>
    <div class="ab-end"><div class="wrap"><h2>Let's Grow Together.</h2><p>Your Requirements. Our Expertise. Your Business Growth.</p><div class="ab-bt"><a class="btn js-wa" href="#" target="_blank" rel="noopener"><svg class="ab-ic ab-gr" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.6-.1 1.7-.7 1.9-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3M12 21.8a9.9 9.9 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8m8.4-18.3A11.8 11.8 0 0 0 1.7 17.7L0 24l6.4-1.7A11.8 11.8 0 0 0 24 12a11.7 11.7 0 0 0-3.6-8.5"/></svg>WhatsApp</a><a class="btn" href="https://www.facebook.com/profile.php?id=61596406262845" target="_blank" rel="noopener"><svg class="ab-ic ab-bl" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.100V12h3V9.400c0-3 1.800-4.700 4.500-4.700 1.300 0 2.700.2 2.700.2v3h-1.500c-1.500 0-2 .9-2 1.900V12h3.400l-.5 3.500h-2.900v8.400A12 12 0 0 0 24 12z"/></svg>Facebook</a></div>
      <div class="ab-ws"><a href="/stock" data-link><i class="ut-flag" aria-hidden="true"></i><span><b>UAE Website</b>uae.CtgClickShop.com</span></a><a href="https://www.ctgclickshop.com/" target="_blank" rel="noopener"><i class="ab-bdf" aria-hidden="true"></i><span><b>Bangladesh Website</b>www.CtgClickShop.com</span></a></div></div></div>`;
  }

  // About page: lines leave Sharjah one by one. p = 0..number of countries, the whole part is lines finished, the fraction is the line being drawn
  const AB_TO = [[239, 271, 0.26, "Kenya", "<path fill=\"#fff\" d=\"M0 0h30v20H0z\"/><path fill=\"#111\" d=\"M0 0h30v6H0z\"/><path fill=\"#b01c24\" d=\"M0 7h30v6H0z\"/><path fill=\"#066b34\" d=\"M0 14h30v6H0z\"/><ellipse cx=\"15\" cy=\"10\" rx=\"3\" ry=\"6\" fill=\"#b01c24\" stroke=\"#fff\"/>"], [533, 294, 0.26, "Indonesia", "<path fill=\"#fff\" d=\"M0 0h30v20H0z\"/><path fill=\"#e01b22\" d=\"M0 0h30v10H0z\"/>"], [109, 230, 0.26, "Nigeria", "<path fill=\"#fff\" d=\"M0 0h30v20H0z\"/><path fill=\"#0b8a50\" d=\"M0 0h10v20H0zM20 0h10v20H20z\"/>"], [193, 396, -0.4, "South Africa", "<path fill=\"#fff\" d=\"M0 0h30v20H0z\"/><path fill=\"#dc3a2f\" d=\"M5 0h25v6.200H14z\"/><path fill=\"#0a2a8c\" d=\"M5 20h25v-6.200H14z\"/><path fill=\"#0a7a50\" d=\"M0 0h2.800l10 7.800H30v4.400H12.800L2.800 20H0v-3.200L8.500 10 0 3.200z\"/><path fill=\"#f7b51c\" d=\"M0 4l7.500 6L0 16z\"/><path fill=\"#111\" d=\"M0 5.600L5.500 10 0 14.400z\"/>"], [592, 202, 0.26, "Philippines", "<path fill=\"#0c3aa5\" d=\"M0 0h30v10H0z\"/><path fill=\"#ce1628\" d=\"M0 10h30v10H0z\"/><path fill=\"#fff\" d=\"M0 0l16 10L0 20z\"/><circle cx=\"5.500\" cy=\"10\" r=\"2.300\" fill=\"#fbd116\"/>"], [168, 32, 0.26, "Poland", "<path fill=\"#fff\" d=\"M0 0h30v20H0z\"/><path fill=\"#d9143a\" d=\"M0 10h30v10H0z\"/>"], [59, 115, 0.26, "Morocco", "<path fill=\"#c1272d\" d=\"M0 0h30v20H0z\"/><path fill=\"none\" stroke=\"#0a6a38\" stroke-width=\"1.200\" d=\"M15 4.500l3.200 9.900-8.400-6.100h10.400l-8.400 6.100z\"/>"]];
  function abMap(box, p) {
    const svg = box.querySelector('#abMap'), g = svg.querySelector('.ab-rt2'), H = [317, 150];
    if (!g.childNodes.length) g.innerHTML = AB_TO.map(([x, y, bend]) => { const l = Math.hypot(x - H[0], y - H[1]); return `<path pathLength="1" d="M${H}Q${(x + H[0]) / 2} ${(y + H[1]) / 2 - l * bend} ${x} ${y}"/><circle cx="${x}" cy="${y}" r="5.5"/>`; }).join('');
    if (!box.querySelector('.ab-ct')) box.insertAdjacentHTML('beforeend', AB_TO.map(([x, y, , name, art]) => `<span class="ab-ct" style="left:${x / 6.3}%;top:${y / 4.32}%"><svg viewBox="0 0 30 20">${art}</svg>${name}</span>`).join(''));
    const k = Math.min(AB_TO.length - 1, Math.floor(p)), f = Math.min(1, p - k), e = f < 0.5 ? 2 * f * f : 1 - 2 * (1 - f) * (1 - f);
    g.querySelectorAll('path').forEach((a, i) => { a.style.strokeDashoffset = i < k ? 0 : i > k ? 1 : 1 - e; a.style.opacity = i > k || (i === k && !e) ? 0 : 1; });
    g.querySelectorAll('circle').forEach((c, i) => c.setAttribute('class', i < k || (i === k && e > 0.97) ? 'on' : ''));
    const a = g.querySelectorAll('path')[k], q = a.getPointAtLength(a.getTotalLength() * e);
    const lt = svg.querySelector('.ab-lt'); lt.setAttribute('transform', `translate(${q.x} ${q.y})`); lt.style.opacity = e > 0.03 && e < 0.97 ? 1 : 0;
box.querySelectorAll('.ab-ct').forEach((c, i) => c.classList.toggle('on', i < k || (i === k && e > 0.93)));
  }

  // About page: the laptop walks the order route, one step at a time
  function abWay() {
    const box = document.getElementById('abWay'); if (!box) return;
    const hl = document.getElementById('abHl');
    const mp = hl.querySelector('.ab-mp'), all = AB_TO.length;
    abMap(mp, all);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      let on = false, was = 0, m = 0;
      abMap(mp, 0);
      new IntersectionObserver((x) => { on = x[0].isIntersecting; }, { threshold: 0.3 }).observe(mp);
      const run = (now) => {
        if (!mp.isConnected) return;
        if (on && was) { m += Math.min(60, now - was); const n = m / 1800, k = Math.floor(n); if (n > all + 2) m = 0; else abMap(mp, k >= all ? all : k + Math.min(1, (n - k) * 1.6)); }
        was = now; requestAnimationFrame(run);
      };
      requestAnimationFrame(run);
      hl.classList.add('wait');
      const o = new IntersectionObserver((x) => { if (x[0].isIntersecting) { hl.classList.replace('wait', 'go'); o.disconnect(); } }, { threshold: 0.6 });
      o.observe(hl);
    }
    const li = [...box.querySelectorAll('li')], sc = [...box.querySelectorAll('.sc > g')], last = li.length - 1;
    let n = 0, seen = false, t = 0;
    const go = (k) => {
      n = k;
      box.style.setProperty('--h', li[last].offsetTop + 'px'); box.style.setProperty('--y', li[k].offsetTop + 'px');
      li.forEach((e, i) => { e.classList.toggle('dn', i < k); e.classList.toggle('on', i === k); });
      sc.forEach((e, i) => e.classList.toggle('on', i === k));
      box.classList.toggle('pk', k >= last - 1); box.classList.toggle('fin', k === last);
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { go(last); return; }
    go(0);
    const tick = () => { if (!box.isConnected) return; if (seen) go(n === last ? 0 : n + 1); t = setTimeout(tick, n === last ? 3200 : 1700); };
    t = setTimeout(tick, 1700);
    new IntersectionObserver((x) => { seen = x[0].isIntersecting; }, { threshold: 0.25 }).observe(box);
  }

  // ---------- router ----------
  function render() {
    closeLightbox();
    const url = new URL(location.href);
    const path = url.pathname.replace(/\/index\.html$/, '/').replace(/\/+$/, '') || '/';
    let nav = 'home'; let html;
    document.title = 'Wholesale Business Laptops in Sharjah | ' + (S.settings.companyName || 'CTG Click Shop UAE');
    if (path === '/') html = home();
    else if (path === '/stock') { nav = 'stock'; html = stock(url.searchParams); }
    else if (path.startsWith('/p/')) { nav = 'stock'; html = product(decodeURIComponent(path.slice(3))); }
    else if (path === '/sourcing') { nav = 'sourcing'; html = sourcing(url.searchParams); }
    else if (path === '/videos') { html = videosPage(); }
    else if (path === '/about') { nav = 'about'; html = about(); document.title = 'About Us — Muhammed Rashadul Alam, Founder & CEO | ' + (S.settings.companyName || 'CTG Click Shop UAE'); }
    else if (path === '/quality') { nav = 'quality'; html = quality(); }
    else if (path === '/how-it-works') { nav = 'how'; html = how(); }
    else if (path === '/privacy') { nav = ''; html = privacy(); document.title = 'Privacy Policy | ' + (S.settings.companyName || 'CTG Click Shop UAE'); }
    else html = `<div class="wrap"><div class="empty" style="margin-top:30px">Page not found. <a href="/" data-link style="color:var(--accent);font-weight:700">Go home</a></div></div>`;
    const tt = path.startsWith('/p/') ? title(S.products.find((x) => x.slug === decodeURIComponent(path.slice(3))) || {}) : { '/stock': 'Ready Stock', '/sourcing': 'Sourcing Request', '/quality': 'Quality & QC', '/how-it-works': 'How It Works', '/videos': 'Inside Dubai Warehouses' }[path];
    if (tt) document.title = `${tt} | ${S.settings.companyName || 'CTG Click Shop UAE'}`;
    app.innerHTML = html;
    document.body.classList.toggle('pg-stock', path === '/stock');
    document.body.classList.toggle('pg-about', path === '/about');
    if (path === '/about') requestAnimationFrame(abWay);
    document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('on', a.dataset.nav === nav));
    document.getElementById('nav').classList.remove('open'); document.getElementById('menuBtn').setAttribute('aria-expanded', 'false');
    if (path.startsWith('/p/') && PP && PP.p) { ppMedia(); if (isPart(PP.p)) partBuy(); else ppGrade(); }
    catBar(); railsInit();
    setWaLinks(); enqBar(path === '/' || path === '/stock'); if (typeof onScroll === 'function') onScroll();
    const nc = document.getElementById('navCount'); if (nc) { const n = S.products.length; nc.hidden = !n; nc.innerHTML = `<i></i>${n}`; nc.title = `${n} lot${n === 1 ? '' : 's'} in stock`; }
    track.view(); if (path === '/stock') track.search(url.searchParams.get('q') || '');
  }
  // category bar: left/right arrows + edge fade when more categories are hidden; mouse wheel scrolls it sideways
  function catArrows() {
    const sp = document.getElementById('seriesPills'); if (!sp) return;
    const box = sp.parentElement; const max = sp.scrollWidth - sp.clientWidth;
    box.classList.toggle('can-l', sp.scrollLeft > 4); box.classList.toggle('can-r', sp.scrollLeft < max - 4);
  }
  function catBar() {
    const sp = document.getElementById('seriesPills'); if (!sp) return;
    const on = sp.querySelector('.pill.on:not(.vidpill)');
    if (on && on.offsetLeft + on.offsetWidth > sp.clientWidth) sp.scrollLeft = on.offsetLeft - sp.clientWidth / 2 + on.offsetWidth / 2;
    sp.addEventListener('scroll', catArrows, { passive: true });
    sp.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || sp.scrollWidth <= sp.clientWidth) return;
      const max = sp.scrollWidth - sp.clientWidth;
      if ((e.deltaY < 0 && sp.scrollLeft <= 0) || (e.deltaY > 0 && sp.scrollLeft >= max)) return;
      e.preventDefault(); sp.scrollLeft += e.deltaY;
    }, { passive: false });
    catArrows();
  }
  window.addEventListener('resize', () => { catArrows(); document.querySelectorAll('.rail').forEach(railArrows); });
  let enqShow = false;
  function enqBar(show) {
    if (show !== undefined) enqShow = show;
    let bar = document.getElementById('enqBar');
    if (!enqShow) { if (bar) bar.remove(); document.body.classList.remove('has-enq'); return; }
    const lots = [...ENQ].map((s) => S.products.find((p) => p.slug === s)).filter(Boolean);
    if (lots.length !== ENQ.size) { ENQ.clear(); lots.forEach((p) => ENQ.add(p.slug)); saveEnq(); }
    if (!lots.length) { if (bar) bar.remove(); document.body.classList.remove('has-enq'); return; }
    if (!bar) { bar = document.createElement('div'); bar.id = 'enqBar'; bar.className = 'enq-bar'; document.body.appendChild(bar); }
    document.body.classList.add('has-enq');
    const msg = [`Hello ${S.settings.companyName || 'CTG Click Shop UAE'},`, `I'd like wholesale prices for these ${lots.length} lots:`, '',
      ...lots.map((p, i) => `${i + 1}. ${title(p)} — ${specChips(p).join(' / ')}\n   ${pageURL(p.slug)}`),
      '', lots.some(isPart) ? 'Grade / speed / health and quantity per lot: ' : 'Grade and quantity per lot: ', 'Please confirm availability and price.'].join('\n');
    const wa = waLink(msg);
    bar.innerHTML = `<div class="eb-info"><b>${lots.length}</b><span>lot${lots.length > 1 ? 's' : ''} selected</span><span class="eb-names">${lots.map((p) => esc(title(p))).join(' · ')}</span></div>
      <button class="eb-clear" data-enqclear>Clear</button>
      ${wa ? `<a class="eb-go" href="${esc(wa)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>Get prices for ${lots.length} lot${lots.length > 1 ? 's' : ''}</a>` : ''}`;
  }
  function go(href, replace) {
    if (replace) history.replaceState(null, '', href); else history.pushState(null, '', href);
    render(); if (!replace) window.scrollTo(0, 0);
  }

  // header shadow once the page scrolls
  const topEl = document.querySelector('.top');
  const onScroll = () => {
    if (topEl) topEl.classList.toggle('scrolled', window.scrollY > 8);
    const cs = document.getElementById('catStick');
    if (cs && topEl) { const stuck = cs.getBoundingClientRect().top <= (document.body.classList.contains('pg-stock') ? 0 : topEl.offsetHeight) + 1; cs.classList.toggle('stuck', stuck); topEl.classList.toggle('flat', stuck); }
  };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // ---------- events ----------
  document.addEventListener('click', (e) => {
    const vb = e.target.closest('[data-vid]');
    if (vb) { openVid(vb.dataset.vid); return; }
    if (e.target.closest('[data-vclose]') || e.target.id === 'vm') closeVid();
    const a = e.target.closest('a[data-link]');
    if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); go(a.getAttribute('href')); return; }
    const pk = e.target.closest('[data-pick]');
    if (pk) {
      const s = pk.dataset.pick; if (ENQ.has(s)) ENQ.delete(s); else ENQ.add(s); saveEnq();
      const on = ENQ.has(s); pk.classList.toggle('on', on); pk.setAttribute('aria-pressed', on); pk.querySelector('.pk-t').textContent = on ? 'Added' : 'Select';
      enqBar(); return;
    }
    if (e.target.closest('[data-enqclear]')) { ENQ.clear(); saveEnq(); document.querySelectorAll('[data-pick].on').forEach((b) => { b.classList.remove('on'); b.setAttribute('aria-pressed', false); b.querySelector('.pk-t').textContent = 'Select'; }); enqBar(); return; }
    if (e.target.closest('[data-more]')) { document.getElementById('seriesPills').classList.add('show-more'); e.target.closest('[data-more]').remove(); catArrows(); return; }
    const ra = e.target.closest('[data-rs]');
    if (ra) { const r = ra.parentElement.querySelector('.rail'); const c = r && r.querySelector('.card, .vcard'); if (r) r.scrollBy({ left: +ra.dataset.rs * Math.max(c ? c.offsetWidth + 14 : 200, r.clientWidth - (c ? c.offsetWidth : 0)), behavior: 'smooth' }); return; }
    const ca = e.target.closest('[data-cs]');
    if (ca) { const sp = document.getElementById('seriesPills'); if (sp) sp.scrollBy({ left: +ca.dataset.cs * Math.max(160, sp.clientWidth * 0.7), behavior: 'smooth' }); return; }
    if (PP && PP.pt && partClick(e)) return;
    const gb = e.target.closest('[data-grade]');
    if (gb && PP) { PP.grade = gb.dataset.grade; PP.qty = PP.p.grades[PP.grade].moq || 1; ppGrade(); return; }
    const oo = e.target.closest('[data-optout]'); if (oo) { location.href = `/privacy?me=${oo.dataset.optout}`; return; }
    if (e.target.closest('[data-copyspec]') && PP) {
      const b = e.target.closest('[data-copyspec]'); const t = specText(PP.p);
      const done = () => { const s = b.querySelector('span'); s.textContent = 'Copied ✓'; setTimeout(() => { s.textContent = 'Copy specs'; }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, () => window.prompt('Copy:', t)); else window.prompt('Copy:', t);
      return;
    }
    if (e.target.closest('[data-sharespec]') && PP) {
      const t = specText(PP.p);
      if (navigator.share) navigator.share({ title: title(PP.p), text: t }).catch(() => {});
      else window.open(`https://wa.me/?text=${encodeURIComponent(t)}`, '_blank', 'noopener');
      return;
    }
    if (e.target.closest('[data-cmp]') && PP) { PP.cmp = !PP.cmp; ppGrade(); return; }
    const yp = e.target.closest('[data-ytplay]');
    if (yp) { const id = yp.dataset.ytplay; yp.outerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&color=white" title="Lot video" style="width:100%;height:100%;border:0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`; const k = document.getElementById('galKind'); if (k) k.textContent = ''; return; }
    const sb = e.target.closest('[data-step]');
    if (sb && PP) { const L = PP.media.length; PP.mi = (PP.mi + Number(sb.dataset.step) + L) % L; ppMedia(); return; }
    if (e.target.closest('[data-zoom]') && PP) { openLightbox(); return; }
    if (e.target.closest('[data-lbclose]') || e.target.classList.contains('lb')) { closeLightbox(); return; }
    const lbs = e.target.closest('[data-lbstep]');
    if (lbs && PP) { lbStep(Number(lbs.dataset.lbstep)); return; }
    const mb = e.target.closest('[data-mi]');
    if (mb && PP) { PP.mi = Number(mb.dataset.mi); ppMedia(); return; }
    const ddo = e.target.closest('[data-ddo]');
    if (ddo && PP) { const [kind, id] = ddo.dataset.ddo.split(':'); addonsFor(PP.p).filter((a) => a.kind === kind).forEach((a) => { delete PP.add[a.id]; }); if (id) PP.add[id] = 1; PP.dd = ''; ppBuy(); return; }
    const ddb = e.target.closest('[data-dd]');
    if (ddb && PP) { PP.dd = PP.dd === ddb.dataset.dd ? '' : ddb.dataset.dd; ppBuy(); return; }
    if (PP && PP.dd) { PP.dd = ''; ppBuy(); }
    const qb = e.target.closest('[data-q]');
    if (qb && PP) {
      const g = PP.p.grades[PP.grade]; const step = Number(qb.dataset.q);
      let q = PP.qty + step; q = Math.max(g.moq || 1, q); if (g.stock) q = Math.min(g.stock, q);
      PP.qty = q; ppBuy(); return;
    }
  });
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'qtyIn' || !PP) return;
    const g = PP.p.grades[PP.grade]; const q = Math.floor(Number(e.target.value) || 0);
    const c = document.getElementById('lotCalc'); const t = document.getElementById('lotTot');
    const u = g.price ? g.price + ppAdds().reduce((a, x) => a + x.q * x.price, 0) : 0;
    if (c && t && u) { c.textContent = `${fmt(q)} pcs × ${cur()} ${fmt(u)}`; t.textContent = `${cur()} ${fmt(q * u)}`; }
  });
  document.addEventListener('change', (e) => {
    if (e.target.dataset.pin && PP && PP.pt) { partSetQty(e.target.dataset.pin, Math.floor(Number(e.target.value) || 0)); return; }
    if (e.target.id === 'qtyIn' && PP) { PP.qty = Math.floor(Number(e.target.value) || 0); ppBuy(); }
    const f = e.target.closest('#stockFilters');
    if (f) { const p = new URLSearchParams([...new FormData(f)].filter(([, v]) => v)); go(`/stock${p.toString() ? `?${p}` : ''}`, true); }
  });
  document.addEventListener('submit', async (e) => {
    if (e.target.id === 'homeSearch') { e.preventDefault(); const q = new FormData(e.target).get('q').trim(); go(`/stock${q ? `?q=${encodeURIComponent(q)}` : ''}`); }
    if (e.target.id === 'stockFilters') { e.preventDefault(); const p = new URLSearchParams([...new FormData(e.target)].filter(([, v]) => v)); go(`/stock${p.toString() ? `?${p}` : ''}`, true); }
    if (e.target.id === 'srcForm') {
      e.preventDefault();
      const f = e.target; const d = Object.fromEntries(new FormData(f));
      const box = document.getElementById('srcMsg'); const btn = f.querySelector('button');
      btn.disabled = true;
      try {
        if (!STATIC) {
          const r = await fetch('/api/requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...d, type: 'sourcing' }) });
          const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Could not send');
        }
        const msg = [`Sourcing request — ${S.settings.companyName || 'CTG Click Shop UAE'}`, `Name: ${d.name}${d.company ? ` (${d.company})` : ''}`, `Model: ${d.model}`, d.specs ? `Specs: ${d.specs}` : '', d.grade ? `Grade: ${d.grade}` : '', `Quantity: ${d.quantity} pcs`, d.targetPrice ? `Target: ${cur()} ${d.targetPrice} / unit` : '', d.notes ? `Notes: ${d.notes}` : ''].filter(Boolean).join('\n');
        const href = waLink(msg);
        if (STATIC) {
          if (!href) throw new Error('WhatsApp number not set yet');
          window.open(href, '_blank', 'noopener'); track.wa('', 'Sourcing form');
          box.innerHTML = `<div class="ok-msg">WhatsApp opened with your request. Press send there to reach us. <button type="button" style="border:0;background:none;padding:0;font:inherit;color:inherit;text-decoration:underline;cursor:pointer">Open again →</button></div>`;
          // a button, not a link: Analytics records outbound link addresses and this one holds the buyer's name and notes
          box.querySelector('button').onclick = () => window.open(href, '_blank', 'noopener');
          btn.disabled = false; return;
        }
        box.innerHTML = `<div class="ok-msg">Request received. We will contact you on ${esc(d.contact)}.${href ? ` <a href="${esc(href)}" target="_blank" rel="noopener" style="text-decoration:underline">Also send it on WhatsApp →</a>` : ''}</div>`;
        f.reset();
      } catch (err) { box.innerHTML = `<div class="err-msg">${esc(err.message)}</div>`; }
      btn.disabled = false;
    }
  });
  window.addEventListener('popstate', () => { closeVid(); render(); });
  window.addEventListener('hashchange', () => { if (/^#\//.test(location.hash)) { oldLink(); closeVid(); render(); window.scrollTo(0, 0); } });
  document.getElementById('menuBtn').addEventListener('click', (e) => e.currentTarget.setAttribute('aria-expanded', String(document.getElementById('nav').classList.toggle('open'))));
  document.addEventListener('click', (e) => { // tap outside closes the phone menu
    const n = document.getElementById('nav');
    if (n.classList.contains('open') && !e.target.closest('#nav, #menuBtn')) { n.classList.remove('open'); document.getElementById('menuBtn').setAttribute('aria-expanded', 'false'); }
  });

  // ---------- boot ----------
  // A CDN edge can occasionally serve an empty/broken copy of a data file.
  // Read the site copy first; if it is empty or not valid JSON, fall back to the
  // same file straight from the GitHub repo (CORS-enabled), then retry once.
  const RAW = 'https://raw.githubusercontent.com/rashadulalamovi-jpg/ctg-uae-site/main/docs/data/';
  async function getJSON(url) {
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) throw new Error(r.status);
    const t = await r.text();
    if (!t.trim()) throw new Error('empty');
    return JSON.parse(t);
  }
  async function getData(n) {
    const tries = [`data/${n}.json?v=${Date.now()}`, `${RAW}${n}.json?v=${Date.now()}`, `data/${n}.json?r=${Date.now()}`];
    let err;
    for (const u of tries) { try { return await getJSON(u); } catch (e) { err = e; } }
    throw err;
  }
  function applySite(d) {
    S = d;
    // lots saved before the wording changed
    (S.products || []).forEach((p) => { if (p.part && p.part.condition === 'Pulled · Tested') p.part.condition = 'Original Pulled · Tested'; });
    const s = S.settings || {};
    document.getElementById('footName').textContent = s.companyName || 'CTG Click Shop UAE';
    document.getElementById('footTag').textContent = s.tagline || '';
    if (s.address && !/^sharjah,?\s*(uae|united arab emirates)?$/i.test(s.address.trim())) document.getElementById('footAddr').textContent = s.address;
    document.getElementById('footName2').textContent = s.companyName || 'CTG Click Shop UAE';
    document.getElementById('footYear').textContent = new Date().getFullYear();
    if (s.whatsapp) { const n0 = String(s.whatsapp).replace(/\D/g, ''); const hw = document.getElementById('hdrWaNum'); if (hw) hw.textContent = n0.startsWith('971') && n0.length === 12 ? `+971 ${n0.slice(3, 5)} ${n0.slice(5, 8)} ${n0.slice(8)}` : `+${n0}`; }
    if (s.whatsapp) { const n = String(s.whatsapp).replace(/\D/g, ''); document.getElementById('footWa').textContent = n.startsWith('971') && n.length === 12 ? `+971 ${n.slice(3, 5)} ${n.slice(5, 8)} ${n.slice(8)}` : `+${n}`; }
    if (s.email) { const m = document.getElementById('footMail'); m.href = `mailto:${s.email}`; m.textContent = s.email; m.classList.remove('hidden'); }
    render();
  }
  const shape = (settings, products) => ({ settings: settings || {}, products: (products || []).filter((x) => x.active) });
  const failMsg = () => { app.innerHTML = '<div class="wrap"><div class="empty" style="margin-top:30px">Could not load stock. <a href="" onclick="location.reload();return false">Tap to retry</a></div></div>'; };
  if (STATIC) {
    // 1) instant: stock snapshot built into the page (no network wait)
    const snap = window.CTG_DATA;
    let shown = '';
    const setImg = (im) => { IMGOK = new Set((im && im.ready) || []); };
    if (snap && snap.products) { setImg(snap.img); applySite(shape(snap.settings, snap.products)); shown = JSON.stringify({ settings: snap.settings, products: snap.products, img: snap.img || null }); }
    // 2) background: latest data (Admin saves), re-render only if it changed
    Promise.all([getData('settings'), getData('products'), getData('img').catch(() => (snap && snap.img) || null)])
      .then(([settings, products, img]) => {
        const fresh = JSON.stringify({ settings, products, img });
        if (fresh !== shown) { const y = window.scrollY; setImg(img); applySite(shape(settings, products)); window.scrollTo(0, y); }
      })
      .catch(() => { if (!shown) failMsg(); });
  } else {
    fetch('/api/site').then((r) => r.json()).then(applySite).catch(failMsg);
  }
})();
