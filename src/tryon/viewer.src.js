/* Wekala 3D try-on. Shows the clothes that src/tryon/sim.py draped on the model.
   Build: npx esbuild src/tryon/viewer.src.js --bundle --minify --outfile=js/tryon.js  (three.js, MIT) */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/* files come in as scripts, not fetches, so the site also works when opened by double-click */
const wait = {}, file = n => wait[n] ||= new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = `img/tryon/${n}.js`;
  s.onload = () => ok(window.TRYON[n]); s.onerror = () => { delete wait[n]; no(new Error('missing ' + n)); }; document.head.append(s);
});
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), u16 = s => new Uint16Array(bytes(s).buffer);
const once = {}, memo = (k, f) => once[k] ||= f().catch(e => { delete once[k]; throw e; });
const texture = (k, src) => memo('t' + k, async () => { const i = new Image(); i.src = src; await i.decode(); const t = new THREE.Texture(i); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; });
const points = n => memo('p' + n, async () => { const q = new Int16Array(bytes((await file(n)).p).buffer), o = new Float32Array(q.length); for (let i = 0; i < q.length; i += 3) { o[i] = q[i] / 18000; o[i + 1] = q[i + 2] / 18000; o[i + 2] = -q[i + 1] / 18000; } return o; });

const cloth = (map, shine) => { const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, side: THREE.DoubleSide, roughness: shine ? .5 : .92, envMapIntensity: shine ? .7 : .5 });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif(!gl_FrontFacing) diffuseColor.rgb*=.5;'); }; return m; };
async function model(id, bare) {
  const d = await file(id), t = await file(id + '_tex');
  const base = await memo('m' + id, async () => { const rv = u16(d.rv), uv = Float32Array.from(u16(d.uv), v => v / 32768), f = u16(d.f), b = u16(d.b); return { rv, uv, f, b }; });
  const maps = id === 'body' ? [await texture(id + bare, bare ? t.bare : t.own)] : [await texture(id + 'f', t.f), await texture(id + 'b', t.b)];
  return { ...base, maps, id };
}
/* one garment (or the body) in one position, with its baked shading and without the parts another layer covers */
function build(m, P, shade) {
  const { rv, uv } = m, N = new Float32Array(P.length), n = rv.length, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = [], g = new THREE.BufferGeometry();
  const lit = Float32Array.from(shade, v => v / 255), sum = new Float32Array(lit.length), cnt = new Uint16Array(lit.length);
  let at = 0;
  for (const part of [m.f, m.b]) {
    for (let i = 0; i < part.length; i += 3) {
      const t = [rv[part[i]], rv[part[i + 1]], rv[part[i + 2]]], [a, b, c] = t.map(v => v * 3);
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      for (const v of [a, b, c]) { N[v] += x; N[v + 1] += y; N[v + 2] += z; }
      const see = t.filter(v => shade[v]); if (!see.length) continue;
      idx.push(part[i], part[i + 1], part[i + 2]);
      if (see.length < 3) { const s = see.reduce((q, v) => q + lit[v], 0) / see.length; for (const v of t) if (!shade[v]) { sum[v] += s; cnt[v]++; } }
    }
    if (part.length) g.addGroup(at, idx.length - at, part === m.f ? 0 : 1); at = idx.length;
  }
  for (let i = 0; i < n; i++) {
    const v = rv[i], k = v * 3, l = Math.hypot(N[k], N[k + 1], N[k + 2]) || 1, s = cnt[v] ? sum[v] / cnt[v] : lit[v], e = .22 + .78 * s;
    for (let j = 0; j < 3; j++) { pos[i * 3 + j] = P[k + j]; nor[i * 3 + j] = N[k + j] / l; col[i * 3 + j] = e; }
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  const mesh = new THREE.Mesh(g, m.maps.map(t => m.id === 'body' ? new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: .8, envMapIntensity: .55 }) : cloth(t, m.id === 's27')));
  mesh.castShadow = mesh.receiveShadow = true; return mesh;
}
let R, scene, cam, key;
function start() {
  if (R) return; R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = .8; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene(); const p = new THREE.PMREMGenerator(R); scene.environment = p.fromScene(new RoomEnvironment(), .04).texture; cam = new THREE.PerspectiveCamera(20, 1, .5, 30);
  key = new THREE.DirectionalLight('#fff6ea', 2.1); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -1.1, right: 1.1, top: 1.2, bottom: -1.2, near: .5, far: 8 }); key.shadow.bias = -.0006; key.shadow.normalBias = .012; key.shadow.radius = 5;
  scene.add(key, key.target); key.target.position.set(0, .85, 0);
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 10, 128, 128, 126); g.addColorStop(0, 'rgba(12,6,50,.62)'); g.addColorStop(.45, 'rgba(12,6,50,.3)'); g.addColorStop(1, 'rgba(12,6,50,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(1.15, .72), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); f.rotation.x = -Math.PI / 2; f.position.y = .001; scene.add(f);
}
const ID = { top: ['g56', 's17', 'g9', 'g8'], layer: ['s27', 's3'], bottom: ['s35', 's33'] };
const norm = look => Object.fromEntries(Object.keys(ID).map(k => [k, ID[k].includes(look?.[k]?.id) ? look[k].id : '']));
const outfits = new Map();
/* each finished combination is built once, then kept */
async function outfit(look, open) {
  const w = norm(look), j = w.layer && `${w.layer}_${open ? 1 : 0}`, name = [w.bottom, w.top, j].join('|');
  if (outfits.has(name)) { const o = outfits.get(name); outfits.delete(name); outfits.set(name, o); return o; }
  const thick = ['g9', 'g8'].includes(w.top);   // sweatshirts push the jacket out, tees fit inside it
  const parts = [['body', 'body', 'body']]; if (w.bottom) parts.push(['bottom', w.bottom, w.bottom]); if (w.top) parts.push(['top', w.top, !j ? w.top : thick ? w.top + '_in' : w.top + '_' + j]); if (j) parts.push(['layer', w.layer, thick ? j + '_' + w.top : j]);
  const [shade, ...got] = await Promise.all([file(`c_${w.bottom ? 1 : 0}_${w.top || 0}_${j || 0}`), ...parts.map(async ([slot, id, pose]) => [slot, await model(id, w.top ? 1 : 0), await points(pose)])]);
  const g = new THREE.Group(); for (const [slot, m, p] of got) g.add(build(m, p, bytes(shade[slot])));
  outfits.set(name, g); if (outfits.size > 14) { const [k, old] = outfits.entries().next().value; outfits.delete(k); old.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.forEach(m => m.dispose()); } }); }
  return g;
}
const VIEW = { full: [.835, 1.9], top: [1.2, 1.08], legs: [.5, 1.16] };
function shoot(cv, g, o) {
  start(); const W = cv.width, H = cv.height, a = W / H, [y, h0] = VIEW[o.zoom] || VIEW.full, h = Math.max(h0 * (o.k || 1), .98 / a), yaw = o.yaw || 0, d = h / 2 / Math.tan(Math.PI / 18);
  const s = R.getSize(new THREE.Vector2()); if (s.x !== W || s.y !== H) { R.setPixelRatio(1); R.setSize(W, H, false); }
  cam.aspect = a; cam.position.set(Math.sin(-yaw) * d, y + d * .045, Math.cos(yaw) * d); cam.lookAt(0, y - (o.drop || 0), 0);
  cam.updateProjectionMatrix(); const l = yaw - .62; key.position.set(-Math.sin(yaw + .62) * 2.6, 3.7, Math.cos(yaw + .62) * 2.6); void l;
  scene.add(g); R.render(scene, cam); scene.remove(g); const c = cv.getContext('2d'); if (!o.keep) c.clearRect(0, 0, W, H); c.drawImage(R.domElement, (o.shift || 0) * W, 0);
}
let ok; const supported = () => ok ??= (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
/* draw(canvas, look, {yaw, zoom, open}) loads what is missing, then paints. spin() repaints at once when nothing is missing. */
const last = new WeakMap();
async function draw(cv, look, o = {}) { const g = await outfit(look, o.open); if (o.stale?.() || !cv.width) return; last.set(cv, g); shoot(cv, g, o); }
const spin = (cv, o) => { const g = last.get(cv); if (g) shoot(cv, g, o); };
window.Tryon = { draw, spin, supported, has: id => Object.values(ID).flat().includes(id) };
