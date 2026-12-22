// Small tools and the pieces of HTML that several pages share.

const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
const main = $('#main');

// Each file in js/pages adds its pages here: pages.shop = function () {...}
const pages = {};

// Makes text safe to put inside HTML
function escapeHtml(text) {
  const codes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
  return String(text).replace(/[&<>"]/g, letter => codes[letter]);
}

function formatPrice(price) {
  return Math.round(price).toLocaleString('en') + ' EGP';
}

let toastTimer;
function toast(message) {
  $('#toast').textContent = message;
  $('#toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 2600);
}

/* ---------- product card ---------- */
// Background behind a product photo, chosen to stand out from the product's colour
const TILE_COLORS = {
  white: '#ff4f9a', cream: '#1f3fd1', beige: '#19b7a5', black: '#ffd21f', grey: '#ff4f9a', burgundy: '#ffc8ff',
  green: '#ffc8ff', blue: '#ffd21f', navy: '#ff9433', brown: '#a2dcc9', camel: '#1f3fd1', pink: '#ffd21f',
};

const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 15.5 2.5 12 2.5 8.3A5 5 0 0 1 12 6a5 5 0 0 1 9.5 2.3C21.5 12 19 15.5 12 21z"/></svg>';

// Our own cut-out photo if we have one, else the brand's photo
function photo(product) {
  return product.cut ? `img/fit/${product.id}.webp` : product.imgs[0];
}

function productCard(product) {
  const name = escapeHtml(product.name);
  const saved = state.wish.includes(product.id);
  const tile = product.cut ? TILE_COLORS[product.color] : '#eceaf3';

  return `
    <article class="card">
      <div class="photo">
        <a class="pic" href="#/p/${product.id}" style="background:${tile}" tabindex="-1" aria-hidden="true">
          <img loading="lazy" class="${product.cut ? '' : 'full'}" src="${escapeHtml(photo(product))}" alt="">
          ${inStock(product) ? '' : '<span class="gone">Sold out</span>'}
        </a>
        <button class="save" data-wish="${product.id}" aria-pressed="${saved}" aria-label="Save ${name}">${HEART}</button>
        ${product.fit ? `<button class="try" data-try="${product.id}" aria-label="Try on ${name}">Try on</button>` : ''}
      </div>
      <h3><a href="#/p/${product.id}">${name}</a></h3>
      <p class="meta"><span>${BRANDS[product.brand].name}</span><b>${formatPrice(product.price)}</b></p>
    </article>`;
}

/* ---------- brand tiles ---------- */
function brandTiles() {
  return Object.entries(BRANDS).map(([id, brand]) => `
    <a href="#/brand/${id}" style="background:${brand.bg};color:${brand.fg}">
      <b>${brand.name}</b><span>${brand.line}</span>
    </a>`).join('');
}

/* ---------- 3D pictures ---------- */
// js/tryon.js draws the model. This gives the canvas its real size and shows a message if 3D fails.
async function drawLook(canvas, look, options) {
  const box = canvas.getBoundingClientRect();
  const sharpness = Math.min(2, window.devicePixelRatio || 1);
  const width = Math.floor(box.width * sharpness);
  const height = Math.floor(box.height * sharpness);
  if (!width) return;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  if (!Tryon.supported()) {
    if (!canvas.nextElementSibling?.matches('.no3d')) canvas.insertAdjacentHTML('afterend', '<p class="no3d">This browser cannot show 3D. Try a newer one.</p>');
    return;
  }
  try {
    await Tryon.draw(canvas, look, options);
  } catch (error) {
    console.warn(error);
    toast('The 3D files did not load. Refresh the page.');
  }
}

// Lets the shopper turn the model by dragging or with the arrow keys
function makeTurnable(canvas, getAngle, setAngle) {
  let start = null;
  canvas.tabIndex = 0;
  canvas.classList.add('turnable');

  canvas.onpointerdown = event => {
    start = { x: event.clientX, angle: getAngle() };
    canvas.setPointerCapture(event.pointerId);
  };
  canvas.onpointermove = event => {
    if (start) setAngle(start.angle - (event.clientX - start.x) / 150);
  };
  canvas.onpointerup = canvas.onpointercancel = () => { start = null; };

  canvas.onkeydown = event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    setAngle(getAngle() + (event.key === 'ArrowLeft' ? .2 : -.2));
  };
}
