{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const egp = n => 'EGP ' + n.toLocaleString('en-US');
const KEY = 'wekala-v1';
let S = {
  h: 172, f: 1, ins: 0, mode: 'character', ch: { skin: '#b9784f', hair: 'curls', hairc: '#2b1a1d' }, scene: 'market',
  worn: { bottom: { id: 'p1', size: 'M' }, top: { id: 't1', size: 'M' }, shoes: { id: 's2', size: '42' }, head: { id: 'h4', size: 'One size' } },
  bag: [], looks: [], stars: {}, quest: null, q: '', fil: {},
};
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
hot?.snapshot?.(() => S);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const body = () => makeBody(S.h, S.f, S.ins);
const pieces = (w = S.worn) => Object.entries(w).filter(([, v]) => v).map(([slot, v]) => ({ slot, ...v, p: byId[v.id] })).filter(x => x.p);
const sum = a => a.reduce((t, x) => t + x.p.price, 0);
const stars = () => Object.values(S.stars).reduce((a, b) => a + b, 0), solved = () => Object.keys(S.stars).length;
const RANKS = [[0, 'Window shopper'], [2, 'Haggler'], [6, 'Stylist'], [11, 'El Me3allem']];
const rank = () => RANKS.filter(r => stars() >= r[0]).pop()[1];

/* ---------- sizes and fit ---------- */
function bestSize(p, b = body()) {
  if (p.sizes === ONE) return ONE[0];
  if (p.slot === 'shoes') return p.sizes.includes('42') && S.h > 168 ? '42' : S.h > 182 ? '44' : S.h > 158 ? '40' : '38';
  const v = p.slot === 'bottom' ? (b.waistC - 82) / 8 : (b.chest - 96) / 8, i = Math.max(0, Math.min(3, Math.round(v) + 1));
  return p.sizes.reduce((a, s) => Math.abs(SML.indexOf(s) - i) < Math.abs(SML.indexOf(a) - i) ? s : a);
}
function hemText(h, b) {
  const r = Math.round(h);
  if (r < -1) return ['drag', `${-r} cm too long, stacks on your shoes`];
  if (h < 4) return ['ok', 'Full length, just off the floor'];
  if (h < b.crotch * .11) return ['ok', `Covers the ankle, ${r} cm up`];
  if (h < b.crotch * .26) return ['ok', `Shows your ankle, ${r} cm up`];
  if (h < b.knee - 7) return ['ok', `Lands mid-calf, ${r} cm up`];
  if (h < b.knee + 6) return ['ok', `Lands at the knee, ${r} cm up`];
  return ['ok', `Above the knee, ${r} cm up`];
}
function fitNote({ p, size }, b) {
  const m = measure(p, size, b);
  if (p.slot === 'bottom') { const e = m.waistFlat * 2 - b.waistC; return hemText(m.hem, b)[1] + (e < -4 ? ', tight waist' : e > 9 ? ', loose waist' : ''); }
  if (p.slot === 'top' || p.slot === 'layer') {
    const e = m.chest * 2 - b.chest, fit = e < -4 ? 'Too tight' : e < 6 ? 'Close fit' : e < 18 ? 'Regular fit' : e < 32 ? 'Oversized' : 'Very oversized';
    const at = m.hem > b.waist + 1 ? 'cropped above the waist' : m.hem > b.hip ? 'ends at the hip' : m.hem > b.crotch - 6 ? 'covers the hip' : m.hem > b.knee ? 'ends mid-thigh' : 'ends ' + Math.max(0, Math.round(m.hem)) + ' cm off the floor';
    return `${fit}, ${at}`;
  }
  return p.slot === 'shoes' ? 'EU size' : 'Fits most';
}

/* ---------- stage ---------- */
function drawStage(pop) {
  const b = body(), bt = S.worn.bottom && byId[S.worn.bottom.id], d = $('#doll');
  // a 145 cm shopper really looks shorter than a 200 cm one
  d.setAttribute('viewBox', '-74 -222 148 232');
  let tape = `<g class="tape"><rect x="-72" y="-210" width="11" height="210" fill="#fff" stroke="${INK}" stroke-width=".9"/>`;
  for (let i = 0; i <= 200; i += 5) tape += `<path d="M-72 ${-i}h${i % 20 ? (i % 10 ? 2.5 : 4) : 1.5}" stroke="${INK}" stroke-width=".6"/>` + (i % 20 || !i ? '' : `<text x="-62" y="${-i + 1.8}" text-anchor="end" font-size="5" font-family="Lalezar" fill="${INK}">${i}</text>`);
  tape += `<path d="M-72 ${-S.h}H-14" stroke="${INK}" stroke-width=".9" stroke-dasharray="3 2"/><g transform="translate(-72 ${-S.h})"><path d="M0 -5.500h21l5 5.500l-5 5.500h-21z" fill="#ff6a2b" stroke="${INK}" stroke-width=".9"/><text x="11.500" y="3" text-anchor="middle" font-size="8.500" font-family="Lalezar" fill="${INK}">${S.h}</text></g></g>`;
  let hem = ''; const tag = $('#hemTag');
  const tp = S.worn.top && byId[S.worn.top.id], mt = tp && measure(tp, S.worn.top.size, b), mb = bt && measure(bt, S.worn.bottom.size, b);
  const m = mb && !(mt && mt.hem < mb.hem) ? mb : mt && mt.hem < b.knee ? mt : null; // whichever piece hangs lowest
  if (m) {
    const t = hemText(m.hem, b), y = -Math.max(0, m.hem);
    hem = `<g class="hemline"><path d="M-61 ${n1(y)}H46" stroke="${INK}" stroke-width="1" stroke-dasharray="3 2"/><path d="M-61 ${n1(y)}l7 -4v8z" fill="#ffd21f" stroke="${INK}" stroke-width=".9"/></g>`;
    tag.textContent = t[1]; tag.className = 'hemtag ' + t[0]; tag.hidden = false;
  } else tag.hidden = true;
  d.innerHTML = tape + `<ellipse cx="0" cy="1" rx="42" ry="5" fill="${INK}" opacity=".35"/><g class="person" filter="url(#stick)">${drawLook(S.worn, b, S.mode, S.ch)}</g>` + hem +
    '<defs><filter id="stick" x="-15%" y="-8%" width="130%" height="116%"><feMorphology in="SourceAlpha" operator="dilate" radius="1.7" result="o"/><feFlood flood-color="#fff"/><feComposite in2="o" operator="in" result="w"/><feMerge><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
  if (pop) $$(`.g-${pop}`, d).forEach(g => g.classList.add('pop'));
  $('#h').value = S.h; $('#hOut').textContent = S.h + ' cm';
  const w = pieces(), a = $('#addLook');
  a.innerHTML = w.length ? `Add look to bag <b>${egp(sum(w))}</b>` : 'Pick something from the racks'; a.disabled = !w.length;
  $('#bagN').textContent = S.bag.length;
}
const drawBack = () => { if (SCENES[S.scene].need > solved()) S.scene = 'market'; $('#scene').innerHTML = drawScene(S.scene); };

/* ---------- views ---------- */
const HANGER = `<svg class="hanger" viewBox="0 0 60 34" aria-hidden="true"><path d="M30 18V13c5-1 6-9 0-10-4 0-6 3-5 6M30 18L6 31h48z" fill="none"/></svg>`;
const tile = p => { const on = S.worn[p.slot]?.id === p.id; return `<li><button class="tile${on ? ' on' : ''}" data-wear="${p.id}" aria-pressed="${on}">${HANGER}<span class="pic">${thumb(p)}</span><span class="tag">${egp(p.price)}</span><b>${esc(p.name)}</b><small><i style="background:${BRANDS[p.brand].color}"></i>${esc(BRANDS[p.brand].name)}</small></button></li>`; };
const opts = (o, v) => o.map(([k, n]) => `<option value="${k}"${k === (v || '') ? ' selected' : ''}>${n}</option>`).join('');
const TRY = ['parachute pants', 'black hoodie', 'بنطلون واسع', 'pink under 900', 'hijab'];

/* with no search on, deal the racks out one category at a time */
const mix = (a, yes) => { if (!yes) return a; const g = ['top', 'bottom', 'layer', 'shoes', 'head', 'bag'].map(s => a.filter(p => p.slot === s)), o = []; for (let i = 0; o.length < a.length; i++) g.forEach(x => x[i] && o.push(x[i])); return o; };
const views = {
  racks: async () => {
    const F = S.fil, hits = mix(await WekalaAPI.search(S.q, F), !S.q && !F.slot && !F.sort), nb = new Set(hits.map(p => p.brand)).size;
    return `<h1>${S.q ? `${hits.length} ${hits.length === 1 ? 'match' : 'matches'} for “${esc(S.q)}” at ${nb} ${nb === 1 ? 'brand' : 'brands'}` : 'Search once. Every brand answers.'}</h1>
    <p class="chips">${S.q ? '<button data-q="">Clear search</button>' : ''}${TRY.filter(t => t !== S.q).map(t => `<button data-q="${t}">${t}</button>`).join('')}</p>
    <div class="filters">
      <label>Type<select id="fslot">${opts([['', 'Everything'], ...Object.entries(SLOTS)], F.slot)}</select></label>
      <label>Brand<select id="fbrand">${opts([['', 'All brands'], ...Object.entries(BRANDS).map(([k, b]) => [k, b.name])], F.brand)}</select></label>
      <label>Size<select id="fsize">${opts([['', 'Any size'], ...[...SML, ...EU].map(s => [s, s])], F.size)}</select></label>
      <label>Price<select id="fmax">${opts([['', 'Any price'], ...[400, 700, 1000, 1500].map(n => [String(n), 'Up to ' + n])], String(F.max || ''))}</select></label>
      <label>Sort<select id="fsort">${opts([['', 'Mixed'], ['low', 'Cheapest first'], ['high', 'Priciest first']], F.sort)}</select></label>
    </div>
    ${hits.length ? `<ul class="rack">${hits.map(tile).join('')}</ul>` : `<div class="empty"><p>No brand has that yet. Loosen the filters or try another word.</p><button class="btn" data-reset>Show everything</button></div>`}`;
  },
  look: () => {
    const w = pieces(), b = body(), nb = new Set(w.map(x => x.p.brand)).size;
    return `<h1>${w.length ? `${w.length} ${w.length === 1 ? 'piece' : 'pieces'} from ${nb} ${nb === 1 ? 'brand' : 'brands'}` : 'Nothing on yet'}</h1>
    ${w.length ? `<ul class="worn">${w.map(x => `<li><span class="pic">${thumb(x.p)}</span><div><b>${esc(x.p.name)}</b><small>${esc(BRANDS[x.p.brand].name)}, ${egp(x.p.price)}</small><p>${fitNote(x, b)}</p>
      <div class="sizes" role="group" aria-label="Size">${x.p.sizes.map(s => `<button data-size="${x.slot}|${s}" aria-pressed="${s === x.size}">${s}</button>`).join('')}</div></div>
      <div class="acts"><button data-lock="${x.slot}" aria-pressed="${!!x.lock}">${x.lock ? 'Kept' : 'Keep'}</button><button data-off="${x.slot}">Take off</button></div></li>`).join('')}</ul>
      <p class="note">Keep a piece and Spin a look only changes the rest.</p><button class="btn" data-save>Save this look</button>` : '<div class="empty"><p>Grab a piece from the racks, or spin a look and start from there.</p><button class="btn" data-spin>Spin a look</button></div>'}
    ${S.looks.length ? `<h2>Saved looks</h2><ul class="saved">${S.looks.map((l, i) => `<li><button data-load="${i}" aria-label="Wear saved look ${i + 1}"><svg viewBox="-62 -200 124 206" aria-hidden="true">${drawLook(l, REF, S.mode, S.ch)}</svg>${egp(sum(pieces(l)))}</button><button class="x" data-del="${i}">Remove</button></li>`).join('')}</ul>` : ''}`;
  },
  character: () => {
    const M = { character: ['Character', 'Big head, big attitude, true body lengths'], mannequin: ['Mannequin', 'Real proportions, no face'], none: ['Just clothes', 'Only how pieces sit together'] };
    const mini = m => `<svg viewBox="-62 -200 124 206" aria-hidden="true">${drawLook(S.worn, REF, m, S.ch)}</svg>`;
    const SK = ['#f3cfae', '#dda377', '#b9784f', '#8a5234', '#5a3423'], HC = ['#2b1a1d', '#6b3a22', '#c98a3c', '#ff4f9a', '#1f3fd1', '#d9d6e6'];
    return `<h1>Make it look like you, or don’t</h1>
    <div class="modes">${Object.entries(M).map(([k, [n, d]]) => `<button data-mode="${k}" aria-pressed="${S.mode === k}">${mini(k)}<b>${n}</b><small>${d}</small></button>`).join('')}</div>
    <div class="fields">
      <label>Build <output id="fOut">${buildName()}</output><input id="fr" type="range" min="82" max="135" value="${Math.round(S.f * 100)}"></label>
      <label>Inside leg in cm, if you know it<input id="ins" type="number" inputmode="numeric" min="60" max="100" placeholder="About ${Math.round(S.h * .47)} for your height" value="${S.ins || ''}"></label>
    </div>
    ${S.mode === 'character' ? `<h2>Skin</h2><div class="sw">${SK.map((c, i) => `<button data-skin="${c}" style="background:${c}" aria-label="Skin tone ${i + 1}" aria-pressed="${S.ch.skin === c}"></button>`).join('')}</div>
    <h2>Hair</h2><div class="chips">${Object.entries(HAIRS).map(([k, n]) => `<button data-hair="${k}" aria-pressed="${S.ch.hair === k}">${n}</button>`).join('')}</div>
    <div class="sw">${HC.map((c, i) => `<button data-hairc="${c}" style="background:${c}" aria-label="Hair colour ${i + 1}" aria-pressed="${S.ch.hairc === c}"></button>`).join('')}</div><p class="note">Hijabs are on the headwear rack.</p>` : ''}
    <h2>Backdrop</h2><div class="scenes">${Object.entries(SCENES).map(([k, s]) => { const no = s.need > solved(); return `<button data-scene="${k}" aria-pressed="${S.scene === k}" ${no ? 'disabled' : ''}><svg viewBox="0 0 400 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${drawScene(k)}</svg><b>${s.name}</b><small>${no ? `Solve ${s.need} ${s.need === 1 ? 'challenge' : 'challenges'}` : 'Unlocked'}</small></button>`; }).join('')}</div>`;
  },
  challenges: () => `<h1>${rank()}, ${stars()} of ${QUESTS.length * 3} stars</h1>
    <p class="note">Dress the character to the brief, then hand it in. One star for solving it, one for using under 80% of the budget, one if no brand repeats.</p>
    <ul class="quests">${QUESTS.map(q => { const c = q.rules.map(r => [r[0], !!r[1](ctx())]), t = sum(pieces()), all = c.every(x => x[1]) && t <= q.budget, open = S.quest === q.id;
      return `<li class="${open ? 'open' : ''}" style="--c:${q.c}"><button class="qh" data-quest="${q.id}" aria-expanded="${open}"><b>${q.name}</b><span class="st" aria-label="${S.stars[q.id] || 0} of 3 stars">${[1, 2, 3].map(n => star(n <= (S.stars[q.id] || 0))).join('')}</span></button>
      ${open ? `<p>${q.brief}</p><div class="meter"><i style="width:${Math.min(100, t / q.budget * 100)}%" class="${t > q.budget ? 'over' : ''}"></i><span>${egp(t)} of ${egp(q.budget)}</span></div>
      <ul class="rules">${c.map(([n, ok]) => `<li class="${ok ? 'ok' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5"/>${ok ? '<path d="M6 12l4 5 8-10"/>' : ''}</svg>${n}<span class="vh">${ok ? 'done' : 'not yet'}</span></li>`).join('')}</ul>
      <button class="btn" data-hand="${q.id}" ${all ? '' : 'disabled'}>${all ? 'Hand in this look' : t > q.budget ? `${egp(t - q.budget)} over budget` : `${c.filter(x => !x[1]).length} to go`}</button>` : ''}</li>`; }).join('')}</ul>`,
};
const star = on => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 7 7 .6-5.400 4.700L18.300 22 12 17.800 5.700 22l1.700-7.700L2 9.600 9 9z" fill="${on ? '#ffd21f' : 'none'}"/></svg>`;
const buildName = () => S.f < .92 ? 'Slim' : S.f < 1.06 ? 'Medium' : S.f < 1.2 ? 'Broad' : 'Big';

/* ---------- challenges ---------- */
function ctx() { const w = pieces(), b = body(), g = s => w.find(x => x.slot === s); return { w, b, g, m: s => g(s) && measure(g(s).p, g(s).size, b), brands: new Set(w.map(x => x.p.brand)).size, fams: new Set(w.map(x => x.p.fam)) }; }
const noDrag = ['Pants or skirt that don’t drag on the floor', c => c.m('bottom') && c.m('bottom').hem > -1];
const QUESTS = [
  { id: 'uni', c: '#ffd21f', name: 'First day at uni', budget: 3000, brief: 'You overslept, the microbus is full, and everyone is about to see this fit.', rules: [['A top, bottoms and shoes', c => c.g('top') && c.g('bottom') && c.g('shoes')], ['Something to carry a laptop in', c => c.g('bag')], ['At least 3 brands', c => c.brands >= 3], noDrag] },
  { id: 'eid', c: '#ff9cc8', name: 'Eid at Teta’s', budget: 3500, brief: 'Teta will inspect every centimetre. Look sharp, stay covered, eat kahk.', rules: [['Long sleeves', c => ['top', 'layer'].some(s => c.g(s)?.p.spec.sl > 40)], ['Covered down to the ankle', c => Math.min(c.m('bottom')?.hem ?? 99, c.m('top')?.hem ?? 99) < 16], ['Shoes, but no slides', c => c.g('shoes') && c.g('shoes').p.kind !== 'slides'], ['3 colours at most', c => c.w.length > 1 && c.fams.size <= 3], ['Nothing dragging', c => c.w.length && (c.m('bottom')?.hem ?? 5) > -1]] },
  { id: 'sahel', c: '#8fe0d6', name: 'Sahel on a student budget', budget: 1700, brief: 'Everyone there paid triple. Nobody needs to know you didn’t.', rules: [['Bottoms above the knee', c => c.m('bottom')?.hem > c.b.knee], ['Short sleeves', c => c.g('top')?.p.spec.sl < 30 && !c.g('layer')], ['Shade for your head', c => c.g('head')], ['Shoes', c => c.g('shoes')], ['At least 3 brands', c => c.brands >= 3]] },
  { id: 'farah', c: '#ff8a55', name: 'Street wedding, front row', budget: 4500, brief: 'The speakers are taller than the building. Dress louder than the DJ.', rules: [['A pattern somewhere', c => c.w.some(x => ['plaid', 'stripe'].includes(x.p.spec.pat))], ['Something pink, yellow or red', c => ['pink', 'yellow', 'red'].some(f => c.fams.has(f))], ['A layer on top', c => c.g('layer')], ['At least 5 pieces', c => c.w.length >= 5], ['4 colours or more', c => c.fams.size >= 4]] },
  { id: 'black', c: '#c79bff', name: 'All black in Zamalek', budget: 5500, brief: 'You are “in a creative field”. You carry one book and never open it.', rules: [['Every piece is black', c => c.w.length && c.w.every(x => x.p.fam === 'black')], ['At least 5 pieces', c => c.w.length >= 5], ['At least 3 brands', c => c.brands >= 3], ['Shoes', c => c.g('shoes')]] },
];

/* ---------- actions ---------- */
let route = 'racks', toastT;
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 2400); };
async function render() { const r = route, html = await views[r](); if (r !== route) return; $('#view').innerHTML = html; $$('#tabs a').forEach(a => a.hash === '#' + route ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); save(); }
/* redraw in place without losing keyboard focus */
async function refresh() { const a = document.activeElement, at = a?.closest('#view') && [...a.attributes].find(x => x.name.startsWith('data-')), sc = $('#panel').scrollTop; await render(); $('#panel').scrollTop = sc; if (at) $(`#view [${at.name}="${CSS.escape(at.value)}"]`)?.focus({ preventScroll: true }); }
function toTop() { $('#panel').scrollTop = 0; if (innerWidth <= 820) { const y = $('#panel').offsetTop - $('#stage').offsetHeight; if (scrollY > y) scrollTo(0, y); } }
function go() { const h = location.hash.slice(1); route = views[h] ? h : 'racks'; render(); toTop(); }
function wear(id) {
  const p = byId[id], cur = S.worn[p.slot];
  if (cur?.id === id) delete S.worn[p.slot]; else S.worn[p.slot] = { id, size: bestSize(p) };
  drawStage(p.slot); refresh();
}
function spin() {
  const q = route === 'challenges' && QUESTS.find(x => x.id === S.quest), cap = q ? q.budget : 5000, keep = Object.fromEntries(Object.entries(S.worn).filter(([, v]) => v?.lock));
  let best = null;
  for (let t = 0; t < 60; t++) {
    const w = { ...keep };
    for (const s of ['bottom', 'top', 'layer', 'shoes', 'head', 'bag']) {
      if (w[s] || Math.random() > { bottom: 1, top: 1, shoes: 1, layer: .5, head: .55, bag: .45 }[s]) continue;
      const a = PRODUCTS.filter(p => p.slot === s), p = a[Math.random() * a.length | 0]; w[s] = { id: p.id, size: bestSize(p) };
    }
    const c = pieces(w), clash = new Set(c.map(x => x.p.fam)).size, pats = c.filter(x => ['plaid', 'stripe'].includes(x.p.spec.pat)).length, sc = -clash * 2 - (pats > 1 ? 5 : 0) + new Set(c.map(x => x.p.brand)).size * 2 + Math.random() * 4 - (sum(c) > cap ? 50 : 0);
    if (!best || sc > best.sc) best = { sc, w };
  }
  S.worn = best.w; drawStage(); $$('#doll .gar').forEach(g => g.classList.add('pop')); refresh();
}
function handIn(id) {
  const q = QUESTS.find(x => x.id === id), w = pieces(), t = sum(w), before = solved(), n = 1 + (t <= q.budget * .8) + (new Set(w.map(x => x.p.brand)).size === w.length);
  S.stars[id] = Math.max(S.stars[id] || 0, n); drawStage();
  const un = Object.values(SCENES).find(s => s.need > before && s.need <= solved());
  toast(`${n} ${n === 1 ? 'star' : 'stars'}! ${un ? un.name + ' backdrop unlocked' : 'Mabrouk'}`); burst(); refresh();
}
function burst() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const e = document.createElement('div'); e.className = 'burst';
  e.innerHTML = [...Array(26)].map((_, i) => `<i style="--x:${(Math.random() * 2 - 1).toFixed(2)};--y:${Math.random().toFixed(2)};--r:${Math.random() * 720 | 0}deg;background:${['#ffd21f', '#1f3fd1', '#19b7a5', '#fff', '#ff6a2b'][i % 5]}"></i>`).join('');
  $('#stage').append(e); setTimeout(() => e.remove(), 1500);
}

