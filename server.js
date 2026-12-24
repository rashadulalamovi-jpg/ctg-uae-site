// CTG Click Shop UAE — B2B laptop stock site
// Zero-dependency Node server: static files, JSON API, admin auth, media upload.
// Run: node server.js   (PORT env optional, default 8080)

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const DATA = path.join(ROOT, 'data');
const UPLOADS = path.join(ROOT, 'uploads');
const PORT = Number(process.env.PORT || 8080);
const MAX_UPLOAD = 200 * 1024 * 1024; // 200 MB per file
const MAX_JSON = 2 * 1024 * 1024;

fs.mkdirSync(DATA, { recursive: true });
fs.mkdirSync(UPLOADS, { recursive: true });

// ---------- storage ----------
const file = (n) => path.join(DATA, n);
function readJSON(name, fallback) {
  try { return JSON.parse(fs.readFileSync(file(name), 'utf8')); } catch { return fallback; }
}
function writeJSON(name, value) {
  const tmp = file(name + '.tmp');
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2));
  fs.renameSync(tmp, file(name));
}

const DEFAULT_SETTINGS = {
  companyName: 'CTG Click Shop UAE',
  tagline: 'B2B laptop stock & sourcing · Sharjah',
  whatsapp: '',            // international format, digits only, e.g. 9715XXXXXXXX
  email: '',
  address: 'Sharjah, United Arab Emirates',
  currency: 'AED',
  series: ['HP EliteBook', 'HP ProBook', 'HP ZBook', 'Dell Latitude', 'Dell Precision', 'Lenovo ThinkPad', 'Microsoft Surface', 'Apple MacBook', 'Mini PC', 'Brand PC', 'Desktop', 'RAM', 'SSD', 'Charger'],
  spotlight: { enabled: true, title: 'Ready stock in Sharjah', text: 'Graded laptops with clear condition details. Choose a lot and enquire on WhatsApp.' },
};
if (!fs.existsSync(file('settings.json'))) writeJSON('settings.json', DEFAULT_SETTINGS);
if (!fs.existsSync(file('products.json'))) writeJSON('products.json', require('./seed.js'));
if (!fs.existsSync(file('requests.json'))) writeJSON('requests.json', []);

// ---------- admin auth ----------
function hashPw(pw, salt) { return crypto.scryptSync(pw, salt, 64).toString('hex'); }
let admin = readJSON('admin.json', null);
if (!admin) {
  const pw = crypto.randomBytes(9).toString('base64url');
  const salt = crypto.randomBytes(16).toString('hex');
  admin = { salt, hash: hashPw(pw, salt) };
  writeJSON('admin.json', admin);
  fs.writeFileSync(path.join(ROOT, 'ADMIN_PASSWORD.txt'),
    `Admin panel: http://localhost:${PORT}/admin\nPassword: ${pw}\n\nChange it from Admin > Settings. Delete this file after you note the password.\n`);
  console.log('First run: admin password written to ADMIN_PASSWORD.txt');
}
const sessions = new Map(); // token -> expiry
function newSession() {
  const t = crypto.randomBytes(24).toString('hex');
  sessions.set(t, Date.now() + 1000 * 60 * 60 * 12);
  return t;
}
function isAdmin(req) {
  const m = /(?:^|;\s*)ctg_admin=([a-f0-9]+)/.exec(req.headers.cookie || '');
  if (!m) return false;
  const exp = sessions.get(m[1]);
  if (!exp || exp < Date.now()) { sessions.delete(m[1]); return false; }
  return true;
}
const loginFails = new Map(); // ip -> {n, until}

