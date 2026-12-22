/* Everything on the character is drawn in real centimetres: 1 SVG unit = 1 cm, floor at y = 0. */
const INK = '#14093b', n1 = v => Math.round(v * 10) / 10;
const lum = c => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255; };
const shade = (c, k) => { const n = parseInt(c.slice(1), 16); return '#' + [16, 8, 0].map(s => Math.max(0, Math.min(255, Math.round((n >> s & 255) * k + (k > 1 ? 14 : 0)))).toString(16).padStart(2, '0')).join(''); };
const pth = (d, fill, o = '') => `<path d="${d.replace(/-?\d+\.\d+/g, v => n1(+v))}" fill="${fill}" stroke="${INK}" stroke-width=".9" stroke-linejoin="round" stroke-linecap="round" ${o}/>`;
const line = (d, c, w = .6) => pth(d, 'none', `style="stroke:${c};stroke-width:${w}"`);
const both = s => s + `<g transform="scale(-1 1)">${s}</g>`;

/* Body estimated from height, build and (optionally) the shopper's own inside-leg length */
function makeBody(H, f = 1, inseam = 0) {
  const crotch = inseam || H * .47;
  return { H, f, crotch, knee: crotch * .6, hip: crotch + H * .055, waist: crotch + H * .15, sh: H * .815, neckH: H * .845, chin: H * .87,
    shW: H * .112 * f ** .6, chW: H * .09 * f, waW: H * .074 * f ** 1.2, hipW: H * .094 * f, legX: H * .05 * f, thW: H * .045 * f, arm: H * .335,
    chest: H * .555 * f, waistC: H * .475 * f };
}
const ANG = 15 * Math.PI / 180, SN = Math.sin(ANG), CS = Math.cos(ANG);
function limb(x, y, L, w1, w2) { // tapered shape along the arm
  const x2 = x + SN * L, y2 = y + CS * L;
  return `M${x - CS * w1},${y + SN * w1} L${x + CS * w1},${y - SN * w1} L${x2 + CS * w2},${y2 - SN * w2} L${x2 - CS * w2},${y2 + SN * w2} Z`;
}
const sizeStep = (p, s) => Math.max(-1, SML.indexOf(s) - 1) || 0;

/* Worn measurements for a product in a size */
function measure(p, size, b) {
  const k = SML.includes(size) ? sizeStep(p, size) : 0, s = p.spec, m = {};
  if (p.slot === 'bottom') {
    m.waistFlat = 41 + 4 * k; m.drop = s.low ? 6 : 2;
    m.len = (s.skirt || s.inseam) + k;
    m.hem = s.skirt ? b.waist - m.len : b.crotch - m.drop - m.len;
  }
  if (p.slot === 'top' || p.slot === 'layer') { m.chest = s.chest + 4 * k; m.len = s.len + 2 * k; m.sl = s.sl + 1.2 * k; m.hem = b.neckH - m.len; }
  return m;
}

function drawBottom(p, size, b) {
  const s = p.spec, m = measure(p, size, b), c = p.color, dk = lum(c) < .3, fold = dk ? 'rgba(255,255,255,.28)' : 'rgba(20,9,59,.34)';
  const fill = s.pat ? `url(#${s.pat}-${p.id})` : c, k = m.waistFlat - 41, over = Math.max(0, 1.5 - m.hem), hemY = -Math.max(s.gather ? 6.5 : 1.5, m.hem);
  const drop = s.low ? 6 : 0, yW = -(b.waist - drop), yH = -(b.hip - 2), yC = -(b.crotch - m.drop);
  const w = Math.max(b.waW + .8 + (s.low ? 2 : 0), m.waistFlat * .32), hp = Math.max(b.hipW + 1.2, w + 3 + k * .2);
  let o = '';
  if (s.skirt) {
    const hh = Math.max(hp, s.hem * .42);
    o = pth(`M${-w},${yW} L${w},${yW} Q${hp + 1},${yH} ${hh},${hemY} Q0,${hemY + 3} ${-hh},${hemY} Q${-hp - 1},${yH} ${-w},${yW}Z`, fill);
    o += line(`M${-hp * .4},${yH + 8} L${-hh * .45},${hemY - 4} M${hp * .3},${yH + 12} L${hh * .5},${hemY - 5}`, fold);
    if (s.denim) o += line(`M0,${yH} L0,${hemY + 1}`, '#ffd21f', .5);
  } else {
    const L = hemY - yC, long = s.inseam > 50, hh = s.hem * .43 + over * .12 + k * .1, kh = Math.max(s.knee * .43, b.thW * .9) + k * .15;
    const cx = Math.max(b.legX, hh + .5), yK = yC + L * .55, out = Math.max(cx + kh, hp + .5), cuff = s.gather ? 4 : 0;
    let leg = pth(`M0,${yW} L${w},${yW} Q${hp + .5},${(yW + yH) / 2} ${hp},${yH} C${out + (s.gather ? 3 : 0)},${yC + L * .2} ${out + (s.gather ? 4 : 0)},${hemY - cuff - L * .15} ${cx + hh},${hemY - cuff} L${cx + hh},${hemY} L${cx - hh},${hemY} L${cx - hh},${hemY - cuff} C${Math.max(.6, cx - kh)},${hemY - cuff - L * .15} 1,${yK} 0,${yC} Z`, fill);
    if (s.stripe) leg += line(`M${hp - .8},${yH} C${out},${yC + L * .2} ${out},${hemY - cuff - L * .15} ${cx + hh - 1.4},${hemY - cuff}`, s.stripe, 1.6);
    if (s.gather) leg += line(`M${cx - hh},${hemY - 4} L${cx + hh},${hemY - 4}`, INK, .8) + line(`M${cx - 3},${hemY - 5} q-2,-6 -4,-9 M${cx + 1},${hemY - 5} q1,-7 0,-12 M${cx + 4},${hemY - 5} q3,-4 4,-9 M${cx + 5},${yK - 6} q-6,4 -10,3 M${out - 3},${yC + 16} q-6,5 -11,4 M${out - 2},${yK + 8} q-5,4 -9,3`, fold, .8);
    if (s.cargo) leg += pth(`M${out - 9},${yC + 20} h8.5 v13 h-8.5z`, shade(c, .92)) + line(`M${out - 9},${yC + 24.5} h8.5`, INK, .7);
    if (s.crease) leg += line(`M${w * .6},${yW + 5} Q${cx + 1},${yC + 10} ${cx},${hemY - 1}`, fold, .7);
    if (s.denim) leg += line(`M${w * .45},${yW + 4} Q${w * .55},${yW + 11} ${w + 1.5},${yW + 11}`, '#ffd21f', .5) + line(`M${cx - hh + .8},${hemY - 2} L${cx + hh - .8},${hemY - 2}`, '#ffd21f', .5);
    if (!s.gather && long) leg += line(`M${out - 3},${yK - 5} q-5,3 -8,2 M${cx + hh - 2},${hemY - 12} q-4,3 -7,2`, fold, .7);
    for (let i = 0; i < Math.min(5, Math.ceil(over / 1.8)); i++) leg += line(`M${cx - hh + .5},${hemY - 3 - i * 3.2} q${hh},${i % 2 ? 3.4 : -2.6} ${hh * 2 - 1},${i % 2 ? -.5 : .6}`, dk ? 'rgba(255,255,255,.5)' : INK, .8);
    o = both(leg);
  }
  o += pth(`M${-w - .2},${yW} L${w + .2},${yW} L${w + .5},${yW + 3.6} L${-w - .5},${yW + 3.6}Z`, shade(c, dk ? 1.35 : .88));
  if (s.tog) o += line(`M-1.5,${yW + 3} q-3,5 -1.5,9 M1.5,${yW + 3} q3,5 2,8`, dk ? '#fff' : INK, .8);
  return o;
}

