const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], main = $('#main');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const egp = n => Math.round(n).toLocaleString('en') + ' EGP';
const SLOTS = { top: 'Tops', layer: 'Jackets', bottom: 'Jeans' };
const TILE = { white: '#ff4f9a', cream: '#1f3fd1', beige: '#19b7a5', black: '#ffd21f', grey: '#ff4f9a', burgundy: '#ffc8ff', green: '#ffc8ff', blue: '#ffd21f', navy: '#ff9433', brown: '#a2dcc9', camel: '#1f3fd1', pink: '#ffd21f' };
const STAGE = ['#ffd21f', '#ff4f9a', '#1f3fd1', '#a2dcc9', '#ff9433', '#ffffff'];
const LOOKS = [
  { id: 'corniche', name: 'Corniche at 6 pm', bg: '#ffd21f', w: 'g56 s35' }, { id: 'orchard', name: 'Orchard shift', bg: '#ff4f9a', w: 'g8 s33' },
  { id: 'leather', name: 'Leather, but light', bg: '#a2dcc9', w: 'g9 s27 s35' }, { id: 'pinky', name: 'Pink under brown', bg: '#ffc8ff', w: 's17 s3 s33' },
  { id: 'lecture', name: 'Late to the lecture', bg: '#ff9433', w: 'g9 s33' }, { id: 'weirdo', name: 'Mostly Weirdo', bg: '#a2dcc9', w: 'g56 s27 s33' },
  { id: 'candy', name: 'Candy and denim', bg: '#ffd21f', w: 's17 s35' }, { id: 'workshop', name: 'Workshop boss', bg: '#ff9433', w: 'g56 s3 s35' },
];
const S = Object.assign({ look: {}, keep: [], open: true, hung: null, bg: '#ffd21f', wish: [], looks: [], bag: [], stars: {} }, (() => { try { return JSON.parse(localStorage.getItem('wekala-v2')) || {}; } catch { return {}; } })());
for (const k in S.look) if (BY[S.look[k]?.id]?.fit?.slot !== k) delete S.look[k];
S.keep = S.keep.filter(k => SLOTS[k]); S.looks = S.looks.filter(l => { for (const k in l.look) if (BY[l.look[k]?.id]?.fit?.slot !== k) delete l.look[k]; return Object.keys(l.look).length; }); if (S.hung && BY[S.hung.id]?.fit?.slot !== 'layer') S.hung = null;
S.bag = S.bag.filter(b => BY[b.id]); S.wish = S.wish.filter(i => BY[i]);
let slot = 'top', order = null;
const store = () => { try { localStorage.setItem('wekala-v2', JSON.stringify(S)); } catch { } $('#bagN').textContent = S.bag.reduce((n, b) => n + b.n, 0) || ''; $('#savedN').textContent = S.wish.length + S.looks.length || ''; };
let tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2600); };
const inStock = p => p.sizes.some(s => s[1]), bestSize = p => { const a = p.sizes.filter(s => s[1]); const l = a.length ? a : p.sizes; return (l.find(s => s[0] === 'M' || s[0] === '34') || l[l.length >> 1])[0]; };
const hasSize = (p, z) => p.sizes.some(s => s[0] === z && s[1]);
/* the piece just picked is always the one you see: a new top takes the jacket off and hangs it next to you */
const wear = (id, size) => { const p = BY[id]; if (!p?.fit) return; if (p.fit.slot === 'top' && S.look.layer) { S.hung = S.look.layer; delete S.look.layer; } if (p.fit.slot === 'layer') S.hung = null; S.look[p.fit.slot] = { id, size: size || bestSize(p) }; };
const mkLook = ids => Object.fromEntries((Array.isArray(ids) ? ids : ids.split(' ')).filter(i => BY[i]?.fit).map(i => [BY[i].fit.slot, { id: i, size: bestSize(BY[i]) }]));
const thumb = p => p.cut ? `img/fit/${p.id}.webp` : p.imgs[0];
const addBag = (id, size) => { const p = BY[id]; if (!hasSize(p, size)) return false; const e = S.bag.find(b => b.id === id && b.size === size); e ? e.n++ : S.bag.push({ id, size, n: 1 }); return true; };
const STAR = '<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.800 7.400.700-5.600 5 1.700 7.300L12 18l-6.500 3.800 1.700-7.300-5.600-5L9 8.800z"/></svg>';
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 15.500 2.500 12 2.500 8.300A5 5 0 0 1 12 6a5 5 0 0 1 9.500 2.300C21.500 12 19 15.500 12 21z"/></svg>';
const saveBtn = p => `<button class="save" data-wish="${p.id}" aria-pressed="${S.wish.includes(p.id)}" aria-label="Save ${esc(p.name)}">${HEART}</button>`;
const card = p => `<article class="card"><a class="pic" href="#/p/${p.id}" style="background:${p.cut ? TILE[p.color] : '#eceaf3'}" tabindex="-1" aria-hidden="true"><img loading="lazy" class="${p.cut ? '' : 'full'}" src="${esc(thumb(p))}" alt="">${inStock(p) ? '' : '<span class="gone">Sold out</span>'}${p.fit ? '' : ''}</a>${saveBtn(p)}
  <div style="position:relative">${p.fit ? `<button class="try" style="bottom:auto;top:-52px" data-try="${p.id}" aria-label="Try on ${esc(p.name)}">Try on</button>` : ''}<h3><a href="#/p/${p.id}">${esc(p.name)}</a></h3><p class="meta"><span>${BRANDS[p.brand].name}</span><b>${egp(p.price)}</b></p></div></article>`;
