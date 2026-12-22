// Shop page: every product, with search and filters. The filters live in the address, like #/shop?type=Jeans

const SHOP_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '32', '34', '36', '38', '40', '42', '44'];
const SHOP_PRICES = [['600', 'Under 600 EGP'], ['1000', 'Under 1,000 EGP'], ['1500', 'Under 1,500 EGP'], ['2500', 'Under 2,500 EGP']];

// One dropdown. options is a list of [value, text]
function filterSelect(name, label, options, anyText, chosen) {
  return `
    <label>${label}
      <select name="${name}">
        <option value="">${anyText}</option>
        ${options.map(([value, text]) => `<option value="${value}" ${value === chosen ? 'selected' : ''}>${text}</option>`).join('')}
      </select>
    </label>`;
}

// Every different value the products have, for example every colour
function allValues(field) {
  const values = [...new Set(PRODUCTS.map(product => product[field]))].sort();
  return values.map(value => [value, value[0].toUpperCase() + value.slice(1)]);
}

pages.shop = function (id, address) {
  const query = address.get('q') || '';
  const filters = Object.fromEntries(address);
  filters.max = Number(filters.max) || 0;

  const { items, maxPrice, closest } = searchProducts(query, filters);
  const brandCount = new Set(items.map(product => product.brand)).size;
  $('#q').value = query;

  main.innerHTML = `
    <section class="wrap">
      <h1>${escapeHtml(query || filters.type || 'Every rack')}</h1>
      <p class="lead" role="status">
        ${items.length} ${items.length === 1 ? 'piece' : 'pieces'} from ${brandCount} ${brandCount === 1 ? 'brand' : 'brands'}${maxPrice ? `, under ${formatPrice(maxPrice)}` : ''}${closest ? '. No exact match, so these are the closest.' : ''}
      </p>
      <div class="shop">
        <form class="filters" id="filters" aria-label="Filters">
          ${filterSelect('type', 'Type', allValues('type'), 'All types', filters.type)}
          ${filterSelect('brand', 'Brand', Object.entries(BRANDS).map(([key, brand]) => [key, brand.name]), 'All brands', filters.brand)}
          ${filterSelect('color', 'Colour', allValues('color'), 'All colours', filters.color)}
          ${filterSelect('size', 'Size in stock', SHOP_SIZES.map(size => [size, size]), 'Any size', filters.size)}
          ${filterSelect('max', 'Price', SHOP_PRICES, 'Any price', address.get('max'))}
          ${filterSelect('sort', 'Sort', [['low', 'Lowest price'], ['high', 'Highest price']], 'Mixed brands', filters.sort)}
          <label class="check"><input type="checkbox" name="stock" value="1" ${filters.stock ? 'checked' : ''}>In stock only</label>
          <label class="check"><input type="checkbox" name="fit" value="1" ${filters.fit ? 'checked' : ''}>3D try-on</label>
          ${address.toString() ? '<a href="#/shop">Clear everything</a>' : ''}
        </form>
        ${items.length
          ? `<div class="grid">${items.map(productCard).join('')}</div>`
          : `<div class="empty"><h2>Nothing on the racks for that</h2><p>Try fewer words, or take off a filter.</p><a class="btn" href="#/shop">Show every piece</a></div>`}
      </div>
    </section>`;

  // Any change writes the filters into the address, and the page draws itself again
  $('#filters').onchange = () => {
    const next = new URLSearchParams();
    if (query) next.set('q', query);
    for (const [name, value] of new FormData($('#filters'))) {
      if (value) next.set(name, value);
    }
    location.hash = '#/shop?' + next;
  };
};

/* ---------- brands ---------- */
pages.brands = function () {
  main.innerHTML = `
    <section class="wrap">
      <h1>Brands under this roof</h1>
      <p class="lead">Three stores in this demo. Each one keeps its own name on every piece.</p>
    </section>
    <section class="brow">${brandTiles()}</section>`;
};

pages.brand = function (id) {
  const brand = BRANDS[id];
  if (!brand) return pages.missing();
  const products = PRODUCTS.filter(product => product.brand === id);

  main.innerHTML = `
    <section class="wrap" style="background:${brand.bg};color:${brand.fg}">
      <h1>${brand.name}</h1>
      <p class="lead">${brand.line}</p>
      <p class="lead"><a href="${brand.url}" target="_blank" rel="noopener">Visit the brand’s own site</a></p>
    </section>
    <section class="wrap">
      <div class="sec"><h2>${products.length} pieces here</h2><a href="#/shop?brand=${id}">Filter these</a></div>
      <div class="grid">${products.map(productCard).join('')}</div>
    </section>`;
};