/* ---------- one bag, one checkout ---------- */
let step = 'bag', order = null;
function bagHTML() {
  const L = S.bag.map((x, i) => ({ ...x, i, p: byId[x.id] })).filter(x => x.p), t = sum(L), by = Object.groupBy ? Object.groupBy(L, x => x.p.brand) : L.reduce((a, x) => ((a[x.p.brand] ||= []).push(x), a), {}), nb = Object.keys(by).length, ship = 70, head = h => `<div class="dh"><h2>${h}</h2><button data-close>Close</button></div>`;
  if (step === 'done') return head('Order in, mabrouk') + `<div class="receipt"><p class="big">Order ${order.no}</p><p>${order.n} ${order.n === 1 ? 'piece' : 'pieces'} from ${order.brands.length} ${order.brands.length === 1 ? 'brand' : 'brands'}, ${egp(order.t)}, ${order.pay}.</p><ul>${order.brands.map(b => `<li>${esc(b)} is packing its part</li>`).join('')}</ul><p>This is a demo order. Nobody was charged and nothing ships.</p></div><button class="btn" data-close>Back to the racks</button>`;
  if (!L.length) return head('Your bag') + '<div class="empty"><p>Your bag is empty. Dress the character and add the whole look at once.</p><button class="btn" data-close>Back to the racks</button></div>';
  const total = `<dl><div><dt>Pieces</dt><dd>${egp(t)}</dd></div><div><dt>Delivery, all brands</dt><dd>${egp(ship)}</dd></div><div class="tot"><dt>Total</dt><dd>${egp(t + ship)}</dd></div></dl>`;
  if (step === 'pay') return head('Checkout') + `<form id="pay"><p class="note">Demo checkout. No real payment is taken and these details are not saved.</p>
    <label>Name<input id="cn" required autocomplete="name"></label><label>Phone<input id="cp" required type="tel" autocomplete="tel" pattern="[0-9+ ]{8,}" title="At least 8 digits"></label>
    <label>Area<select id="ca"><option>Cairo</option><option>Giza</option><option>Alexandria</option><option>Somewhere else in Egypt</option></select></label><label>Address<input id="cd" required autocomplete="street-address"></label>
    <fieldset><legend>Pay with</legend>${['Cash on delivery', 'Card', 'Mobile wallet'].map((x, i) => `<label class="radio"><input type="radio" name="pay" value="${x}" ${i ? '' : 'checked'}>${x}</label>`).join('')}</fieldset>${total}<button class="btn">Place demo order</button><button type="button" class="plain" data-step="bag">Back to bag</button></form>`;
  return head(`Your bag, ${nb} ${nb === 1 ? 'brand' : 'brands'}`) + Object.entries(by).map(([b, xs]) => `<section class="lot"><h3 style="--c:${BRANDS[b].color}">${esc(BRANDS[b].name)}</h3>${xs.map(x => `<div class="li"><span class="pic">${thumb(x.p)}</span><div><b>${esc(x.p.name)}</b><small>Size ${x.size}</small></div><span>${egp(x.p.price)}</span><button data-rm="${x.i}">Remove</button></div>`).join('')}</section>`).join('') + total + '<button class="btn" data-step="pay">Check out once for everything</button>';
}
const openBag = (s = 'bag') => { step = s; const d = $('#bag'); d.innerHTML = bagHTML(); if (!d.open) d.showModal(); d.scrollTop = 0; drawStage(); save(); };
$('#bag').addEventListener('click', e => {
  const t = e.target.closest('button'); if (e.target.id === 'bag') return $('#bag').close(); if (!t) return;
  if ('close' in t.dataset) $('#bag').close(); if (t.dataset.rm) { S.bag.splice(+t.dataset.rm, 1); openBag(); } if (t.dataset.step) openBag(t.dataset.step);
});
$('#bag').addEventListener('submit', e => {
  e.preventDefault(); const L = S.bag.map(x => ({ ...x, p: byId[x.id] })).filter(x => x.p);
  order = { no: 'WK-' + (1000 + Math.random() * 9000 | 0), n: L.length, t: sum(L) + 70, brands: [...new Set(L.map(x => BRANDS[x.p.brand].name))], pay: $('input[name=pay]:checked').value.toLowerCase() };
  S.bag = []; openBag('done');
});

