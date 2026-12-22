// What the shopper has done so far: outfit, bag, saved pieces, stars.
// It lives in the browser (localStorage). BACK END: replace loadState() and saveState() with API calls.

const STORAGE_KEY = 'wekala-v2';

const emptyState = {
  look: {},       // what the model wears: { top: { id, size }, layer: {...}, bottom: {...} }
  hung: null,     // the jacket we took off so a new top can be seen
  open: true,     // is the jacket open?
  keep: [],       // slots that "Spin a look" must not change
  bg: '#ffd21f',  // fitting room backdrop
  bag: [],        // [{ id, size, n }]
  wish: [],       // ids of saved products
  looks: [],      // saved looks
  stars: {},      // stars won in each challenge
};

function loadState() {
  try {
    return { ...emptyState, ...JSON.parse(localStorage.getItem(STORAGE_KEY)) };
  } catch {
    return { ...emptyState };
  }
}

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* private mode: keep going */ }
  const pieces = state.bag.reduce((total, line) => total + line.n, 0);
  $('#bagN').textContent = pieces || '';
  $('#savedN').textContent = state.wish.length + state.looks.length || '';
}

// Old saved data may mention products that no longer exist, so we drop those
function cleanLook(look) {
  for (const slot in look) {
    const product = productById[look[slot]?.id];
    if (product?.fit?.slot !== slot) delete look[slot];
  }
  return look;
}

const state = loadState();
cleanLook(state.look);
state.looks = state.looks.filter(saved => Object.keys(cleanLook(saved.look)).length);
state.bag = state.bag.filter(line => productById[line.id]);
state.wish = state.wish.filter(id => productById[id]);
state.keep = state.keep.filter(slot => ['top', 'layer', 'bottom'].includes(slot));
if (state.hung && !productById[state.hung.id]?.fit) state.hung = null;

/* ---------- sizes ---------- */
function hasSize(product, size) {
  return product.sizes.some(([name, available]) => name === size && available);
}

function inStock(product) {
  return product.sizes.some(([name, available]) => available);
}

// M (or 34 in jeans) if we can, else something from the middle
function bestSize(product) {
  const available = product.sizes.filter(size => size[1]);
  const choices = available.length ? available : product.sizes;
  const medium = choices.find(([name]) => name === 'M' || name === '34');
  return (medium || choices[Math.floor(choices.length / 2)])[0];
}

/* ---------- outfit ---------- */
// Put a piece on the model. The piece just picked must always be visible,
// so a new top takes the jacket off and hangs it next to the model.
function wear(id, size) {
  const product = productById[id];
  if (!product?.fit) return;
  const slot = product.fit.slot;

  if (slot === 'top' && state.look.layer) {
    state.hung = state.look.layer;
    delete state.look.layer;
  }
  if (slot === 'layer') state.hung = null;
  state.look[slot] = { id, size: size || bestSize(product) };
}

// makeLook('g56 s35') becomes { top: {...}, bottom: {...} }
function makeLook(ids) {
  const look = {};
  ids.split(' ').forEach(id => {
    const product = productById[id];
    look[product.fit.slot] = { id, size: bestSize(product) };
  });
  return look;
}

// The products in a look, each with its chosen size
function lookProducts(look) {
  return Object.values(look).map(piece => ({ ...productById[piece.id], size: piece.size }));
}

function totalPrice(products) {
  return products.reduce((total, product) => total + product.price, 0);
}

/* ---------- bag ---------- */
function addToBag(id, size) {
  if (!hasSize(productById[id], size)) return false;
  const line = state.bag.find(item => item.id === id && item.size === size);
  if (line) line.n++;
  else state.bag.push({ id, size, n: 1 });
  return true;
}

function bagTotal(bag) {
  return bag.reduce((total, line) => total + productById[line.id].price * line.n, 0);
}
