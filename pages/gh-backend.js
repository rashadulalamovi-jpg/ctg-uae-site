// GitHub Pages backend for the Admin Panel.
// There is no server on GitHub Pages, so Admin saves go straight into the repo through the GitHub API:
//   docs/data/products.json, docs/data/settings.json, docs/uploads/<file>
// GitHub Pages then rebuilds the site (about 1 minute).
// Login = a fine-grained GitHub token with "Contents: Read and write" on this one repo.
// The token stays only in this browser (localStorage) and is sent only to api.github.com.
(() => {
  const CFG = window.CTG_REPO || { owner: 'rashadulalamovi-jpg', repo: 'ctg-uae-site', branch: 'main', dir: 'docs' };
  const KEY = 'ctg_gh_token';
  const API = `https://api.github.com/repos/${CFG.owner}/${CFG.repo}`;
  const GRADES = ['excellent', 'very_good', 'good'];
  const MAX_FILE = 25 * 1024 * 1024;

  const err = (msg, status) => Object.assign(new Error(msg), { status });
  const token = () => localStorage.getItem(KEY) || '';

  async function gh(path, opts = {}, tk = token()) {
    if (!tk) throw err('Login required', 401);
    const r = await fetch(`${API}${path}`, {
      ...opts,
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${tk}`, 'X-GitHub-Api-Version': '2022-11-28', ...(opts.headers || {}) },
      cache: 'no-store',
    });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) { localStorage.removeItem(KEY); throw err('Token কাজ করছে না বা মেয়াদ শেষ। আবার login করুন।', 401); }
    if (!r.ok) throw err(j.message || `GitHub error ${r.status}`, r.status);
    return j;
  }

  // ---- base64 helpers (UTF-8 safe) ----
  const bytesToB64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };
  const b64ToText = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\n/g, '')), (c) => c.charCodeAt(0)));
  const textToB64 = (t) => bytesToB64(new TextEncoder().encode(t));

  async function readJSON(name) {
    const f = await gh(`/contents/${CFG.dir}/data/${name}?ref=${CFG.branch}`);
    return { value: JSON.parse(b64ToText(f.content)), sha: f.sha };
  }
  async function writeJSON(name, value, sha, message) {
    return gh(`/contents/${CFG.dir}/data/${name}`, {
      method: 'PUT',
      body: JSON.stringify({ message, content: textToB64(`${JSON.stringify(value, null, 2)}\n`), sha, branch: CFG.branch }),
    });
  }

  // ---- same cleaning rules as server.js ----
  const str = (v, max = 500) => String(v ?? '').trim().slice(0, max);
  const num = (v) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : 0; };
  const slugify = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'item';
  const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, '0')).join('');
  // RAM / SSD lots: only known fields are kept; laptops are not touched
  function cleanPart(p) {
    if (!['ram', 'ssd'].includes(p.kind) || !p.part) return {};
    const d = p.part; const n = (x) => ({ price: num(x && x.price), stock: Math.floor(num(x && x.stock)), moq: Math.floor(num(x && x.moq)) });
    return { kind: p.kind, series: 'RAM & SSD', part: { type: str(d.type, 20), size: str(d.size, 20), condition: str(d.condition, 40), mix: { on: !!(d.mix && d.mix.on), ...n(d.mix) }, pickOn: !(d.mix && d.mix.on), rows: (Array.isArray(d.rows) ? d.rows : []).slice(0, 10).map((r) => ({ v: str(r && r.v, 12), mix: !!(r && r.mix), on: !!(r && r.on), ...n(r) })).filter((r) => r.v) } };
  }
  // Home video row: one video as saved from Admin
  function cleanVideo(v) {
    const link = ['product', 'series'].includes(v.link) ? v.link : '';
    return { id: str(v.id, 24) || rid(), url: str(v.url, 200), name: str(v.name, 80), place: str(v.place, 40), month: str(v.month, 20), link, slug: link === 'product' ? str(v.slug, 120) : '', series: link ? str(v.series, 60) : '', pin: !!v.pin, active: v.active !== false };
  }
  function cleanProduct(p, existing) {
    const grades = {};
    for (const g of GRADES) {
      const s = (p.grades && p.grades[g]) || {};
      grades[g] = { enabled: !!s.enabled, price: num(s.price), stock: Math.floor(num(s.stock)), moq: Math.max(1, Math.floor(num(s.moq) || 1)), topCover: str(s.topCover), cPanel: str(s.cPanel), backCover: str(s.backCover), ramSsd: str(s.ramSsd) };
    }
    const media = (arr) => (Array.isArray(arr) ? arr : []).map((u) => str(u, 300)).filter((u) => u.startsWith('uploads/') || /^https:\/\//.test(u)).slice(0, 30);
    return {
      id: existing ? existing.id : rid(), slug: slugify(p.slug || `${p.brand} ${p.model}`),
      brand: str(p.brand, 60), series: str(p.series, 60), model: str(p.model, 120), processor: str(p.processor, 120), ram: str(p.ram, 60), ramType: ['ddr4', 'ddr5', 'soldered'].includes(p.ramType) ? p.ramType : '', ssd: str(p.ssd, 60), screen: str(p.screen, 80), keyboard: str(p.keyboard, 80), notes: str(p.notes, 2000),
      images: media(p.images), videos: media(p.videos), videoDate: (/^\d{4}-\d{2}-\d{2}$/.test(String(p.videoDate || '')) ? String(p.videoDate) : ''), grades, featured: !!p.featured, active: p.active !== false, sample: !!p.sample,
      createdAt: existing ? existing.createdAt : new Date().toISOString(), updatedAt: new Date().toISOString(),
      ...cleanPart(p),
    };
  }

  async function request(url, opts = {}) {
    const method = (opts.method || 'GET').toUpperCase();
    const body = opts.body ? JSON.parse(opts.body) : {};
    const sub = url.replace(/^\/api\/admin\//, '');

    if (sub === 'login') {
      const tk = str(body.password, 300);
      if (!tk) throw err('Token দিন', 400);
      const repo = await gh('', {}, tk).catch((e) => { throw err(e.status === 404 ? 'এই token দিয়ে repo দেখা যাচ্ছে না। Token-এ ctg-uae-site repo দেওয়া আছে কিনা দেখুন।' : e.message, 400); });
      if (!repo.permissions || !repo.permissions.push) throw err('Token-এ "Contents: Read and write" অনুমতি নেই', 400);
      localStorage.setItem(KEY, tk);
      return { ok: true };
    }
    if (sub === 'logout') { localStorage.removeItem(KEY); return { ok: true }; }
    if (sub === 'me') { if (!token()) throw err('Login required', 401); return { ok: true }; }
    if (sub === 'data') {
      const [s, p] = await Promise.all([readJSON('settings.json'), readJSON('products.json')]);
      return { settings: s.value, products: p.value, requests: [] };
    }
    if (sub === 'products' && method === 'POST') {
      if (!str(body.model)) throw err('Model name is required', 400);
      const { value: list, sha } = await readJSON('products.json');
      const idx = body.id ? list.findIndex((x) => x.id === body.id) : -1;
      const prod = cleanProduct(body, idx >= 0 ? list[idx] : null);
      const base = prod.slug; let n = 2;
      while (list.some((x) => x.slug === prod.slug && x.id !== prod.id)) prod.slug = `${base}-${n++}`;
      if (idx >= 0) list[idx] = prod; else list.unshift(prod);
      await writeJSON('products.json', list, sha, `Admin: ${idx >= 0 ? 'update' : 'add'} ${prod.brand} ${prod.model}`);
      return { ok: true, product: prod };
    }
    const del = /^products\/([\w-]+)$/.exec(sub);
    if (del && method === 'DELETE') {
      const { value: list, sha } = await readJSON('products.json');
      const p = list.find((x) => x.id === del[1]);
      await writeJSON('products.json', list.filter((x) => x.id !== del[1]), sha, `Admin: delete ${p ? `${p.brand} ${p.model}` : del[1]}`);
      return { ok: true };
    }
    if (sub === 'videos' && method === 'POST') {
      const { value: cur, sha } = await readJSON('settings.json');
      const list = Array.isArray(cur.videos) ? cur.videos : [];
      let videos;
      if (body.delete) videos = list.filter((x) => x.id !== body.delete);
      else {
        const v = cleanVideo(body.video || {});
        if (!v.name || !v.url) throw err('ভিডিওর নাম আর link দিন', 400);
        const i = list.findIndex((x) => x.id === v.id);
        if (i < 0 && list.length >= 60) throw err('সর্বোচ্চ ৬০টা ভিডিও', 400);
        videos = i >= 0 ? list.map((x) => (x.id === v.id ? v : x)) : [v, ...list];
        if (v.pin) videos = videos.map((x) => (x.id === v.id ? x : { ...x, pin: false }));
      }
      await writeJSON('settings.json', { ...cur, videos }, sha, `Admin: ${body.delete ? 'delete' : 'save'} video`);
      return { ok: true };
    }
    if (sub === 'settings' && method === 'POST') {
      const { value: cur, sha } = await readJSON('settings.json');
      const next = {
        ...cur,
        companyName: str(body.companyName, 80) || cur.companyName, tagline: str(body.tagline, 160), whatsapp: str(body.whatsapp, 20).replace(/\D/g, ''),
        email: str(body.email, 120), address: str(body.address, 200),
        series: (Array.isArray(body.series) ? body.series : cur.series).map((s) => str(s, 60)).filter(Boolean).slice(0, 40),
        spotlight: { enabled: !!(body.spotlight && body.spotlight.enabled), title: str(body.spotlight && body.spotlight.title, 120), text: str(body.spotlight && body.spotlight.text, 400) },
        addons: Array.isArray(body.addons) ? body.addons.slice(0, 12).map((x, i) => ({ id: str(x && x.id, 24) || `a${i}`, name: str(x && x.name, 60), tag: str(x && x.tag, 12), price: num(x && x.price), fits: ['all', 'ddr4', 'ddr5'].includes(x && x.fits) ? x.fits : 'all', kind: ['ram', 'ssd', 'other'].includes(x && x.kind) ? x.kind : 'other', gb: Math.floor(num(x && x.gb)), on: !(x && x.on === false) })).filter((x) => x.name) : cur.addons,
        spotItems: Array.isArray(body.spotItems) ? body.spotItems.slice(0, 4).map((x) => ({ slug: str(x && x.slug, 120), label: ['best', 'new', 'sourcing'].includes(x && x.label) ? x.label : 'best', note: str(x && x.note, 60), eta: str(x && x.eta, 40) })).filter((x) => x.slug) : (cur.spotItems || []),
      };
      await writeJSON('settings.json', next, sha, 'Admin: update settings');
      return { ok: true, settings: next };
    }
    throw err('GitHub সংস্করণে এই কাজটা নেই', 400);
  }

  async function upload(file) {
    const ext = (file.name.match(/\.[a-z0-9]+$/i) || [''])[0].toLowerCase();
    const isVideo = ['.mp4', '.webm', '.mov'].includes(ext);
    if (!['.jpg', '.jpeg', '.png', '.webp', '.gif', '.mp4', '.webm', '.mov'].includes(ext)) throw new Error('শুধু ছবি (jpg, png, webp, gif) বা ভিডিও (mp4, webm, mov)');
    if (file.size > MAX_FILE) throw new Error('২৫ MB-এর বেশি। বড় ভিডিও YouTube-এ দিয়ে link বসান।');
    const name = `${Date.now()}-${rid().slice(0, 8)}${ext}`;
    const b64 = bytesToB64(new Uint8Array(await file.arrayBuffer()));
    await gh(`/contents/${CFG.dir}/uploads/${name}`, { method: 'PUT', body: JSON.stringify({ message: `Admin: upload ${file.name}`, content: b64, branch: CFG.branch }) });
    return { ok: true, url: `uploads/${name}`, kind: isVideo ? 'video' : 'image' };
  }

  // ---- invoices: buyer and bank data, so only ever in a PRIVATE repo ----
  const PRIV = { repo: `${CFG.repo.replace(/-site$/, '')}-private`, file: 'invoices.json' };
  async function ghPriv(path, opts = {}) {
    if (!token()) throw err('Login required', 401);
    const r = await fetch(`https://api.github.com/repos/${CFG.owner}/${PRIV.repo}${path}`, { ...opts, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token()}`, 'X-GitHub-Api-Version': '2022-11-28' }, cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw err(j.message || `GitHub error ${r.status}`, r.status);
    return j;
  }
  const setup = (msg) => Object.assign(err(msg, 400), { setup: true });
  async function checkPriv() {
    const repo = await ghPriv('').catch((e) => { throw e.status === 404 || e.status === 403 ? setup('Private repo পাওয়া যায়নি, অথবা token-এ অনুমতি নেই।') : e; });
    if (repo.private !== true) throw setup(`${PRIV.repo} repo-টা Public, তাই কিছু পাঠানো হয়নি। GitHub-এ ওটা Private করুন।`);
    if (!repo.permissions || !repo.permissions.push) throw setup('Token-এ এই repo-র জন্য "Contents: Read and write" অনুমতি নেই।');
  }
  const priv = {
    repo: PRIV.repo,
    async load() {
      await checkPriv();
      const f = await ghPriv(`/contents/${PRIV.file}`).catch((e) => { if (e.status === 404) return null; throw e; });
      if (!f) return { value: null, sha: undefined };
      const b64 = f.content || (await ghPriv(`/git/blobs/${f.sha}`)).content; // files over 1 MB come without content
      return { value: JSON.parse(b64ToText(b64)), sha: f.sha };
    },
    async save(value, sha) {
      await checkPriv();
      return ghPriv(`/contents/${PRIV.file}`, { method: 'PUT', body: JSON.stringify({ message: 'Save invoices', content: textToB64(`${JSON.stringify(value, null, 1)}\n`), sha }) }).catch((e) => { throw e.status === 403 ? setup('Token-এ এই repo-তে লেখার অনুমতি নেই।') : e; });
    },
  };

  window.CTG_BACKEND = {
    priv,
    request,
    upload,
    loginHelp: `<p class="muted" style="margin-top:-6px;font-size:13.5px">এই সাইট GitHub-এ চলে। Save করলে পরিবর্তন সরাসরি আপনার repo-তে জমা হয়, সাইটে দেখাতে ১–২ মিনিট লাগে।<br>
      Login-এর জন্য একবার একটা GitHub token বানাতে হবে:
      <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener" style="color:var(--accent);font-weight:700">token বানান ↗</a>
      → Repository access: <b>Only select repositories → ${CFG.repo} আর ${PRIV.repo}</b> (invoice-এর জন্য) → Permissions: <b>Contents → Read and write</b> → Generate। Token শুধু এই browser-এ থাকে।</p>`,
  };
})();