/* ---------- events ---------- */
$('#view').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t || t.disabled) return; const d = t.dataset, on = k => k in d;
  if (d.wear) wear(d.wear);
  if (on('q')) { S.q = $('#q').value = d.q; render(); }
  if (on('reset')) { S.q = $('#q').value = ''; S.fil = {}; render(); }
  if (d.size) { const [s, z] = d.size.split('|'); S.worn[s].size = z; drawStage(s); refresh(); }
  if (d.lock) { S.worn[d.lock].lock = !S.worn[d.lock].lock; refresh(); }
  if (d.off) { delete S.worn[d.off]; drawStage(); refresh(); }
  if (on('save')) { S.looks.unshift(structuredClone(S.worn)); S.looks.length = Math.min(8, S.looks.length); toast('Look saved'); refresh(); }
  if (on('spin')) spin();
  if (d.load) { S.worn = structuredClone(S.looks[+d.load]); drawStage(); refresh(); }
  if (d.del) { S.looks.splice(+d.del, 1); refresh(); }
  if (d.mode) { S.mode = d.mode; drawStage(); refresh(); }
  if (d.skin) { S.ch.skin = d.skin; drawStage(); refresh(); }
  if (d.hair) { S.ch.hair = d.hair; drawStage(); refresh(); }
  if (d.hairc) { S.ch.hairc = d.hairc; drawStage(); refresh(); }
  if (d.scene) { S.scene = d.scene; drawBack(); refresh(); }
  if (d.quest) { S.quest = S.quest === d.quest ? null : d.quest; refresh(); }
  if (d.hand) handIn(d.hand);
});
$('#view').addEventListener('change', e => {
  const k = { fslot: 'slot', fbrand: 'brand', fsize: 'size', fmax: 'max', fsort: 'sort' }[e.target.id];
  if (k) { S.fil[k] = k === 'max' ? +e.target.value || 0 : e.target.value; const id = e.target.id; render().then(() => $('#' + id)?.focus()); }
  if (e.target.id === 'ins') { const v = +e.target.value; S.ins = v >= 60 && v <= 100 ? v : 0; if (v && !S.ins) toast('Inside leg goes from 60 to 100 cm'); drawStage(); save(); }
});
$('#view').addEventListener('input', e => { if (e.target.id === 'fr') { S.f = e.target.value / 100; $('#fOut').textContent = buildName(); drawStage(); save(); } });
$('#h').addEventListener('input', e => { S.h = +e.target.value; drawStage(); });
$('#h').addEventListener('change', () => refresh());
$('#find').addEventListener('submit', e => { e.preventDefault(); search(); $('#q').blur(); });
const search = () => { S.q = $('#q').value.trim(); if (location.hash !== '#racks' && route !== 'racks') location.hash = 'racks'; else render(); toTop(); };
let typeT; $('#q').addEventListener('input', () => { clearTimeout(typeT); typeT = setTimeout(search, 220); });
$('#spin').addEventListener('click', spin);
$('#addLook').addEventListener('click', () => { S.bag.push(...pieces().map(x => ({ id: x.id, size: x.size }))); openBag(); });
$('#bagBtn').addEventListener('click', () => openBag());
addEventListener('hashchange', go);

$('#pats').innerHTML = patternDefs(); $('#q').value = S.q; drawBack(); drawStage(); go();
}
