/* Sample catalog. Every brand, product and price here is invented for the prototype.
   Measurements are in cm for size M, laid flat, the way a brand's size chart lists them.
   To go live: replace WekalaAPI.search() with a fetch() to your back end. */
const BRANDS = {
  toktok: { name: 'Toktok Club', area: 'Shubra', color: '#ffd21f' },
  fahlawy: { name: 'Fahlawy', area: 'Downtown', color: '#ff4f9a' },
  dokan: { name: 'Dokan 19', area: 'Zamalek', color: '#19b7a5' },
  mesh: { name: 'Mesh Mohem', area: 'Maadi', color: '#ff6a2b' },
  nile: { name: 'Nile Rats', area: 'Giza', color: '#8fb4ff' },
  teta: { name: 'Teta Knits', area: 'Alexandria', color: '#c79bff' },
};
const SLOTS = { bottom: 'Bottoms', top: 'Tops', layer: 'Layers', shoes: 'Shoes', head: 'Headwear', bag: 'Bags' };
const SML = ['S', 'M', 'L', 'XL'], EU = ['38', '40', '42', '44'], ONE = ['One size'];
const P = (id, name, brand, slot, kind, price, color, fam, spec = {}, sizes) =>
  ({ id, name, brand, slot, kind, price, color, fam, spec, sizes: sizes || (slot === 'shoes' ? EU : slot === 'head' || slot === 'bag' ? ONE : SML) });

const para = { inseam: 80, hem: 17, knee: 36, gather: 1, tog: 1 }, wide = { inseam: 79, hem: 30, knee: 31 },
  straight = { inseam: 77, hem: 21, knee: 24 };