const lookCard = l => { const ps = Object.values(l.look).map(x => BY[x.id]).filter(Boolean); return `<article class="look"><div class="cv" style="background:${l.bg}"><canvas data-look="${l.id}" role="img" aria-label="${esc(l.name)}: ${esc(ps.map(p => p.name).join(', '))}"></canvas></div><h3>${esc(l.name)}</h3><p>${ps.length} pieces from ${[...new Set(ps.map(p => BRANDS[p.brand].name))].join(' and ')}, ${egp(ps.reduce((a, p) => a + p.price, 0))}</p><div class="row"><button class="btn" data-wear="${l.id}">Wear this look</button>${l.mine ? `<button class="txt" data-dellook="${l.id}">Remove</button>` : ''}</div></article>`; };
const allLooks = () => [...LOOKS.map(l => ({ ...l, look: mkLook(l.w) })), ...S.looks];
async function paint(cv, look, o = {}) { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width) return; cv.width = r.width * d; cv.height = r.height * d;
  if (!Tryon.supported()) { cv.insertAdjacentHTML('afterend', '<p class="no3d">This browser cannot show 3D. Try a newer one.</p>'); return; } try { await Tryon.draw(cv, look, { yaw: -.25, open: !!look.top, ...o }); } catch (e) { console.warn(e); toast('The 3D files did not load. Refresh the page.'); } }
/* looks are painted one after another, and only when they scroll into view */
let queue = Promise.resolve(); const seen = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const c = e.target, l = allLooks().find(x => x.id === c.dataset.look); seen.unobserve(c); if (l) queue = queue.then(() => c.isConnected && paint(c, l.look, { open: l.open ?? true })); }), { rootMargin: '300px' });
const paintLooks = () => $$('canvas[data-look]').forEach(c => seen.observe(c));

