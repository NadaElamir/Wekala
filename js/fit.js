/* The fitting engine: layers real product photos on a mannequin, on nothing, or on the shopper's own photo.
   World units are centimetres, x = 0 is the middle of the body, y = 0 is the floor. */
const Fit = (() => {
  const cache = {}, load = src => cache[src] ||= new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const REF = { male: { h: 182, w: 1, y: 1 }, female: { h: 170, w: .9, y: .922 } };
  const STEP = { XS: .93, S: .965, M: 1, L: 1.035, XL: 1.07, XXL: 1.1 };
  const sizeK = s => STEP[s] || ({ 32: .93, 34: .95, 36: .975, 38: 1, 40: 1.03, 42: 1.06, 44: 1.09 })[parseInt(s)] || 1;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  /* where a garment lands, in cm */
  function place(p, size, o) {
    const f = p.fit, R = REF[o.body], hf = o.height / R.h, z = sizeK(size), kw = R.w * z * (f.slot === 'bottom' ? hf ** .5 : hf ** .6) * (o.build || 1);
    const w = f.W * kw, x = -w * f.cx;
    if (f.slot === 'bottom') { const top = 105 * R.y * hf, h = f.len * z ** .3 * (o.body === 'female' ? .955 : 1); return { x, w, top, h, hem: top - h }; }
    if (f.slot === 'head') return { x: -w / 2, w, top: 191.5 * (R.h / 182) * hf, h: w * f.h / f.w };
    if (f.slot === 'neck') return { x: -w / 2, w, top: 160 * R.y * hf, h: w * f.h / f.w };
    if (f.slot === 'bag') return { x: -36 * R.w * hf - w / 2, w, top: 95 * R.y * hf, h: w * f.h / f.w };
    const h = f.W * R.w * z * f.h / f.w, anchor = f.hood || f.nd > 20 ? f.top * (R.h / 182) : f.top * R.y;
    return { x, w, top: anchor * hf, h, hem: anchor * hf - h };
  }
  const LONG = p => p && p.fit.sl === 2;

  const J0 = { male: { sh: [19.54, 145.83], wr: [29.88, 101.03], hip: [11.4, 97.45], ankle: [14.54, 7.55] }, female: { sh: [16.42, 135.04], wr: [25.88, 94.07], hip: [10.09, 87.19], ankle: [12.89, 7.26] } };
  const VIEW = { full: [.512, 1.135], top: [.785, .59], legs: [.27, .6] };
  const cam = o => { const [y, h] = VIEW[o.zoom] || VIEW.full, H = o.height; return { ...o, view: o.viewH ? { y: o.viewH * (.5 - (1 - (o.floor ?? .97))), h: o.viewH } : { y: H * (y - (o.drop || 0)), h: H * h / (o.k || 1) } }; };
  const spin = (cv, o) => window.Fit3D && Fit3D.spin(cv, cam(o));
  let line = Promise.resolve();
  async function render(cv, look, o) {
    if (o.mode === 'mannequin' && window.Fit3D?.supported()) { const job = line.then(() => o.stale?.() ? true : Fit3D.render(cv, look, cam(o), BY, place, REF, J0)); line = job.catch(() => 0); try { await job; return; } catch (e) { console.warn('3D view unavailable, using the flat view', e); } }
    return flat(cv, look, { ...o, viewH: o.viewH || o.height * 1.12 });
  }
  async function flat(cv, look, o) {
    const S = cv.height / o.viewH, W = cv.width, H = cv.height, X = x => W * (o.cx ?? .5) + x * S, Y = y => H * (o.floor ?? .97) - y * S;
    const get = s => look[s] && BY[look[s].id]?.fit ? BY[look[s].id] : null, bot = get('bottom'), top = get('top'), lay = get('layer');
    const R = REF[o.body], hf = o.height / R.h, body = await load(`img/body/${o.body}-${o.tone}.webp`);
    const all = ['bottom', 'top', 'layer', 'neck', 'head', 'bag'].filter(get), im = Object.fromEntries(await Promise.all(all.map(async s => [s, await load(`img/fit/${get(s).id}.webp`)])));
    if (o.stale?.()) return;
    const out = mk(W, H), c = out.getContext('2d'); c.imageSmoothingQuality = 'high';
    const bodyAt = (g, dx = 0) => g.drawImage(body, X((-62.5) * hf + dx), Y(188 * hf), 125 * hf * S, 190 * hf * S);
    const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x * hf), Y(y * hf))); g.closePath(); g.clip(); };
    if (o.mode === 'photo' && o.photo) { const p = o.photo, k = o.height * S / ((p.foot - p.head) * p.img.height); c.drawImage(p.img, X(0) - p.x * p.img.width * k, Y(0) - p.foot * p.img.height * k, p.img.width * k, p.img.height * k); }
    if (o.mode === 'mannequin' && body) {
      c.save(); c.globalAlpha = .28; c.filter = `blur(${S * 1.4}px)`; c.fillStyle = '#0a1046'; c.beginPath(); c.ellipse(X(0), Y(1), 33 * hf * S, 3 * S, 0, 0, 7); c.fill(); c.restore();
      const hideArms = LONG(top) && !o.tuckArms || LONG(lay), sep = o.body === 'male' ? [[11, 170], [15, 152], [17, 133], [19.5, 118], [23, 100], [24, -5]] : [[8, 160], [12, 141], [14.5, 124], [17.5, 109], [20, 92], [21.5, -5]];
      const long = bot && bot.fit.len > 60, wy = 100 * R.y;
      c.save();
      if (hideArms) poly(c, [[-14, 200], [14, 200], ...sep, ...sep.map(([x, y]) => [-x, y]).reverse()]);
      if (long && !hideArms) for (const sd of [-1, 1]) { c.save(); poly(c, [...sep.slice(2).map(([x, y]) => [sd * x, y]), [sd * 70, -5], [sd * 70, sep[2][1]]]); bodyAt(c); c.restore(); }
      if (long) { c.beginPath(); c.rect(0, 0, W, Y(wy * hf)); c.clip(); }
      bodyAt(c); c.restore();
      if (long) { // feet follow the trouser hems
        const q = place(bot, look.bottom.size, o), ank = (o.body === 'male' ? 14.6 : 12.9) * hf;
        [-1, 1].forEach((s, i) => { c.save(); const dx = bot.fit.hem[i] * q.w - s * ank; c.beginPath(); c.rect(s < 0 ? 0 : X(dx), Y(38 * hf), s < 0 ? X(dx) : W, H); c.clip(); bodyAt(c, dx); c.restore(); });
      }
    }
    const draw = (slot, under) => {
      const p = get(slot); if (!p || !im[slot]) return; const f = p.fit, q = place(p, look[slot].size, o), g = mk(W, H), t = g.getContext('2d'); t.imageSmoothingQuality = 'high';
      if (under) { const k = R.w * hf, u = Y(141 * R.y * hf); t.beginPath(); t.rect(X(-8.5 * k), 0, 17 * k * S, u); t.rect(X(-20 * k), u - 1, 40 * k * S, H); t.clip(); }
      const i = im[slot], floor = .6;
      if (slot === 'bottom' && q.hem < floor) { const cut = .8, up = q.h * cut, rest = Math.max(4, q.top - up - floor); t.drawImage(i, 0, 0, i.width, i.height * cut, X(q.x), Y(q.top), q.w * S, up * S + 1); t.drawImage(i, 0, i.height * cut, i.width, i.height * (1 - cut), X(q.x), Y(q.top - up), q.w * S, rest * S); }
      else t.drawImage(i, X(q.x), Y(q.top), q.w * S, q.h * S);
      // let the neck and head come through the collar
      if ((slot === 'top' || slot === 'layer') && (f.nw || f.hood) && body && o.mode !== 'none') {
        const m = mk(W, H), n = m.getContext('2d'), k = R.w * hf; n.beginPath();
        if (f.hood) n.ellipse(X(0), Y(q.top - q.h * .175), q.w * .128 * S, q.h * .118 * S, 0, 0, 7);
        else { const y0 = q.top, a = f.nw * k; n.moveTo(X(-20 * k), 0); n.lineTo(X(20 * k), 0); n.lineTo(X(20 * k), Y(Math.max(y0, 157.5 * R.y * hf))); n.lineTo(X(a), Y(y0)); n.quadraticCurveTo(X(a * .85), Y(y0 - f.nd * R.w), X(0), Y(y0 - f.nd * R.w)); n.quadraticCurveTo(X(-a * .85), Y(y0 - f.nd * R.w), X(-a), Y(y0)); n.lineTo(X(-20 * k), Y(Math.max(y0, 157.5 * R.y * hf))); }
        n.clip(); bodyAt(n); t.save(); t.globalCompositeOperation = 'destination-out'; t.drawImage(m, 0, 0); t.restore();
      }
      c.save(); c.shadowColor = 'rgba(10,8,40,.34)'; c.shadowBlur = 1.7 * S; c.shadowOffsetY = .8 * S; c.drawImage(g, 0, 0); c.restore();
    };
    const tuck = o.tuck && top && bot;
    if (tuck) draw('top', !!lay); draw('bottom'); if (!tuck) draw('top', !!lay); draw('layer'); draw('neck'); draw('head'); draw('bag');
    if (o.stale?.()) return;
    const v = cv.getContext('2d'); v.clearRect(0, 0, W, H); v.drawImage(out, 0, 0);
  }
  /* plain-language, clearly estimated: the brands do not publish garment lengths */
  function hem(p, size, o) { if (!p?.fit || p.fit.slot !== 'bottom') return ''; const h = place(p, size, o).hem; return h < -2 ? 'Stacks on your shoes' : h < 5 ? 'Full length' : h < 19 ? 'Shows your ankle' : h < 40 ? 'Lands mid-calf' : 'Above the knee'; }
  return { render, spin, hem, load, place };
})();