const PRODUCTS = [
  P('p1', 'Parachute pants', 'toktok', 'bottom', 'parachute pants', 780, '#8d9440', 'green', para),
  P('p2', 'Balloon parachute pants', 'fahlawy', 'bottom', 'parachute pants', 950, '#23212b', 'black', { ...para, knee: 42, inseam: 82 }),
  P('p3', 'Parachute cargo', 'dokan', 'bottom', 'parachute pants', 1290, '#d9cdb4', 'beige', { ...para, cargo: 1, inseam: 78 }),
  P('p4', 'Low rise parachute pants', 'mesh', 'bottom', 'parachute pants', 690, '#ff6fae', 'pink', { ...para, low: 1, inseam: 79 }, ['S', 'M', 'L']),
  P('p5', 'Techy parachute pants', 'nile', 'bottom', 'parachute pants', 1120, '#8aa0b8', 'grey', { ...para, stripe: '#e8f0ff', inseam: 84 }),
  P('p6', 'Super wide jeans', 'dokan', 'bottom', 'jeans', 1350, '#3f63b5', 'blue', { ...wide, denim: 1, inseam: 82, hem: 33 }),
  P('p7', 'Straight jeans', 'nile', 'bottom', 'jeans', 990, '#7fa3dc', 'blue', { ...straight, denim: 1 }),
  P('p8', 'Pleated wide trousers', 'teta', 'bottom', 'trousers', 1180, '#6b4632', 'brown', { ...wide, crease: 1 }),
  P('p9', 'Wide trousers', 'fahlawy', 'bottom', 'trousers', 1050, '#23212b', 'black', { ...wide, crease: 1, inseam: 81 }),
  P('p10', 'Side stripe track pants', 'toktok', 'bottom', 'track pants', 640, '#1f3fd1', 'blue', { ...straight, stripe: '#ffffff', hem: 23 }),
  P('p11', 'Plaid lounge pants', 'mesh', 'bottom', 'trousers', 520, '#d8344a', 'red', { ...wide, hem: 26, pat: 'plaid' }),
  P('p12', 'Jorts', 'toktok', 'bottom', 'shorts', 560, '#5b80cc', 'blue', { inseam: 32, hem: 31, knee: 33, denim: 1 }),
  P('p13', 'Swim shorts', 'mesh', 'bottom', 'shorts', 430, '#19b7a5', 'green', { inseam: 17, hem: 30, knee: 31, tog: 1 }),
  P('p14', 'Maxi denim skirt', 'nile', 'bottom', 'skirt', 890, '#4a6cb8', 'blue', { skirt: 92, hem: 58, denim: 1 }),
  P('p15', 'Satin midi skirt', 'teta', 'bottom', 'skirt', 760, '#c9b3f5', 'purple', { skirt: 76, hem: 54 }),

  P('t1', 'Mesh mohem tee', 'mesh', 'top', 'tee', 420, '#ffffff', 'white', { chest: 58, len: 72, sl: 24, sw: 21, text: 'مش مهم', ink: '#ff3d8b' }),
  P('t2', 'Boxy blank tee', 'dokan', 'top', 'tee', 480, '#23212b', 'black', { chest: 61, len: 68, sl: 25, sw: 22 }),
  P('t3', 'Toktok racing tee', 'toktok', 'top', 'tee', 390, '#ffd21f', 'yellow', { chest: 56, len: 71, sl: 22, sw: 20, text: 'توكتوك', ink: '#14093b' }),
  P('t4', 'Baby tee', 'fahlawy', 'top', 'tee', 350, '#ff9cc8', 'pink', { chest: 43, len: 50, sl: 14, sw: 15, eye: 1 }, ['S', 'M', 'L']),
  P('t5', 'Striped long sleeve', 'nile', 'top', 'long sleeve', 610, '#f4f0ff', 'white', { chest: 54, len: 70, sl: 61, sw: 11, pat: 'stripe' }),
  P('t6', 'Oversized poplin shirt', 'dokan', 'top', 'shirt', 890, '#bcd3ff', 'blue', { chest: 62, len: 78, sl: 60, sw: 14, neck: 'collar', btn: 1 }),
  P('t7', 'Football jersey', 'toktok', 'top', 'jersey', 720, '#d8344a', 'red', { chest: 57, len: 73, sl: 25, sw: 22, neck: 'v', text: '10', ink: '#ffffff' }),
  P('t8', 'Teta sweater', 'teta', 'top', 'sweater', 1150, '#4f8a4c', 'green', { chest: 58, len: 64, sl: 60, sw: 12, rib: 1, pat: 'knit' }),
  P('t9', 'Chunky turtleneck', 'teta', 'top', 'sweater', 1290, '#efe6d6', 'beige', { chest: 57, len: 64, sl: 61, sw: 12, rib: 1, neck: 'turtle', pat: 'knit' }),
  P('t10', 'Street galabeya', 'fahlawy', 'top', 'galabeya', 980, '#f1ead9', 'beige', { chest: 62, len: 138, sl: 58, sw: 20, flare: 12, neck: 'placket' }),
  P('t11', 'Long tunic shirt', 'teta', 'top', 'shirt', 840, '#23212b', 'black', { chest: 58, len: 96, sl: 59, sw: 15, flare: 4, neck: 'collar', btn: 1 }),

  P('l1', 'Heavy zip hoodie', 'fahlawy', 'layer', 'hoodie', 1190, '#23212b', 'black', { chest: 64, len: 67, sl: 61, sw: 12, rib: 1, neck: 'hood', zip: 1 }),
  P('l2', 'Blank hoodie', 'dokan', 'layer', 'hoodie', 1090, '#a9a6b8', 'grey', { chest: 64, len: 69, sl: 62, sw: 12, rib: 1, neck: 'hood', kang: 1 }),
  P('l3', 'Loud pink hoodie', 'mesh', 'layer', 'hoodie', 870, '#ff4f9a', 'pink', { chest: 66, len: 70, sl: 63, sw: 13, rib: 1, neck: 'hood', kang: 1, text: 'يلا', ink: '#ffd21f' }),
  P('l4', 'Cropped bomber', 'nile', 'layer', 'jacket', 1650, '#5f6b32', 'green', { chest: 62, len: 58, sl: 60, sw: 12, rib: 1, open: 1, zip: 1 }),
  P('l5', 'Denim trucker', 'dokan', 'layer', 'jacket', 1490, '#4a6cb8', 'blue', { chest: 60, len: 61, sl: 60, sw: 14, neck: 'collar', open: 1, btn: 1, denim: 1 }),
  P('l6', 'Teta cardigan', 'teta', 'layer', 'cardigan', 1350, '#c79bff', 'purple', { chest: 60, len: 66, sl: 60, sw: 12, rib: 1, open: 1, btn: 1, pat: 'knit' }),
  P('l7', 'Track jacket', 'toktok', 'layer', 'jacket', 820, '#1f3fd1', 'blue', { chest: 59, len: 65, sl: 61, sw: 12, rib: 1, open: 1, zip: 1, neck: 'turtle', stripe: '#ffffff' }),
  P('l8', 'Plaid overshirt', 'nile', 'layer', 'jacket', 940, '#e8742c', 'orange', { chest: 63, len: 76, sl: 61, sw: 14, neck: 'collar', open: 1, btn: 1, pat: 'plaid' }),

  P('s1', 'Chunky sneakers', 'nile', 'shoes', 'sneakers', 1450, '#ffffff', 'white', { shoe: 'sneaker', acc: '#1f3fd1' }),
  P('s2', 'Court sneakers', 'toktok', 'shoes', 'sneakers', 980, '#23212b', 'black', { shoe: 'sneaker', acc: '#ffffff' }),
  P('s3', 'Bubblegum runners', 'mesh', 'shoes', 'sneakers', 1190, '#ff9cc8', 'pink', { shoe: 'sneaker', acc: '#ffd21f' }),
  P('s4', 'Stomper boots', 'fahlawy', 'shoes', 'boots', 1790, '#23212b', 'black', { shoe: 'boot', acc: '#ffd21f' }),
  P('s5', 'Shebsheb slides', 'toktok', 'shoes', 'slides', 260, '#1f3fd1', 'blue', { shoe: 'slide' }),
  P('s6', 'Suede clogs', 'dokan', 'shoes', 'clogs', 1100, '#a06a45', 'brown', { shoe: 'clog' }),

  P('h1', 'Dad cap', 'toktok', 'head', 'cap', 290, '#d8344a', 'red', { hat: 'cap' }),
  P('h2', 'Washed cap', 'dokan', 'head', 'cap', 380, '#23212b', 'black', { hat: 'cap' }),
  P('h3', 'Teta beanie', 'teta', 'head', 'beanie', 320, '#ff6a2b', 'orange', { hat: 'beanie' }),
  P('h4', 'Sahel bucket hat', 'mesh', 'head', 'bucket hat', 340, '#ffd21f', 'yellow', { hat: 'bucket' }),
  P('h5', 'Jersey hijab', 'teta', 'head', 'hijab', 220, '#23212b', 'black', { hat: 'hijab' }),
  P('h6', 'Crinkle hijab', 'fahlawy', 'head', 'hijab', 260, '#e7b7c8', 'pink', { hat: 'hijab' }),

  P('b1', 'Souk tote', 'fahlawy', 'bag', 'tote bag', 310, '#efe6d6', 'beige', { bag: 'tote', text: 'بلح' }),
  P('b2', 'Crossbody', 'nile', 'bag', 'crossbody bag', 540, '#23212b', 'black', { bag: 'cross' }),
  P('b3', 'Puffy shoulder bag', 'mesh', 'bag', 'crossbody bag', 620, '#19b7a5', 'green', { bag: 'cross' }),
];
const byId = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));