function drawTop(p, size, b) {
  const s = p.spec, m = measure(p, size, b), c = p.color, dk = lum(c) < .3, fold = dk ? 'rgba(255,255,255,.28)' : 'rgba(20,9,59,.3)';
  const fill = s.pat ? `url(#${s.pat}-${p.id})` : c, trim = shade(c, dk ? 1.4 : .86), lay = p.slot === 'layer' ? .9 : 0;
  const half = Math.max(b.chW + .8 + lay, m.chest * .345 + lay), slack = half - b.chW, drop = Math.max(0, Math.min(5, slack * .5));
  const gs = b.shW + .8 + drop + lay, yN = -b.neckH, yS = -b.sh - lay, yA = yS + 18, hh = half + (s.flare || 0), hemY = -Math.max(1.5, m.hem), nw = b.H * .04 + (s.neck === 'hood' ? 1.5 : 0);
  const over = m.sl + drop - b.arm, sl = Math.min(m.sl + drop, b.arm + 5), ax = b.shW - 1.5, ay = yS + 5, w1 = Math.max(5.2 * b.f + 1.4, 5.5 + slack * .55) + lay, w2 = Math.max(sl > 40 ? 3.6 : 4.6 * b.f, s.sw * .4) + lay;
  const ex = ax + SN * sl, ey = ay + CS * sl; // rounded shoulder, then straight down the arm
  let sleeve = pth(`M${gs - 4},${yS - .6} Q${gs + 2.5},${yS + .5} ${ax + SN * 9 + CS * w1},${ay + CS * 9 - SN * w1} L${ex + CS * w2},${ey - SN * w2} L${ex - CS * w2},${ey + SN * w2} L${gs - 6},${yS + 19} Z`, fill);
  if (s.rib && sl > 40) sleeve += pth(limb(ax + SN * (sl - 4.5), ay + CS * (sl - 4.5), 4.8, w2 * .95, w2 * .85), trim);
  if (s.stripe) sleeve += line(`M${ax + w1 * .5},${ay} L${ax + SN * (sl - 5) + w2 * .5},${ay + CS * (sl - 5)}`, s.stripe, 1.5);
  if (sl > 40) sleeve += line(`M${ax + SN * 26 + w1 * .6},${ay + 24} q-4,3 -6,2 M${ax + SN * 34 + w1 * .6},${ay + 32} q-4,3 -6,2`, fold, .7);
  for (let i = 0; i < Math.min(3, Math.ceil(over / 2)); i++) { const q = sl - 7 - i * 4; sleeve += line(`M${ax + SN * q - w2},${ay + CS * q + 1} q${w2},2.5 ${w2 * 2},-1`, fold, .8); }
  let o = both(sleeve);
  const nd = s.neck === 'v' ? 11 : s.neck === 'hood' ? 6 : 4.5, side = `L${gs - 2.5},${yS - .7} Q${gs + .5},${yS + .3} ${gs},${yS + 4} Q${gs - .4},${yS + 11} ${half},${yA}`;
  if (s.open) {
    o += both(pth(`M${nw},${yN} ${side} L${hh},${hemY} L4.5,${hemY} L4,${yA + 6} Z`, fill));
    o += both(line(`M${nw + .8},${yN + 1.5} L5,${yA + 6} L5.4,${hemY}`, s.zip ? '#cfd3e6' : trim, 1.3));
    if (s.rib) o += both(pth(`M${hh + .1},${hemY - 5} L${hh - .8},${hemY} L4.5,${hemY} L4.5,${hemY - 5}Z`, trim));
    if (s.btn) for (let y = yA + 10; y < hemY - 4; y += 9) o += `<circle cx="6.6" cy="${n1(y)}" r="1" fill="#ffd21f" stroke="${INK}" stroke-width=".5"/>`;
  } else {
    o += pth(`M${-nw},${yN} L${-gs + 2.5},${yS - .7} Q${-gs - .5},${yS + .3} ${-gs},${yS + 4} Q${-gs + .4},${yS + 11} ${-half},${yA} L${-hh},${hemY} Q0,${hemY + (s.rib ? .5 : 2)} ${hh},${hemY} L${half},${yA} Q${gs - .4},${yS + 11} ${gs},${yS + 4} Q${gs + .5},${yS + .3} ${gs - 2.5},${yS - .7} L${nw},${yN} Q0,${yN + nd * 2} ${-nw},${yN}Z`, fill);
    if (s.rib) o += pth(`M${-hh - .1},${hemY - 5} L${hh + .1},${hemY - 5} L${hh - 1},${hemY + .3} L${-hh + 1},${hemY + .3}Z`, trim);
    if (s.zip || s.btn) o += line(`M0,${yN + nd} L0,${hemY}`, s.zip ? '#cfd3e6' : fold, s.zip ? 1.3 : .8);
    if (s.btn) for (let y = yN + 13; y < hemY - 3; y += 9) o += `<circle cx="0" cy="${n1(y)}" r=".9" fill="${dk ? '#fff' : INK}"/>`;
    if (s.kang) o += pth(`M${-half * .5},${hemY - 20} L${half * .5},${hemY - 20} L${half * .72},${hemY - 6} L${-half * .72},${hemY - 6}Z`, shade(c, .93));
    if (!s.text) o += line(`M${half - 1.5},${yA + 8} q-6,5 -9,4 M${-half + 1.5},${yA + 14} q6,5 9,4`, fold, .7);
  }
  if (s.flare > 5) o += both(line(`M${half * .5},${-b.hip} L${hh * .55},${hemY - 3}`, fold, .7));
  if (!s.neck) o += line(`M${-nw - .6},${yN + .4} Q0,${yN + nd * 2 + 2.6} ${nw + .6},${yN + .4}`, trim, 1.8);
  if (s.neck === 'v') o += line(`M${-nw - .4},${yN + .4} L0,${yN + nd + 2} L${nw + .4},${yN + .4}`, s.ink || trim, 1.8);
  if (s.neck === 'placket') o += line(`M${-nw - .5},${yN + .4} Q0,${yN + 11} ${nw + .5},${yN + .4} M0,${yN + 6} L0,${yN + 30} M-2,${yN + 6} V${yN + 30} H2 V${yN + 6}`, '#b98d3e', 1);
  if (s.neck === 'collar') o += both(pth(`M${nw - .5},${yN - 2} L${nw + 4},${yN + 3} L${nw - .5},${yN + 10} L${s.open ? 3.5 : .4},${yN + 5}Z`, trim));
  if (s.neck === 'turtle') o += s.open ? both(pth(`M${nw - 1.6},${yN - 5} L${nw + 1.6},${yN - 3} L${nw + 1.6},${yN + 3} L3.5,${yN + 6}Z`, trim)) : pth(`M${-nw},${yN - 5} Q0,${yN - 3} ${nw},${yN - 5} L${nw + .8},${yN + 2.5} Q0,${yN + 7} ${-nw - .8},${yN + 2.5}Z`, trim);
  if (s.neck === 'hood') {
    o += pth(`M${-nw - 4},${yN - 2} Q${-nw - 3},${yN + 7} 0,${yN + 11} Q${nw + 3},${yN + 7} ${nw + 4},${yN - 2} L${nw - .5},${yN - 3} Q${nw - 1},${yN + 4} 0,${yN + 6} Q${-nw + 1},${yN + 4} ${-nw + .5},${yN - 3}Z`, trim);
    o += line(`M-3,${yN + 9.5} l-.6,11 M3,${yN + 9.5} l.8,9`, dk ? '#fff' : INK, .9);
  }
  if (s.text) o += `<text x="0" y="${n1(yA + 13)}" text-anchor="middle" font-family="Lalezar,sans-serif" font-size="${s.text.length > 3 ? 11 : 17}" fill="${s.ink}">${s.text}</text>`;
  if (s.eye) o += `<g transform="translate(0 ${n1(yA + 5)})"><path d="M-8,0Q0,-8 8,0Q0,8 -8,0Z" fill="#fff" stroke="${INK}" stroke-width=".8"/><circle r="3" fill="#1f3fd1" stroke="${INK}" stroke-width=".8"/><circle r="1.1" fill="${INK}"/></g>`;
  return o;
}
const hoodBack = (p, b) => { const y = -b.neckH, w = b.H * .04 + 8; return p.spec.neck === 'hood' ? pth(`M${-w},${y + 4} C${-w - 3},${y - 15} ${w + 3},${y - 15} ${w},${y + 4}Z`, shade(p.color, .75)) : ''; };

