/* Wekala 3D fitting engine. Wraps each brand's real product photo around a 3D body.
   Built into js/fit3d.js with: npx esbuild src/fit3d.src.js --bundle --minify --outfile=js/fit3d.js */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const GX = 80, NX = GX * 2 + 1, NY = 215, idx = (x, y) => y * NX + x;            // 1 cm grid, x = -80..80, y = 0..214
const SKIN = { sand: '#d3b196', tan: '#a97e62', deep: '#5b3827', white: '#d8d2c9' };
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

/* data arrives as scripts, not fetches, so the site also works when opened as a file */
const wait = {};
const data = n => wait[n] ||= new Promise((ok, no) => { if (window.FITDATA?.[n]) return ok(FITDATA[n]); const s = document.createElement('script'); s.src = `img/fit3d/${n}.js`; s.onload = () => ok(FITDATA[n]); s.onerror = () => { delete wait[n]; no(new Error('missing ' + n)); }; document.head.append(s); });

const bodies = {}, cloth = {};
async function loadBody(g) {
  if (bodies[g]) return bodies[g];
  const s = atob(await data(g)), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i);
  const [n, m] = new Uint32Array(u.buffer, 0, 2), p = new Int16Array(u.buffer, 8, n * 3), w = new Uint8Array(u.buffer, 8 + n * 6, n * 2), o = Math.ceil((8 + n * 8) / 4) * 4;
  return bodies[g] = { n, p: Float32Array.from(p, v => v / 100), wa: Float32Array.from({ length: n }, (_, i) => w[i * 2] / 255), wl: Float32Array.from({ length: n }, (_, i) => w[i * 2 + 1] / 255), ix: new Uint32Array(u.buffer, o, m * 3) };
}
async function loadCloth(id) {
  if (cloth[id]) return cloth[id];
  const im = new Image(); im.src = await data(id); await im.decode();
  const c = document.createElement('canvas'), k = Math.min(1, 1024 / Math.max(im.width, im.height)); c.width = im.width * k | 0; c.height = im.height * k | 0;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height), a = new Uint8Array(c.width * c.height); for (let i = 0; i < a.length; i++) a[i] = d.data[i * 4 + 3];
  // bleed colour outwards so edges never pick up the old backdrop
  const D = d.data, W = c.width, H = c.height, solid = new Uint8Array(a.length); for (let y = 2; y < H - 2; y++) for (let X = 2; X < W - 2; X++) { const i = y * W + X; solid[i] = a[i] > 235 && a[i - 2] > 200 && a[i + 2] > 200 && a[i - 2 * W] > 200 && a[i + 2 * W] > 200 ? 1 : 0; }
  for (let pass = 0; pass < 7; pass++) { const add = []; for (let y = 1; y < H - 1; y++) for (let X = 1; X < W - 1; X++) { const i = y * W + X; if (solid[i]) continue; let r = 0, g = 0, b = 0, q = 0; for (const j of [i - 1, i + 1, i - W, i + W]) if (solid[j]) { r += D[j * 4]; g += D[j * 4 + 1]; b += D[j * 4 + 2]; q++; } if (q) add.push(i, r / q, g / q, b / q); } for (let j = 0; j < add.length; j += 4) { const i = add[j]; D[i * 4] = add[j + 1]; D[i * 4 + 1] = add[j + 2]; D[i * 4 + 2] = add[j + 3]; solid[i] = 1; } }
  for (let i = 0; i < a.length; i++) if (!solid[i]) D[i * 4 + 3] = 0; else D[i * 4 + 3] = Math.max(a[i], 1);
  const t = new THREE.DataTexture(new Uint8Array(D.buffer.slice(0)), W, H, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.flipY = false; t.needsUpdate = true;
  return cloth[id] = { t, a, W, H };
}

let R, scene, cam, env;
function boot() {
  if (R) return;
  R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NoToneMapping;
  env = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), .06).texture;
}