/* English, Arabic and Franco words that mean the same thing */
const SAME = [
  ['pants', 'pant', 'trousers', 'trouser', 'jeans', 'بنطلون', 'بناطيل', 'bantalon', 'bantalone'], ['parachute', 'باراشوت', 'parashoot', 'parashute'],
  ['jeans', 'denim', 'جينز'], ['hoodie', 'hoodies', 'هودي', 'هوديز'], ['tee', 'tshirt', 'تيشيرت', 'تيشرت'], ['shirt', 'قميص', 'amis'],
  ['sneakers', 'sneaker', 'shoes', 'shoe', 'kotshy', 'كوتشي', 'جزمة'], ['jacket', 'جاكيت', 'jackets'], ['hijab', 'scarf', 'حجاب', 'طرحة', 'tarha'],
  ['bag', 'bags', 'شنطة', 'shanta'], ['cap', 'hat', 'كاب'], ['skirt', 'جيبة', 'giba', 'skirts'], ['slides', 'شبشب', 'shebsheb'], ['galabeya', 'جلابية', 'galabia'],
  ['black', 'اسود', 'أسود', 'eswed'], ['white', 'ابيض', 'أبيض', 'abyad'], ['pink', 'بمبي', 'bamby'], ['blue', 'ازرق', 'أزرق', 'azra2'], ['red', 'احمر', 'أحمر', 'a7mar'],
  ['green', 'اخضر', 'أخضر', 'akhdar'], ['wide', 'baggy', 'واسع', 'wase3', 'balloon', 'oversized'], ['sweater', 'knit', 'بلوفر', 'pullover'],
];
const WekalaAPI = {
  async search(q = '', { slot, brand, size, max, sort } = {}) {
    let t = ' ' + q.toLowerCase().replace(/\bt[- ]shirts?\b/g, 'tee').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)) + ' ', cap = max || Infinity;
    t = t.replace(/(?:under|below|less than|max|تحت|اقل من|أقل من|ta7t)\s*(\d+)/g, (_, n) => (cap = Math.min(cap, +n), ' '))
      .replace(/\b(egp|le|in|for|the|a|and|with)\b/g, ' ');
    const words = t.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const hits = PRODUCTS.filter(p => {
      const hay = [p.name, p.kind, p.fam, BRANDS[p.brand].name, SLOTS[p.slot], p.spec.denim ? 'denim' : '', p.spec.inseam > 50 ? 'pants' : '', p.spec.knee > 29 || p.spec.chest > 60 ? 'wide baggy oversized' : ''].join(' ').toLowerCase().split(/\s+/);
      const has = w => hay.some(h => h === w || (w.length > 2 && h.startsWith(w)));
      return words.every(w => has(w) || SAME.some(g => g.includes(w) && has(g[0]))) && p.price <= cap &&
        (!slot || p.slot === slot) && (!brand || p.brand === brand) && (!size || p.sizes.includes(size));
    });
    if (sort === 'low') hits.sort((a, b) => a.price - b.price);
    if (sort === 'high') hits.sort((a, b) => b.price - a.price);
    return hits;
  },
};
