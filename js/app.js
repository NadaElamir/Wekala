const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], main = $('#main');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const egp = n => Math.round(n).toLocaleString('en') + ' EGP';
const SLOTS = { top: 'Tops', layer: 'Jackets and hoodies', bottom: 'Bottoms', head: 'Hat', neck: 'Scarf', bag: 'Bag' };
const TILE = { white: '#ff4f9a', cream: '#1f3fd1', beige: '#19b7a5', black: '#ffd21f', grey: '#ff4f9a', burgundy: '#ffc8ff', green: '#ffc8ff', blue: '#ffd21f', navy: '#ff9433', brown: '#a2dcc9', camel: '#1f3fd1', pink: '#ffd21f' };
const STAGE = ['#ffd21f', '#ff4f9a', '#1f3fd1', '#a2dcc9', '#ff9433', '#ffffff'];
const LOOKS = [
  { id: 'corniche', name: 'Corniche at 6 pm', body: 'male', tone: 'tan', bg: '#ffd21f', w: 's10 g26' }, { id: 'patchy', name: 'Stripes and parachutes', body: 'male', tone: 'sand', bg: '#ff4f9a', w: 's28 g39' },
  { id: 'gallery', name: 'Gallery opening', body: 'female', tone: 'tan', bg: '#a2dcc9', w: 'g51 g41 b31 g20' }, { id: 'weirdo', name: 'Mostly Weirdo', body: 'male', tone: 'white', bg: '#ff9433', w: 'b30 g54 g52 g58' },
  { id: 'leather', name: 'Leather, but light', body: 'female', tone: 'sand', bg: '#ff4f9a', w: 's27 b31 s33' }, { id: 'pinky', name: 'Pink on pink', body: 'female', tone: 'deep', bg: '#ffd21f', w: 's109 b31 s113' },
  { id: 'lecture', name: 'Late to the lecture', body: 'male', tone: 'deep', bg: '#a2dcc9', w: 'b22 g26' }, { id: 'tailor', name: 'Borrowed tailoring', body: 'male', tone: 'tan', bg: '#ffc8ff', w: 'g44 g40 b30' },
];
const S = Object.assign({ look: {}, keep: [], body: 'male', tone: 'tan', height: 172, tuck: false, bg: '#ffd21f', wish: [], looks: [], bag: [], stars: {} }, (() => { try { return JSON.parse(localStorage.getItem('wekala-v2')) || {}; } catch { return {}; } })());
const TONES = ['sand', 'tan', 'deep', 'white']; if (!TONES.includes(S.tone)) S.tone = 'tan'; S.looks.forEach(l => { if (!TONES.includes(l.tone)) l.tone = 'tan'; });
for (const k in S.look) if (!BY[S.look[k]?.id]?.fit) delete S.look[k];
S.bag = S.bag.filter(b => BY[b.id]); S.wish = S.wish.filter(i => BY[i]);
let mode = 'mannequin', photo = null, slot = 'top', order = null;           // the photo lives in memory only: never saved, never sent
const store = () => { try { localStorage.setItem('wekala-v2', JSON.stringify(S)); } catch { } $('#bagN').textContent = S.bag.reduce((n, b) => n + b.n, 0) || ''; $('#savedN').textContent = S.wish.length + S.looks.length || ''; };
let tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2600); };
const inStock = p => p.sizes.some(s => s[1]), bestSize = p => { const a = p.sizes.filter(s => s[1]); const l = a.length ? a : p.sizes; return (l.find(s => s[0] === 'M') || l[l.length >> 1])[0]; };
const hasSize = (p, z) => p.sizes.some(s => s[0] === z && s[1]);
const wear = id => { const p = BY[id]; if (p?.fit) S.look[p.fit.slot] = { id, size: bestSize(p) }; };
const mkLook = ids => Object.fromEntries((Array.isArray(ids) ? ids : ids.split(' ')).filter(i => BY[i]?.fit).map(i => [BY[i].fit.slot, { id: i, size: bestSize(BY[i]) }]));
const thumb = p => p.fit ? `img/fit/${p.id}.webp` : p.imgs[0];
const addBag = (id, size) => { const p = BY[id]; if (!hasSize(p, size)) return false; const e = S.bag.find(b => b.id === id && b.size === size); e ? e.n++ : S.bag.push({ id, size, n: 1 }); return true; };
const STAR = '<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.800 7.400.700-5.600 5 1.700 7.300L12 18l-6.500 3.800 1.700-7.300-5.600-5L9 8.800z"/></svg>';
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 15.500 2.500 12 2.500 8.300A5 5 0 0 1 12 6a5 5 0 0 1 9.500 2.300C21.500 12 19 15.500 12 21z"/></svg>';
const saveBtn = p => `<button class="save" data-wish="${p.id}" aria-pressed="${S.wish.includes(p.id)}" aria-label="Save ${esc(p.name)}">${HEART}</button>`;
const card = p => `<article class="card"><a class="pic" href="#/p/${p.id}" style="background:${p.fit ? TILE[p.color] : '#eceaf3'}" tabindex="-1" aria-hidden="true"><img loading="lazy" class="${p.fit ? '' : 'full'}" src="${esc(thumb(p))}" alt="">${inStock(p) ? '' : '<span class="gone">Sold out</span>'}${p.fit ? '' : ''}</a>${saveBtn(p)}
  <div style="position:relative">${p.fit ? `<button class="try" style="bottom:auto;top:-52px" data-try="${p.id}" aria-label="Try on ${esc(p.name)}">Try on</button>` : ''}<h3><a href="#/p/${p.id}">${esc(p.name)}</a></h3><p class="meta"><span>${BRANDS[p.brand].name}</span><b>${egp(p.price)}</b></p></div></article>`;