function drawShoes(p, b, skin) {
  const s = p.spec, c = p.color, x = b.legX + .8, t = shade(c, lum(c) < .3 ? 1.6 : .84); let o = '';
  if (s.shoe === 'boot') o = pth(`M${x - 4.6},-19 h9 l.6,10 q3,3 2.6,7 h-14.4 q-.4,-4 1.6,-7Z`, c) + line(`M${x - 2.5},-15 l5,2 M${x + 2.5},-15 l-5,2 M${x - 2.5},-11 l5,2 M${x + 2.5},-11 l-5,2`, s.acc, .8) + pth(`M${x - 7.2},-3.4 h15 v3.6 h-15z`, shade(c, 1.5)) + line(`M${x - 6.5},-2.8 h13.6`, s.acc, .5);
  if (s.shoe === 'sneaker') o = pth(`M${x - 4},-10 h8 q.4,3 2.6,4.6 q1.4,1.6 1,3.4 h-15 q-.4,-2 1,-3.4 q2,-1.6 2.4,-4.6Z`, c) + pth(`M${x - 3.4},-5.4 q3.4,-2.6 6.8,0 l.4,3 h-7.6z`, t) + line(`M${x - 2.6},-8.6 h5.2 M${x - 2.8},-6.8 h5.6`, s.acc, .9) + pth(`M${x - 7.8},-3 h15.6 q.6,3.2 -1,3.2 h-13.6 q-1.6,0 -1,-3.2z`, lum(c) > .9 ? s.acc : '#ffffff');
  if (s.shoe === 'slide') o = pth(`M${x - 6},-3 q0,-4 6,-4 q6,0 6,4 l.6,1.6 h-13.2z`, skin || '#d99a6c') + pth(`M${x - 6.4},-2.4 q.4,-6 6.4,-6 q6,0 6.4,6 q-6,-2.4 -12.8,0z`, c) + line(`M${x - 4.6},-4.4 q4.6,-2 9.2,0`, '#fff', 1) + pth(`M${x - 7},-2 h14 v2.2 h-14z`, t);
  if (s.shoe === 'clog') o = pth(`M${x - 6.6},-2 q-.6,-7.6 6.6,-7.6 q7.2,0 6.6,7.6z`, c) + line(`M${x - 5.8},-5.4 q5.8,-2.6 11.6,0`, t, 1.2) + pth(`M${x - 7.2},-2.4 h14.4 v2.6 h-14.4z`, '#e8c99a');
  return both(o);
}

