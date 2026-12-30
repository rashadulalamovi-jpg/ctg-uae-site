// CTG Click Shop UAE — Admin Panel
(() => {
  const GRADES = [{ key: 'excellent', label: 'Excellent — Grade A' }, { key: 'very_good', label: 'Very Good — Grade B' }, { key: 'good', label: 'Good — Grade C' }];
  const GD = window.GRADE_DEFAULTS || {};
  const COND = [['topCover', 'Top Cover'], ['cPanel', 'C-Panel'], ['backCover', 'Back Cover'], ['ramSsd', 'RAM & SSD']];
  const root = document.getElementById('admin');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Google Drive share link -> light thumbnail URL at the needed width (keeps the site fast)
  const driveId = (u) => { const m = /(?:drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=|thumbnail\?id=)|docs\.google\.com\/uc\?(?:export=\w+&)?id=|lh3\.googleusercontent\.com\/d\/)([\w-]{20,})/.exec(u || ''); return m ? m[1] : ''; };
  const imgSrc = (u, w = 1600) => { const id = driveId(u); if (!id) return u; if (BE_STATIC && (IMGST.ready || []).includes(id)) return `img/${id}-${w <= 200 ? 200 : w <= 600 ? 600 : 1200}.webp`; return `https://lh3.googleusercontent.com/d/${id}=w${w}`; };
  const BE_STATIC = !!window.CTG_BACKEND;
  const ytId = (u) => { const m = /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/.exec(u || ''); return m ? m[1] : ''; };
  let D = { settings: {}, products: [], requests: [] };
  // Drive photo status from GitHub's copier (docs/data/img.json): ready = fast site copy made, private = customers cannot see it
  let IMGST = { ready: [], private: [] };
  async function loadImgStatus() {
    if (!BE) return;
    for (const u of [`data/img.json?v=${Date.now()}`, `https://raw.githubusercontent.com/rashadulalamovi-jpg/ctg-uae-site/main/docs/data/img.json?v=${Date.now()}`]) {
      try { const r = await fetch(u, { cache: 'no-store' }); if (r.ok) { IMGST = await r.json(); return; } } catch { /* try next */ }
    }
  }
  const driveBadge = (u) => {
    const id = driveId(u); if (!id) return '';
    if ((IMGST.private || []).includes(id)) return '<span class="k bad" title="Drive-এ Share → General access → Anyone with the link করুন">PRIVATE · ক্রেতা দেখবে না</span>';
    if ((IMGST.ready || []).includes(id)) return '<span class="k ok">DRIVE ✓ দ্রুত</span>';
    return '<span class="k">DRIVE · Save-এর ১–২ মিনিট পর দ্রুত হবে</span>';
  };
  let tab = 'products';
  let spot = null;
  let vid = null; // video being edited (Videos tab)
  let adDraft = null; // add-ons draft (Settings)
  const DEF_ADDONS = [{ id: 'ram4', name: '8GB RAM', tag: 'DDR4', price: 100, fits: 'ddr4', kind: 'ram', gb: 8 }, { id: 'ram5', name: '8GB RAM', tag: 'DDR5', price: 350, fits: 'ddr5', kind: 'ram', gb: 8 }, { id: 'ssd256', name: '256GB SSD', tag: '', price: 95, fits: 'all', kind: 'ssd', gb: 256 }]; // spotlight draft: { enabled, items: [{ slug, label, note, eta }] }
  let editing = null; // product draft
  let dirty = false;

  // On GitHub Pages there is no server: window.CTG_BACKEND (gh-backend.js) answers the same /api/admin/* calls via the GitHub API
  const BE = window.CTG_BACKEND || null;
  const siteLink = (slug) => `/p/${slug}`;
  const api = async (url, opts = {}) => {
    if (BE) {
      try { return await BE.request(url, opts); } catch (e) { if (e.status === 401 && !url.endsWith('/login')) showLogin(); throw e; }
    }
    const r = await fetch(url, { credentials: 'same-origin', ...opts, headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) } });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && !url.endsWith('/login')) { showLogin(); throw new Error('Login required'); }
    if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
    return j;
  };
  function toast(msg, err) {
    const t = document.createElement('div'); t.className = `toast ${err ? 'err' : ''}`; t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
  }

  // ---------- login ----------
  function showLogin() {
    document.getElementById('tabs').classList.add('hidden');
    document.getElementById('logoutBtn').classList.add('hidden');
    root.innerHTML = `<div class="wrap"><div class="panel login">
      <h2 style="margin-top:0">Admin login</h2>
      ${BE ? BE.loginHelp : '<p class="muted" style="margin-top:-6px">প্রথমবার: password আছে <code>ADMIN_PASSWORD.txt</code> file-এ।</p>'}
      <form class="form" id="loginForm"><label class="f">${BE ? 'GitHub token' : 'Password'}<input type="password" name="password" autocomplete="current-password" required></label>
      <div id="loginMsg"></div><button class="btn accent block">Log in</button></form></div></div>`;
  }
  async function boot() {
    try { await api('/api/admin/me'); } catch { return; }
    document.getElementById('tabs').classList.remove('hidden');
    document.getElementById('logoutBtn').classList.remove('hidden');
    await load();
  }
  async function load() {
    D = await api('/api/admin/data');
    D.products.forEach((p) => { if (p.part && p.part.condition === 'Pulled · Tested') p.part.condition = 'Original Pulled · Tested'; }); // older wording
    loadImgStatus().then(() => render());
    if (BE) { const rt = document.querySelector('#tabs [data-tab="requests"]'); if (rt) rt.remove(); }
    const n = D.requests.filter((r) => r.status === 'new').length;
    const c = document.getElementById('reqCnt'); if (c) { c.textContent = n; c.classList.toggle('hidden', !n); }
    render();
  }

  // ---------- products ----------
  const blank = () => ({
    id: '', brand: '', series: '', model: '', processor: '', ram: '', ssd: '', screen: '', keyboard: 'US English', notes: '',
    images: [], videos: [], videoDate: '', ramType: '', featured: false, active: true, sample: false,
    grades: Object.fromEntries(GRADES.map((g) => [g.key, { enabled: true, price: 0, stock: 0, moq: 5, topCover: '', cPanel: '', backCover: '', ramSsd: '', ...(GD[g.key] || {}) }])),
  });
  const clone = (o) => JSON.parse(JSON.stringify(o));

  // ---------- RAM / SSD (wholesale lots, separate from laptop add-ons) ----------
  const PART = {
    ram: { label: 'RAM', opt: 'Speed', unit: ' MHz', types: ['DDR4', 'DDR5'], sizes: ['8GB', '16GB'], conds: ['Original Used', 'Original Pulled · Tested', 'New'], brands: ['Samsung', 'SK Hynix', 'Micron', 'Kingston', 'Crucial'],
      opts: { DDR4: ['2400', '2666', '3200'], DDR5: ['4800', '5600'] }, off: ['2400'], pick: 'Choose speed', all: 'সব speed' },
    ssd: { label: 'SSD', opt: 'Minimum health', unit: '%+', types: ['NVMe', 'SATA'], sizes: ['256GB', '512GB'], conds: ['Original Pulled · Tested', 'Original Used', 'New'], brands: ['Samsung', 'SK Hynix', 'Micron', 'Kioxia', 'WD', 'Intel'],
      opts: { NVMe: ['90', '80', '70'], SATA: ['90', '80', '70'] }, off: [], pick: 'Choose minimum health', all: 'সব health' },
  };
  const partRowsNew = (kind, type) => PART[kind].opts[type].map((v) => { const on = !PART[kind].off.includes(v); return { v, mix: on, on, price: 0, stock: 0, moq: 0 }; });
  function blankPart(kind) {
    const P = PART[kind]; const p = blank(); GRADES.forEach((g) => { p.grades[g.key].enabled = false; });
    return { ...p, kind, series: 'RAM & SSD', keyboard: '', part: { type: P.types[0], size: P.sizes[0], condition: P.conds[0], mix: { on: kind === 'ram', price: 0, stock: 0, moq: 0 }, pickOn: kind !== 'ram', rows: partRowsNew(kind, P.types[0]) } };
  }
  // Mixed Lot and Choose Speed are two separate products, so the name says which one it is
  const partName = (p) => `${p.part.size} ${p.part.type} ${p.kind === 'ram' ? 'Laptop RAM' : 'SSD'}${p.part.mix.on ? ' – Mixed Lot' : p.kind === 'ram' ? ' – Choose Speed' : ''}`;
  const kindTabs = (k) => (editing.id ? '' : `<div class="ktabs">${[['', 'Laptop'], ['ram', 'RAM'], ['ssd', 'SSD']].map(([v, l]) => `<button type="button" data-kind="${v}" class="${(k || '') === v ? 'on' : ''}">${l}</button>`).join('')}</div>`);
  const psel = (path, label, list, val) => `<label class="f">${label}<select data-f="${path}">${[...new Set([...list, val].filter(Boolean))].map((x) => `<option ${x === val ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`;
  function partEditor(p) {
    const P = PART[p.kind]; const d = p.part; const nm = (path, val, ph) => `<input data-f="${path}" type="number" min="0" step="1" value="${val || ''}" placeholder="${ph}" aria-label="${ph}">`;
    return `
    <div class="sec">
      <h3>${p.id ? `Edit: ${esc(p.brand)} ${esc(p.model)}` : 'New product'} <small>${p.id ? `<a href="${siteLink(esc(p.slug))}" target="_blank" style="color:var(--accent);font-weight:700">View on site ↗</a>` : ''}</small></h3>
      ${kindTabs(p.kind)}
      <div class="r4">
        ${psel('part.type', `${P.label} type`, P.types, d.type)}
        ${psel('part.size', 'Size (প্রতি পিস)', P.sizes, d.size)}
        <label class="f">Brand<select data-f="brand"><option value="">Mixed brands</option>${[...new Set([...P.brands, p.brand].filter(Boolean))].map((x) => `<option value="${esc(x)}" ${x === p.brand ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
        ${psel('part.condition', 'Condition', P.conds, d.condition)}
      </div>
      <div class="cpu-preview" style="margin-top:10px">সাইটে নাম দেখাবে: <b>${esc([p.brand, partName(p)].filter(Boolean).join(' '))}</b> · ক্যাটাগরি: <b>RAM &amp; SSD</b></div>
      <label class="switch dark" style="margin-top:12px"><input type="checkbox" data-f="active" ${p.active ? 'checked' : ''}>Show on site <span class="bn">সাইটে দেখাবে</span></label>
      <label class="f" style="margin-top:12px">Notes <span class="bn">ঐচ্ছিক, product page-এ দেখাবে</span><textarea data-f="notes" rows="2">${esc(p.notes)}</textarea></label>
    </div>
    <div class="sec">
      <h3>এই প্রোডাক্টের ধরন <small>দুইটা আলাদা প্রোডাক্ট, তাই একটা বাছুন</small></h3>
      <div class="pmode">
        <button type="button" data-pmode="mix" class="${d.mix.on ? 'on' : ''}"><b>Mixed lot</b><small>${P.all} একসাথে, এক দাম</small></button>
        <button type="button" data-pmode="pick" class="${d.mix.on ? '' : 'on'}"><b>${P.pick}</b><small>ক্রেতা বাছবে, প্রতিটার দাম আলাদা</small></button>
      </div>
      <div class="psys">
        ${d.mix.on ? `<div class="pticks">${d.rows.map((r, i) => `<label><input type="checkbox" data-f="part.rows.${i}.mix" ${r.mix ? 'checked' : ''}>${esc(r.v)}${P.unit}</label>`).join('')}</div>
        <div class="r3">
          ${inp('part.mix.price', 'দাম (AED / pc) <span class="bn">0 = Ask price</span>', d.mix.price || '', 'type="number" min="0" step="1"')}
          ${inp('part.mix.stock', 'Stock (pcs)', d.mix.stock || '', 'type="number" min="0" step="1"')}
          ${inp('part.mix.moq', 'MOQ (pcs) <span class="bn">খালি = on request</span>', d.mix.moq || '', 'type="number" min="1" step="1"')}
        </div>` : ''}
        ${d.pickOn ? `<div class="prow ph"><span>${P.opt}</span><span>দাম (AED / pc)</span><span>Stock (pcs)</span><span>MOQ (pcs)</span></div>
        ${d.rows.map((r, i) => `<div class="prow ${r.on ? '' : 'off'}"><label><input type="checkbox" data-f="part.rows.${i}.on" ${r.on ? 'checked' : ''}>${esc(r.v)}${P.unit}</label>${nm(`part.rows.${i}.price`, r.price, 'দাম')}${nm(`part.rows.${i}.stock`, r.stock, 'Stock')}${nm(`part.rows.${i}.moq`, r.moq, 'MOQ')}</div>`).join('')}` : ''}
      </div>
      <div class="note">এই দাম শুধু পাইকারি lot-এর। ল্যাপটপের Add-ons দাম আলাদা থাকবে। অন্য ধরনটাও বিক্রি করতে চাইলে Save-এর পর Duplicate চেপে ধরন বদলান।${p.kind === 'ssd' ? ' 90%+ মানে lot-এর প্রতিটা SSD-র health 90% বা বেশি হতে হবে।' : ''}</div>
    </div>
    ${mediaSec(p)}
    ${saveBar(p)}`;
  }
  function partError(p) {
    const d = p.part; const P = PART[p.kind]; const on = d.rows.filter((r) => r.on);
    if (d.mix.on && !d.rows.some((r) => r.mix)) return `Mixed lot-এ ${P.opt} বাছুন`;
    if (d.pickOn && !on.length) return `অন্তত একটা ${P.opt} বাছুন`;
    return '';
  }

  function productsView() {
    const list = D.products;
    const noWa = !D.settings.whatsapp;
    return `<div class="wrap alayout">
      <div>
        <button class="btn accent block" id="newBtn">+ New product</button>
        <input id="pFilter" placeholder="Search…" style="width:100%;margin:10px 0;border:1px solid var(--line);border-radius:999px;padding:9px 14px;outline:0">
        <div class="plist" id="plist">${list.map(pItem).join('') || '<div class="muted">No products yet.</div>'}</div>
      </div>
      <div id="editor">${noWa ? '<div class="warn">WhatsApp নম্বর এখনো দেওয়া হয়নি — Settings-এ দিন, নাহলে ক্রেতা enquiry পাঠাতে পারবে না।</div>' : ''}${editing ? editorView() : '<div class="sec"><h3>Select a product or add a new one</h3><p class="muted" style="margin:0">বাম দিক থেকে product বাছুন, অথবা “New product” চাপুন।</p></div>'}</div>
    </div>`;
  }
  function pItem(p) {
    const gs = p.kind ? `RAM & SSD · ${p.part.condition}` : GRADES.filter((g) => p.grades[g.key].enabled).map((g) => g.label).join(', ') || 'no grade shown';
    return `<button class="pitem ${editing && editing.id === p.id ? 'on' : ''}" data-pid="${p.id}" data-search="${esc([p.brand, p.series, p.model].join(' ').toLowerCase())}">
      ${p.images[0] ? `<img src="${esc(imgSrc(p.images[0], 200))}" alt="" loading="lazy">` : '<span class="ph"></span>'}
      <span><b>${esc(p.brand)} ${esc(p.model)}</b><small>${esc(gs)}${p.active ? '' : ' · <span class="off">hidden</span>'}${p.sample ? ' · sample' : ''}</small></span></button>`;
  }
  const inp = (path, label, val, extra = '') => `<label class="f">${label}<input data-f="${path}" value="${esc(val)}" ${extra}></label>`;

  const mediaSec = (p) => {
    const media = [...p.videos.map((u, i) => ({ u, kind: 'videos', i })), ...p.images.map((u, i) => ({ u, kind: 'images', i }))];
    return `    <div class="sec">
      <h3>Photos &amp; video <small>প্রথম ছবি card-এ দেখাবে · video আগে দেখাবে</small></h3>
      <div class="mgrid">${media.map((m) => `<div class="mitem">${m.kind === 'videos' ? (ytId(m.u) ? `<img src="https://i.ytimg.com/vi/${ytId(m.u)}/mqdefault.jpg" alt=""><span class="k">YOUTUBE</span>` : `<video src="${esc(m.u)}#t=0.5" muted preload="metadata"></video><span class="k">VIDEO</span>`) : `<img src="${esc(imgSrc(m.u, 400))}" alt="">${driveBadge(m.u)}`}
        <div class="ctl">${m.i > 0 ? `<button title="Move first" data-mfirst="${m.kind}:${m.i}">★</button>` : ''}<button title="Remove" data-mdel="${m.kind}:${m.i}">✕</button></div></div>`).join('')}</div>
      <label class="drop" id="drop" style="display:block;margin-top:${media.length ? 12 : 0}px">
        <input type="file" id="fileIn" multiple accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" hidden>
        <b>Click or drop photos here</b><br><span style="font-size:13px">JPG, PNG, WEBP · ছবি নিজে থেকে ছোট করে upload হবে · video-র জন্য YouTube link দিন</span>
        <div id="upMsg" style="margin-top:6px;font-weight:700"></div>
      </label>
      <label class="f" style="margin-top:12px;max-width:320px">Filmed on <span class="bn">video/ছবি তোলার তারিখ · সাইটে দেখাবে</span><input type="date" data-f="videoDate" value="${esc(p.videoDate || '')}" max="${new Date().toISOString().slice(0, 10)}"></label>
      <div class="linkrow"><span class="lk-ic yt">▶</span><input id="ytIn" placeholder="YouTube lot video link: https://youtu.be/…"><button class="btn ghost" id="ytAdd">Add video link</button></div>
      <div class="linkrow"><span class="lk-ic dr">▦</span><textarea id="imgIn" rows="2" placeholder="Google Drive image link (একাধিক হলে প্রতি লাইনে একটা): https://drive.google.com/file/d/…/view"></textarea><button class="btn ghost" id="imgAdd">Add image link</button></div>
      <div class="note" style="margin-top:6px">Drive-এ ছবির Share → General access: <b>Anyone with the link</b> করুন, তারপর <b>Copy link</b>। সাইট Drive থেকে ছোট আকারে ছবি আনবে, তাই সাইট ভারী হবে না।</div>
    </div>`;
  };
  const saveBar = (p) => `<div class="savebar">
      <button class="btn accent" id="saveBtn">Save product</button>
      ${p.id ? '<button class="btn ghost" id="dupBtn">Duplicate</button><button class="btn ghost" id="delBtn" style="color:#b42318;margin-left:auto">Delete</button>' : ''}
      <span class="muted" id="dirtyMsg" style="font-size:13px">${dirty ? 'Unsaved changes' : ''}</span>
    </div>`;

  function editorView() {
    const p = editing;
    if (p.kind) return partEditor(p);
    const seriesOpts = [...new Set([...(D.settings.series || []), ...D.products.map((x) => x.series).filter(Boolean)])];
    return `
    <div class="sec">
      <h3>${p.id ? `Edit: ${esc(p.brand)} ${esc(p.model)}` : 'New product'} <small>${p.id ? `<a href="${siteLink(esc(p.slug))}" target="_blank" style="color:var(--accent);font-weight:700">View on site ↗</a>` : ''}</small></h3>
      ${kindTabs('')}
      <div class="r3">
        ${inp('brand', 'Brand <span class="bn">যেমন HP, Dell</span>', p.brand)}
        <label class="f">Series <span class="bn">হোমপেজের তালিকা</span><input data-f="series" list="seriesList" value="${esc(p.series)}"><datalist id="seriesList">${seriesOpts.map((s) => `<option value="${esc(s)}">`).join('')}</datalist></label>
        ${inp('model', 'Model <span class="req">*</span>', p.model, 'placeholder="EliteBook 840 G8"')}
      </div>
      <div class="cpu-row" style="margin-top:12px">${cpuPicker(p.processor)}</div>
      <div class="r3" style="margin-top:12px">
        ${inp('ram', 'RAM', p.ram, 'placeholder="16GB"')}
        <label class="f">RAM type <span class="bn">Add-ons-এর জন্য</span><select data-f="ramType"><option value="" ${!p.ramType ? 'selected' : ''}>— বাছুন (খালি = RAM add-on দেখাবে না)</option><option value="ddr4" ${p.ramType === 'ddr4' ? 'selected' : ''}>DDR4</option><option value="ddr5" ${p.ramType === 'ddr5' ? 'selected' : ''}>DDR5</option><option value="soldered" ${p.ramType === 'soldered' ? 'selected' : ''}>বোর্ডে লাগানো (upgrade হয় না)</option></select></label>
        ${inp('ssd', 'SSD', p.ssd, 'placeholder="256GB"')}
        ${inp('screen', 'Screen', p.screen, 'placeholder="14&quot; FHD"')}
      </div>
      <div class="r3" style="margin-top:12px">
        ${inp('keyboard', 'Keyboard', p.keyboard)}
        <label class="switch dark" style="align-self:end;padding-bottom:10px"><input type="checkbox" data-f="active" ${p.active ? 'checked' : ''}>Show on site <span class="bn">সাইটে দেখাবে</span></label>
      </div>
      <label class="f" style="margin-top:12px">Notes <span class="bn">ঐচ্ছিক, product page-এ দেখাবে</span><textarea data-f="notes" rows="2">${esc(p.notes)}</textarea></label>
      ${p.sample ? `<label class="switch dark" style="margin-top:10px"><input type="checkbox" data-f="sample" checked>Sample listing <span class="bn">আসল তথ্য দিলে এটা বন্ধ করুন</span></label>` : ''}
    </div>

    ${mediaSec(p)}

    <div class="sec">
      <h3>Grades <small>শুধু চালু grade-ই সাইটে দেখাবে</small></h3>
      ${GRADES.map((g) => gradeView(g, p.grades[g.key])).join('')}
    </div>

    ${saveBar(p)}`;
  }
  function gradeView(g, d) {
    const k = `grades.${g.key}`;
    return `<div class="gsec ${d.enabled ? '' : 'off'}">
      <div class="banner ${g.key}"><span>${g.label}</span><label class="switch"><input type="checkbox" data-f="${k}.enabled" ${d.enabled ? 'checked' : ''}>Show this grade</label></div>
      <div class="gbody">
        <div class="r3">
          ${inp(`${k}.price`, 'Price per unit (AED) <span class="bn">0 = Ask price</span>', d.price || '', 'type="number" min="0" step="1"')}
          ${inp(`${k}.stock`, 'Stock (pcs)', d.stock || '', 'type="number" min="0" step="1"')}
          ${inp(`${k}.moq`, 'Minimum order (pcs)', d.moq || 1, 'type="number" min="1" step="1"')}
        </div>
        <div class="r2" style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
          ${COND.map(([c, l]) => inp(`${k}.${c}`, l, d[c], `placeholder="${l} condition"`)).join('')}
        </div>
        <button class="btn ghost" style="justify-self:start;padding:6px 12px;font-size:12.5px" data-resetg="${g.key}">Default বিবরণ ফিরিয়ে আনুন</button>
      </div>
    </div>`;
  }
  // ---------- processor picker: Intel -> Core i3..i9 / Ultra + Generation ; AMD -> Ryzen 3..9 + Series ----------
  const CPU = {
    intel: { label: 'Intel', tiers: ['Core i3', 'Core i5', 'Core i7', 'Core i9', 'Core Ultra 5', 'Core Ultra 7', 'Core Ultra 9', 'Celeron', 'Pentium'],
      gens: ['6th Gen', '7th Gen', '8th Gen', '9th Gen', '10th Gen', '11th Gen', '12th Gen', '13th Gen', '14th Gen'],
      ultraGens: ['Series 1', 'Series 2'], genLabel: 'Generation' },
    amd: { label: 'AMD Ryzen', tiers: ['Ryzen 3', 'Ryzen 5', 'Ryzen 7', 'Ryzen 9'],
      gens: ['2000 Series', '3000 Series', '4000 Series', '5000 Series', '6000 Series', '7000 Series', '8000 Series', 'AI 300 Series'], genLabel: 'Series' },
    other: { label: 'Other (লিখে দিন)' },
  };
  function parseCpu(s) {
    s = (s || '').trim();
    // generation only, no Core i3/i5 (e.g. barebone without processor): "Intel 8th Gen", "AMD Ryzen 5000 Series"
    let m = /^Intel\s+(\d+th Gen|Series [12])$/i.exec(s);
    if (m) return { brand: 'intel', tier: '', gen: m[1].replace(/gen$/i, 'Gen'), extra: '' };
    m = /^AMD\s+Ryzen\s+(\d{4} Series|AI 300 Series)$/i.exec(s);
    if (m) return { brand: 'amd', tier: '', pro: false, gen: m[1], extra: '' };
    m = /^Intel\s+(Core i[3579]|Core Ultra [579]|Celeron|Pentium)\s*(.*)$/i.exec(s);
    if (m) { const t = CPU.intel.tiers.find((x) => x.toLowerCase() === m[1].toLowerCase()) || m[1]; return { brand: 'intel', tier: t, gen: m[2].trim(), extra: '' }; }
    m = /^AMD\s+(Ryzen [3579])\b\s*(PRO)?\s*(.*)$/i.exec(s);
    if (m) return { brand: 'amd', tier: m[1].replace(/^ryzen/i, 'Ryzen'), pro: !!m[2], gen: m[3].trim(), extra: '' };
    return { brand: s ? 'other' : 'intel', tier: '', gen: '', extra: s };
  }
  function cpuString(c) {
    if (c.brand === 'other') return c.extra.trim();
    if (!c.tier) return c.gen ? (c.brand === 'intel' ? `Intel ${c.gen}` : `AMD Ryzen${c.pro ? ' PRO' : ''} ${c.gen}`) : '';
    return c.brand === 'intel' ? `Intel ${c.tier}${c.gen ? ` ${c.gen}` : ''}` : `AMD ${c.tier}${c.pro ? ' PRO' : ''}${c.gen ? ` ${c.gen}` : ''}`;
  }
  function cpuPicker(value) {
    const c = typeof value === 'object' ? value : parseCpu(value);
    const B = CPU[c.brand];
    const gens = c.brand === 'intel' && /Ultra/.test(c.tier) ? B.ultraGens : (B.gens || []);
    const opt = (list, cur, ph) => `<option value="">${ph}</option>${list.map((x) => `<option ${x === cur ? 'selected' : ''}>${x}</option>`).join('')}${cur && !list.includes(cur) ? `<option selected>${esc(cur)}</option>` : ''}`;
    return `<label class="f">Processor <span class="bn">Intel হলে Generation, Ryzen হলে Series বাছুন · Barebone হলে শুধু Generation বাছলেই হবে</span></label>
      <div class="cpu-grid">
        <select data-cpu="brand">${Object.entries(CPU).map(([k, v]) => `<option value="${k}" ${k === c.brand ? 'selected' : ''}>${v.label}</option>`).join('')}</select>
        ${c.brand === 'other' ? `<input data-cpu="extra" value="${esc(c.extra)}" placeholder="যেমন Apple M1, Intel Xeon W-10855M" style="grid-column:span 2">` : `
        <select data-cpu="tier">${opt(B.tiers, c.tier, c.brand === 'intel' ? 'Core i3 / i5 / i7 …' : 'Ryzen 3 / 5 / 7 / 9')}</select>
        <select data-cpu="gen">${opt(gens, c.gen, B.genLabel)}</select>`}
        ${c.brand === 'amd' ? `<label class="switch dark" style="font-size:13px"><input type="checkbox" data-cpu="pro" ${c.pro ? 'checked' : ''}>PRO</label>` : '<span></span>'}
      </div>
      <div class="cpu-preview">সাইটে দেখাবে: <b id="cpuOut">${esc(cpuString(c)) || '—'}</b></div>`;
  }
  function cpuRead() {
    const box = document.querySelector('.cpu-row'); const v = (k) => { const el = box.querySelector(`[data-cpu="${k}"]`); return el ? (el.type === 'checkbox' ? el.checked : el.value) : ''; };
    return { brand: v('brand'), tier: v('tier'), gen: v('gen'), pro: v('pro'), extra: v('extra') };
  }
  function cpuChanged(target) {
    const c = cpuRead();
    if (target.dataset.cpu === 'brand') { c.tier = ''; c.gen = ''; c.extra = ''; c.pro = false; }
    if (target.dataset.cpu === 'tier' && c.brand === 'intel') {
      const ultra = /Ultra/.test(c.tier); const list = ultra ? CPU.intel.ultraGens : CPU.intel.gens;
      if (!list.includes(c.gen)) c.gen = '';
      if (/Celeron|Pentium/.test(c.tier)) c.gen = '';
    }
    editing.processor = cpuString(c); markDirty();
    if (['brand', 'tier'].includes(target.dataset.cpu)) document.querySelector('.cpu-row').innerHTML = cpuPicker(c);
    const o = document.getElementById('cpuOut'); if (o) o.textContent = editing.processor || '—';
  }

  function setPath(obj, path, val) {
    const ks = path.split('.'); let o = obj;
    while (ks.length > 1) o = o[ks.shift()];
    o[ks[0]] = val;
  }
  function markDirty() { dirty = true; const m = document.getElementById('dirtyMsg'); if (m) m.textContent = 'Unsaved changes'; }

  // Photos are resized in the browser before upload (longest side 1600px, WebP ~82%), so pages stay light
  async function shrinkImage(f) {
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return f;
    try {
      const bmp = await createImageBitmap(f);
      const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      if (k === 1 && f.size < 350 * 1024) return f;
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      const blob = await new Promise((r) => c.toBlob(r, 'image/webp', 0.82));
      if (!blob || blob.size >= f.size) return f;
      return new File([blob], f.name.replace(/\.\w+$/, '') + '.webp', { type: 'image/webp' });
    } catch { return f; }
  }

  async function upload(files) {
    const msg = document.getElementById('upMsg');
    let i = 0;
    for (let f of files) {
      i++; msg.textContent = `Preparing ${i}/${files.length}: ${f.name}…`;
      const before = f.size; f = await shrinkImage(f);
      msg.textContent = `Uploading ${i}/${files.length}: ${f.name}${f.size < before ? ` (${Math.round(before / 1024)} KB → ${Math.round(f.size / 1024)} KB)` : ''}…`;
      try {
        let j;
        if (BE) j = await BE.upload(f);
        else {
          const r = await fetch(`/api/admin/upload?name=${encodeURIComponent(f.name)}`, { method: 'POST', body: f, credentials: 'same-origin' });
          j = await r.json(); if (!r.ok) throw new Error(j.error || 'Upload failed');
        }
        (j.kind === 'video' ? editing.videos : editing.images).push(j.url);
        markDirty();
      } catch (e) { toast(`${f.name}: ${e.message}`, true); }
    }
    render(); toast('Uploaded — press Save product');
  }

  async function save() {
    if (editing.kind) { const er = partError(editing); if (er) return toast(er, true); editing.model = partName(editing); }
    if (!editing.model.trim()) return toast('Model name দিন', true);
    const btn = document.getElementById('saveBtn'); btn.disabled = true; btn.textContent = 'Saving…';
    try {
      const j = await api('/api/admin/products', { method: 'POST', body: JSON.stringify(editing) });
      editing = clone(j.product); dirty = false;
      await load(); toast(BE ? 'Saved ✓ — সাইটে দেখাতে ১–২ মিনিট লাগবে' : 'Saved ✓');
    } catch (e) { toast(e.message, true); btn.disabled = false; btn.textContent = 'Save product'; }
  }

  // ---------- requests ----------
  function requestsView() {
    const rows = D.requests;
    return `<div class="wrap" style="padding:16px 0 40px">
      <h2 style="margin:0 0 4px">Sourcing requests</h2><p class="muted" style="margin:0 0 14px">ক্রেতারা “Sourcing Request” form থেকে যা পাঠিয়েছে।</p>
      ${rows.length ? `<div style="overflow:auto"><table class="req"><tr><th>Date</th><th>Buyer</th><th>Requirement</th><th>Qty</th><th>Status</th><th></th></tr>
      ${rows.map((r) => {
        const wa = r.contact.replace(/\D/g, '');
        return `<tr><td>${new Date(r.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</td>
        <td><b>${esc(r.name)}</b>${r.company ? `<br>${esc(r.company)}` : ''}<br>${esc(r.contact)}${r.country ? `<br><span class="muted">${esc(r.country)}</span>` : ''}</td>
        <td><b>${esc(r.model)}</b>${r.specs ? `<br>${esc(r.specs)}` : ''}${r.grade ? `<br>Grade: ${esc(r.grade)}` : ''}${r.targetPrice ? `<br>Target: AED ${esc(r.targetPrice)}` : ''}${r.notes ? `<br><span class="muted">${esc(r.notes)}</span>` : ''}</td>
        <td>${r.quantity || '—'}</td>
        <td><select data-rstatus="${r.id}">${['new', 'contacted', 'quoted', 'closed'].map((s) => `<option ${s === r.status ? 'selected' : ''}>${s}</option>`).join('')}</select></td>
        <td style="white-space:nowrap">${wa.length >= 8 ? `<a class="btn wa" style="padding:6px 10px;font-size:12.5px" target="_blank" rel="noopener" href="https://wa.me/${wa}">Open chat</a> ` : ''}<button class="btn ghost" style="padding:6px 10px;font-size:12.5px" data-rdel="${r.id}">Delete</button></td></tr>`;
      }).join('')}</table></div>` : '<div class="empty">No requests yet.</div>'}
    </div>`;
  }


  // ---------- spotlight ----------
  const SPL = [['best', '★ Best Offer'], ['new', 'New Arrival'], ['sourcing', 'Sourcing Now']];
  const spotDraft = () => ({ enabled: !(D.settings.spotlight && D.settings.spotlight.enabled === false), items: clone(D.settings.spotItems || []) });
  function spotlightView() {
    if (!spot) spot = spotDraft();
    const bySlug = (sl) => D.products.find((p) => p.slug === sl);
    const used = new Set(spot.items.map((x) => x.slug));
    const avail = D.products.filter((p) => p.active && !used.has(p.slug));
    const rows = spot.items.map((x, i) => {
      const p = bySlug(x.slug);
      const name = p ? `${p.brand} ${p.model}` : `${x.slug} (product নেই)`;
      const warn = !p ? '<span class="off">এই product আর নেই — সরিয়ে দিন</span>' : !p.active ? '<span class="off">product hidden — সাইটে দেখাবে না</span>' : '';
      return `<div class="sprow ${i === 0 ? 'big' : ''}"><span class="num">${i + 1}</span>
        ${p && p.images[0] ? `<img src="${esc(imgSrc(p.images[0], 200))}" alt="">` : p && ytId((p.videos || [])[0]) ? `<img src="https://i.ytimg.com/vi/${ytId(p.videos[0])}/mqdefault.jpg" alt="">` : '<span class="ph"></span>'}
        <div><div class="top"><b>${esc(name)}${i === 0 ? ' <span class="bn">· বড় কার্ড</span>' : ''}</b>${warn}
          <span class="ctl"><button data-spmv="${i}:-1" title="উপরে" ${i ? '' : 'disabled'}>↑</button> <button data-spmv="${i}:1" title="নিচে" ${i < spot.items.length - 1 ? '' : 'disabled'}>↓</button> <button class="rm" data-sprm="${i}" title="সরাও">✕</button></span></div>
        <div class="r3"><label class="f">Label<select data-spf="${i}:label">${SPL.map(([k, l]) => `<option value="${k}" ${x.label === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <label class="f">ছোট লেখা (ঐচ্ছিক)<input data-spf="${i}:note" maxlength="60" value="${esc(x.note)}" placeholder="${x.label === 'sourcing' ? 'Reserve your qty before arrival' : 'Lowest price this week'}"></label>
          ${x.label === 'sourcing' ? `<label class="f">ETA (কবে আসবে)<input data-spf="${i}:eta" maxlength="40" value="${esc(x.eta)}" placeholder="~10 days"></label>` : '<span></span>'}</div></div></div>`;
    }).join('');
    return `<div class="wrap" style="padding:16px 0 40px;max-width:860px">
      <div class="sec"><h3>★ Spotlight <small>হোম পেজের উপরে আলাদা ডিজাইনে দেখাবে · সর্বোচ্চ ৪টা</small></h3>
        <label class="switch dark"><input type="checkbox" id="spOn" ${spot.enabled ? 'checked' : ''}>হোম পেজে Spotlight দেখাও</label>
        <p class="muted" style="margin:8px 0 14px;font-size:13.5px">১ নম্বরটা বড় কার্ড হবে। ↑ ↓ দিয়ে ক্রম বদলান। দাম, ছবি আর pcs product থেকে নিজে আসবে।</p>
        ${rows || '<div class="empty" style="margin-bottom:12px">এখনো কোনো মডেল নেই — নিচ থেকে বাছুন।</div>'}
        ${spot.items.length < 4 ? `<div class="spadd"><select id="spPick"><option value="">— সাইটের product বাছুন (${avail.length}টা) —</option>${avail.map((p) => `<option value="${esc(p.slug)}">${esc(p.brand)} ${esc(p.model)}${p.processor ? ` · ${esc(p.processor)}` : ''}</option>`).join('')}</select><button class="btn" id="spAdd">+ যোগ করো</button></div>` : '<div class="warn" style="margin:0">৪টা হয়ে গেছে। নতুন যোগ করতে একটা সরান।</div>'}
      </div>
      <div class="savebar"><button class="btn accent" id="spSave">Save Spotlight</button><span class="muted" id="dirtyMsg"></span></div>
    </div>`;
  }
  async function spotSave() {
    const btn = document.getElementById('spSave'); btn.disabled = true; btn.textContent = 'Saving…';
    const s = D.settings;
    try {
      await api('/api/admin/settings', { method: 'POST', body: JSON.stringify({
        companyName: s.companyName, whatsapp: s.whatsapp, tagline: s.tagline, email: s.email, address: s.address, series: s.series,
        spotlight: { ...(s.spotlight || {}), enabled: spot.enabled }, spotItems: spot.items,
      }) });
      dirty = false; spot = null; await load(); toast(BE ? 'Spotlight saved ✓ — সাইটে দেখাতে ১–২ মিনিট লাগবে' : 'Spotlight saved ✓');
    } catch (e) { toast(e.message, true); btn.disabled = false; btn.textContent = 'Save Spotlight'; }
  }



  function addonsView() {
    const s = D.settings;
    if (!adDraft) adDraft = clone(Array.isArray(s.addons) ? s.addons : DEF_ADDONS);
    return `<div class="wrap" style="padding:16px 0 40px;max-width:980px">
      <div class="sec"><h3>Add-ons <small>প্রোডাক্ট পেজে "Choose Condition"-এর নিচে RAM / SSD ড্রপডাউনে দেখাবে · দাম প্রতি ল্যাপটপে</small></h3>
        <p class="muted" style="margin:-4px 0 12px;font-size:13px">ক্রেতা ড্রপডাউন থেকে বাছলে তবেই দাম বাড়বে। RAM দেখাবে শুধু সেই প্রোডাক্টে, যার "RAM type" মেলে। স্টকে না থাকলে "চালু" সুইচ বন্ধ করুন, সাইট থেকে লুকিয়ে যাবে।</p>
        ${adDraft.map((a, i) => `<div class="adrow${a.on === false ? ' off' : ''}">
          <label class="f adon">চালু<input type="checkbox" data-adf="${i}:on" ${a.on === false ? '' : 'checked'}></label>
          <label class="f">নাম<input data-adf="${i}:name" value="${esc(a.name)}" placeholder="8GB RAM"></label>
          <label class="f">ছোট ট্যাগ<input data-adf="${i}:tag" value="${esc(a.tag)}" placeholder="DDR4"></label>
          <label class="f">দাম (AED)<input data-adf="${i}:price" type="number" min="0" value="${a.price}"></label>
          <label class="f">কোন প্রোডাক্টে<select data-adf="${i}:fits">${[['all', 'সব ল্যাপটপ'], ['ddr4', 'শুধু DDR4 মডেল'], ['ddr5', 'শুধু DDR5 মডেল']].map(([k, l]) => `<option value="${k}" ${a.fits === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <label class="f">ধরন<select data-adf="${i}:kind">${[['ram', 'RAM'], ['ssd', 'SSD'], ['other', 'অন্য']].map(([k, l]) => `<option value="${k}" ${a.kind === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <label class="f">GB<input data-adf="${i}:gb" type="number" min="0" value="${a.gb || ''}" ${a.kind === 'other' ? 'disabled' : ''}></label>
          <button class="btn ghost" data-addel="${i}" title="সরাও" style="align-self:end">✕</button></div>`).join('') || '<div class="empty" style="margin-bottom:10px">কোনো add-on নেই।</div>'}
        <div style="display:flex;gap:8px;margin-top:6px">${adDraft.length < 12 ? '<button class="btn" id="adNew">+ নতুন Add-on</button>' : ''}<button class="btn accent" id="adSave">Save Add-ons</button></div>
      </div>
    </div>`;
  }
  async function adSave() {
    const btn = document.getElementById('adSave'); btn.disabled = true; btn.textContent = 'Saving…';
    const s = D.settings;
    try {
      await api('/api/admin/settings', { method: 'POST', body: JSON.stringify({
        companyName: s.companyName, whatsapp: s.whatsapp, tagline: s.tagline, email: s.email, address: s.address, series: s.series,
        spotlight: s.spotlight || {}, addons: adDraft.map((a, i) => ({ ...a, id: a.id || `a${Date.now().toString(36)}${i}`, price: Number(a.price) || 0, gb: Number(a.gb) || 0 })),
      }) });
      dirty = false; adDraft = null; await load(); toast(BE ? 'Add-ons saved ✓ — সাইটে দেখাতে ১–২ মিনিট লাগবে' : 'Add-ons saved ✓');
    } catch (e) { toast(e.message, true); btn.disabled = false; btn.textContent = 'Save Add-ons'; }
  }

  // ---------- videos (Home video row) ----------
  const VPLACES = ['Dubai', 'Sharjah', 'Ajman', 'Abu Dhabi'];
  const blankVid = () => ({ id: '', url: '', name: '', place: 'Dubai', month: new Date().toLocaleString('en-GB', { month: 'short', year: 'numeric' }), link: 'product', slug: '', series: '', pin: false, active: true });
  const vidLinkName = (v) => { if (!v.link) return 'শুধু ভিডিও'; if (v.link === 'series') return v.series; const p = D.products.find((x) => x.slug === v.slug); return p ? `${p.brand} ${p.model}`.trim() : `${v.series} (product নেই)`; };
  function videosView() {
    const list = [...(D.settings.videos || [])].sort((a, b) => !!b.pin - !!a.pin);
    const v = vid;
    const prods = D.products.filter((p) => p.active || (v && p.slug === v.slug)).map((p) => [p.slug, `${p.brand} ${p.model}`.trim()]).sort((a, b) => a[1].localeCompare(b[1]));
    const cnt = {}; D.products.forEach((p) => { if (p.active && p.series) cnt[p.series] = (cnt[p.series] || 0) + 1; });
    const y = v && ytId(v.url);
    return `<div class="wrap alayout">
      <div>
        <button class="btn accent block" id="vNew">+ New video</button>
        <div class="plist" style="margin-top:10px">${list.map((x) => `<button class="pitem ${v && v.id === x.id ? 'on' : ''}" data-vedit="${esc(x.id)}">${ytId(x.url) ? `<img src="https://i.ytimg.com/vi/${ytId(x.url)}/mqdefault.jpg" alt="" loading="lazy">` : '<span class="ph"></span>'}<span><b>${x.pin ? '📌 ' : ''}${esc(x.name)}</b><small>${esc(vidLinkName(x))}${x.active === false ? ' · <span class="off">hidden</span>' : ''}</small></span></button>`).join('') || '<div class="muted">এখনো কোনো ভিডিও নেই।</div>'}</div>
      </div>
      <div>${!v ? '<div class="sec"><h3>Home পেজের ভিডিও গ্যালারি</h3><p class="muted" style="margin:0">“+ New video” চেপে প্রথম ভিডিও দিন। একটা ভিডিও Save করলেই Home পেজে সারিটা দেখা যাবে। Refresh করলে ভিডিওগুলোর ক্রম বদলায়, শুধু Pin করা ভিডিও প্রথমে থাকে।</p></div>' : `
        <div class="sec"><h3>${v.id ? 'Edit video' : 'New video'}</h3>
          <div style="display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap"><label class="f" style="flex:1;min-width:230px">YouTube link <span class="bn">Shorts link-ও চলবে</span><input data-v="url" value="${esc(v.url)}" placeholder="https://youtu.be/…"></label><span id="vPrev">${y ? `<img src="https://i.ytimg.com/vi/${y}/mqdefault.jpg" alt="" style="width:130px;border-radius:10px;display:block">` : ''}</span></div>
          <div class="r3" style="margin-top:12px"><label class="f">ভিডিওর নাম <span class="bn">ইংরেজিতে</span><input data-v="name" maxlength="80" value="${esc(v.name)}" placeholder="Buying the lot"></label>
            <label class="f">এলাকা<select data-v="place">${['', ...new Set([...VPLACES, v.place].filter(Boolean))].map((x) => `<option value="${esc(x)}" ${x === v.place ? 'selected' : ''}>${esc(x) || '— দেখাবে না —'}</option>`).join('')}</select></label>
            <label class="f">মাস<input data-v="month" maxlength="20" value="${esc(v.month)}" placeholder="Dec 2026"></label></div></div>
        <div class="sec"><h3>কোথায় link যাবে <small>দাম আর মডেলের সংখ্যা নিজে আসবে</small></h3>
          <div class="pmode v3">${[['product', 'Product', 'একটা মডেল'], ['series', 'Category', 'যেমন HP EliteBook'], ['', 'No link', 'শুধু ভিডিও']].map(([k, l, s]) => `<button type="button" class="${v.link === k ? 'on' : ''}" data-vlink="${k}"><b>${l}</b><small>${s}</small></button>`).join('')}</div>
          ${v.link === 'product' ? `<label class="f">কোন প্রোডাক্ট <span class="bn">ভিডিওতে যে মডেল দেখা যায়</span><select data-v="slug"><option value="">— বাছুন —</option>${prods.map(([s, n]) => `<option value="${esc(s)}" ${s === v.slug ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : v.link === 'series' ? `<label class="f">কোন ক্যাটাগরি<select data-v="series"><option value="">— বাছুন —</option>${[...new Set([...Object.keys(cnt).sort(), v.series].filter(Boolean))].map((s) => `<option value="${esc(s)}" ${s === v.series ? 'selected' : ''}>${esc(s)} (${cnt[s] || 0})</option>`).join('')}</select></label>` : ''}</div>
        <div class="sec" style="display:grid;gap:12px"><label class="switch dark"><input type="checkbox" data-v="pin" ${v.pin ? 'checked' : ''}>Pin <span class="bn">সবসময় প্রথমে থাকবে, একবারে একটাই</span></label>
          <label class="switch dark"><input type="checkbox" data-v="active" ${v.active === false ? '' : 'checked'}>Show on site <span class="bn">সাইটে দেখাবে</span></label></div>
        <div class="savebar"><button class="btn accent" id="vSave">Save video</button>${v.id ? '<button class="btn ghost" id="vDel" style="color:#b42318;margin-left:auto">Delete</button>' : ''}<span class="muted" id="dirtyMsg" style="font-size:13px">${dirty ? 'Unsaved changes' : ''}</span></div>`}</div>
    </div>`;
  }
  async function vidSave() {
    const v = vid; const y = ytId(v.url);
    if (!y) return toast('সঠিক YouTube link দিন', true);
    if (!v.name.trim()) return toast('ভিডিওর নাম দিন', true);
    if (v.link === 'product') { const p = D.products.find((x) => x.slug === v.slug); if (!p) return toast('একটা প্রোডাক্ট বাছুন, অথবা No link দিন', true); v.series = p.series; }
    if (v.link === 'series' && !v.series) return toast('একটা ক্যাটাগরি বাছুন, অথবা No link দিন', true);
    const btn = document.getElementById('vSave'); btn.disabled = true; btn.textContent = 'Saving…';
    try {
      await api('/api/admin/videos', { method: 'POST', body: JSON.stringify({ video: v }) });
      dirty = false; vid = null; await load(); toast(BE ? 'Video saved ✓ — সাইটে দেখাতে ১–২ মিনিট লাগবে' : 'Video saved ✓');
    } catch (e) { toast(e.message, true); btn.disabled = false; btn.textContent = 'Save video'; }
  }

  // ---------- settings ----------
  function settingsView() {
    const s = D.settings;
    return `<div class="wrap" style="padding:16px 0 40px;max-width:760px">
      <div class="sec"><h3>Business details</h3>
        <form class="form" id="setForm">
          <div class="r2" style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
            <label class="f">Company name<input name="companyName" value="${esc(s.companyName)}"></label>
            <label class="f">WhatsApp number <span class="bn">country code সহ, যেমন 9715XXXXXXXX</span><input name="whatsapp" value="${esc(s.whatsapp)}" inputmode="tel" placeholder="9715XXXXXXXX"></label>
          </div>
          <label class="f">Tagline<input name="tagline" value="${esc(s.tagline)}"></label>
          <div class="r2" style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
            <label class="f">Email<input name="email" value="${esc(s.email)}"></label>
            <label class="f">Address<input name="address" value="${esc(s.address)}"></label>
          </div>
          <label class="f">Series list <span class="bn">হোমপেজে দেখাবে, প্রতি লাইনে একটা</span><textarea name="series" rows="6">${esc((s.series || []).join('\n'))}</textarea></label>
          <button class="btn accent">Save settings</button>
        </form>
      </div>
      ${BE ? '' : `<div class="sec"><h3>Change admin password</h3>
        <form class="form" id="pwForm"><label class="f">New password (min 8)<input type="password" name="password" minlength="8" autocomplete="new-password" required></label><button class="btn">Change password</button></form>
      </div>`}
    </div>`;
  }

  // ---------- render ----------
  function render() {
    document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    // keep the product list where it was (scroll + search) when the page is redrawn
    const pl0 = document.getElementById('plist'); const keepTop = pl0 ? pl0.scrollTop : 0;
    const pf0 = document.getElementById('pFilter'); const keepQ = pf0 ? pf0.value : '';
    root.innerHTML = tab === 'products' ? productsView() : tab === 'spotlight' ? spotlightView() : tab === 'videos' ? videosView() : tab === 'addons' ? addonsView() : tab === 'requests' ? requestsView() : tab === 'invoices' ? window.CTG_INVOICE.view(D) : settingsView();
    if (tab === 'invoices') window.CTG_INVOICE.mount(root);
    const pl = document.getElementById('plist'); if (pl) pl.scrollTop = keepTop;
    const pf = document.getElementById('pFilter');
    if (pf && keepQ) { pf.value = keepQ; const q = keepQ.toLowerCase(); document.querySelectorAll('#plist .pitem').forEach((b) => b.classList.toggle('hidden', !b.dataset.search.includes(q))); }
    const drop = document.getElementById('drop');
    if (drop) {
      drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
      drop.addEventListener('dragleave', () => drop.classList.remove('over'));
      drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); upload([...e.dataTransfer.files]); });
      document.getElementById('fileIn').addEventListener('change', (e) => upload([...e.target.files]));
    }
  }
  const confirmLeave = () => !dirty || confirm('Unsaved changes will be lost. Continue?');

  document.addEventListener('click', async (e) => {
    const t = e.target;
    const tb = t.closest('#tabs button');
    if (tb) { if (!confirmLeave()) return; dirty = false; spot = null; vid = null; adDraft = null; tab = tb.dataset.tab; render(); return; }
    if (t.id === 'logoutBtn') { await api('/api/admin/logout', { method: 'POST' }).catch(() => {}); showLogin(); return; }
    if (t.id === 'newBtn') { if (!confirmLeave()) return; editing = blank(); dirty = false; render(); return; }
    const kt = t.closest('[data-kind]');
    if (kt && editing && !editing.id) { if ((editing.kind || '') === kt.dataset.kind || !confirmLeave()) return; editing = kt.dataset.kind ? blankPart(kt.dataset.kind) : blank(); dirty = false; render(); return; }
    const pm = t.closest('[data-pmode]');
    if (pm && editing && editing.part) { const mix = pm.dataset.pmode === 'mix'; editing.part.mix.on = mix; editing.part.pickOn = !mix; markDirty(); render(); return; }
    const pi = t.closest('[data-pid]');
    if (pi) { if (!confirmLeave()) return; editing = clone(D.products.find((x) => x.id === pi.dataset.pid)); dirty = false; render(); return; }
    if (t.id === 'saveBtn') { save(); return; }
    if (t.id === 'vNew') { if (!confirmLeave()) return; vid = blankVid(); dirty = false; render(); return; }
    if (t.id === 'vSave') { vidSave(); return; }
    if (t.id === 'vDel') {
      if (!confirm(`Delete video "${vid.name}"? This cannot be undone.`)) return;
      try { await api('/api/admin/videos', { method: 'POST', body: JSON.stringify({ delete: vid.id }) }); vid = null; dirty = false; await load(); toast('Deleted'); } catch (x) { toast(x.message, true); }
      return;
    }
    const ve = t.closest('[data-vedit]');
    if (ve) { if (!confirmLeave()) return; vid = clone(D.settings.videos.find((x) => x.id === ve.dataset.vedit)); dirty = false; render(); return; }
    const vl = t.closest('[data-vlink]');
    if (vl && vid) { vid.link = vl.dataset.vlink; markDirty(); render(); return; }
    if (t.id === 'spAdd') { const v = document.getElementById('spPick').value; if (!v) return toast('একটা product বাছুন', true); spot.items.push({ slug: v, label: 'best', note: '', eta: '' }); markDirty(); render(); return; }
    if (t.id === 'spSave') { spotSave(); return; }
    if (t.id === 'adNew') { adDraft.push({ id: '', name: '', tag: '', price: 0, fits: 'all', kind: 'other', gb: 0 }); markDirty(); render(); return; }
    if (t.id === 'adSave') { adSave(); return; }
    const adl = t.closest('[data-addel]');
    if (adl) { adDraft.splice(Number(adl.dataset.addel), 1); markDirty(); render(); return; }
    const spm = t.closest('[data-spmv]');
    if (spm) { const [i, d] = spm.dataset.spmv.split(':').map(Number); const a = spot.items; [a[i], a[i + d]] = [a[i + d], a[i]]; markDirty(); render(); return; }
    const spr = t.closest('[data-sprm]');
    if (spr) { spot.items.splice(Number(spr.dataset.sprm), 1); markDirty(); render(); return; }

    if (t.id === 'imgAdd') {
      const links = document.getElementById('imgIn').value.split(/[\s,]+/).filter(Boolean);
      const ok = []; const bad = [];
      for (const l of links) { const id = driveId(l); if (id) ok.push(`https://drive.google.com/file/d/${id}/view`); else if (/^https:\/\/\S+\.(jpe?g|png|webp|gif)(\?\S*)?$/i.test(l)) ok.push(l); else bad.push(l); }
      if (!ok.length) return toast('সঠিক Google Drive ছবির link দিন', true);
      editing.images.push(...ok.filter((u) => !editing.images.includes(u))); markDirty(); render();
      if (bad.length) toast(`${bad.length}টা link চেনা যায়নি`, true); else toast(`${ok.length}টা ছবি যোগ হয়েছে — Save product চাপুন`);
      return;
    }
    if (t.id === 'ytAdd') { const id = ytId(document.getElementById('ytIn').value); if (!id) return toast('সঠিক YouTube link দিন', true); editing.videos.push(`https://www.youtube.com/watch?v=${id}`); markDirty(); render(); return; }
    if (t.id === 'dupBtn') { if (!confirmLeave()) return; const c = clone(editing); c.id = ''; c.slug = ''; c.model += ' (copy)'; editing = c; dirty = true; render(); return; }
    if (t.id === 'delBtn') {
      if (!confirm(`Delete ${editing.brand} ${editing.model}? This cannot be undone.`)) return;
      await api(`/api/admin/products/${editing.id}`, { method: 'DELETE' }); editing = null; dirty = false; await load(); toast('Deleted'); return;
    }
    const md = t.closest('[data-mdel]');
    if (md) { const [k, i] = md.dataset.mdel.split(':'); editing[k].splice(Number(i), 1); markDirty(); render(); return; }
    const mf = t.closest('[data-mfirst]');
    if (mf) { const [k, i] = mf.dataset.mfirst.split(':'); const [x] = editing[k].splice(Number(i), 1); editing[k].unshift(x); markDirty(); render(); return; }
    const rg = t.closest('[data-resetg]');
    if (rg) { Object.assign(editing.grades[rg.dataset.resetg], GD[rg.dataset.resetg] || {}); markDirty(); render(); return; }
    const rd = t.closest('[data-rdel]');
    if (rd) { if (!confirm('Delete this request?')) return; await api(`/api/admin/requests/${rd.dataset.rdel}`, { method: 'POST', body: JSON.stringify({ delete: true }) }); await load(); return; }
  });
  document.addEventListener('input', (e) => {
    if (e.target.dataset && e.target.dataset.spf && spot) { const [i, k] = e.target.dataset.spf.split(':'); spot.items[Number(i)][k] = e.target.value; markDirty(); if (k === 'label') render(); return; }
    if (e.target.dataset && e.target.dataset.adf && adDraft) { const [i, k] = e.target.dataset.adf.split(':'); adDraft[Number(i)][k] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'number' ? Number(e.target.value || 0) : e.target.value; markDirty(); if (k === 'kind' || k === 'on') render(); return; }
    if (e.target.dataset && e.target.dataset.v && vid) {
      const k = e.target.dataset.v; vid[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; markDirty();
      if (k === 'url') { const y = ytId(vid.url); document.getElementById('vPrev').innerHTML = y ? `<img src="https://i.ytimg.com/vi/${y}/mqdefault.jpg" alt="" style="width:130px;border-radius:10px;display:block">` : ''; }
      return;
    }
    if (e.target.id === 'spOn' && spot) { spot.enabled = e.target.checked; markDirty(); return; }
    if (e.target.dataset && e.target.dataset.cpu && editing) { if (e.target.dataset.cpu === 'extra') cpuChanged(e.target); return; }
    const f = e.target.dataset && e.target.dataset.f;
    if (f && editing) {
      const v = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'number' ? Number(e.target.value || 0) : e.target.value;
      setPath(editing, f, v);
      if (f === 'part.type' && editing.kind === 'ram') editing.part.rows = partRowsNew('ram', v);
      markDirty();
      if (editing.kind && (e.target.tagName === 'SELECT' || e.target.type === 'checkbox')) { render(); return; }
      if (/\.enabled$/.test(f)) e.target.closest('.gsec').classList.toggle('off', !v);
    }
    if (e.target.id === 'pFilter') {
      const q = e.target.value.toLowerCase();
      document.querySelectorAll('#plist .pitem').forEach((b) => b.classList.toggle('hidden', !b.dataset.search.includes(q)));
    }
  });
  document.addEventListener('change', async (e) => {
    if (e.target.dataset && e.target.dataset.cpu && editing && e.target.dataset.cpu !== 'extra') { cpuChanged(e.target); return; }
    const rs = e.target.dataset && e.target.dataset.rstatus;
    if (rs) { await api(`/api/admin/requests/${rs}`, { method: 'POST', body: JSON.stringify({ status: e.target.value }) }); await load(); toast('Status updated'); }
  });
  document.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.target));
    try {
      if (e.target.id === 'loginForm') {
        await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ password: fd.password }) });
        boot();
      } else if (e.target.id === 'setForm') {
        await api('/api/admin/settings', { method: 'POST', body: JSON.stringify({
          companyName: fd.companyName, whatsapp: fd.whatsapp, tagline: fd.tagline, email: fd.email, address: fd.address,
          series: fd.series.split('\n').map((x) => x.trim()).filter(Boolean),
          spotlight: D.settings.spotlight || {},
        }) });
        await load(); toast('Settings saved ✓');
      } else if (e.target.id === 'pwForm') {
        await api('/api/admin/password', { method: 'POST', body: JSON.stringify({ password: fd.password }) });
        e.target.reset(); toast('Password changed ✓');
      }
    } catch (err) {
      if (e.target.id === 'loginForm') document.getElementById('loginMsg').innerHTML = `<div class="err-msg">${esc(err.message)}</div>`;
      else toast(err.message, true);
    }
  });
  window.addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  showLogin();
  boot();
})();
