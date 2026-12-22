// Ready-made looks, and the Saved page

const READY_LOOKS = [
  { id: 'corniche', name: 'Corniche at 6 pm', bg: '#ffd21f', look: makeLook('g56 s35') },
  { id: 'orchard', name: 'Orchard shift', bg: '#ff4f9a', look: makeLook('g8 s33') },
  { id: 'leather', name: 'Leather, but light', bg: '#a2dcc9', look: makeLook('g9 s27 s35') },
  { id: 'pinky', name: 'Pink under brown', bg: '#ffc8ff', look: makeLook('s17 s3 s33') },
  { id: 'lecture', name: 'Late to the lecture', bg: '#ff9433', look: makeLook('g9 s33') },
  { id: 'weirdo', name: 'Mostly Weirdo', bg: '#a2dcc9', look: makeLook('g56 s27 s33') },
  { id: 'candy', name: 'Candy and denim', bg: '#ffd21f', look: makeLook('s17 s35') },
  { id: 'workshop', name: 'Workshop boss', bg: '#ff9433', look: makeLook('g56 s3 s35') },
];

function findLook(id) {
  return [...READY_LOOKS, ...state.looks].find(item => item.id === id);
}

function lookCard(item) {
  const products = lookProducts(item.look);
  const brands = [...new Set(products.map(product => BRANDS[product.brand].name))].join(' and ');
  const label = escapeHtml(`${item.name}: ${products.map(product => product.name).join(', ')}`);

  return `
    <article class="look">
      <div class="cv" style="background:${item.bg}"><canvas data-look="${item.id}" role="img" aria-label="${label}"></canvas></div>
      <h3>${escapeHtml(item.name)}</h3>
      <p>${products.length} ${products.length === 1 ? 'piece' : 'pieces'} from ${brands}, ${formatPrice(totalPrice(products))}</p>
      <div class="row">
        <button class="btn" data-wear="${item.id}">Wear this look</button>
        ${item.mine ? `<button class="txt" data-remove-look="${item.id}">Remove</button>` : ''}
      </div>
    </article>`;
}

// 3D takes work, so each look is drawn only when it scrolls into view, one after another
let drawing = Promise.resolve();
const lookWatcher = new IntersectionObserver(entries => {
  entries.filter(entry => entry.isIntersecting).forEach(entry => {
    const canvas = entry.target;
    const item = findLook(canvas.dataset.look);
    lookWatcher.unobserve(canvas);
    if (item) drawing = drawing.then(() => drawLook(canvas, item.look, { yaw: -.25, open: item.open ?? true }));
  });
}, { rootMargin: '300px' });

function drawLookCards() {
  $$('canvas[data-look]').forEach(canvas => lookWatcher.observe(canvas));
}

pages.looks = function () {
  main.innerHTML = `
    <section class="wrap">
      <h1>Looks mixed across brands</h1>
      <p class="lead">Put one on, then swap anything you like.</p>
      <div class="looks">${[...READY_LOOKS, ...state.looks].map(lookCard).join('')}</div>
    </section>`;
  drawLookCards();
};

pages.saved = function () {
  const nothing = !state.looks.length && !state.wish.length;
  main.innerHTML = `
    <section class="wrap">
      <h1>Saved</h1>
      ${state.looks.length ? `<h2 class="gap">Your looks</h2><div class="looks">${state.looks.map(lookCard).join('')}</div>` : ''}
      ${state.wish.length ? `<h2 class="gap">Your pieces</h2><div class="grid">${state.wish.map(id => productCard(productById[id])).join('')}</div>` : ''}
      ${nothing ? '<div class="empty"><p>Tap the heart on a piece, or save a look in the fitting room, and it waits for you here.</p><a class="btn" href="#/shop">Shop all brands</a></div>' : ''}
    </section>`;
  drawLookCards();
};