// ---------- helpers ----------
function send(res, code, body, headers = {}) {
  const isObj = typeof body === 'object' && !Buffer.isBuffer(body);
  res.writeHead(code, { 'Content-Type': isObj ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8', ...headers });
  res.end(isObj ? JSON.stringify(body) : body);
}
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', (c) => { size += c.length; if (size > limit) { reject(new Error('too_large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
async function readJsonBody(req) {
  const buf = await readBody(req, MAX_JSON);
  return JSON.parse(buf.toString('utf8') || '{}');
}
const slugify = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'item';
const str = (v, max = 500) => String(v ?? '').trim().slice(0, max);
const num = (v) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : 0; };

const GRADES = ['excellent', 'very_good', 'good'];
// RAM / SSD lots: only known fields are kept; laptops are not touched
function cleanPart(p) {
  if (!['ram', 'ssd'].includes(p.kind) || !p.part) return {};
  const d = p.part; const n = (x) => ({ price: num(x && x.price), stock: Math.floor(num(x && x.stock)), moq: Math.floor(num(x && x.moq)) });
  return { kind: p.kind, series: 'RAM & SSD', part: { type: str(d.type, 20), size: str(d.size, 20), condition: str(d.condition, 40), mix: { on: !!(d.mix && d.mix.on), ...n(d.mix) }, pickOn: !(d.mix && d.mix.on), rows: (Array.isArray(d.rows) ? d.rows : []).slice(0, 10).map((r) => ({ v: str(r && r.v, 12), mix: !!(r && r.mix), on: !!(r && r.on), ...n(r) })).filter((r) => r.v) } };
}
// Home video row: one video as saved from Admin
function cleanVideo(v) {
  const link = ['product', 'series'].includes(v.link) ? v.link : '';
  return { id: str(v.id, 24) || crypto.randomBytes(6).toString('hex'), url: str(v.url, 200), name: str(v.name, 80), place: str(v.place, 40), month: str(v.month, 20), link, slug: link === 'product' ? str(v.slug, 120) : '', series: link ? str(v.series, 60) : '', pin: !!v.pin, active: v.active !== false };
}
function cleanProduct(p, existing) {
  const grades = {};
  for (const g of GRADES) {
    const s = (p.grades && p.grades[g]) || {};
    grades[g] = {
      enabled: !!s.enabled,
      price: num(s.price),
      stock: Math.floor(num(s.stock)),
      moq: Math.max(1, Math.floor(num(s.moq) || 1)),
      topCover: str(s.topCover), cPanel: str(s.cPanel), backCover: str(s.backCover), ramSsd: str(s.ramSsd),
    };
  }
  const media = (arr) => (Array.isArray(arr) ? arr : []).map((u) => str(u, 300)).filter((u) => u.startsWith('/uploads/') || /^https:\/\//.test(u)).slice(0, 30);
  return {
    id: existing ? existing.id : crypto.randomBytes(6).toString('hex'),
    slug: slugify(p.slug || `${p.brand} ${p.model}`),
    brand: str(p.brand, 60),
    series: str(p.series, 60),
    model: str(p.model, 120),
    processor: str(p.processor, 120),
    ram: str(p.ram, 60),
    ramType: ['ddr4', 'ddr5', 'soldered'].includes(p.ramType) ? p.ramType : '',
    ssd: str(p.ssd, 60),
    screen: str(p.screen, 80),
    keyboard: str(p.keyboard, 80),
    notes: str(p.notes, 2000),
    images: media(p.images),
    videos: media(p.videos),
    videoDate: (/^\d{4}-\d{2}-\d{2}$/.test(String(p.videoDate || '')) ? String(p.videoDate) : ''),
    grades,
    featured: !!p.featured,
    active: p.active !== false,
    sample: !!p.sample,
    createdAt: existing ? existing.createdAt : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...cleanPart(p),
  };
}
const publicProduct = (p) => p; // all fields are public-safe

// ---------- static ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.ico': 'image/x-icon', '.json': 'application/json' };
function serveFile(req, res, fp) {
  fs.stat(fp, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'Not found');
    const type = MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream';
    const range = req.headers.range;
    if (range && /^bytes=/.test(range)) { // needed for video seeking
      const [s, e] = range.replace('bytes=', '').split('-');
      const start = Number(s) || 0; const end = e ? Math.min(Number(e), st.size - 1) : st.size - 1;
      res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1 });
      return fs.createReadStream(fp, { start, end }).pipe(res);
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Accept-Ranges': 'bytes', 'Cache-Control': fp.startsWith(UPLOADS) ? 'public, max-age=86400' : 'no-cache' });
    fs.createReadStream(fp).pipe(res);
  });
}
function safeJoin(base, p) {
  const fp = path.normalize(path.join(base, decodeURIComponent(p)));
  return fp.startsWith(base) ? fp : null;
}