/* depth of everything placed so far, as front and back height fields */
const newField = () => ({ f: new Float32Array(NX * NY).fill(-99), b: new Float32Array(NX * NY).fill(99) });
function blur(F, M, r, n) { const T = new Float32Array(F.length); for (let k = 0; k < n; k++) for (const [dx, dy] of [[1, 0], [0, 1]]) { T.set(F); for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const i = idx(x, y); if (!M[i]) continue; let s = 0, q = 0; for (let j = -r; j <= r; j++) { const X = x + dx * j, Y = y + dy * j; if (X < 0 || Y < 0 || X >= NX || Y >= NY) continue; const e = idx(X, Y); if (M[e]) { s += T[e]; q++; } } F[i] = s / q; } } }

function poseBody(B, J, hf, armA, legX) {
  // swing arms to the sleeve direction and legs to the trouser hems
  const P = new Float32Array(B.p.length), sh = J.sh, hip = J.hip, a0 = Math.atan2(J.wr[0] - sh[0], sh[1] - J.wr[1]);
  const par = new Float32Array(B.n), L0 = Math.hypot(J.wr[0] - sh[0], J.wr[1] - sh[1]);
  for (let i = 0; i < B.n; i++) {
    let x = B.p[i * 3], y = B.p[i * 3 + 1]; const z = B.p[i * 3 + 2], s = x < 0 ? -1 : 1, k = s < 0 ? 0 : 1; x *= s;
    if (B.wa[i] > 0) { const d = (armA[k] - a0) * B.wa[i], c = Math.cos(d), n = Math.sin(d), dx = x - sh[0], dy = y - sh[1]; x = sh[0] + dx * c - dy * n; y = sh[1] + dx * n + dy * c; par[i] = ((x - sh[0]) * Math.sin(armA[k]) + (sh[1] - y) * Math.cos(armA[k])) * hf; }
    if (B.wl[i] > 0 && legX) { const an = J.ankle, t = clamp((legX[k] / hf - an[0]) / (hip[1] - an[1]), -.12, .12) * B.wl[i]; x += t * clamp(hip[1] - y, 0, hip[1] - an[1] + 1); }
    P[i * 3] = x * s * hf; P[i * 3 + 1] = y * hf; P[i * 3 + 2] = (z - 2) * hf;
  }
  return { P, par, L0: L0 * hf };
}
function splat(F, P, B, pick) { for (let i = 0; i < B.n; i++) { if (!pick(i)) continue; const x = Math.round(P[i * 3]) + GX, y = Math.round(P[i * 3 + 1]), z = P[i * 3 + 2]; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= NX || Y >= NY) continue; const j = idx(X, Y); if (z > F.f[j]) F.f[j] = z; if (z < F.b[j]) F.b[j] = z; } } }

