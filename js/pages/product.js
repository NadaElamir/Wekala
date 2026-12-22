// One product: photos, sizes, add to bag, try on

pages.p = function (id) {
  const product = productById[id];
  if (!product) return pages.missing();
  const brand = BRANDS[product.brand];
  const name = escapeHtml(product.name);
  const morePhotos = product.imgs.slice(product.fit ? 0 : 1);

  main.innerHTML = `
    <section class="wrap prod">
      <div class="gal">
        <div class="main" style="background:${product.fit ? TILE_COLORS[product.color] : '#f3f1f8'}">
          ${product.fit
            ? '<canvas id="productCanvas" role="img" aria-label="On the 3D model. Drag to turn."></canvas>'
            : `<img src="${escapeHtml(product.imgs[0])}" alt="${name}">`}
        </div>
        ${morePhotos.map((src, i) => `<img loading="lazy" src="${escapeHtml(src)}" alt="${name}, brand photo ${i + 1}" onerror="this.remove()">`).join('')}
      </div>
      <div class="buy">
        <a href="#/brand/${product.brand}">${brand.name}</a>
        <h1>${name}</h1>
        <p class="price">${formatPrice(product.price)}</p>
        <div id="options"></div>
        <p class="note">${sizeNote(product)}</p>
        <p class="note">Price and stock read from <a href="${escapeHtml(product.url)}" target="_blank" rel="noopener">the ${brand.name} listing</a> on 22 December 2026.</p>
      </div>
    </section>
    <section class="wrap">
      <div class="sec"><h2>Mix it with another brand</h2></div>
      <div class="grid">${goesWith(product).map(productCard).join('')}</div>
    </section>`;

  showOptions(product, bestSize(product));
  if (product.fit) showOnModel(product);
};

function sizeNote(product) {
  if (!product.fit) return 'This piece is not in 3D yet. Eight pieces are, in the <a href="#/fitting">fitting room</a>.';
  const source = product.fit.est
    ? 'The brand gives no numbers for this piece, so we estimated them from the photo.'
    : 'From the brand’s size chart.';
  return `${product.fit.cm}. ${source} Shown on a 170 cm model.`;
}

// Four pieces of another type from another brand. Pieces with 3D come first.
function goesWith(product) {
  return PRODUCTS
    .filter(other => other.brand !== product.brand && other.type !== product.type && other.cut && inStock(other))
    .filter(other => !product.fit || other.fit?.slot !== product.fit.slot)
    .sort((a, b) => Boolean(b.fit) - Boolean(a.fit))
    .slice(0, 4);
}

// Size buttons and the add to bag row. Drawn again when another size is picked.
function showOptions(product, size) {
  const canBuy = hasSize(product, size);
  const saved = state.wish.includes(product.id);
  let buttonText = 'Add to bag';
  if (!canBuy) buttonText = inStock(product) ? 'This size is sold out' : 'Sold out';

  $('#options').innerHTML = `
    <p><b>Size</b></p>
    <div class="sizes">
      ${product.sizes.map(([name, available]) => `<button class="${available ? '' : 'out'}" data-size="${name}" aria-pressed="${name === size}" aria-label="${name}${available ? '' : ', sold out'}">${name}</button>`).join('')}
    </div>
    <div class="row">
      <button class="btn" id="add" ${canBuy ? '' : 'disabled'}>${buttonText}</button>
      ${product.fit ? '<button class="btn line" id="tryIt">Try it on</button>' : ''}
      <button class="txt" data-wish="${product.id}" aria-pressed="${saved}">${saved ? 'Saved' : 'Save for later'}</button>
    </div>`;

  $$('[data-size]').forEach(button => {
    button.onclick = () => {
      showOptions(product, button.dataset.size);
      $(`[data-size="${button.dataset.size}"]`).focus();
    };
  });
  $('#add').onclick = () => {
    addToBag(product.id, size);
    saveState();
    toast('Added to bag');
  };
  if (product.fit) $('#tryIt').onclick = () => tryOn(product.id, size);
}

function showOnModel(product) {
  const canvas = $('#productCanvas');
  const isJeans = product.fit.slot === 'bottom';
  const look = makeLook((isJeans ? 'g56 ' : 's35 ') + product.id);
  const view = { zoom: isJeans ? 'legs' : 'top', yaw: -.25, open: false };

  drawLook(canvas, look, view);
  makeTurnable(canvas, () => view.yaw, angle => {
    view.yaw = angle;
    Tryon.spin(canvas, view);
  });
}
