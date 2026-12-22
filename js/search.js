/* Search across every brand, in English, Arabic and Franco. */
const BY = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
const BRANDS = {
  gelati: { name: 'Gelati', url: 'https://gelati.me', bg: '#cf0063', fg: '#ffd21f', line: 'A Cairo marketplace of small labels: colour, knitwear, tailoring and the Weirdo face.' },
  sn2: { name: 'SN2 Studios', url: 'https://sn2studios.co', bg: '#ffd21f', fg: '#14093b', line: 'Washed leather, barrel denim and heavy zip-ups, under labels like Demente, Luis and Forms.' },
  blankk: { name: 'Blankk', url: 'https://blankk.site', bg: '#1f3fd1', fg: '#ffffff', line: 'Plain on purpose: boxy tees, raglans, hoodies and raw denim.' },
};
const WekalaSearch = (() => {
  const TAGS = { 'T-shirts': 'tshirt tee t-shirt tees top', Tops: 'top tank sleeveless', Shirts: 'shirt button top', Sweatshirts: 'sweatshirt crewneck sweater top', Knitwear: 'knit knitwear sweater pullover jumper top', Jackets: 'jacket coat outerwear', Hoodies: 'hoodie zipup zip-up sweatshirt hood', Jeans: 'jeans denim pants trousers', Pants: 'pants trousers', Sweatpants: 'sweatpants joggers pants trousers', Shorts: 'shorts', Hats: 'hat cap beanie accessory', Scarves: 'scarf accessory', Bags: 'bag handbag accessory' };
  const EXTRA = { s33: 'wide baggy', s35: 'wide baggy', s36: 'wide baggy', g39: 'baggy wide', g42: 'baggy wide', g40: 'wide stripe striped', g41: 'wide stripe striped', s113: 'baggy wide', s114: 'baggy wide', g54: 'wide baggy', b30: 'boxy oversized', b31: 'boxy oversized', g28: 'striped', g29: 'striped', s28: 'striped', g14: 'striped', g48: 'leather', g53: 'vest sleeveless' };
  const MAP = [['بنطلونات|بنطلون|بناطيل|bantalon|bantalonat|trouser', 'pants'], ['جينز|jeenz|jean', 'jeans'], ['واسعة|واسع|wase3|wasea|loose|oversize', 'wide'], ['باراشوت|parashot', 'parachute'], ['تيشيرتات|تيشيرت|تي شيرت|teshirt|tishirt|t shirt|tshirts|t-shirts', 'tshirt'], ['قميص|قمصان|amis|2amis|shirts', 'shirt'], ['جاكيت|جاكت|jaket|jackets', 'jacket'], ['هودي|hoody|hoodies|zip up', 'hoodie'], ['سويتر|بلوفر|bolofar|sweaters', 'sweater'], ['شنطة|شنط|shanta|bags', 'bag'], ['شورت|short', 'shorts'], ['كوفية|سكارف|kofeya|scarves', 'scarf'], ['طاقية|ta2eya|hats', 'hat'], ['جلد|geld', 'leather'],
    ['اسود|أسود|سوداء|eswed|aswad', 'black'], ['ابيض|أبيض|abyad', 'white'], ['احمر|أحمر|نبيتي|nebeety|burgandy|red', 'burgundy'], ['اخضر|أخضر|akhdar', 'green'], ['ازرق|أزرق|azra2', 'blue'], ['بمبي|بينك|bamby', 'pink'], ['بني|bonny', 'brown'], ['رمادي|رصاصي|gray|rosasy', 'grey'], ['بيج|beig', 'beige']];
  const STOP = new Set('in a an the for with and or of to me some egp le pounds جنيه من في انا عايز عاوز 3ayez 3awez i want need show'.split(' '));
  const hay = {}; PRODUCTS.forEach(p => hay[p.id] = ` ${[p.name, p.type, TAGS[p.type], p.color, BRANDS[p.brand].name, p.brand, EXTRA[p.id] || ''].join(' ').toLowerCase().replace(/[“”"']/g, '')} `);
  function parse(q) {
    let s = ` ${q.toLowerCase().trim()} `, max = 0;
    s = s.replace(/(?:under|below|less than|max|تحت|اقل من|أقل من|ta7t|taht)\s*(\d{2,5})/g, (_, n) => (max = +n, ' '));
    for (const [from, to] of MAP) s = s.replace(new RegExp(`(?<=\\s)(?:ال)?(?:${from})(?=\\s)`, 'g'), to);
    return { words: s.split(/[\s,]+/).filter(w => w && !STOP.has(w)), max };
  }
  const has = (p, w) => { const h = hay[p.id]; return h.includes(' ' + w + (w.length < 4 ? ' ' : '')) || w.endsWith('s') && w.length > 3 && h.includes(' ' + w.slice(0, -1)); };
  function search(q = '', f = {}) {
    const { words, max } = parse(q), cap = Math.min(max || 1e9, f.max || 1e9);
    const ok = p => p.price <= cap && (!f.brand || p.brand === f.brand) && (!f.type || p.type === f.type) && (!f.color || p.color === f.color) && (!f.size || p.sizes.some(([s, a]) => s === f.size && a)) && (!f.stock || p.sizes.some(s => s[1])) && (!f.fit || p.fit);
    const pool = PRODUCTS.filter(ok); let near = false, r = pool.filter(p => words.every(w => has(p, w)));
    if (!r.length && words.length > 1) { const n = p => words.filter(w => has(p, w)).length, m = Math.max(0, ...pool.map(n)); if (m) { r = pool.filter(p => n(p) === m); near = true; } }
    if (f.sort === 'low') r.sort((a, b) => a.price - b.price); else if (f.sort === 'high') r.sort((a, b) => b.price - a.price);
    else { const g = {}; r.forEach(p => (g[p.brand] ||= []).push(p)); const o = []; while (o.length < r.length) for (const k in g) o.push(...g[k].splice(0, k === 'gelati' ? 2 : 1)); r = o; }
    return { items: r, max, near };
  }
  return { search };
})();