/* one garment: front and back shells inflated from the photo outline, pushed clear of what is underneath */
function garment(p, q, C, F, mid, o) {
  const f = p.fit, floor = .7, squash = f.slot === 'bottom' && q.hem < floor, y2v = y => { // y in cm to 0..1 down the photo
    const d = q.top - y; if (!squash) return d / q.h; const keep = q.h * .78, rest = q.top - floor - keep; return d <= keep ? d / q.h : .78 + (d - keep) / rest * .22; };
  const M = new Uint8Array(NX * NY), al = (x, y) => { const u = (x - q.x) / q.w, v = y2v(y); if (u < 0 || v < 0 || u >= 1 || v >= 1) return 0; return C.a[(v * C.H | 0) * C.W + (u * C.W | 0)] > 100 ? 1 : 0; };
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const X = x - GX; if (al(X, y) || al(X - .4, y) || al(X + .4, y)) M[idx(x, y)] = 1; }
  const E = new Float32Array(NX * NY), T = new Float32Array(NX * NY), zm = new Float32Array(NX * NY), cap = f.slot === 'bottom' ? 9.5 : f.slot === 'bag' ? 5 : f.slot === 'neck' ? 1.5 : f.slot === 'layer' ? 13.5 : 12, G = new Uint8Array(M);
  for (let y = 0; y < NY; y++) { let x = 0; while (x < NX) { if (!M[idx(x, y)]) { x++; continue; } let e = x; while (e < NX && M[idx(e, y)]) e++; const w = e - x, r = Math.min(w * (f.slot === 'bottom' ? .43 : .36), cap); for (let i = x; i < e; i++) { const t = (i + .5 - x) / w * 2 - 1; const ed = Math.min(i - x, e - 1 - i) / Math.min(5, w * .4); E[idx(i, y)] = ed >= 1 ? 1 : Math.sqrt(1 - (1 - ed) ** 2); T[idx(i, y)] = r * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.6)), .5); } x = e; } }
  blur(T, M, 2, 2); blur(E, M, 1, 1);
  const zf = new Float32Array(NX * NY), zb = new Float32Array(NX * NY), ease = f.slot === 'layer' ? 1.5 : .9;
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const i = idx(x, y); if (!M[i]) continue; const m = f.slot === 'bag' ? o.bagZ : f.slot === 'bottom' ? mid[y] * .6 : mid[y]; let a = m + T[i], b = m - T[i]; if (f.slot !== 'bag') { if (F.f[i] > -90) a = Math.max(a, F.f[i] + ease); if (F.b[i] < 90) b = Math.min(b, F.b[i] - ease); } if (f.slot === 'neck') b = a - .6; zf[i] = a; zb[i] = b; }
  const raw = zf.slice(), rawb = zb.slice(); blur(zf, M, 2, 2); blur(zb, M, 2, 2);
  for (let i = 0; i < zf.length; i++) if (M[i]) { zf[i] = Math.max(zf[i], raw[i] - .5); zb[i] = Math.min(zb[i], rawb[i] + .5); }
  if (f.slot !== 'bag' && f.slot !== 'neck') for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const i = idx(x, y); if (!M[i]) continue; const m = f.slot === 'bottom' ? mid[y] * .6 : mid[y]; zf[i] = lerp(m, zf[i], E[i]); zb[i] = lerp(m, zb[i], E[i]); }
  // grow one ring so the photo's own outline does the cutting
  const near = i => M[i] || M[i - 1] || M[i + 1] || M[i - NX] || M[i + NX] || M[i - NX - 1] || M[i - NX + 1] || M[i + NX - 1] || M[i + NX + 1];
  for (let i = NX + 1; i < zf.length - NX - 1; i++) if (!M[i] && near(i)) { let a = 0, b = 0, n = 0; for (const j of [i - 1, i + 1, i - NX, i + NX, i - NX - 1, i - NX + 1, i + NX - 1, i + NX + 1]) if (M[j]) { a += zf[j]; b += zb[j]; n++; } zf[i] = a / n; zb[i] = b / n; G[i] = 1; }
  const shell = (Z, back) => { const pos = [], uv = [], ix = [], id = new Int32Array(NX * NY).fill(-1); for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const i = idx(x, y); if (!G[i]) continue; id[i] = pos.length / 3; pos.push(x - GX, y, Z[i]); uv.push((x - GX - q.x) / q.w, y2v(y)); } for (let y = 0; y < NY - 1; y++) for (let x = 0; x < NX - 1; x++) { const a = id[idx(x, y)], b = id[idx(x + 1, y)], c = id[idx(x, y + 1)], d = id[idx(x + 1, y + 1)]; if (a < 0 || b < 0 || c < 0 || d < 0) continue; back ? ix.push(a, c, b, b, c, d) : ix.push(a, b, c, b, d, c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const hole = holeOf(f, q, o), mats = [0, 1].map(back => { const m = new THREE.MeshStandardMaterial({ map: C.t, roughness: p.id === 'g48' || p.id === 's27' || f.slot === 'bag' ? .5 : .92, metalness: 0, side: THREE.DoubleSide, alphaTest: .4, alphaToCoverage: true, bumpMap: C.t, bumpScale: .7, envMap: env, envMapIntensity: .3 });
    const lite = { white: .8, cream: .84, beige: .92, pink: .93, grey: .95 }[p.color] || 1; m.color.setScalar(lite); if (lite < .9) m.bumpScale = 2; m.onBeforeCompile = s => { s.uniforms.hole = { value: hole }; s.uniforms.lim = { value: o.lim || new THREE.Vector4(999, 999, 0, 0) }; s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vP;void main() {vP=position;'); s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vP;uniform vec4 hole;uniform vec4 lim;void main() {
      if(vMapUv.x<.002||vMapUv.x>.998||vMapUv.y<.001||vMapUv.y>.999)discard;
      if(abs(vP.x)>(vP.y>lim.z?lim.y:lim.x))discard;
      float hy=vP.y-hole.y;bool inHole=hole.z>0.&&(hole.w>0.?(vP.x*vP.x/(hole.z*hole.z)+hy*hy/(hole.w*hole.w)<1.):(hy>hole.w*sqrt(max(0.,1.-vP.x*vP.x/(hole.z*hole.z)))&&abs(vP.x)<hole.z));
      if(${back ? '!inHole&&' : 'inHole&&'}true)${back ? '{}' : 'discard;'}`).replace('#include <map_fragment>', '#include <map_fragment>\n' + (back ? 'if(!gl_FrontFacing)diffuseColor.rgb*=.55;' : '')); }; m.customProgramCacheKey = () => 'g' + back; return m; });
  const g3 = new THREE.Group(); [[zf, 0], [zb, 1]].forEach(([Z, k]) => { const me = new THREE.Mesh(shell(Z, k), mats[k]); me.castShadow = !k; me.receiveShadow = !k; g3.add(me); });
  const lim = o.lim; for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const i = idx(x, y); if (!M[i] || lim && Math.abs(x - GX) > (y > lim.z ? lim.y : lim.x)) continue; if (f.slot !== 'bag') { const X = x - GX, hy = y - hole.y, inH = hole.z > 0 && (hole.w > 0 ? X * X / hole.z ** 2 + hy * hy / hole.w ** 2 < 1 : Math.abs(X) < hole.z && hy > hole.w * Math.sqrt(1 - X * X / hole.z ** 2)); if (!inH) F.f[i] = Math.max(F.f[i], zf[i]); F.b[i] = Math.min(F.b[i], zb[i]); } }
  return g3;
}
/* the opening for neck or face: centre y, half width, and depth (negative) or half height (positive) */
function holeOf(f, q, o) { const k = o.rw; if (f.hood) return new THREE.Vector4(0, q.top - q.h * .175, q.w * .128, q.h * .118); if (f.nw && (f.slot === 'top' || f.slot === 'layer')) return new THREE.Vector4(0, q.top, f.nw * k, -f.nd * k); return new THREE.Vector4(0, 0, 0, 0); }

/* where the sleeve ends, read from the photo outline */
function cuffs(p, q, C) { const out = []; for (const s of [-1, 1]) { let best = -1e9; const pts = []; for (let y = 0; y < C.H; y += 6) for (let x = 0; x < C.W; x += 6) if (C.a[y * C.W + x] > 100) { const X = (q.x + x / C.W * q.w) * s, Y = q.top - y / C.H * q.h; if (X <= 0) continue; const d = p.fit.sl === 1 ? X - Y * .1 : X * .78 - Y * .62; pts.push([X, Y, d]); if (d > best) best = d; } const e = pts.filter(v => v[2] > best - 7); out.push([e.reduce((a, v) => a + v[0], 0) / e.length, e.reduce((a, v) => a + v[1], 0) / e.length]); } return out; }

const dispose = o => o.traverse(m => { m.geometry?.dispose(); if (m.material) m.material.dispose(); });
let built = null, key = '';
async function build(look, o, BY, place, REF, J0) {
  const get = s => look[s] && BY[look[s].id]?.fit ? BY[look[s].id] : null, k = JSON.stringify([Object.entries(look).filter(([s]) => get(s)).map(([s, v]) => [s, v.id, v.size]).sort(), o.body, o.tone, o.height, !!o.tuck]);
  if (k === key && built) return built;
  const slots = ['bottom', 'top', 'layer', 'neck', 'head', 'bag'].filter(get), B = await loadBody(o.body), Cs = Object.fromEntries(await Promise.all(slots.map(async s => [s, await loadCloth(get(s).id)])));
  if (o.stale?.()) return null; boot();
  const rh = REF[o.body], hf = o.height / rh.h, rw = rh.w * hf, J = J0[o.body], pl = s => place(get(s), look[s].size, o), top = get('top'), lay = get('layer'), bot = get('bottom');
  const sleeve = lay || (top && top.fit.sl ? top : null), ss = lay ? 'layer' : 'top', a0 = Math.atan2(J.wr[0] - J.sh[0], J.sh[1] - J.wr[1]); let arm = [a0, a0], cut = 0;
  if (sleeve) { const q = pl(ss), c = cuffs(sleeve, q, Cs[ss]), sx = J.sh[0] * hf, sy = J.sh[1] * hf; arm = c.map(([x, y]) => clamp(Math.atan2(x - sx, sy - y), .1, .75)); cut = Math.min(...c.map(([x, y]) => Math.hypot(x - sx, sy - y))) - 1; if (sleeve.fit.sl === 1) arm = arm.map(a => lerp(a, .3, .55)); }
  let legX = null; if (bot && bot.fit.len > 60) { const q = pl('bottom'); legX = bot.fit.hem.map(h => clamp(Math.abs(h * q.w), 8, 20)); }
  const { P, par, L0 } = poseBody(B, J, hf, arm, legX), F = newField();
  splat(F, P, B, i => B.wa[i] < .5);
  const mid = new Float32Array(NY); { let last = 0; for (let y = 0; y < NY; y++) { let a = 0, n = 0; for (let x = GX - 14; x <= GX + 14; x++) { const i = idx(x, y); if (F.f[i] > -90) { a += (F.f[i] + F.b[i]) / 2; n++; } } mid[y] = last = n ? a / n : last; } const t = mid.slice(); for (let y = 0; y < NY; y++) { let s = 0, n = 0; for (let j = -7; j < 8; j++) if (y + j >= 0 && y + j < NY) { s += t[y + j]; n++; } mid[y] = s / n; } }
  if (sleeve || top) splat(F, P, B, i => B.wa[i] >= .5 && (!sleeve || par[i] < cut));
  // hide skin that the clothes fully cover, so nothing pokes through
  const cov = new THREE.Vector4(999, -999, -999, 0), leg = new THREE.Vector2(999, -999), main = lay || (top && top.fit.sl ? top : null);
  if (main) { const q = pl(lay ? 'layer' : 'top'), f = main.fit, hood = f.hood || f.nd > 20, nb = hood ? q.top - q.h * .29 : q.top - Math.max(f.nd, 2) * rw; cov.set(q.top - q.h + 4, nb - 1.5, hood ? nb + 4 : q.top - 1, Math.max(f.nw || 8, 7) * rw + .5); }
  if (bot) { const q = pl('bottom'); leg.set(Math.max(q.hem, .7) + (bot.fit.len > 60 ? 3 : 5), q.top - 3); }
  const group = new THREE.Group(), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('par', new THREE.BufferAttribute(par, 1)); geo.setAttribute('wa', new THREE.BufferAttribute(B.wa, 1)); geo.setIndex(new THREE.BufferAttribute(B.ix, 1)); geo.computeVertexNormals();
  const col = SKIN[o.tone] || SKIN.tan, skin = new THREE.MeshPhysicalMaterial({ color: col, roughness: .58, sheen: .3, sheenRoughness: .6, sheenColor: col, clearcoat: .1, clearcoatRoughness: .5, envMap: env, envMapIntensity: .5 });
  skin.onBeforeCompile = s => { s.uniforms.cov = { value: cov }; s.uniforms.leg = { value: leg }; s.uniforms.cut = { value: cut }; s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float par;attribute float wa;varying vec3 vP;varying float vA;varying float vW;void main() {vP=position;vA=par;vW=wa;'); s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vP;varying float vA;varying float vW;uniform vec4 cov;uniform vec2 leg;uniform float cut;void main() {
    if(vW>.5){if(vA<cut-2.5&&cut>0.)discard;}else{if(vP.y>cov.x&&vP.y<cov.y)discard;if(vP.y>=cov.y&&vP.y<cov.z+8.&&abs(vP.x)>cov.w&&cov.y>0.&&vP.y<cov.z+2.)discard;if(vP.y>leg.x&&vP.y<leg.y)discard;}`); }; skin.customProgramCacheKey = () => 'skin';
  const bm = new THREE.Mesh(geo, skin); bm.castShadow = !main; bm.receiveShadow = true; group.add(bm);
  const seq = o.tuck && top && bot ? ['top', 'bottom', 'layer', 'neck', 'head', 'bag'] : ['bottom', 'top', 'layer', 'neck', 'head', 'bag'];
  const nk = lay ? Math.min(lay.fit.nw ? lay.fit.nw * rw + 1 : 9, 11) : 0;
  const hand = [-(J.sh[0] * hf + Math.sin(arm[0]) * (L0 + 7)), J.sh[1] * hf - Math.cos(arm[0]) * (L0 + 7)];
  for (const s of seq) { if (!get(s)) continue; const q = pl(s), p = get(s); if (s === 'bag') { q.x = hand[0] - q.w * .5; q.top = hand[1] + 3; }
    const lim = s === 'top' && lay ? new THREE.Vector4(21 * rw, nk, 139 * rh.y * hf, 0) : null;
    const g = garment(p, q, Cs[s], F, mid, { rw: rh.w, lim, bagZ: 9 }); group.add(g); }
  if (built) dispose(built.group); key = k; return built = { group, hf, F };
}

let blobT; const blob = () => { if (blobT) return blobT; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 10, 128, 128, 126); g.addColorStop(0, 'rgba(12,6,40,.62)'); g.addColorStop(.45, 'rgba(12,6,40,.3)'); g.addColorStop(1, 'rgba(12,6,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return blobT = new THREE.CanvasTexture(c); };
/* draw to an ordinary canvas. o.yaw turns the body, o.view is {y, h} in cm */
async function render(cv, look, o, BY, place, REF, J0) {
  const b = await build(look, o, BY, place, REF, J0); if (!b || o.stale?.()) return false;
  draw(cv, b, o); return true;
}
function draw(cv, b, o) {
  const W = cv.width, H = cv.height; const ss = Math.min(2, Math.max(1, 2600 / Math.max(W, H))); R.setPixelRatio(1); R.setSize(W * ss | 0, H * ss | 0, false);
  scene = new THREE.Scene(); b.group.rotation.y = o.yaw || 0; scene.add(b.group);
  const key = new THREE.DirectionalLight('#fff6ea', 1.5); key.position.set(-130, 290, 250); key.target.position.set(0, 90, 0); key.castShadow = true; Object.assign(key.shadow.camera, { left: -95, right: 95, top: 125, bottom: -115, near: 60, far: 650 }); key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -.0012; key.shadow.normalBias = 1.1;
  const fill = new THREE.DirectionalLight('#e4ebff', .62); fill.position.set(190, 90, 240); const rim = new THREE.DirectionalLight('#ffffff', .7); rim.position.set(170, 190, -170); const s1 = new THREE.DirectionalLight('#fff', .55), s2 = s1.clone(); s1.position.set(260, 60, -30); s2.position.set(-260, 60, -30); scene.add(s1, s2, key, key.target, fill, rim, new THREE.AmbientLight('#ffffff', .92));
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(110, 74), new THREE.MeshBasicMaterial({ map: blob(), transparent: true, depthWrite: false })); fl.rotation.x = -Math.PI / 2; fl.position.y = .1; scene.add(fl);
  const v = o.view, fov = 15, dist = v.h / 2 / Math.tan(fov * Math.PI / 360), w = v.h * W / H, cx = ((o.cx ?? .5) - .5) * w; cam = new THREE.PerspectiveCamera(fov, W / H, 50, dist + 500); cam.position.set(0, v.y + (o.lift ?? 10), dist); cam.lookAt(0, v.y, 0); cam.setViewOffset(W, H, -cx / w * W, 0, W, H);
  R.setClearColor(0, 0); R.render(scene, cam); const g = cv.getContext('2d'); g.clearRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.drawImage(R.domElement, 0, 0, W, H); fl.geometry.dispose(); fl.material.dispose(); key.shadow.map?.dispose(); scene.remove(b.group);
}
const spin = (cv, o) => { if (built) draw(cv, built, o); };
let ok; const supported = () => ok ??= (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
window.Fit3D = { render, spin, supported };