/* ---------- pages ---------- */
const V = {};
V[''] = () => {
  const ty = [['Jackets', 'g44', '#1f3fd1;color:#fff'], ['Jeans', 's35', '#ffd21f'], ['Knitwear', 'g28', '#ffc8ff'], ['Hoodies', 's10', '#ff4f9a'], ['Pants', 'g41', '#a2dcc9'], ['T-shirts', 'g56', '#ff9433']];
  const pick = 'g56 s27 g9 s35 g8 s3 s17 s33'.split(' ').map(i => BY[i]);
  main.innerHTML = `<section class="hero"><div class="say"><h1>Try on every brand at once</h1><p class="lead">Search Egyptian labels together, try their pieces on a 3D model from every side, and check out from one bag.</p><div class="acts"><a class="btn" href="#/fitting">Open the fitting room</a><a class="btn line" href="#/shop">Shop all brands</a></div>
    <p class="hot">${['parachute pants', 'pink', 'بنطلون واسع', 'jacket under 2000'].map(q => `<a href="#/shop?q=${encodeURIComponent(q)}">${q}</a>`).join('')}</p></div><div class="window"><canvas id="win" role="img" aria-label="The 3D model three times, wearing pieces from Gelati and SN2 Studios"></canvas></div></section>
  <nav class="types" aria-label="Shop by type">${ty.map(([t, i, c]) => `<a href="#/shop?type=${t}" style="background:${c}"><img src="img/fit/${i}.webp" alt="">${t}</a>`).join('')}</nav>
  <section class="wrap"><div class="sec"><h2>On the racks</h2><a href="#/shop">See all ${PRODUCTS.length} pieces</a></div><div class="grid">${pick.map(card).join('')}</div></section>
  <section class="wrap band"><div class="sec"><h2>Mixed across brands</h2><a href="#/looks">See every look</a></div><div class="looks">${allLooks().slice(0, 4).map(lookCard).join('')}</div></section>
  <section class="rank"><div><h2>Win the styling challenges</h2><p>Five briefs, three stars each. You have ${starCount()} of 15.</p></div><a class="btn" href="#/challenges">Play a challenge</a></section>
  <section class="brow">${brandTiles()}</section>`;
  paintLooks(); hero();
};
async function hero() {
  const cv = $('#win'); if (!cv) return; const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); cv.width = r.width * d; cv.height = r.height * d; const g = cv.getContext('2d');
  const set = [['s17 s3 s33', .22], ['g8 s33', .78], ['g9 s27 s35', .5]], t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height;
  for (const [w, x] of set) { await paint2(t, mkLook(w), { yaw: (x - .5) * 1.1 - .12, open: true, shift: x - .5, k: 1.04 }); if (!cv.isConnected) return; g.drawImage(t, 0, 0); }
}
const paint2 = (cv, look, o) => Tryon.supported() ? Tryon.draw(cv, look, o).catch(console.warn) : 0;
const brandTiles = () => Object.entries(BRANDS).map(([k, b]) => `<a href="#/brand/${k}" style="background:${b.bg};color:${b.fg}"><b>${b.name}</b><span>${b.line}</span></a>`).join('');
V.shop = (_, f) => {
  const q = f.get('q') || '', o = { type: f.get('type'), brand: f.get('brand'), color: f.get('color'), size: f.get('size'), max: +f.get('max') || 0, sort: f.get('sort'), stock: f.get('stock'), fit: f.get('fit') };
  const r = WekalaSearch.search(q, o), u = k => [...new Set(PRODUCTS.map(p => p[k]))].sort(), sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '32', '34', '36', '38', '40', '42', '44'];
  const sel = (n, l, a, any) => `<label>${l}<select name="${n}"><option value="">${any}</option>${a.map(x => { const [v, t] = Array.isArray(x) ? x : [x, x[0].toUpperCase() + x.slice(1)]; return `<option value="${v}" ${f.get(n) === v ? 'selected' : ''}>${t}</option>`; }).join('')}</select></label>`;
  $('#q').value = q; const nb = new Set(r.items.map(p => p.brand)).size;
  main.innerHTML = `<section class="wrap"><h1>${q ? esc(q) : esc(o.type || 'Every rack')}</h1><p class="lead" role="status">${r.items.length} ${r.items.length === 1 ? 'piece' : 'pieces'} from ${nb} ${nb === 1 ? 'brand' : 'brands'}${r.max ? `, under ${egp(r.max)}` : ''}${r.near ? '. No exact match, so these are the closest.' : ''}</p>
  <div class="shop" style="margin-top:28px"><form class="filters" id="filters" aria-label="Filters">${sel('type', 'Type', u('type'), 'All types')}${sel('brand', 'Brand', Object.entries(BRANDS).map(([k, b]) => [k, b.name]), 'All brands')}${sel('color', 'Colour', u('color'), 'All colours')}${sel('size', 'Size in stock', sizes, 'Any size')}${sel('max', 'Price', [['600', 'Under 600 EGP'], ['1000', 'Under 1,000 EGP'], ['1500', 'Under 1,500 EGP'], ['2500', 'Under 2,500 EGP']], 'Any price')}${sel('sort', 'Sort', [['low', 'Lowest price'], ['high', 'Highest price']], 'Mixed brands')}
  <label class="check"><input type="checkbox" name="stock" value="1" ${o.stock ? 'checked' : ''}>In stock only</label><label class="check"><input type="checkbox" name="fit" value="1" ${o.fit ? 'checked' : ''}>3D try-on</label>${[...f.keys()].length ? '<a href="#/shop">Clear everything</a>' : ''}</form>
  <div>${r.items.length ? `<div class="grid">${r.items.map(card).join('')}</div>` : `<div class="empty"><h2>Nothing on the racks for that</h2><p>Try fewer words, or take off a filter.</p><a class="btn" href="#/shop">Show every piece</a></div>`}</div></div></section>`;
  $('#filters').onchange = e => { const n = new URLSearchParams(); if (q) n.set('q', q); for (const [k, v] of new FormData(e.currentTarget)) if (v) n.set(k, v); location.hash = '#/shop?' + n; };
};
V.p = id => {
  const p = BY[id]; if (!p) return V.missing(); let size = bestSize(p); const b = BRANDS[p.brand];
  const rel = PRODUCTS.filter(x => x.id !== id && x.brand !== p.brand && x.cut && (x.fit ? x.fit.slot !== p.fit?.slot : x.type !== p.type) && inStock(x)).sort((x, y) => !!y.fit - !!x.fit || (x.color === p.color) - (y.color === p.color)).slice(0, 4);
  main.innerHTML = `<section class="wrap prod"><div class="gal"><div class="main" style="background:${p.fit ? TILE[p.color] : '#f3f1f8'}">${p.fit ? '<canvas id="pcv" role="img" aria-label="On the 3D model. Drag to turn."></canvas>' : `<img src="${esc(p.imgs[0])}" alt="${esc(p.name)}">`}</div>${p.imgs.slice(p.fit ? 0 : 1).map((s, i) => `<img loading="lazy" src="${esc(s)}" alt="${esc(p.name)}, brand photo ${i + 1}" onerror="this.remove()">`).join('')}</div>
  <div class="buy"><a href="#/brand/${p.brand}">${b.name}</a><h1>${esc(p.name)}</h1><p class="price">${egp(p.price)}</p><div id="opts"></div></div></section>
  <section class="wrap" style="padding-top:0"><div class="sec"><h2>Mix it with another brand</h2></div><div class="grid">${rel.map(card).join('')}</div></section>`;
  const draw = () => {
    const ok = hasSize(p, size);
    $('#opts').innerHTML = `<p style="margin-top:20px;font-weight:700">Size</p><div class="sizes">${p.sizes.map(([s, a]) => `<button class="${a ? '' : 'out'}" data-size="${esc(s)}" aria-pressed="${s === size}" aria-label="${esc(s)}${a ? '' : ', sold out'}">${esc(s)}</button>`).join('')}</div>
    <div class="row"><button class="btn" id="add" ${ok ? '' : 'disabled'}>${ok ? 'Add to bag' : inStock(p) ? 'This size is sold out' : 'Sold out'}</button>${p.fit ? `<button class="btn line" id="tryit">Try it on</button>` : ''}<button class="txt" data-wish="${p.id}" aria-pressed="${S.wish.includes(p.id)}">${S.wish.includes(p.id) ? 'Saved' : 'Save for later'}</button></div>
    <p class="note">${p.fit ? `${p.fit.cm}. ${p.fit.est ? 'The brand gives no numbers for this piece, so we estimated them from the photo.' : 'From the brand’s size chart.'} Shown on a 170 cm model.` : 'This piece is not in 3D yet. Eight pieces are, in the <a href="#/fitting">fitting room</a>.'}</p><p class="note">Price and stock read from <a href="${esc(p.url)}" target="_blank" rel="noopener">the ${b.name} listing</a> on 22 December 2026.</p>`;
    $$('[data-size]').forEach(x => x.onclick = () => { size = x.dataset.size; draw(); $(`[data-size="${size}"]`).focus(); });
    $('#add').onclick = () => { if (addBag(id, size)) { store(); toast('Added to bag'); } };
    if (p.fit) $('#tryit').onclick = () => { wear(id, size); slot = p.fit.slot; store(); location.hash = '#/fitting'; };
  };
  draw();
  if (p.fit) { const c = $('#pcv'), l = mkLook(p.fit.slot === 'bottom' ? 'g56' : 's35'); l[p.fit.slot] = { id, size }; const o = { zoom: p.fit.slot === 'bottom' ? 'legs' : 'top', yaw: -.25, open: false }; paint(c, l, o); turnable(c, () => o.yaw, v => { o.yaw = v; Tryon.spin(c, o); }); }
};
V.brands = () => { main.innerHTML = `<section class="wrap"><h1>Brands under this roof</h1><p class="lead">Three stores in this demo. Each one keeps its own name on every piece.</p></section><section class="brow">${brandTiles()}</section>`; };
V.brand = k => { const b = BRANDS[k]; if (!b) return V.missing(); const l = PRODUCTS.filter(p => p.brand === k); main.innerHTML = `<section class="wrap" style="background:${b.bg};color:${b.fg}"><h1>${b.name}</h1><p class="lead">${b.line}</p><p style="margin-top:14px"><a href="${b.url}" target="_blank" rel="noopener">Visit the brand’s own site</a></p></section><section class="wrap"><div class="sec"><h2>${l.length} pieces here</h2><a href="#/shop?brand=${k}">Filter these</a></div><div class="grid">${l.map(card).join('')}</div></section>`; };
V.looks = () => { main.innerHTML = `<section class="wrap"><h1>Looks mixed across brands</h1><p class="lead">Put one on, then swap anything you like.</p><div class="looks" style="margin-top:30px">${allLooks().map(lookCard).join('')}</div></section>`; paintLooks(); };
V.saved = () => { main.innerHTML = `<section class="wrap"><h1>Saved</h1>${S.looks.length ? `<h2 style="margin:28px 0 16px">Your looks</h2><div class="looks">${S.looks.map(lookCard).join('')}</div>` : ''}${S.wish.length ? `<h2 style="margin:34px 0 16px">Your pieces</h2><div class="grid">${S.wish.map(i => card(BY[i])).join('')}</div>` : ''}${S.looks.length + S.wish.length ? '' : '<div class="empty"><p>Tap the heart on a piece, or save a look in the fitting room, and it waits for you here.</p><a class="btn" href="#/shop">Shop all brands</a></div>'}</section>`; paintLooks(); };

