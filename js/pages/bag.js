// Bag, checkout and order page. placeOrder() sends the order to the server.

const GOVERNORATES = ['Cairo', 'Giza', 'Alexandria', 'Qalyubia', 'Dakahlia', 'Sharqia', 'Gharbia', 'Other'];
let lastOrder = null;

// Bag lines sorted by brand: [{ name: 'Gelati', lines: [...] }, ...]
function groupByBrand(bag) {
  return Object.entries(BRANDS)
    .map(([id, brand]) => ({ name: brand.name, lines: bag.filter(line => productById[line.id].brand === id) }))
    .filter(group => group.lines.length);
}

function orderSummary(button) {
  const total = formatPrice(bagTotal(state.bag));
  return `
    <div class="sum">
      <h2>One order</h2>
      <dl>
        <dt>Pieces</dt><dd>${total}</dd>
        <dt>Delivery in this demo</dt><dd>Free</dd>
        <dt><b>Total</b></dt><dd><b>${total}</b></dd>
      </dl>
      ${button}
      <p>This is a demo. No order is sent to a brand and no money is taken.</p>
    </div>`;
}

/* ---------- bag ---------- */
function bagLine(line) {
  const product = productById[line.id];
  const index = state.bag.indexOf(line);
  return `
    <div class="bagline">
      <img src="${escapeHtml(photo(product))}" alt="">
      <div>
        <a href="#/p/${product.id}"><b>${escapeHtml(product.name)}</b></a>
        <p>Size ${line.size}</p>
        <p class="row">
          <button class="icon" data-less="${index}" aria-label="One less">−</button>
          <span>${line.n}</span>
          <button class="icon" data-more="${index}" aria-label="One more">+</button>
          <button class="icon" data-remove="${index}">Remove</button>
        </p>
      </div>
      <b>${formatPrice(product.price * line.n)}</b>
    </div>`;
}

pages.bag = function () {
  if (!state.bag.length) {
    main.innerHTML = '<section class="wrap"><h1>Your bag</h1><div class="empty"><p>Nothing in here yet.</p><a class="btn" href="#/shop">Shop all brands</a></div></section>';
    return;
  }
  main.innerHTML = `
    <section class="wrap">
      <h1>Your bag</h1>
      <div class="two">
        <div>${groupByBrand(state.bag).map(group => `<h3 class="gap">${group.name}</h3>${group.lines.map(bagLine).join('')}`).join('')}</div>
        ${orderSummary('<a class="btn" href="#/checkout">Check out</a>')}
      </div>
    </section>`;

  $$('[data-more]').forEach(button => { button.onclick = () => changeAmount(button.dataset.more, 1); });
  $$('[data-less]').forEach(button => { button.onclick = () => changeAmount(button.dataset.less, -1); });
  $$('[data-remove]').forEach(button => { button.onclick = () => changeAmount(button.dataset.remove, -Infinity); });
};

function changeAmount(index, change) {
  const line = state.bag[index];
  line.n += change;
  if (line.n < 1) state.bag.splice(index, 1);
  saveState();
  pages.bag();
}

/* ---------- checkout ---------- */
pages.checkout = function () {
  if (!state.bag.length) return pages.bag();
  main.innerHTML = `
    <section class="wrap">
      <h1>Check out</h1>
      <div class="two">
        <form class="form" id="checkoutForm" novalidate>
          <label class="field">Full name<input name="name" autocomplete="name"></label>
          <label class="field">Mobile number<input name="phone" type="tel" autocomplete="tel"></label>
          <label class="field">Governorate<select name="gov">${GOVERNORATES.map(name => `<option>${name}</option>`).join('')}</select></label>
          <label class="field">Street, building and flat<input name="address" autocomplete="street-address"></label>
          <fieldset>
            <legend><b>Payment</b></legend>
            <label class="check"><input type="radio" name="pay" value="Cash on delivery" checked>Cash on delivery</label>
            <label class="check"><input type="radio" name="pay" value="InstaPay on delivery">InstaPay on delivery</label>
          </fieldset>
          <p class="err" id="formError" role="alert"></p>
          <button class="btn">Place demo order</button>
          <p class="note">This demo saves these details in its own database.</p>
        </form>
        ${orderSummary('<a href="#/bag">Edit bag</a>')}
      </div>
    </section>`;
  $('#checkoutForm').onsubmit = placeOrder;
};