const lookCard = l => { const ps = Object.values(l.look).map(x => BY[x.id]).filter(Boolean); return `<article class="look"><div class="cv" style="background:${l.bg}"><canvas data-look="${l.id}" role="img" aria-label="${esc(l.name)}: ${esc(ps.map(p => p.name).join(', '))}"></canvas></div><h3>${esc(l.name)}</h3><p>${ps.length} pieces from ${[...new Set(ps.map(p => BRANDS[p.brand].name))].join(' and ')}, ${egp(ps.reduce((a, p) => a + p.price, 0))}</p><div class="row"><button class="btn" data-wear="${l.id}">Wear this look</button>${l.mine ? `<button class="txt" data-dellook="${l.id}">Remove</button>` : ''}</div></article>`; };
const allLooks = () => [...LOOKS.map(l => ({ ...l, look: mkLook(l.w) })), ...S.looks];
async function paint(cv, look, o = {}) { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width) return; cv.width = r.width * d; cv.height = r.height * d; await Fit.render(cv, look, { body: 'male', tone: 'tan', mode: 'mannequin', height: o.body === 'female' ? 170 : 182, yaw: .2, ...Object.fromEntries(Object.entries(o).filter(e => e[1] !== undefined)) }); }
const paintLooks = () => $$('canvas[data-look]').forEach(c => { const l = allLooks().find(x => x.id === c.dataset.look); l && paint(c, l.look, { body: l.body, tone: l.tone, tuck: l.tuck, height: l.height }); });