function headGeo(b, mode) { const big = mode === 'character', rw = b.H * (big ? .068 : .044), rh = b.H * (big ? .08 : .065); return { rw, rh, cy: -(b.chin + rh - (big ? 2 : 0)), big }; }
function drawHat(p, g) {
  const { rw, rh, cy } = g, c = p.color, t = shade(c, lum(c) < .3 ? 1.5 : .84), W = rw * 1.12, y = cy - rh * .3, top = cy - rh * 1.22;
  switch (p.spec.hat) {
    case 'cap': return pth(`M${-W},${y} C${-W},${top - 2} ${W},${top - 2} ${W},${y}Z`, c) + pth(`M${-W * 1.05},${y} Q0,${y - rh * .36} ${W * 1.05},${y} Q${W * .9},${y + rh * .24} 0,${y + rh * .1} Q${-W * .9},${y + rh * .24} ${-W * 1.05},${y}Z`, t) + `<circle cx="0" cy="${n1(top + 1.6)}" r="1" fill="${t}" stroke="${INK}" stroke-width=".6"/>`;
    case 'beanie': return pth(`M${-W},${y} C${-W * 1.05},${top - 5} ${W * 1.05},${top - 5} ${W},${y}Z`, c) + line(`M${-W * .5},${y - 3} Q${-W * .4},${top + 4} 0,${top - 1} Q${W * .4},${top + 4} ${W * .5},${y - 3} M0,${y - 3} V${top}`, t, 1) + pth(`M${-W * 1.05},${y - rh * .26} Q0,${y - rh * .4} ${W * 1.05},${y - rh * .26} L${W * 1.05},${y + rh * .08} Q0,${y - rh * .08} ${-W * 1.05},${y + rh * .08}Z`, t);
    case 'bucket': return pth(`M${-W * .8},${y - rh * .1} L${-W * .68},${top} Q0,${top - 3} ${W * .68},${top} L${W * .8},${y - rh * .1}Z`, c) + pth(`M${-W * .85},${y - rh * .14} Q0,${y - rh * .28} ${W * .85},${y - rh * .14} L${W * 1.35},${y + rh * .22} Q0,${y - rh * .02} ${-W * 1.35},${y + rh * .22}Z`, t);
    case 'hijab': { const n = cy + rh; return `<path fill-rule="evenodd" d="M${-W * 1.05},${cy} C${-W * 1.1},${cy - rh * 1.55} ${W * 1.1},${cy - rh * 1.55} ${W * 1.05},${cy} C${W * 1.05},${cy + rh * .7} ${W * .9},${n} ${W * 1.3},${n + 9} Q0,${n + 21} ${-W * 1.3},${n + 9} C${-W * .9},${n} ${-W * 1.05},${cy + rh * .7} ${-W * 1.05},${cy}Z M${-rw * .8},${cy + rh * .08} C${-rw * .75},${cy + rh * .75} ${-rw * .3},${cy + rh * .92} 0,${cy + rh * .92} C${rw * .3},${cy + rh * .92} ${rw * .75},${cy + rh * .75} ${rw * .8},${cy + rh * .08} C${rw * .75},${cy - rh * .85} ${-rw * .75},${cy - rh * .85} ${-rw * .8},${cy + rh * .08}Z" fill="${c}" stroke="${INK}" stroke-width=".9" stroke-linejoin="round"/>` + line(`M${-W * .7},${n + 1} Q0,${n + 10} ${W * 1.1},${n + 6} M${W * .6},${n - 1} Q0,${n + 6} ${-W * 1.05},${n + 9}`, lum(c) < .3 ? 'rgba(255,255,255,.35)' : 'rgba(20,9,59,.4)', .8); }
  }
  return '';
}
function drawBag(p, b) {
  const c = p.color, y = -b.hip - 2, x = b.hipW + 9, sx = -b.shW * .75, sy = -b.sh - 1, t = shade(c, lum(c) < .3 ? 1.6 : .85);
  if (p.spec.bag === 'tote') return line(`M${x - 6},${y + 4} Q${x},${y - 26} ${x + 7},${y + 4}`, INK, 2.6) + line(`M${x - 6},${y + 4} Q${x},${y - 26} ${x + 7},${y + 4}`, c, 1.4) + pth(`M${x - 11},${y + 3} h23 l1.6,30 h-26z`, c) + `<text x="${n1(x + .5)}" y="${n1(y + 24)}" text-anchor="middle" font-family="Rakkas,serif" font-size="13" fill="#ff3d8b">${p.spec.text}</text>`;
  return line(`M${sx},${sy} Q${b.chW * .3},${-b.waist - 8} ${x - 8},${y + 4}`, INK, 2.6) + line(`M${sx},${sy} Q${b.chW * .3},${-b.waist - 8} ${x - 8},${y + 4}`, t, 1.4) + pth(`M${x - 14},${y + 2} q10,-4 20,0 q3,8 0,15 q-10,4 -20,0 q-3,-7 0,-15z`, c) + pth(`M${x - 14},${y + 2} q10,-4 20,0 q1,5 .8,8 q-11,3 -21.6,0 q-.2,-4 .8,-8z`, t) + `<circle cx="${n1(x - 4)}" cy="${n1(y + 11)}" r="1.4" fill="#ffd21f" stroke="${INK}" stroke-width=".6"/>`;
}