// ---------- router ----------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  try {
    // ---- public API ----
    if (p === '/api/site' && req.method === 'GET') {
      const s = readJSON('settings.json', DEFAULT_SETTINGS);
      const products = readJSON('products.json', []).filter((x) => x.active).map(publicProduct);
      return send(res, 200, { settings: s, products });
    }
    if (p === '/api/requests' && req.method === 'POST') {
      const b = await readJsonBody(req);
      if (!str(b.name) || !str(b.contact) || !str(b.model)) return send(res, 400, { error: 'Name, contact and model are required' });
      const list = readJSON('requests.json', []);
      const r = { id: crypto.randomBytes(6).toString('hex'), type: str(b.type, 20) || 'sourcing', name: str(b.name, 120), company: str(b.company, 120), contact: str(b.contact, 120), country: str(b.country, 80), model: str(b.model, 200), specs: str(b.specs, 1000), grade: str(b.grade, 40), quantity: Math.floor(num(b.quantity)), targetPrice: str(b.targetPrice, 60), notes: str(b.notes, 2000), status: 'new', createdAt: new Date().toISOString() };
      list.unshift(r); writeJSON('requests.json', list.slice(0, 5000));
      return send(res, 200, { ok: true, id: r.id });
    }

    // ---- admin auth ----
    if (p === '/api/admin/login' && req.method === 'POST') {
      const ip = req.socket.remoteAddress;
      const f = loginFails.get(ip);
      if (f && f.until > Date.now()) return send(res, 429, { error: 'Too many attempts. Try again in a few minutes.' });
      const b = await readJsonBody(req);
      const ok = crypto.timingSafeEqual(Buffer.from(hashPw(str(b.password, 200), admin.salt), 'hex'), Buffer.from(admin.hash, 'hex'));
      if (!ok) {
        const n = (f ? f.n : 0) + 1;
        loginFails.set(ip, { n, until: n >= 5 ? Date.now() + 5 * 60 * 1000 : 0 });
        return send(res, 401, { error: 'Wrong password' });
      }
      loginFails.delete(ip);
      const t = newSession();
      return send(res, 200, { ok: true }, { 'Set-Cookie': `ctg_admin=${t}; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200` });
    }
    if (p === '/api/admin/logout' && req.method === 'POST') {
      const m = /(?:^|;\s*)ctg_admin=([a-f0-9]+)/.exec(req.headers.cookie || '');
      if (m) sessions.delete(m[1]);
      return send(res, 200, { ok: true }, { 'Set-Cookie': 'ctg_admin=; Path=/; Max-Age=0' });
    }
    if (p.startsWith('/api/admin/')) {
      if (!isAdmin(req)) return send(res, 401, { error: 'Login required' });
      const sub = p.slice('/api/admin/'.length);

      if (sub === 'me') return send(res, 200, { ok: true });
      if (sub === 'data' && req.method === 'GET') {
        return send(res, 200, { settings: readJSON('settings.json', DEFAULT_SETTINGS), products: readJSON('products.json', []), requests: readJSON('requests.json', []) });
      }
      if (sub === 'products' && req.method === 'POST') {
        const b = await readJsonBody(req);
        if (!str(b.model)) return send(res, 400, { error: 'Model name is required' });
        const list = readJSON('products.json', []);
        const idx = b.id ? list.findIndex((x) => x.id === b.id) : -1;
        const prod = cleanProduct(b, idx >= 0 ? list[idx] : null);
        // keep slug unique
        let base = prod.slug, n = 2;
        while (list.some((x) => x.slug === prod.slug && x.id !== prod.id)) prod.slug = `${base}-${n++}`;
        if (idx >= 0) list[idx] = prod; else list.unshift(prod);
        writeJSON('products.json', list);
        return send(res, 200, { ok: true, product: prod });
      }
      const delM = /^products\/([a-f0-9]+)$/.exec(sub);
      if (delM && req.method === 'DELETE') {
        const list = readJSON('products.json', []);
        writeJSON('products.json', list.filter((x) => x.id !== delM[1]));
        return send(res, 200, { ok: true });
      }
      if (sub === 'videos' && req.method === 'POST') {
        const b = await readJsonBody(req);
        const cur = readJSON('settings.json', DEFAULT_SETTINGS);
        const list = Array.isArray(cur.videos) ? cur.videos : [];
      let videos;
      if (b.delete) videos = list.filter((x) => x.id !== b.delete);
      else {
        const v = cleanVideo(b.video || {});
        if (!v.name || !v.url) return send(res, 400, { error: 'Name and link are required' });
        const i = list.findIndex((x) => x.id === v.id);
        if (i < 0 && list.length >= 60) return send(res, 400, { error: 'Too many videos' });
        videos = i >= 0 ? list.map((x) => (x.id === v.id ? v : x)) : [v, ...list];
        if (v.pin) videos = videos.map((x) => (x.id === v.id ? x : { ...x, pin: false }));
      }
        writeJSON('settings.json', { ...cur, videos });
        return send(res, 200, { ok: true });
      }
      if (sub === 'settings' && req.method === 'POST') {
        const b = await readJsonBody(req);
        const cur = readJSON('settings.json', DEFAULT_SETTINGS);
        const next = {
          ...cur,
          companyName: str(b.companyName, 80) || cur.companyName,
          tagline: str(b.tagline, 160),
          whatsapp: str(b.whatsapp, 20).replace(/\D/g, ''),
          email: str(b.email, 120),
          address: str(b.address, 200),
          series: (Array.isArray(b.series) ? b.series : cur.series).map((s) => str(s, 60)).filter(Boolean).slice(0, 40),
          spotlight: { enabled: !!(b.spotlight && b.spotlight.enabled), title: str(b.spotlight && b.spotlight.title, 120), text: str(b.spotlight && b.spotlight.text, 400) },
        addons: Array.isArray(b.addons) ? b.addons.slice(0, 12).map((x, i) => ({ id: str(x && x.id, 24) || `a${i}`, name: str(x && x.name, 60), tag: str(x && x.tag, 12), price: num(x && x.price), fits: ['all', 'ddr4', 'ddr5'].includes(x && x.fits) ? x.fits : 'all', kind: ['ram', 'ssd', 'other'].includes(x && x.kind) ? x.kind : 'other', gb: Math.floor(num(x && x.gb)), on: !(x && x.on === false) })).filter((x) => x.name) : cur.addons,
        spotItems: Array.isArray(b.spotItems) ? b.spotItems.slice(0, 4).map((x) => ({ slug: str(x && x.slug, 120), label: ['best', 'new', 'sourcing'].includes(x && x.label) ? x.label : 'best', note: str(x && x.note, 60), eta: str(x && x.eta, 40) })).filter((x) => x.slug) : (cur.spotItems || []),
        };
        writeJSON('settings.json', next);
        return send(res, 200, { ok: true, settings: next });
      }
      if (sub === 'password' && req.method === 'POST') {
        const b = await readJsonBody(req);
        const pw = str(b.password, 200);
        if (pw.length < 8) return send(res, 400, { error: 'Use at least 8 characters' });
        const salt = crypto.randomBytes(16).toString('hex');
        admin = { salt, hash: hashPw(pw, salt) };
        writeJSON('admin.json', admin);
        return send(res, 200, { ok: true });
      }
      const reqM = /^requests\/([a-f0-9]+)$/.exec(sub);
      if (reqM && req.method === 'POST') {
        const b = await readJsonBody(req);
        const list = readJSON('requests.json', []);
        const r = list.find((x) => x.id === reqM[1]);
        if (!r) return send(res, 404, { error: 'Not found' });
        if (b.delete) writeJSON('requests.json', list.filter((x) => x.id !== reqM[1]));
        else { r.status = ['new', 'contacted', 'quoted', 'closed'].includes(b.status) ? b.status : r.status; writeJSON('requests.json', list); }
        return send(res, 200, { ok: true });
      }
      if (sub === 'upload' && req.method === 'POST') {
        const name = str(url.searchParams.get('name'), 120);
        const ext = path.extname(name).toLowerCase();
        if (!['.jpg', '.jpeg', '.png', '.webp', '.gif', '.mp4', '.webm', '.mov'].includes(ext)) return send(res, 400, { error: 'Only images (jpg, png, webp, gif) and videos (mp4, webm, mov)' });
        const buf = await readBody(req, MAX_UPLOAD);
        const out = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
        fs.writeFileSync(path.join(UPLOADS, out), buf);
        return send(res, 200, { ok: true, url: `/uploads/${out}`, kind: ['.mp4', '.webm', '.mov'].includes(ext) ? 'video' : 'image' });
      }
      return send(res, 404, { error: 'Unknown admin endpoint' });
    }
    if (p.startsWith('/api/')) return send(res, 404, { error: 'Not found' });

    // ---- files ----
    if (p.startsWith('/uploads/')) {
      const fp = safeJoin(UPLOADS, p.slice('/uploads/'.length));
      return fp ? serveFile(req, res, fp) : send(res, 404, 'Not found');
    }
    if (p === '/admin' || p.startsWith('/admin/')) return serveFile(req, res, path.join(PUBLIC, 'admin.html'));
    const fp = safeJoin(PUBLIC, p === '/' ? 'index.html' : p.slice(1));
    if (fp && fs.existsSync(fp) && fs.statSync(fp).isFile()) return serveFile(req, res, fp);
    // SPA fallback for /stock, /p/<slug>, /sourcing, /quality, /how-it-works, /series/<name>
    return serveFile(req, res, path.join(PUBLIC, 'index.html'));
  } catch (e) {
    if (e.message === 'too_large') return send(res, 413, { error: 'File too large' });
    if (e instanceof SyntaxError) return send(res, 400, { error: 'Bad JSON' });
    console.error(e);
    return send(res, 500, { error: 'Server error' });
  }
});

server.listen(PORT, () => console.log(`CTG Click Shop UAE running at http://localhost:${PORT}  (admin: /admin)`));