/* ---------- pages ---------- */
const V = {};
V[''] = () => {
  const ty = [['Jackets', 'g44', '#1f3fd1;color:#fff'], ['Jeans', 's35', '#ffd21f'], ['Knitwear', 'g28', '#ffc8ff'], ['Hoodies', 's10', '#ff4f9a'], ['Pants', 'g41', '#a2dcc9'], ['T-shirts', 'g56', '#ff9433']];
  const pick = 'g28 s27 b22 g41 s109 g51 s35 g54'.split(' ').map(i => BY[i]);
  main.innerHTML = `<section class="hero"><div class="say"><h1>Try on every brand at once</h1><p class="lead">Search Egyptian labels together, put their real pieces on a mannequin your height, and check out from one bag.</p><div class="acts"><a class="btn" href="#/fitting">Open the fitting room</a><a class="btn line" href="#/shop">Shop all brands</a></div>
    <p class="hot">${['parachute pants', 'pink', 'بنطلون واسع', 'jacket under 2000'].map(q => `<a href="#/shop?q=${encodeURIComponent(q)}">${q}</a>`).join('')}</p></div><div class="window"><canvas id="win" role="img" aria-label="Three mannequins wearing real pieces from Gelati, SN2 Studios and Blankk"></canvas></div></section>
  <nav class="types" aria-label="Shop by type">${ty.map(([t, i, c]) => `<a href="#/shop?type=${t}" style="background:${c}"><img src="img/fit/${i}.webp" alt="">${t}</a>`).join('')}</nav>
  <section class="wrap"><div class="sec"><h2>On the racks</h2><a href="#/shop">See all ${PRODUCTS.length} pieces</a></div><div class="grid">${pick.map(card).join('')}</div></section>
  <section class="wrap band"><div class="sec"><h2>Mixed across brands</h2><a href="#/looks">See every look</a></div><div class="looks">${allLooks().slice(0, 4).map(lookCard).join('')}</div></section>
  <section class="rank"><div><h2>Win the styling challenges</h2><p>Five briefs, three stars each. You have ${starCount()} of 15.</p></div><a class="btn" href="#/challenges">Play a challenge</a></section>
  <section class="brow">${brandTiles()}</section>`;
  paintLooks(); hero();
};
async function hero() {
  const cv = $('#win'); if (!cv) return; const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); cv.width = r.width * d; cv.height = r.height * d; const g = cv.getContext('2d');
  const set = [['s10 g42', 'male', 'sand', .2], ['g53 s113 g20', 'female', 'deep', .8], ['g44 b31 s33', 'male', 'white', .5]];
  for (const [w, body, tone, x] of set) { const t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height; await Fit.render(t, mkLook(w), { body, tone, mode: 'mannequin', height: body === 'male' ? 182 : 170, viewH: Math.max(190, 206 * cv.height / cv.width), floor: .965, yaw: (.5 - x) * .9 + .08, cx: x }); if (!cv.isConnected) return; g.drawImage(t, 0, 0); }
}
const brandTiles = () => Object.entries(BRANDS).map(([k, b]) => `<a href="#/brand/${k}" style="background:${b.bg};color:${b.fg}"><b>${b.name}</b><span>${b.line}</span></a>`).join('');
V.shop = (_, f) => {
  const q = f.get('q') || '', o = { type: f.get('type'), brand: f.get('brand'), color: f.get('color'), size: f.get('size'), max: +f.get('max') || 0, sort: f.get('sort'), stock: f.get('stock'), fit: f.get('fit') };
  const r = WekalaSearch.search(q, o), u = k => [...new Set(PRODUCTS.map(p => p[k]))].sort(), sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '32', '34', '36', '38', '40', '42', '44'];
  const sel = (n, l, a, any) => `<label>${l}<select name="${n}"><option value="">${any}</option>${a.map(x => { const [v, t] = Array.isArray(x) ? x : [x, x[0].toUpperCase() + x.slice(1)]; return `<option value="${v}" ${f.get(n) === v ? 'selected' : ''}>${t}</option>`; }).join('')}</select></label>`;
  $('#q').value = q; const nb = new Set(r.items.map(p => p.brand)).size;
  main.innerHTML = `<section class="wrap"><h1>${q ? esc(q) : esc(o.type || 'Every rack')}</h1><p class="lead" role="status">${r.items.length} ${r.items.length === 1 ? 'piece' : 'pieces'} from ${nb} ${nb === 1 ? 'brand' : 'brands'}${r.max ? `, under ${egp(r.max)}` : ''}${r.near ? '. No exact match, so these are the closest.' : ''}</p>
  <div class="shop" style="margin-top:28px"><form class="filters" id="filters" aria-label="Filters">${sel('type', 'Type', u('type'), 'All types')}${sel('brand', 'Brand', Object.entries(BRANDS).map(([k, b]) => [k, b.name]), 'All brands')}${sel('color', 'Colour', u('color'), 'All colours')}${sel('size', 'Size in stock', sizes, 'Any size')}${sel('max', 'Price', [['600', 'Under 600 EGP'], ['1000', 'Under 1,000 EGP'], ['1500', 'Under 1,500 EGP'], ['2500', 'Under 2,500 EGP']], 'Any price')}${sel('sort', 'Sort', [['low', 'Lowest price'], ['high', 'Highest price']], 'Mixed brands')}
  <label class="check"><input type="checkbox" name="stock" value="1" ${o.stock ? 'checked' : ''}>In stock only</label><label class="check"><input type="checkbox" name="fit" value="1" ${o.fit ? 'checked' : ''}>Can be tried on</label>${[...f.keys()].length ? '<a href="#/shop">Clear everything</a>' : ''}</form>
  <div>${r.items.length ? `<div class="grid">${r.items.map(card).join('')}</div>` : `<div class="empty"><h2>Nothing on the racks for that</h2><p>Try fewer words, or take off a filter.</p><a class="btn" href="#/shop">Show every piece</a></div>`}</div></div></section>`;
  $('#filters').onchange = e => { const n = new URLSearchParams(); if (q) n.set('q', q); for (const [k, v] of new FormData(e.currentTarget)) if (v) n.set(k, v); location.hash = '#/shop?' + n; };
};
V.p = id => {
  const p = BY[id]; if (!p) return V.missing(); let size = bestSize(p); const b = BRANDS[p.brand];
  const rel = PRODUCTS.filter(x => x.id !== id && x.brand !== p.brand && x.fit && x.fit.slot !== p.fit?.slot && inStock(x)).slice(0, 40).sort((x, y) => (x.color === p.color) - (y.color === p.color)).filter((_, i) => i % 5 === 0).slice(0, 4);
  main.innerHTML = `<section class="wrap prod"><div class="gal"><div class="main" style="background:${p.fit ? TILE[p.color] : '#f3f1f8'}">${p.fit ? '<canvas id="pcv" role="img" aria-label="On the mannequin"></canvas>' : `<img src="${esc(p.imgs[0])}" alt="${esc(p.name)}">`}</div>${p.imgs.slice(p.fit ? 0 : 1).map((s, i) => `<img loading="lazy" src="${esc(s)}" alt="${esc(p.name)}, brand photo ${i + 1}" onerror="this.remove()">`).join('')}</div>
  <div class="buy"><a href="#/brand/${p.brand}">${b.name}</a><h1>${esc(p.name)}</h1><p class="price">${egp(p.price)}</p><div id="opts"></div></div></section>
  <section class="wrap" style="padding-top:0"><div class="sec"><h2>Mix it with another brand</h2></div><div class="grid">${rel.map(card).join('')}</div></section>`;
  const draw = () => {
    const ok = hasSize(p, size);
    $('#opts').innerHTML = `<p style="margin-top:20px;font-weight:700">Size</p><div class="sizes">${p.sizes.map(([s, a]) => `<button class="${a ? '' : 'out'}" data-size="${esc(s)}" aria-pressed="${s === size}" aria-label="${esc(s)}${a ? '' : ', sold out'}">${esc(s)}</button>`).join('')}</div>
    <div class="row"><button class="btn" id="add" ${ok ? '' : 'disabled'}>${ok ? 'Add to bag' : inStock(p) ? 'This size is sold out' : 'Sold out'}</button>${p.fit ? `<button class="btn line" id="tryit">Try it on</button>` : ''}<button class="txt" data-wish="${p.id}" aria-pressed="${S.wish.includes(p.id)}">${S.wish.includes(p.id) ? 'Saved' : 'Save for later'}</button></div>
    <p class="note">${p.fit ? 'The mannequin shows the brand’s real product photo. Its size on the body is an estimate, because the listing gives no garment measurements.' : 'This brand only shows this piece on a model, so it can’t go on the mannequin yet.'}</p><p class="note">Price and stock read from <a href="${esc(p.url)}" target="_blank" rel="noopener">the ${b.name} listing</a> on 22 December 2026.</p>`;
    $$('[data-size]').forEach(x => x.onclick = () => { size = x.dataset.size; draw(); $(`[data-size="${size}"]`).focus(); });
    $('#add').onclick = () => { if (addBag(id, size)) { store(); toast('Added to bag'); } };
    if (p.fit) { $('#tryit').onclick = () => { S.look[p.fit.slot] = { id, size }; store(); location.hash = '#/fitting'; }; const l = mkLook(['top', 'layer', 'head', 'neck', 'bag'].includes(p.fit.slot) ? (p.fit.slot === 'top' || p.fit.slot === 'layer' ? 'g26' : 'b31 g26') : 'b31'); l[p.fit.slot] = { id, size }; paint($('#pcv'), l, { body: S.body, tone: S.tone, height: S.height, zoom: p.fit.slot === 'bottom' ? 'legs' : p.fit.slot === 'bag' ? 'full' : 'top' }); }
  };
  draw();
};
V.brands = () => { main.innerHTML = `<section class="wrap"><h1>Brands under this roof</h1><p class="lead">Three stores in this demo. Each one keeps its own name on every piece.</p></section><section class="brow">${brandTiles()}</section>`; };
V.brand = k => { const b = BRANDS[k]; if (!b) return V.missing(); const l = PRODUCTS.filter(p => p.brand === k); main.innerHTML = `<section class="wrap" style="background:${b.bg};color:${b.fg}"><h1>${b.name}</h1><p class="lead">${b.line}</p><p style="margin-top:14px"><a href="${b.url}" target="_blank" rel="noopener">Visit the brand’s own site</a></p></section><section class="wrap"><div class="sec"><h2>${l.length} pieces here</h2><a href="#/shop?brand=${k}">Filter these</a></div><div class="grid">${l.map(card).join('')}</div></section>`; };
V.looks = () => { main.innerHTML = `<section class="wrap"><h1>Looks mixed across brands</h1><p class="lead">Put one on, then swap anything you like.</p><div class="looks" style="margin-top:30px">${allLooks().map(lookCard).join('')}</div></section>`; paintLooks(); };
V.saved = () => { main.innerHTML = `<section class="wrap"><h1>Saved</h1>${S.looks.length ? `<h2 style="margin:28px 0 16px">Your looks</h2><div class="looks">${S.looks.map(lookCard).join('')}</div>` : ''}${S.wish.length ? `<h2 style="margin:34px 0 16px">Your pieces</h2><div class="grid">${S.wish.map(i => card(BY[i])).join('')}</div>` : ''}${S.looks.length + S.wish.length ? '' : '<div class="empty"><p>Tap the heart on a piece, or save a look in the fitting room, and it waits for you here.</p><a class="btn" href="#/shop">Shop all brands</a></div>'}</section>`; paintLooks(); };

