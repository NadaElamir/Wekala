// Search across every brand. Understands English, Arabic and Franco.
// Example: searchProducts('بنطلون واسع') or searchProducts('jacket under 2000')

// Extra words that should find each type of clothing
const TYPE_WORDS = {
  'T-shirts': 'tshirt tee t-shirt tees top',
  'Tops': 'top tank sleeveless',
  'Shirts': 'shirt button top',
  'Sweatshirts': 'sweatshirt crewneck sweater top',
  'Knitwear': 'knit knitwear sweater pullover jumper top',
  'Jackets': 'jacket coat outerwear',
  'Hoodies': 'hoodie zipup zip-up sweatshirt hood',
  'Jeans': 'jeans denim pants trousers',
  'Pants': 'pants trousers',
  'Sweatpants': 'sweatpants joggers pants trousers',
  'Shorts': 'shorts',
  'Hats': 'hat cap beanie accessory',
  'Scarves': 'scarf accessory',
  'Bags': 'bag handbag accessory',
};

// Extra words for single products
const PRODUCT_WORDS = {
  s33: 'wide baggy', s35: 'wide baggy', s36: 'wide baggy', g39: 'baggy wide', g42: 'baggy wide',
  g40: 'wide stripe striped', g41: 'wide stripe striped', s113: 'baggy wide', s114: 'baggy wide',
  g54: 'wide baggy', b30: 'boxy oversized', b31: 'boxy oversized', g28: 'striped', g29: 'striped',
  s28: 'striped', g14: 'striped', g48: 'leather', g53: 'vest sleeveless',
};

// Arabic, Franco and spelling variants, and the English word we search for instead
const TRANSLATIONS = [
  ['بنطلونات|بنطلون|بناطيل|bantalon|bantalonat|trouser', 'pants'],
  ['جينز|jeenz|jean', 'jeans'],
  ['واسعة|واسع|wase3|wasea|loose|oversize', 'wide'],
  ['باراشوت|parashot', 'parachute'],
  ['تيشيرتات|تيشيرت|تي شيرت|teshirt|tishirt|t shirt|tshirts|t-shirts', 'tshirt'],
  ['قميص|قمصان|amis|2amis|shirts', 'shirt'],
  ['جاكيت|جاكت|jaket|jackets', 'jacket'],
  ['هودي|hoody|hoodies|zip up', 'hoodie'],
  ['سويتر|بلوفر|bolofar|sweaters', 'sweater'],
  ['شنطة|شنط|shanta|bags', 'bag'],
  ['شورت|short', 'shorts'],
  ['كوفية|سكارف|kofeya|scarves', 'scarf'],
  ['طاقية|ta2eya|hats', 'hat'],
  ['جلد|geld', 'leather'],
  ['اسود|أسود|سوداء|eswed|aswad', 'black'],
  ['ابيض|أبيض|abyad', 'white'],
  ['احمر|أحمر|نبيتي|nebeety|burgandy|red', 'burgundy'],
  ['اخضر|أخضر|akhdar', 'green'],
  ['ازرق|أزرق|azra2', 'blue'],
  ['بمبي|بينك|bamby', 'pink'],
  ['بني|bonny', 'brown'],
  ['رمادي|رصاصي|gray|rosasy', 'grey'],
  ['بيج|beig', 'beige'],
];

// Words that do not help the search
const IGNORED_WORDS = 'in a an the for with and or of to me some egp le pounds جنيه من في انا عايز عاوز 3ayez 3awez i want need show'.split(' ');

// One line of searchable text for each product
const searchText = {};
PRODUCTS.forEach(product => {
  const words = [product.name, product.type, TYPE_WORDS[product.type], product.color, BRANDS[product.brand].name, product.brand, PRODUCT_WORDS[product.id] || ''];
  searchText[product.id] = ' ' + words.join(' ').toLowerCase().replace(/[“”"']/g, '') + ' ';
});

// 'black jacket under 2000' becomes { words: ['black', 'jacket'], maxPrice: 2000 }
function readQuery(query) {
  let text = ' ' + query.toLowerCase().trim() + ' ';
  let maxPrice = 0;

  text = text.replace(/(?:under|below|less than|max|تحت|اقل من|أقل من|ta7t|taht)\s*(\d{2,5})/g, (match, number) => {
    maxPrice = Number(number);
    return ' ';
  });
  TRANSLATIONS.forEach(([variants, english]) => {
    text = text.replace(new RegExp(`(?<=\\s)(?:ال)?(?:${variants})(?=\\s)`, 'g'), english);
  });

  const words = text.split(/[\s,]+/).filter(word => word && !IGNORED_WORDS.includes(word));
  return { words, maxPrice };
}

function matchesWord(product, word) {
  const text = searchText[product.id];
  if (word.length < 4) return text.includes(' ' + word + ' ');   // short words must match fully
  if (text.includes(' ' + word)) return true;
  return word.endsWith('s') && text.includes(' ' + word.slice(0, -1));   // plural to singular
}

function matchesFilters(product, filters, maxPrice) {
  if (product.price > maxPrice) return false;
  if (filters.brand && product.brand !== filters.brand) return false;
  if (filters.type && product.type !== filters.type) return false;
  if (filters.color && product.color !== filters.color) return false;
  if (filters.size && !hasSize(product, filters.size)) return false;
  if (filters.stock && !inStock(product)) return false;
  if (filters.fit && !product.fit) return false;
  return true;
}

// Take turns between brands, so no brand fills the top of the page
function mixBrands(products) {
  const waiting = {};
  products.forEach(product => {
    if (!waiting[product.brand]) waiting[product.brand] = [];
    waiting[product.brand].push(product);
  });
  const mixed = [];
  while (mixed.length < products.length) {
    for (const brand in waiting) {
      const howMany = brand === 'gelati' ? 2 : 1;   // Gelati has the most products
      mixed.push(...waiting[brand].splice(0, howMany));
    }
  }
  return mixed;
}

function searchProducts(query = '', filters = {}) {
  const { words, maxPrice } = readQuery(query);
  const priceLimit = Math.min(maxPrice || Infinity, filters.max || Infinity);
  const allowed = PRODUCTS.filter(product => matchesFilters(product, filters, priceLimit));

  let items = allowed.filter(product => words.every(word => matchesWord(product, word)));
  let closest = false;

  // Nothing matches every word? Show the products that match the most words.
  if (!items.length && words.length > 1) {
    const score = product => words.filter(word => matchesWord(product, word)).length;
    const best = Math.max(0, ...allowed.map(score));
    if (best > 0) {
      items = allowed.filter(product => score(product) === best);
      closest = true;
    }
  }

  if (filters.sort === 'low') items.sort((a, b) => a.price - b.price);
  else if (filters.sort === 'high') items.sort((a, b) => b.price - a.price);
  else items = mixBrands(items);

  return { items, maxPrice, closest };
}