// Returns the first problem in the form, or nothing if it is fine
function findMistake(form) {
  const phone = form.phone.replace(/[\s-]/g, '');
  if (!form.name.trim()) return { field: 'name', message: 'Enter your full name.' };
  if (!/^(\+?20|0)?1[0125]\d{8}$/.test(phone)) return { field: 'phone', message: 'Enter an Egyptian mobile number, like 010 1234 5678.' };
  if (!form.address.trim()) return { field: 'address', message: 'Enter the street, building and flat.' };
}

async function placeOrder(event) {
  event.preventDefault();
  const formElement = event.target;
  const form = Object.fromEntries(new FormData(formElement));
  const mistake = findMistake(form);
  if (mistake) {
    $('#formError').textContent = mistake.message;
    formElement.elements[mistake.field].focus();
    return;
  }

  const button = $('button', formElement);
  button.disabled = true;
  let order;
  try {
    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, bag: state.bag }),
    });
    if (!response.ok) throw new Error(await response.text());
    order = await response.json();
  } catch (error) {
    $('#formError').textContent = error instanceof TypeError ? 'The server is not answering. Try again.' : error.message;
    button.disabled = false;
    return;
  }

  lastOrder = {
    id: order.id,
    number: 'WK-' + order.id,
    bag: state.bag,
    total: order.total,
    pay: form.pay,
    gov: form.gov,
    address: form.address,
  };
  state.bag = [];
  saveState();
  location.hash = '#/order';
}

pages.order = function () {
  if (!lastOrder) return pages.bag();
  main.innerHTML = `
    <section class="wrap done">
      <h1>Demo order placed</h1>
      <p class="lead">${lastOrder.number}, ${formatPrice(lastOrder.total)}, ${lastOrder.pay}, to ${lastOrder.gov}. In the real shop, Wekala would now pass each brand its own part.</p>
    </section>
    <section class="wrap">
      <form class="form" id="addressForm" novalidate>
        <h2>Change delivery</h2>
        <label class="field">Governorate<select name="gov">${GOVERNORATES.map(name => `<option${name === lastOrder.gov ? ' selected' : ''}>${name}</option>`).join('')}</select></label>
        <label class="field">Street, building and flat<input name="address" value="${escapeHtml(lastOrder.address)}"></label>
        <p class="err" id="orderError" role="alert"></p>
        <button class="btn">Save new address</button>
        <button class="btn line" type="button" id="cancelOrder">Cancel order</button>
      </form>
    </section>
    <section class="wrap">
      ${groupByBrand(lastOrder.bag).map(group => `<h2 class="gap">${group.name} packs</h2>${group.lines.map(orderLine).join('')}`).join('')}
      <p class="gap"><a class="btn" href="#/shop">Keep shopping</a></p>
    </section>`;
  $('#addressForm').onsubmit = updateOrder;
  $('#cancelOrder').onclick = cancelOrder;
};

// Sends a change to the server. Returns true if it worked, or shows why not.
async function changeOrder(method, body) {
  $('#orderError').textContent = '';
  try {
    const response = await fetch('/api/orders/' + lastOrder.id, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
    if (!response.ok) throw new Error(await response.text());
    return true;
  } catch (error) {
    $('#orderError').textContent = error instanceof TypeError ? 'The server is not answering. Try again.' : error.message;
    return false;
  }
}

async function updateOrder(event) {
  event.preventDefault();
  const form = Object.fromEntries(new FormData(event.target));
  if (!form.address.trim()) {
    $('#orderError').textContent = 'Enter the street, building and flat.';
    return;
  }
  if (!await changeOrder('PUT', form)) return;
  Object.assign(lastOrder, form);
  pages.order();
  toast('Address updated');
}

async function cancelOrder() {
  if (!confirm('Cancel this order?')) return;
  if (!await changeOrder('DELETE')) return;
  lastOrder = null;
  location.hash = '#/shop';
  toast('Order cancelled');
}

function orderLine(line) {
  const product = productById[line.id];
  return `
    <div class="bagline">
      <img src="${escapeHtml(photo(product))}" alt="">
      <div><b>${escapeHtml(product.name)}</b><p>Size ${line.size}, ${line.n} ${line.n === 1 ? 'piece' : 'pieces'}</p></div>
      <b>${formatPrice(product.price * line.n)}</b>
    </div>`;
}