const HAIRS = { curls: 'Curls', fade: 'Fade', long: 'Long', bun: 'Bun', mullet: 'Mullet' };
function hairBack(ch, g, hat) {
  const { rw, rh, cy } = g, c = ch.hairc;
  if (ch.hair === 'long') return pth(`M${-rw * 1.15},${cy} C${-rw * 1.4},${cy - rh * 1.7} ${rw * 1.4},${cy - rh * 1.7} ${rw * 1.15},${cy} Q${rw * 1.3},${cy + rh * 2} ${rw * 1.6},${cy + rh * 2.9} Q0,${cy + rh * 3.3} ${-rw * 1.6},${cy + rh * 2.9} Q${-rw * 1.3},${cy + rh * 2} ${-rw * 1.15},${cy}Z`, c);
  if (ch.hair === 'mullet') return pth(`M${-rw},${cy} L${-rw * 1.25},${cy + rh * 1.5} L${-rw * .5},${cy + rh * 1.3} L0,${cy + rh * 1.7} L${rw * .5},${cy + rh * 1.3} L${rw * 1.25},${cy + rh * 1.5} L${rw},${cy}Z`, c);
  if (ch.hair === 'bun') return hat ? '' : `<circle cx="0" cy="${n1(cy - rh * 1.35)}" r="${n1(rw * .55)}" fill="${c}" stroke="${INK}" stroke-width=".9"/>`;
  if (ch.hair === 'curls') return [...Array(11)].map((_, i) => { const a = Math.PI * (.93 + i * .114); return hat && i > 1 && i < 9 ? '' : `<circle cx="${n1(Math.cos(a) * rw * 1.08)}" cy="${n1(cy + Math.sin(a) * rh * 1.02)}" r="${n1(rw * .42)}" fill="${c}" stroke="${INK}" stroke-width=".9"/>`; }).join('');
  return '';
}
function hairFront(ch, g) {
  const { rw, rh, cy } = g, c = ch.hairc, y = cy - rh * .28;
  if (ch.hair === 'curls') return pth(`M${-rw * 1.02},${y + 3} C${-rw},${cy - rh * 1.25} ${rw},${cy - rh * 1.25} ${rw * 1.02},${y + 3} q-1.5,-4.5 -4,-3 q-1.5,-4 -4,-1.5 q-2,-3.5 -4,0 q-2.5,-3 -4,.5 q-3,-2 -4,2z`, c, 'style="stroke-width:.7"');
  if (ch.hair === 'fade') return pth(`M${-rw * .98},${y} C${-rw * 1.02},${cy - rh * 1.2} ${-rw * .6},${cy - rh * 1.16} 0,${cy - rh * 1.18} C${rw * .7},${cy - rh * 1.22} ${rw * 1.02},${cy - rh * 1.1} ${rw * .98},${y} L${rw * .78},${cy - rh * .62} Q0,${cy - rh * .78} ${-rw * .78},${cy - rh * .62}Z`, c);
  if (ch.hair === 'bun') return pth(`M${-rw * 1.03},${y + 4} C${-rw * 1.05},${cy - rh * 1.35} ${rw * 1.05},${cy - rh * 1.35} ${rw * 1.03},${y + 4} Q${rw * .6},${cy - rh * .75} 0,${cy - rh * .72} Q${-rw * .6},${cy - rh * .75} ${-rw * 1.03},${y + 4}Z`, c);
  return pth(`M${-rw * 1.05},${cy + 2} C${-rw * 1.1},${cy - rh * 1.4} ${rw * 1.1},${cy - rh * 1.4} ${rw * 1.05},${cy + 2} Q${rw * .8},${cy - rh * .3} ${rw * .1},${cy - rh * .75} Q${-rw * .5},${cy - rh * .3} ${-rw * 1.05},${cy + 2}Z`, c);
}
function drawBody(b, mode, ch) {
  const man = mode === 'mannequin', skin = man ? '#f3e3cf' : ch.skin, y = h => -h;
  const arm = pth(limb(b.shW - 1.5, y(b.sh) + 5, b.arm, 4.7 * b.f, 2.7 * b.f), skin) + `<ellipse cx="${n1(b.shW - 1.5 + SN * (b.arm + 4))}" cy="${n1(y(b.sh) + 5 + CS * (b.arm + 4))}" rx="3.6" ry="5.2" transform="rotate(-15 ${n1(b.shW - 1.5 + SN * (b.arm + 4))} ${n1(y(b.sh) + 5 + CS * (b.arm + 4))})" fill="${skin}" stroke="${INK}" stroke-width=".9"/>`;
  const L = b.legX, leg = pth(`M${b.hipW},${y(b.hip)} Q${L + b.thW + 1},${y(b.crotch - 8)} ${L + b.H * .03 * b.f},${y(b.knee)} Q${L + b.H * .034 * b.f},${y(b.knee * .75)} ${L + 3.2},-7 q3.6,3 3,7 h-9.6 q0,-4 .6,-7 Q${L - b.H * .03 * b.f},${y(b.knee * .75)} ${L - b.H * .024 * b.f},${y(b.knee)} Q${.6},${y(b.crotch - 10)} 0,${y(b.crotch)} L0,${y(b.hip)}Z`, skin);
  const nw = b.H * .029;
  let o = both(arm + leg) + pth(`M${-nw},${y(b.chin + 3)} L${-nw},${y(b.neckH)} L${-b.shW},${y(b.sh)} Q${-b.shW - 1},${y(b.sh - 10)} ${-b.chW},${y(b.sh - 18)} Q${-b.waW - .5},${y(b.waist + 8)} ${-b.waW},${y(b.waist)} Q${-b.hipW},${y(b.hip + 6)} ${-b.hipW},${y(b.hip)} L0,${y(b.crotch - 1)} L${b.hipW},${y(b.hip)} Q${b.hipW},${y(b.hip + 6)} ${b.waW},${y(b.waist)} Q${b.waW + .5},${y(b.waist + 8)} ${b.chW},${y(b.sh - 18)} Q${b.shW + 1},${y(b.sh - 10)} ${b.shW},${y(b.sh)} L${nw},${y(b.neckH)} L${nw},${y(b.chin + 3)}Z`, skin);
  // plain base layer so the body is never bare
  const base = man ? '#e2cdb2' : '#ffffff';
  o += pth(`M${-b.waW - .4},${y(b.waist - 3)} L${b.waW + .4},${y(b.waist - 3)} L${b.hipW + .4},${y(b.hip)} L${L + b.thW + 1},${y(b.crotch - 9)} L1,${y(b.crotch - 8)} L0,${y(b.crotch - 2)} L-1,${y(b.crotch - 8)} L${-L - b.thW - 1},${y(b.crotch - 9)} L${-b.hipW - .4},${y(b.hip)}Z`, base) +
    pth(`M${-nw - 3},${y(b.sh + 2)} L${-nw - 6},${y(b.sh + 1)} Q${-b.chW + 2},${y(b.sh - 12)} ${-b.chW - .3},${y(b.sh - 18)} Q${-b.waW - 1},${y(b.waist + 8)} ${-b.waW - .5},${y(b.waist + 1)} L${b.waW + .5},${y(b.waist + 1)} Q${b.waW + 1},${y(b.waist + 8)} ${b.chW + .3},${y(b.sh - 18)} Q${b.chW - 2},${y(b.sh - 12)} ${nw + 6},${y(b.sh + 1)} L${nw + 3},${y(b.sh + 2)} Q0,${y(b.sh - 16)} ${-nw - 3},${y(b.sh + 2)}Z`, base);
  if (man) o += line(`M0,${y(b.sh - 8)} V${y(b.crotch + 6)}`, '#b08d64', .6);
  return o;
}
function drawHead(b, mode, ch, g, hijab) {
  const { rw, rh, cy } = g;
  if (mode === 'mannequin') return `<ellipse cx="0" cy="${n1(cy)}" rx="${n1(rw)}" ry="${n1(rh)}" fill="#f3e3cf" stroke="${INK}" stroke-width=".9"/>` + line(`M0,${cy - rh} Q3,${cy} 0,${cy + rh} M${-rw},${cy} Q0,${cy + 3} ${rw},${cy}`, '#b08d64', .6);
  let o = hijab ? '' : both(`<ellipse cx="${n1(rw)}" cy="${n1(cy + 2)}" rx="2.4" ry="3.4" fill="${ch.skin}" stroke="${INK}" stroke-width=".9"/>`) + `<circle cx="${n1(rw + .8)}" cy="${n1(cy + 6)}" r="1.1" fill="#ffd21f" stroke="${INK}" stroke-width=".5"/>`;
  o += pth(`M${-rw},${cy - 1} C${-rw},${cy - rh * 1.3} ${rw},${cy - rh * 1.3} ${rw},${cy - 1} C${rw},${cy + rh * .7} ${rw * .45},${cy + rh} 0,${cy + rh} C${-rw * .45},${cy + rh} ${-rw},${cy + rh * .7} ${-rw},${cy - 1}Z`, ch.skin);
  const e = rw * .43, ey = cy + rh * .12;
  o += `<g class="eyes">` + both(`<ellipse cx="${n1(e)}" cy="${n1(ey)}" rx="2.7" ry="3.3" fill="#fff" stroke="${INK}" stroke-width=".8"/>`) + [-e, e].map(x => `<circle cx="${n1(x + .5)}" cy="${n1(ey + .4)}" r="1.7" fill="${INK}"/><circle cx="${n1(x + 1.1)}" cy="${n1(ey - .4)}" r=".5" fill="#fff"/>`).join('') + '</g>';
  o += line(`M${-e - 3},${ey - 5.4} q3,-1.8 5.6,-.2 M${e - 2.4},${ey - 6.6} q3,-1.6 5.6,.6`, INK, 1.3) + line(`M-.6,${ey + 3} q1.6,1.8 -.6,2.2`, INK, .7) + pth(`M-3.6,${cy + rh * .58} q4.4,1.8 7.2,-1 q-.6,4.6 -3.6,4.4 q-2.8,-.2 -3.6,-3.4z`, '#fff', 'style="stroke-width:.8"');
  return o + both(`<ellipse cx="${n1(rw * .7)}" cy="${n1(cy + rh * .48)}" rx="2" ry="1.2" fill="#ff4f7a" opacity=".45"/>`);
}