/* fitting room */
let token = 0, yaw = -.25, zoom = 'full', raf = 0;
const stageOpt = () => ({ yaw, zoom, open: S.open, ...(innerWidth <= 820 && zoom === 'full' ? { k: 1.12, drop: .07 } : { k: zoom === 'full' ? 1.1 : 1, drop: zoom === 'full' ? .02 : 0 }) });
const turn = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const c = $('#cv'); if (c) Tryon.spin(c, stageOpt()); }); };
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const glide = (to, ms = 520) => { const a = yaw, t0 = performance.now(), n = token; if (calm()) { yaw = to; return turn(); } const f = t => { if (n !== token || !$('#cv')) return; const p = Math.min(1, (t - t0) / ms); yaw = a + (to - a) * (1 - (1 - p) ** 3); Tryon.spin($('#cv'), stageOpt()); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
/* drag or arrow keys turn the model all the way round */
function turnable(c, get, set) {
  let from = null; c.style.touchAction = 'pan-y'; c.style.cursor = 'grab'; c.tabIndex = 0;
  c.onpointerdown = e => { from = [e.clientX, get()]; c.setPointerCapture(e.pointerId); };
  c.onpointermove = e => { if (from) set(from[1] - (e.clientX - from[0]) / 150); };
  c.onpointerup = c.onpointercancel = () => { from = null; };
  c.onkeydown = e => { const d = { ArrowLeft: .2, ArrowRight: -.2 }[e.key]; if (d) { e.preventDefault(); set(get() + d); } };
}
const drawStage = () => { const c = $('#cv'); if (!c) return Promise.resolve(); const n = ++token, r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); $('.stage').style.background = S.bg; $('#hem').textContent = 'Size M on a 170 cm model. Drag to turn.';
  const w = r.width * d | 0, h = r.height * d | 0; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  $('.stage').classList.add('busy'); return paintStage(c, n).finally(() => n === token && $('.stage')?.classList.remove('busy')); };
const paintStage = async (c, n) => { if (!Tryon.supported()) { $('#hem').textContent = 'This browser cannot show 3D. Try a newer one.'; return; } try { await Tryon.draw(c, S.look, { ...stageOpt(), stale: () => n !== token }); } catch (e) { console.warn(e); toast('The 3D files did not load. Refresh the page.'); } };
const zoomBar = () => `<div class="zoom" role="group" aria-label="View">${[['full', 'Whole look'], ['top', 'Top'], ['legs', 'Jeans']].map(([v, t]) => `<button data-zoom="${v}" aria-pressed="${zoom === v}">${t}</button>`).join('')}<button id="flip">Turn round</button></div>`;
V.fitting = () => {
  if (!Object.keys(S.look).length) { S.look = mkLook('g56 s35'); store(); }
  main.innerHTML = `<div class="room"><section class="stage" aria-label="Preview"><canvas id="cv" role="img"></canvas><p class="say2" id="hem" aria-live="polite"></p>${zoomBar()}<div class="bar"><div class="bgs" role="group" aria-label="Backdrop">${STAGE.map((c, i) => `<button class="sw" style="background:${c}" data-bg="${c}" aria-pressed="${S.bg === c}" aria-label="Backdrop ${i + 1}"></button>`).join('')}</div><button class="btn" id="spin">Spin a look</button></div></section><section class="panel" id="panel"></section></div>`;
  panel(); drawStage(); turnable($('#cv'), () => yaw, v => { yaw = v; turn(); });
  $$('[data-zoom]').forEach(b => b.onclick = () => { zoom = b.dataset.zoom; $$('[data-zoom]').forEach(x => x.setAttribute('aria-pressed', x === b)); turn(); });
  $('#flip').onclick = () => glide((Math.round((yaw + .25) / Math.PI) + 1) * Math.PI - .25, 800);
  $('#spin').onclick = () => { const r = a => a[Math.random() * a.length | 0]; S.hung = null; for (const k of ['top', 'bottom', 'layer']) if (!S.keep.includes(k)) { if (k === 'layer' && Math.random() < .4) { delete S.look.layer; continue; } const p = r(PRODUCTS.filter(p => p.fit?.slot === k && p.id !== S.look[k]?.id)); S.look[k] = { id: p.id, size: bestSize(p) }; } done(true); };
};
/* after a pick, face the front again so the new piece is what you see */
const done = pick => { store(); if (!$('#panel')) return; panel(); const p = drawStage(), n = token; if (pick === true) p.then(() => { if (n !== token) return; const to = Math.round((yaw + .25) / (2 * Math.PI)) * 2 * Math.PI - .25; if (!calm() && Math.abs(to - yaw) < .05) yaw = to + .5; glide(to); }); };
function panel() {
  const P = $('#panel'), key = document.activeElement?.dataset?.k, w = Object.keys(SLOTS).filter(k => S.look[k]), tot = w.reduce((a, k) => a + BY[S.look[k].id].price, 0), h = S.hung && BY[S.hung.id];
  $('#cv')?.setAttribute('aria-label', '3D model wearing ' + w.map(k => BY[S.look[k].id].name).join(', '));
  P.innerHTML = `<h1>Fitting room</h1><p class="note">Eight pieces, made in 3D from the brands’ photos and size charts.</p>
  <h2>Racks</h2><div class="seg" role="group" aria-label="Racks">${Object.entries(SLOTS).map(([k, l]) => `<button data-k="slot-${k}" data-slot="${k}" aria-pressed="${slot === k}">${l}</button>`).join('')}</div>
  <div class="rack">${PRODUCTS.filter(p => p.fit?.slot === slot).map(p => `<button data-k="put-${p.id}" data-put="${p.id}" aria-pressed="${S.look[slot]?.id === p.id}"><img src="${thumb(p)}" alt="">${esc(p.name)}<b>${egp(p.price)}</b></button>`).join('')}</div>
  ${h ? `<p class="hung"><img src="${thumb(h)}" alt=""><span>We took off the jacket so you can see the new top.</span><button class="btn line" data-k="back" id="back">Put jacket back</button></p>` : ''}
  <h2>Wearing</h2><ul class="worn">${w.map(k => { const p = BY[S.look[k].id]; return `<li><img src="${thumb(p)}" alt=""><div><a href="#/p/${p.id}">${esc(p.name)}</a><small>${BRANDS[p.brand].name}, ${egp(p.price)}</small></div><select data-k="sz-${k}" data-sz="${k}" aria-label="Size to buy, ${esc(p.name)}">${p.sizes.map(([s, a]) => `<option value="${esc(s)}" ${s === S.look[k].size ? 'selected' : ''}>${esc(s)}${a ? '' : ' (sold out)'}</option>`).join('')}</select><div class="acts">${k === 'layer' ? `<button class="icon" data-k="zip" id="zip">${S.open ? 'Zip up' : 'Open'}</button>` : ''}<button class="icon" data-k="keep-${k}" data-keep="${k}" aria-pressed="${S.keep.includes(k)}" title="Keep this piece when you spin">Keep</button><button class="icon" data-off="${k}" aria-label="Take off ${esc(p.name)}">Take off</button></div></li>`; }).join('') || '<li style="display:block">Nothing yet. Pick a piece above.</li>'}</ul>
  <div class="total"><b class="price">${egp(tot)}</b><div class="row"><button class="btn" id="addlook" ${w.length ? '' : 'disabled'}>Add look to bag</button><button class="btn line" id="savelook" ${w.length ? '' : 'disabled'}>Save look</button></div></div>`;
  if (key) $(`[data-k="${key}"]`)?.focus({ preventScroll: true });
  const on = (s, e, f) => $$(s, P).forEach(x => x[e] = () => f(x));
  on('[data-slot]', 'onclick', x => { slot = x.dataset.slot; panel(); });
  on('[data-put]', 'onclick', x => { const id = x.dataset.put; S.look[slot]?.id === id ? delete S.look[slot] : wear(id); done(true); });
  on('[data-off]', 'onclick', x => { delete S.look[x.dataset.off]; done(); });
  on('[data-keep]', 'onclick', x => { const k = x.dataset.keep; S.keep = S.keep.includes(k) ? S.keep.filter(y => y !== k) : [...S.keep, k]; store(); panel(); });
  on('[data-sz]', 'onchange', x => { S.look[x.dataset.sz].size = x.value; store(); panel(); });
  if ($('#back')) $('#back').onclick = () => { S.look.layer = S.hung; S.hung = null; S.open = true; done(true); };
  if ($('#zip')) $('#zip').onclick = () => { S.open = !S.open; done(true); };
  $('#addlook').onclick = () => { const miss = w.filter(k => !addBag(S.look[k].id, S.look[k].size)); store(); toast(miss.length === w.length ? 'Every piece is sold out in these sizes' : miss.length ? `Added ${w.length - miss.length}. Sold out in this size: ${miss.map(k => BY[S.look[k].id].name).join(', ')}` : 'Look added to bag'); };
  $('#savelook').onclick = () => { S.looks.unshift({ id: 'm' + Date.now(), mine: 1, name: `My look ${S.looks.length + 1}`, open: S.open, bg: S.bg, look: JSON.parse(JSON.stringify(S.look)) }); store(); toast('Look saved'); };
}

/* challenges */
const worn = () => Object.values(S.look).map(x => ({ ...BY[x.id], size: x.size })), sum = l => l.reduce((a, p) => a + p.price, 0), nBrand = l => new Set(l.map(p => p.brand)).size, full = () => S.look.bottom && (S.look.top || S.look.layer);
const cosy = () => S.look.layer && S.look.bottom && BY[S.look.top?.id]?.type === 'Sweatshirts';
const CH = [
  { id: 'uni', name: 'Lecture in an hour', brief: 'Get dressed fast and cheap.', g: [['A top and jeans', full], ['The whole look is under 2,500 EGP', () => full() && sum(worn()) < 2500], ['From two different brands', () => full() && sum(worn()) < 2500 && nBrand(worn()) > 1]] },
  { id: 'pink', name: 'Pink on purpose', brief: 'One pink piece. Make it look planned.', g: [['Wear the pink tee', () => S.look.top?.id === 's17'], ['Add jeans', () => S.look.top?.id === 's17' && S.look.bottom], ['Put a jacket over it, open', () => S.look.top?.id === 's17' && S.look.bottom && S.look.layer && S.open]] },
  { id: 'cold', name: 'Cold night on the Corniche', brief: 'The wind off the Nile is not playing.', g: [['A jacket with jeans', () => S.look.layer && S.look.bottom], ['A sweatshirt under the jacket', () => cosy()], ['Zip the jacket up', () => cosy() && !S.open]] },
  { id: 'mix', name: 'Two stores, one look', brief: 'What Wekala is for.', g: [['Two brands in one look', () => nBrand(worn()) > 1], ['A top, a jacket and jeans', () => nBrand(worn()) > 1 && worn().length > 2], ['Every piece in stock in your size', () => nBrand(worn()) > 1 && worn().length > 2 && worn().every(p => hasSize(p, p.size))]] },
  { id: 'loud', name: 'Loud clothes, quiet wallet', brief: 'No black, no white, no grey.', g: [['Three pieces', () => worn().length > 2], ['No black, white or grey', () => worn().length > 2 && !worn().some(p => ['black', 'white', 'grey'].includes(p.color))], ['Under 4,500 EGP', () => worn().length > 2 && !worn().some(p => ['black', 'white', 'grey'].includes(p.color)) && sum(worn()) < 4500]] },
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
V.about = () => text('One roof, every brand', `<p>A wekala was a trading house: many merchants, one courtyard. This is that idea for Egyptian clothes. You search once, every brand answers, and you see the pieces together on a body before you buy.</p><h2>What is real here</h2><p>The product photos, names, prices and sizes come from the brands’ public listings on 22 December 2026. The eight pieces in the fitting room are made in 3D from those photos and the brands’ size charts. The shop, bag and checkout are a demo.</p><h2>How the fitting room works</h2><p>Each piece is cut as a flat pattern in centimetres, sewn together on the computer and dropped onto a 170 cm 3D model, so it hangs and folds like cloth. Then the brand’s own front and back photos are printed on it. Every mix of top, jacket and jeans is worked out before you open the site, so nothing cuts through.</p><p>You see size M (34 in jeans). Two brands’ listings gave numbers; for the pink tee and the two sweatshirts we estimated them from the photos. The back of the pink tee is made from its front photo.</p>`);
V['for-brands'] = () => text('Hang your rack here', `<p>You keep your name on every piece. Shoppers find you when they search for what you make, and can try your clothes with what they are already wearing.</p><h2>What we need for each piece</h2><ul><li>Photos of the front and back, laid flat or on a ghost mannequin, on a plain background</li><li>Name, price, colours and sizes in stock</li><li>Garment measurements in cm for each size: chest, length and sleeve for tops; waist, inseam, outseam and hem for bottoms</li><li>Written permission to show your photos and logo</li></ul>`);
V.help = () => text('Delivery and returns', `<p>This is a demo, so nothing is delivered. This is how the real shop is planned to work.</p><h2>Delivery</h2><p>You pay once. Each brand packs its own pieces, and your order page shows every parcel.</p><h2>Returns</h2><p>You would start a return from Wekala, whichever brand made the piece. Terms will be agreed with each brand before launch.</p><h2>Sizes</h2><p>The fitting room shows size M on a 170 cm model. Check the brand’s size guide before choosing.</p>`);
V.missing = () => text('That page is not here', '<p>The link may be old.</p><p><a class="btn" href="#/shop">Shop all brands</a></p>');

document.addEventListener('click', e => {
  const t = e.target.closest('[data-wish],[data-try],[data-wear],[data-dellook],[data-bg]'); if (!t) return; const d = t.dataset;
  if (d.wish) { const on = !S.wish.includes(d.wish); S.wish = on ? [...S.wish, d.wish] : S.wish.filter(i => i !== d.wish); $$(`[data-wish="${d.wish}"]`).forEach(b => { b.setAttribute('aria-pressed', on); if (b.classList.contains('txt')) b.textContent = on ? 'Saved' : 'Save for later'; }); store(); toast(on ? 'Saved' : 'Removed from saved'); }
  if (d.try) { wear(d.try); slot = BY[d.try].fit.slot; store(); location.hash = '#/fitting'; }
  if (d.wear) { const l = allLooks().find(x => x.id === d.wear); S.look = JSON.parse(JSON.stringify(l.look)); S.hung = null; S.open = l.open ?? true; S.bg = l.bg; store(); location.hash = '#/fitting'; }
  if (d.dellook) { S.looks = S.looks.filter(l => l.id !== d.dellook); store(); route(); }
  if (d.bg) { S.bg = d.bg; $$('[data-bg]').forEach(b => b.setAttribute('aria-pressed', b === t)); store(); drawStage(); }
});
$('#find').onsubmit = e => { e.preventDefault(); const q = $('#q').value.trim(); location.hash = '#/shop' + (q ? '?q=' + encodeURIComponent(q) : ''); $('#q').blur(); };
$('.skip').onclick = e => { e.preventDefault(); main.focus(); };
let first = true;
function route() { const [path, qs] = location.hash.replace(/^#\/?/, '').split('?'), [v, id] = path.split('/'); token++; (Object.hasOwn(V, v) ? V[v] : V.missing)(id && decodeURIComponent(id), new URLSearchParams(qs)); if (v !== 'shop') $('#q').value = ''; $$('#nav a').forEach(a => a.getAttribute('href') === '#/' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); const h = $('h1', main)?.textContent; document.title = v && h ? `${h} | Wekala` : 'Wekala'; if (!first) { scrollTo(0, 0); main.focus({ preventScroll: true }); } first = false; }
addEventListener('hashchange', route); let rz, lw = innerWidth; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { drawStage(); if (innerWidth !== lw) { lw = innerWidth; paintLooks(); hero(); } }, 150); });
store(); route();