/* fitting room */
let token = 0, yaw = .2, zoom = 'full', zk = 1, raf = 0;
const YAW = .75, clampYaw = v => Math.max(-YAW, Math.min(YAW, v));
const stageOpt = () => ({ body: S.body, tone: S.tone, height: S.height, tuck: S.tuck, yaw, zoom, ...small(), mode: 'mannequin' });
const small = () => innerWidth <= 820 && zoom === 'full' ? { k: .87, drop: .062 } : { k: zk, drop: 0 };
const turn = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const c = $('#cv'); if (c && mode === 'mannequin') Fit.spin(c, stageOpt()); }); };
const swing = () => {   // a short turn, so a new look shows it is really 3D
  if (mode !== 'mannequin' || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const to = yaw, t0 = performance.now(), n = token;
  const f = t => { if (n !== token || !$('#cv')) return; const p = Math.min(1, (t - t0) / 620); Fit.spin($('#cv'), { ...stageOpt(), yaw: to - .5 * (1 - p) ** 3 * Math.cos(p * 5) }); if (p < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
};
const drawStage = () => { const c = $('#cv'); if (!c) return; const n = ++token; const p = BY[S.look.bottom?.id]; $('#hem').textContent = p ? `${Fit.hem(p, S.look.bottom.size, S)} at ${S.height} cm (estimate)` : ''; $('.stage').style.background = S.bg; $('.zoom').style.display = mode === 'mannequin' ? '' : 'none'; const size = mode === 'mannequin' ? { zoom, ...small(), yaw } : innerWidth <= 820 ? { viewH: 218, floor: .9 } : { viewH: 204, floor: .92 };
  return paint(c, S.look, { body: S.body, tone: S.tone, height: S.height, tuck: S.tuck, mode: mode === 'photo' && !photo ? 'none' : mode, photo, build: mode === 'photo' && photo ? photo.build : 1, ...size, stale: () => n !== token }); };
const zoomBar = () => `<div class="zoom" role="group" aria-label="Zoom">${[['full', 'Whole look'], ['top', 'Top'], ['legs', 'Legs']].map(([v, t]) => `<button data-zoom="${v}" aria-pressed="${zoom === v}">${t}</button>`).join('')}</div>`;
V.fitting = () => {
  if (!Object.keys(S.look).length) { S.look = mkLook('g28 s35'); store(); }
  main.innerHTML = `<div class="room"><section class="stage" aria-label="Preview"><canvas id="cv" role="img"></canvas><p class="say2" id="hem" aria-live="polite"></p>${zoomBar()}<div class="bar"><div class="bgs" role="group" aria-label="Backdrop">${STAGE.map((c, i) => `<button class="sw" style="background:${c}" data-bg="${c}" aria-pressed="${S.bg === c}" aria-label="Backdrop ${i + 1}"></button>`).join('')}</div><button class="btn" id="spin">Spin a look</button></div></section><section class="panel" id="panel"></section></div>`;
  panel(); drawStage(); stageDrag();
  $('#spin').onclick = () => { const s = ['top', 'bottom', 'layer'], r = a => a[Math.random() * a.length | 0]; for (const k of s) if (!S.keep.includes(k)) { if (k === 'layer' && Math.random() < .4) { delete S.look.layer; continue; } const p = r(PRODUCTS.filter(p => p.fit?.slot === k && inStock(p) && p.id !== S.look[k]?.id)); S.look[k] = { id: p.id, size: bestSize(p) }; } for (const k of ['head', 'neck', 'bag']) if (!S.keep.includes(k)) delete S.look[k]; done(true); };
};
const done = sw => { store(); if (!$('#panel')) return; panel(); const p = drawStage(), n = token; if (sw === true) p.then(() => n === token && swing()); };
function stageDrag() {
  const c = $('#cv'); let from = null;
  c.onpointerdown = e => { from = [e.clientX, yaw]; c.setPointerCapture(e.pointerId); };
  c.onpointermove = e => { if (!from) return; yaw = clampYaw(from[1] + (e.clientX - from[0]) / 320); turn(); };
  c.onpointerup = c.onpointercancel = () => { from = null; };
  c.tabIndex = 0;
  c.onkeydown = e => { const d = { ArrowLeft: -.1, ArrowRight: .1 }[e.key]; if (d) { e.preventDefault(); yaw = clampYaw(yaw + d); turn(); } };
  $$('[data-zoom]').forEach(b => b.onclick = () => { zoom = b.dataset.zoom; $$('[data-zoom]').forEach(x => x.setAttribute('aria-pressed', x === b)); turn(); });
}
function panel() {
  const P = $('#panel'), top = $('.rack')?.scrollTop || 0, act = document.activeElement, key = act?.dataset?.k, w = Object.keys(SLOTS).filter(k => S.look[k]), tot = w.reduce((a, k) => a + BY[S.look[k].id].price, 0);
  $('#cv')?.setAttribute('aria-label', 'Wearing ' + w.map(k => BY[S.look[k].id].name).join(', '));
  const seg = (n, l, cur) => `<div class="seg" role="group">${l.map(([v, t]) => `<button data-k="${n}-${v}" data-set="${n}" data-v="${v}" aria-pressed="${cur === v}">${t}</button>`).join('')}</div>`;
  P.innerHTML = `<h1>Fitting room</h1>${seg('mode', [['mannequin', 'Mannequin'], ['photo', 'Your photo'], ['none', 'Just clothes']], mode)}
  ${mode === 'photo' ? `<div class="ctl"><label class="field wide">Full-length photo, standing straight<input type="file" id="file" accept="image/*"></label><p class="note wide" style="margin:0">Your photo stays on this device. It is never uploaded or saved.</p>${photo ? [['head', 'Top of your head', 0, .6], ['foot', 'Your feet', .4, 1], ['x', 'Left or right', .1, .9], ['build', 'Clothes width', .85, 1.35]].map(([k, l, a, b]) => `<label class="field">${l}<input type="range" data-ph="${k}" min="${a}" max="${b}" step=".005" value="${photo[k]}"></label>`).join('') : ''}</div>` : ''}
  <div class="ctl"><div><span class="lab">Body</span>${seg('body', [['male', 'Menswear'], ['female', 'Womenswear']], S.body)}</div>${mode === 'mannequin' ? `<div><span class="lab">Finish</span><div class="bgs" style="margin:14px 0">${[['sand', '#d3b196'], ['tan', '#a97e62'], ['deep', '#5b3827'], ['white', '#efeae2']].map(([t, c]) => `<button class="sw" data-k="tone-${t}" data-set="tone" data-v="${t}" style="background:${c};border-color:var(--ink)" aria-pressed="${S.tone === t}" aria-label="${t} mannequin"></button>`).join('')}</div></div>` : ''}
  <label class="field"><span class="lab">Your height <output id="ho">${S.height} cm</output></span><input type="range" id="height" data-k="height" min="150" max="198" value="${S.height}"></label><label class="check" style="font-weight:700"><input type="checkbox" id="tuck" data-k="tuck" ${S.tuck ? 'checked' : ''}>Tuck the top in</label></div>
  <h2>Wearing</h2><ul class="worn">${w.map(k => { const p = BY[S.look[k].id]; return `<li><img src="${thumb(p)}" alt=""><div><a href="#/p/${p.id}">${esc(p.name)}</a><small>${BRANDS[p.brand].name}, ${egp(p.price)}</small></div><select data-k="sz-${k}" data-sz="${k}" aria-label="Size of ${esc(p.name)}">${p.sizes.map(([s, a]) => `<option value="${esc(s)}" ${s === S.look[k].size ? 'selected' : ''}>${esc(s)}${a ? '' : ' (sold out)'}</option>`).join('')}</select><div class="acts"><button class="icon" data-k="keep-${k}" data-keep="${k}" aria-pressed="${S.keep.includes(k)}" title="Keep this piece when you spin">Keep</button><button class="icon" data-off="${k}" aria-label="Take off ${esc(p.name)}">Take off</button></div></li>`; }).join('') || '<li style="display:block">Nothing yet. Pick a piece below.</li>'}</ul>
  <div class="total"><b class="price">${egp(tot)}</b><div class="row"><button class="btn" id="addlook" ${w.length ? '' : 'disabled'}>Add look to bag</button><button class="btn line" id="savelook" ${w.length ? '' : 'disabled'}>Save look</button></div></div>
  <h2>Racks</h2><div class="seg" role="group" aria-label="Racks">${Object.entries(SLOTS).map(([k, l]) => `<button data-k="slot-${k}" data-slot="${k}" aria-pressed="${slot === k}">${l}</button>`).join('')}</div>
  <div class="rack">${PRODUCTS.filter(p => p.fit?.slot === slot).map(p => `<button data-k="put-${p.id}" data-put="${p.id}" aria-pressed="${S.look[slot]?.id === p.id}"><img loading="lazy" src="${thumb(p)}" alt="">${esc(p.name)}<b>${egp(p.price)}</b></button>`).join('')}</div>`;
  $('.rack').scrollTop = top; if (key) $(`[data-k="${key}"]`)?.focus({ preventScroll: true });
  const on = (s, e, f) => $$(s, P).forEach(x => x[e] = () => f(x));
  on('[data-set]', 'onclick', x => { x.dataset.set === 'mode' ? mode = x.dataset.v : S[x.dataset.set] = x.dataset.v; done(); });
  on('[data-slot]', 'onclick', x => { slot = x.dataset.slot; panel(); $('.rack').scrollTop = 0; });
  on('[data-put]', 'onclick', x => { const id = x.dataset.put; S.look[slot]?.id === id ? delete S.look[slot] : wear(id); done(true); });
  on('[data-off]', 'onclick', x => { delete S.look[x.dataset.off]; done(); });
  on('[data-keep]', 'onclick', x => { const k = x.dataset.keep; S.keep = S.keep.includes(k) ? S.keep.filter(y => y !== k) : [...S.keep, k]; done(); });
  on('[data-sz]', 'onchange', x => { S.look[x.dataset.sz].size = x.value; done(); });
  on('[data-ph]', 'oninput', x => { photo[x.dataset.ph] = +x.value; drawStage(); });
  $('#height').oninput = e => { S.height = +e.target.value; $('#ho').textContent = S.height + ' cm'; drawStage(); store(); };
  $('#tuck').onchange = e => { S.tuck = e.target.checked; done(); };
  if ($('#file')) $('#file').onchange = e => { const f = e.target.files[0]; if (!f) return; const i = new Image(); i.onload = () => { photo = { img: i, head: .06, foot: .95, x: .5, build: 1 }; done(); }; i.onerror = () => toast('That file is not a photo we can open. Try a JPG or PNG.'); i.src = URL.createObjectURL(f); };
  $('#addlook').onclick = () => { const miss = w.filter(k => !addBag(S.look[k].id, S.look[k].size)); store(); toast(miss.length === w.length ? 'Every piece is sold out in these sizes' : miss.length ? `Added ${w.length - miss.length}. Sold out in this size: ${miss.map(k => BY[S.look[k].id].name).join(', ')}` : 'Look added to bag'); };
  $('#savelook').onclick = () => { S.looks.unshift({ id: 'm' + Date.now(), mine: 1, name: `My look ${S.looks.length + 1}`, body: S.body, tone: S.tone, height: S.height, tuck: S.tuck, bg: S.bg, look: JSON.parse(JSON.stringify(S.look)) }); store(); toast('Look saved'); };
}

/* challenges */
const worn = () => Object.values(S.look).map(x => ({ ...BY[x.id], size: x.size })), sum = l => l.reduce((a, p) => a + p.price, 0), nBrand = l => new Set(l.map(p => p.brand)).size, full = () => S.look.bottom && (S.look.top || S.look.layer);
const CH = [
  { id: 'uni', name: 'Lecture in an hour', brief: 'Get dressed fast and cheap.', g: [['A top and a bottom', full], ['The whole look is under 2,000 EGP', () => full() && sum(worn()) < 2000], ['From two different brands', () => full() && sum(worn()) < 2000 && nBrand(worn()) > 1]] },
  { id: 'pink', name: 'Pink on purpose', brief: 'One pink piece is an accident. Two is a look.', g: [['One pink piece', () => worn().some(p => p.color === 'pink')], ['Two pink pieces', () => worn().filter(p => p.color === 'pink').length > 1], ['Three pieces or more, under 4,000 EGP', () => worn().filter(p => p.color === 'pink').length > 1 && worn().length > 2 && sum(worn()) < 4000]] },
  { id: 'cold', name: 'Cold night on the Corniche', brief: 'The wind off the Nile is not playing.', g: [['A jacket or hoodie with something long below', () => S.look.layer && BY[S.look.bottom?.id]?.fit.len > 60], ['A top under the jacket', () => S.look.layer && S.look.bottom && S.look.top], ['Add a beanie or a scarf', () => S.look.layer && S.look.bottom && S.look.top && (S.look.head || S.look.neck)]] },
  { id: 'three', name: 'Three stores, one look', brief: 'What Wekala is for.', g: [['Two brands in one look', () => nBrand(worn()) > 1], ['All three brands', () => nBrand(worn()) > 2], ['Every piece in stock in your size', () => nBrand(worn()) > 2 && worn().every(p => hasSize(p, p.size))]] },
  { id: 'loud', name: 'Loud clothes, quiet wallet', brief: 'No black, no white, no grey.', g: [['Three pieces', () => worn().length > 2], ['No black, white or grey', () => worn().length > 2 && !worn().some(p => ['black', 'white', 'grey'].includes(p.color))], ['Under 3,500 EGP', () => worn().length > 2 && !worn().some(p => ['black', 'white', 'grey'].includes(p.color)) && sum(worn()) < 3500]] },
];
const RANK = [[0, 'Window shopper'], [3, 'Rack digger'], [7, 'Wekala regular'], [11, 'Stylist'], [15, 'Boss of the Wekala']], starCount = () => Object.values(S.stars).reduce((a, b) => a + b, 0);
V.challenges = () => {
  const n = starCount(), r = RANK.filter(x => x[0] <= n).pop(), nx = RANK.find(x => x[0] > n);
  main.innerHTML = `<section class="wrap" style="padding-bottom:28px"><h1>Styling challenges</h1><p class="lead">Build a look in the fitting room, then come back and have it judged.</p></section><section class="rank"><div><h2>${r[1]}</h2><p>${n} of 15 stars${nx ? `. ${nx[0] - n} more to reach ${nx[1]}` : ''}</p></div><div class="meter" role="img" aria-label="${n} of 15 stars"><i style="width:${n / 15 * 100}%"></i></div></section>
  <section class="wrap" style="padding-top:28px">${CH.map(c => `<article class="ch"><div><h2>${c.name}</h2><p>${c.brief}</p><ul>${c.g.map((g, i) => `<li class="${(S.stars[c.id] || 0) > i ? 'on' : ''}">${STAR}<span>${g[0]}${(S.stars[c.id] || 0) > i ? '<span class="vh">, won</span>' : ''}</span></li>`).join('')}</ul></div><div class="row"><button class="btn" data-judge="${c.id}">Judge my look</button><a href="#/fitting">Change my look</a></div></article>`).join('')}</section>`;
  $$('[data-judge]').forEach(b => b.onclick = () => { const c = CH.find(x => x.id === b.dataset.judge); let s = 0; while (s < 3 && c.g[s][1]()) s++; const old = S.stars[c.id] || 0; S.stars[c.id] = Math.max(old, s); store(); const y = scrollY; V.challenges(); scrollTo(0, y); toast(s === 3 ? `Three stars for ${c.name}` : `${s} ${s === 1 ? 'star' : 'stars'}. Still missing: ${c.g[s][0].toLowerCase()}`); $(`[data-judge="${c.id}"]`).focus({ preventScroll: true }); });
};

/* bag and checkout: everything happens here, no brand sites involved */
const bagSum = () => S.bag.reduce((a, b) => a + BY[b.id].price * b.n, 0);
const groups = l => Object.entries(BRANDS).map(([k, b]) => [b.name, l.filter(x => BY[x.id].brand === k)]).filter(g => g[1].length);
const summary = btn => `<div class="sum"><h2>One order</h2><dl><dt>Pieces</dt><dd>${egp(bagSum())}</dd><dt>Delivery in this demo</dt><dd>Free</dd><dt><b>Total</b></dt><dd><b>${egp(bagSum())}</b></dd></dl>${btn}<p class="note" style="color:inherit">This is a demo. No order is sent to a brand and no money is taken.</p></div>`;
V.bag = () => {
  main.innerHTML = `<section class="wrap"><h1>Your bag</h1>${S.bag.length ? `<div class="two" style="margin-top:24px"><div>${groups(S.bag).map(([n, l]) => `<h3 style="margin-top:20px">${n}</h3>${l.map(b => { const p = BY[b.id], i = S.bag.indexOf(b); return `<div class="bagline"><img src="${esc(thumb(p))}" alt=""><div><a href="#/p/${p.id}"><b>${esc(p.name)}</b></a><p>Size ${esc(b.size)}</p><p class="row"><button class="icon" data-q="${i},-1" aria-label="One less">−</button><span>${b.n}</span><button class="icon" data-q="${i},1" aria-label="One more">+</button><button class="icon" data-q="${i},-99">Remove</button></p></div><b>${egp(p.price * b.n)}</b></div>`; }).join('')}`).join('')}</div>${summary('<a class="btn" href="#/checkout">Check out</a>')}</div>` : '<div class="empty"><p>Nothing in here yet.</p><a class="btn" href="#/shop">Shop all brands</a></div>'}</section>`;
  $$('[data-q]').forEach(b => b.onclick = () => { const [i, d] = b.dataset.q.split(',').map(Number); S.bag[i].n += d; if (S.bag[i].n < 1) S.bag.splice(i, 1); store(); V.bag(); });
};
V.checkout = () => {
  if (!S.bag.length) return V.bag();
  main.innerHTML = `<section class="wrap"><h1>Check out</h1><div class="two" style="margin-top:24px"><form class="form" id="co" novalidate><label class="field">Full name<input name="name" autocomplete="name" required></label><label class="field">Mobile number<input name="phone" type="tel" autocomplete="tel" inputmode="tel" required></label><label class="field">Governorate<select name="gov">${['Cairo', 'Giza', 'Alexandria', 'Qalyubia', 'Dakahlia', 'Sharqia', 'Gharbia', 'Other'].map(x => `<option>${x}</option>`).join('')}</select></label><label class="field">Street, building and flat<input name="address" autocomplete="street-address" required></label><fieldset><legend style="font-weight:700">Payment</legend><label class="check"><input type="radio" name="pay" value="Cash on delivery" checked>Cash on delivery</label><label class="check"><input type="radio" name="pay" value="InstaPay on delivery">InstaPay on delivery</label></fieldset><p class="err" id="err" role="alert"></p><button class="btn">Place demo order</button><p class="note">These details stay on this page and are not saved.</p></form>${summary('<a href="#/bag">Edit bag</a>')}</div></section>`;
  $('#co').onsubmit = e => { e.preventDefault(); const f = new FormData(e.target), bad = !f.get('name').trim() ? ['name', 'Enter your full name.'] : !/^(\+?20|0)?1[0125]\d{8}$/.test(f.get('phone').replace(/[\s-]/g, '')) ? ['phone', 'Enter an Egyptian mobile number, like 010 1234 5678.'] : !f.get('address').trim() ? ['address', 'Enter the street, building and flat.'] : 0; if (bad) { $('#err').textContent = bad[1]; e.target.elements[bad[0]].focus(); return; } order = { no: 'WK-' + String(Date.now()).slice(-6), bag: S.bag, total: bagSum(), pay: f.get('pay'), gov: f.get('gov') }; S.bag = []; store(); location.hash = '#/order'; };
};
V.order = () => { if (!order) return V.bag(); main.innerHTML = `<section class="wrap" style="background:var(--sun)"><h1>Demo order placed</h1><p class="lead">${order.no}, ${egp(order.total)}, ${order.pay.toLowerCase()}, to ${order.gov}. In the real shop, Wekala would now pass each brand its own part.</p></section><section class="wrap">${groups(order.bag).map(([n, l]) => `<h2 style="margin-top:22px">${n} packs</h2>${l.map(b => `<div class="bagline"><img src="${esc(thumb(BY[b.id]))}" alt=""><div><b>${esc(BY[b.id].name)}</b><p>Size ${esc(b.size)}, ${b.n} ${b.n === 1 ? 'piece' : 'pieces'}</p></div><b>${egp(BY[b.id].price * b.n)}</b></div>`).join('')}`).join('')}<p style="margin-top:26px"><a class="btn" href="#/shop">Keep shopping</a></p></section>`; };
const text = (h, b) => { main.innerHTML = `<section class="wrap prose"><h1>${h}</h1>${b}</section>`; };
V.about = () => text('One roof, every brand', `<p>A wekala was a trading house: many merchants, one courtyard. This is that idea for Egyptian clothes. You search once, every brand answers, and you see the pieces together on a body before you buy.</p><h2>What is real here</h2><p>The product photos, names, prices and sizes come from the brands’ public listings on 22 December 2026. The clothes in the fitting room are cut out of those photos. The shop, bag and checkout are a demo.</p><h2>How the fitting room works</h2><p>The mannequin is a real 3D body from MakeHuman, an open-source project, released under CC0. Each brand photo is wrapped around it as a 3D garment, so you can drag to turn it. We only use the front photos, so it turns part of the way. Clothes keep their size when you change your height, so the same trousers sit shorter on a taller body. It is an estimate until brands share garment measurements.</p>`);
V['for-brands'] = () => text('Hang your rack here', `<p>You keep your name on every piece. Shoppers find you when they search for what you make, and can try your clothes with what they are already wearing.</p><h2>What we need for each piece</h2><ul><li>One photo of the front, laid flat or on a ghost mannequin, on a plain background</li><li>Name, price, colours and sizes in stock</li><li>Garment measurements in cm for each size: chest, length and sleeve for tops; waist, inseam, outseam and hem for bottoms</li><li>Written permission to show your photos and logo</li></ul>`);
V.help = () => text('Delivery and returns', `<p>This is a demo, so nothing is delivered. This is how the real shop is planned to work.</p><h2>Delivery</h2><p>You pay once. Each brand packs its own pieces, and your order page shows every parcel.</p><h2>Returns</h2><p>You would start a return from Wekala, whichever brand made the piece. Terms will be agreed with each brand before launch.</p><h2>Sizes</h2><p>The fitting room gives an estimate. Check the brand’s size guide before choosing.</p>`);
V.missing = () => text('That page is not here', '<p>The link may be old.</p><p><a class="btn" href="#/shop">Shop all brands</a></p>');

document.addEventListener('click', e => {
  const t = e.target.closest('[data-wish],[data-try],[data-wear],[data-dellook],[data-bg]'); if (!t) return; const d = t.dataset;
  if (d.wish) { const on = !S.wish.includes(d.wish); S.wish = on ? [...S.wish, d.wish] : S.wish.filter(i => i !== d.wish); $$(`[data-wish="${d.wish}"]`).forEach(b => { b.setAttribute('aria-pressed', on); if (b.classList.contains('txt')) b.textContent = on ? 'Saved' : 'Save for later'; }); store(); toast(on ? 'Saved' : 'Removed from saved'); }
  if (d.try) { wear(d.try); slot = BY[d.try].fit.slot; store(); location.hash = '#/fitting'; }
  if (d.wear) { const l = allLooks().find(x => x.id === d.wear); S.look = JSON.parse(JSON.stringify(l.look)); S.body = l.body; S.tone = l.tone; S.bg = l.bg; S.tuck = !!l.tuck; store(); location.hash = '#/fitting'; }
  if (d.dellook) { S.looks = S.looks.filter(l => l.id !== d.dellook); store(); route(); }
  if (d.bg) { S.bg = d.bg; $$('[data-bg]').forEach(b => b.setAttribute('aria-pressed', b === t)); store(); drawStage(); }
});
$('#find').onsubmit = e => { e.preventDefault(); const q = $('#q').value.trim(); location.hash = '#/shop' + (q ? '?q=' + encodeURIComponent(q) : ''); $('#q').blur(); };
$('.skip').onclick = e => { e.preventDefault(); main.focus(); };
let first = true;
function route() { const [path, qs] = location.hash.replace(/^#\/?/, '').split('?'), [v, id] = path.split('/'); token++; (Object.hasOwn(V, v) ? V[v] : V.missing)(id && decodeURIComponent(id), new URLSearchParams(qs)); if (v !== 'shop') $('#q').value = ''; $$('#nav a').forEach(a => a.getAttribute('href') === '#/' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); const h = $('h1', main)?.textContent; document.title = v && h ? `${h} | Wekala` : 'Wekala'; if (!first) { scrollTo(0, 0); main.focus({ preventScroll: true }); } first = false; }
addEventListener('hashchange', route); let rz, lw = innerWidth; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { drawStage(); if (innerWidth !== lw) { lw = innerWidth; paintLooks(); hero(); } }, 150); });
store(); route();