/* worn = {slot: {id,size}} -> SVG markup for the whole look */
function drawLook(worn, b, mode, ch) {
  const it = s => worn[s] && byId[worn[s].id], g = headGeo(b, mode), hat = it('head'), hij = hat && hat.spec.hat === 'hijab', solid = mode !== 'none', char = mode === 'character';
  const W = (s, x) => x ? `<g class="gar g-${s}" data-slot="${s}">${x}</g>` : '';
  return (char && !hij ? hairBack(ch, g, hat) : '') + (it('layer') ? W('layer', hoodBack(it('layer'), b)) : '') + (solid ? drawBody(b, mode, ch) : '') +
    W('shoes', it('shoes') && drawShoes(it('shoes'), b, solid && char ? ch.skin : '#f3e3cf')) + W('bottom', it('bottom') && drawBottom(it('bottom'), worn.bottom.size, b)) +
    W('top', it('top') && drawTop(it('top'), worn.top.size, b)) + W('layer', it('layer') && drawTop(it('layer'), worn.layer.size, b)) +
    (solid ? drawHead(b, mode, ch, g, hij) : '') + (char && !hij ? hairFront(ch, g) : '') + W('head', hat && drawHat(hat, g)) + W('bag', it('bag') && drawBag(it('bag'), b));
}
const REF = makeBody(172);
function thumb(p) {
  let vb, x; const b = REF;
  if (p.slot === 'bottom') { vb = [-34, -(b.waist + 2), 68, p.spec.skirt ? p.spec.skirt + 8 : p.spec.inseam + 36]; x = drawBottom(p, 'M', b); }
  else if (p.slot === 'shoes') { vb = [-20, -22, 40, 25]; x = drawShoes(p, b); }
  else if (p.slot === 'head') { const g = headGeo(b, 'character'); vb = [-20, g.cy - 26, 40, p.spec.hat === 'hijab' ? 66 : 36]; x = drawHat(p, g); }
  else if (p.slot === 'bag') { vb = p.spec.bag === 'tote' ? [8, -108, 36, 54] : [-18, -146, 56, 72]; x = drawBag(p, b); }
  else { vb = [-46, -b.neckH - 14, 92, Math.max(p.spec.len, 66) + 18]; x = hoodBack(p, b) + drawTop(p, 'M', b); }
  return `<svg viewBox="${vb.map(n1).join(' ')}" aria-hidden="true">${x}</svg>`;
}
function patternDefs() {
  return PRODUCTS.filter(p => p.spec.pat).map(p => {
    const id = `${p.spec.pat}-${p.id}`, c = p.color;
    if (p.spec.pat === 'plaid') return `<pattern id="${id}" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="${c}"/><path d="M0 2.5H10M2.5 0V10" stroke="${INK}" stroke-width="2.4" opacity=".45"/><path d="M0 7.5H10M7.5 0V10" stroke="#ffe9a8" stroke-width=".8"/></pattern>`;
    if (p.spec.pat === 'stripe') return `<pattern id="${id}" width="8" height="7" patternUnits="userSpaceOnUse"><rect width="8" height="7" fill="${c}"/><rect width="8" height="3" fill="#1f3fd1"/></pattern>`;
    return `<pattern id="${id}" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="${c}"/><path d="M0 .8L2 2.6L4 .8" fill="none" stroke="${INK}" stroke-width=".5" opacity=".3"/></pattern>`;
  }).join('');
}

/* Backdrops, drawn on a 400 x 600 poster behind the character */
const SCENES = {
  market: { name: 'The market', need: 0 }, roof: { name: 'Rooftop', need: 1 }, metro: { name: 'Metro', need: 3 },
};
function drawScene(k) {
  const R = (x, y, w, h, f, e = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${e}/>`;
  if (k === 'roof') return R(0, 0, 400, 600, '#ff7a3d') + `<circle cx="200" cy="270" r="150" fill="#ffd21f"/>` +
    [[0, 330, 90], [80, 290, 70], [150, 350, 90], [240, 300, 80], [320, 340, 80]].map(([x, y, w], i) => R(x, y, w, 270, i % 2 ? '#a8327e' : '#7a2a86') + [...Array(8)].map((_, j) => R(x + 12 + (j % 2) * 30, y + 24 + (j >> 1) * 40, 14, 20, (i + j) % 3 ? '#4b1a66' : '#ffd21f')).join('')).join('') +
    [[40, 330], [115, 290], [285, 300], [365, 340]].map(([x, y]) => `<g transform="translate(${x} ${y})" stroke="${INK}" stroke-width="3"><path d="M0 0V-18"/><path d="M-20 -34Q-8 -8 18 -14Z" fill="#fff"/><path d="M-2 -22L10 -36"/></g>`).join('') + R(0, 500, 400, 100, '#5a2160') + R(0, 496, 400, 8, INK);
  if (k === 'metro') return R(0, 0, 400, 600, '#fff') + [...Array(12)].map((_, i) => R(0, i * 42, 400, 2, '#c9d3ff')).join('') + [...Array(8)].map((_, i) => R(i * 56, 0, 2, 500, '#c9d3ff')).join('') +
    R(0, 120, 400, 46, '#d8344a') + `<text x="200" y="154" text-anchor="middle" font-family="Lalezar" font-size="30" fill="#fff">محطة البلح</text>` + R(0, 300, 400, 14, '#ffd21f') + R(0, 500, 400, 100, '#8b90b5') + R(0, 500, 400, 12, '#ffd21f');
  // market: striped tarps, stacked stalls, bulbs
  const tarp = (y, a, z, n) => [...Array(n)].map((_, i) => { const w = 400 / n; return `<path d="M${i * w} ${y}h${w}v62a${w / 2} ${w / 2} 0 0 1 ${-w} 0z" fill="${i % 2 ? a : z}" stroke="${INK}" stroke-width="3"/>`; }).join('');
  const rack = (x, cs) => `<path d="M${x} 250h110" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>` + cs.map((c, i) => `<path d="M${x + 6 + i * 24} 256l12 -4 12 4 5 24 -7 2 -1 54h-20l-1 -54 -6 -2z" fill="${c}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`).join('');
  return R(0, 0, 400, 600, '#ff4f9a') + R(0, 190, 400, 320, '#e23384') + rack(-8, ['#ffd21f', '#19b7a5', '#fff', '#1f3fd1']) + rack(298, ['#ff6a2b', '#fff', '#c79bff', '#ffd21f']) +
    `<g stroke="${INK}" stroke-width="3">${R(-6, 420, 96, 92, '#19b7a5')}${R(314, 400, 96, 112, '#ffd21f')}<path d="M-6 450h96M-6 480h96M314 436h96M314 472h96" /></g>` +
    R(0, 508, 400, 92, '#1f3fd1') + `<path d="M0 540h400M0 575h400M60 508l-30 92M200 508v92M340 508l30 92" stroke="#3f5ff0" stroke-width="3"/>` + tarp(60, '#ffd21f', '#1f3fd1', 8) + R(0, 0, 400, 62, '#14093b') +
    `<text x="200" y="46" text-anchor="middle" font-family="Rakkas" font-size="44" fill="#ffd21f">غرفة القياس</text><path d="M0 150Q100 205 200 160T400 150" fill="none" stroke="${INK}" stroke-width="3"/>` +
    [[30, 166], [82, 181], [140, 181], [200, 163], [262, 145], [325, 141], [378, 147]].map(([x, y], i) => `<circle cx="${x}" cy="${y + 8}" r="8" fill="${i % 2 ? '#fff' : '#ffe773'}" stroke="${INK}" stroke-width="3"/>`).join('');
}

/* Real brand photos: a product with photo:'photos/x.png' (front view, transparent background, w/h in pixels)
   is placed on the character at its true length, instead of the drawing. */
const drawnBottom = drawBottom, drawnTop = drawTop, drawnShoes = drawShoes, drawnHat = drawHat, drawnBag = drawBag;
const photo = (p, cx, top, h) => { const w = h * (p.w || 1) / (p.h || 1); return `<image href="${p.photo}" x="${n1(cx - w / 2)}" y="${n1(top)}" width="${n1(w)}" height="${n1(h)}"/>`; };
drawBottom = (p, z, b) => { if (!p.photo) return drawnBottom(p, z, b); const m = measure(p, z, b), top = b.waist - (p.spec.low ? 6 : 0); return photo(p, 0, -top, top - m.hem); };
drawTop = (p, z, b) => p.photo ? photo(p, 0, -b.neckH - 2, measure(p, z, b).len + 2) : drawnTop(p, z, b);
drawShoes = (p, b, s) => p.photo ? photo(p, 0, -13, 13) : drawnShoes(p, b, s);
drawHat = (p, g) => p.photo ? photo(p, 0, g.cy - g.rh * 1.4, g.rh * 1.2) : drawnHat(p, g);
drawBag = (p, b) => p.photo ? photo(p, b.hipW + 9, -b.hip - 2, 34) : drawnBag(p, b);
