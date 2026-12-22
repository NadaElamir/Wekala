// Fitting room: dress the 3D model with one top, one jacket and one pair of jeans

const SLOT_NAMES = { top: 'Tops', layer: 'Jackets', bottom: 'Jeans' };
const BACKDROPS = ['#ffd21f', '#ff4f9a', '#1f3fd1', '#a2dcc9', '#ff9433', '#ffffff'];
const FRONT = -.25;             // the model's resting angle, turned a little to one side

let rack = 'top';               // which rack is open
let angle = FRONT;
let zoom = 'full';
let drawNumber = 0;             // goes up with every new drawing, so an old slow one can be ignored

pages.fitting = function () {
  if (!Object.keys(state.look).length) state.look = makeLook('g56 s35');

  main.innerHTML = `
    <div class="room">
      <section class="stage" aria-label="Preview">
        <canvas id="stageCanvas" role="img"></canvas>
        <p class="say2">Size M on a 170 cm model. Drag to turn.</p>
        <div class="zoom" role="group" aria-label="View">
          <button data-zoom="full">Whole look</button>
          <button data-zoom="top">Top</button>
          <button data-zoom="legs">Jeans</button>
          <button id="turnRound">Turn round</button>
        </div>
        <div class="bar">
          <div class="bgs" role="group" aria-label="Backdrop">
            ${BACKDROPS.map((color, i) => `<button class="sw" style="background:${color}" data-bg="${color}" aria-label="Backdrop ${i + 1}"></button>`).join('')}
          </div>
          <button class="btn" id="spin">Spin a look</button>
        </div>
      </section>
      <section class="panel" id="panel"></section>
    </div>`;

  makeTurnable($('#stageCanvas'), () => angle, newAngle => { angle = newAngle; redraw(); });
  $('#spin').onclick = spinALook;
  $('#turnRound').onclick = () => {
    const halfTurns = Math.round((angle - FRONT) / Math.PI);
    turnTo(FRONT + (halfTurns + 1) * Math.PI);
  };
  $$('[data-zoom]').forEach(button => {
    button.onclick = () => { zoom = button.dataset.zoom; markPressed(); redraw(); };
  });
  $$('[data-bg]').forEach(button => {
    button.onclick = () => { state.bg = button.dataset.bg; saveState(); markPressed(); };
  });

  markPressed();
  outfitChanged();
};

// Shows which zoom and backdrop buttons are on
function markPressed() {
  $('.stage').style.background = state.bg;
  $$('[data-zoom]').forEach(button => button.setAttribute('aria-pressed', button.dataset.zoom === zoom));
  $$('[data-bg]').forEach(button => button.setAttribute('aria-pressed', button.dataset.bg === state.bg));
}

/* ---------- the 3D stage ---------- */
function stageView() {
  const view = { yaw: angle, zoom, open: state.open };
  const phone = window.innerWidth <= 820;
  if (zoom === 'full') {        // k moves the camera back, drop moves the model up
    view.k = phone ? 1.12 : 1.1;
    view.drop = phone ? .07 : .02;
  }
  return view;
}

// Same clothes, new angle or zoom
function redraw() {
  if ($('#stageCanvas')) Tryon.spin($('#stageCanvas'), stageView());
}

// New clothes: load them, then draw
async function drawStage() {
  if (!$('#stageCanvas')) return;
  const thisDraw = ++drawNumber;
  await drawLook($('#stageCanvas'), state.look, { ...stageView(), stale: () => thisDraw !== drawNumber });
}

// Turn smoothly to an angle
function turnTo(target) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { angle = target; return redraw(); }
  const from = angle, startTime = performance.now(), thisDraw = drawNumber;

  function step(now) {
    if (thisDraw !== drawNumber) return;                       // clothes changed: stop turning
    const progress = Math.min(1, (now - startTime) / 600);
    angle = from + (target - from) * (1 - (1 - progress) ** 3);   // starts fast, ends slowly
    redraw();
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/* ---------- changing clothes ---------- */
async function outfitChanged() {
  saveState();
  showPanel();
  await drawStage();
}

// After a pick, face the front so the new piece is what you see
async function pieceChanged() {
  await outfitChanged();
  const fullTurns = Math.round((angle - FRONT) / (2 * Math.PI));
  turnTo(FRONT + fullTurns * 2 * Math.PI);
}

function tryOn(id, size) {
  wear(id, size);
  rack = productById[id].fit.slot;
  saveState();
  location.hash = '#/fitting';
}

// Random outfit. Pieces marked "Keep" stay.
function spinALook() {
  state.hung = null;
  for (const slot in SLOT_NAMES) {
    if (state.keep.includes(slot)) continue;
    if (slot === 'layer' && Math.random() < .4) { delete state.look.layer; continue; }
    const choices = PRODUCTS.filter(product => product.fit?.slot === slot && product.id !== state.look[slot]?.id);
    const pick = choices[Math.floor(Math.random() * choices.length)];
    state.look[slot] = { id: pick.id, size: bestSize(pick) };
  }
  pieceChanged();
}

/* ---------- the panel next to the model ---------- */
function rackButton(product) {
  const worn = state.look[rack]?.id === product.id;
  return `<button data-pick="${product.id}" aria-pressed="${worn}"><img src="${photo(product)}" alt="">${escapeHtml(product.name)}<b>${formatPrice(product.price)}</b></button>`;
}

function wornRow(slot) {
  const { id, size } = state.look[slot];
  const product = productById[id];
  const name = escapeHtml(product.name);
  return `
    <li>
      <img src="${photo(product)}" alt="">
      <div><a href="#/p/${id}">${name}</a><small>${BRANDS[product.brand].name}, ${formatPrice(product.price)}</small></div>
      <select data-size-for="${slot}" aria-label="Size to buy, ${name}">
        ${product.sizes.map(([option, available]) => `<option value="${option}" ${option === size ? 'selected' : ''}>${option}${available ? '' : ' (sold out)'}</option>`).join('')}
      </select>
      <div class="acts">
        ${slot === 'layer' ? `<button class="icon" id="zip">${state.open ? 'Zip up' : 'Open'}</button>` : ''}
        <button class="icon" data-keep="${slot}" aria-pressed="${state.keep.includes(slot)}" title="Keep this piece when you spin">Keep</button>
        <button class="icon" data-take-off="${slot}" aria-label="Take off ${name}">Take off</button>
      </div>
    </li>`;
}

function showPanel() {
  if (!$('#panel')) return;
  const slots = Object.keys(SLOT_NAMES).filter(slot => state.look[slot]);
  const products = lookProducts(state.look);
  const jacket = state.hung && productById[state.hung.id];
  const focused = focusedButton();

  $('#stageCanvas').setAttribute('aria-label', '3D model wearing ' + products.map(product => product.name).join(', '));
  $('#panel').innerHTML = `
    <h1>Fitting room</h1>
    <p class="note">Eight pieces, made in 3D from the brands’ photos and size charts.</p>

    <h2>Racks</h2>
    <div class="seg" role="group" aria-label="Racks">
      ${Object.entries(SLOT_NAMES).map(([slot, name]) => `<button data-rack="${slot}" aria-pressed="${slot === rack}">${name}</button>`).join('')}
    </div>
    <div class="rack">${PRODUCTS.filter(product => product.fit?.slot === rack).map(rackButton).join('')}</div>
    ${jacket ? `<p class="hung"><img src="${photo(jacket)}" alt=""><span>We took off the jacket so you can see the new top.</span><button class="btn line" id="putBack">Put jacket back</button></p>` : ''}

    <h2>Wearing</h2>
    <ul class="worn">${slots.map(wornRow).join('') || '<li class="none">Nothing yet. Pick a piece above.</li>'}</ul>
    <div class="total">
      <b class="price">${formatPrice(totalPrice(products))}</b>
      <div class="row">
        <button class="btn" id="addLook" ${slots.length ? '' : 'disabled'}>Add look to bag</button>
        <button class="btn line" id="saveLook" ${slots.length ? '' : 'disabled'}>Save look</button>
      </div>
    </div>`;

  connectPanel();
  if (focused) $(focused, $('#panel'))?.focus({ preventScroll: true });
}

// The panel is drawn again after every click. This remembers which button had the keyboard focus.
function focusedButton() {
  const button = document.activeElement;
  if (!$('#panel').contains(button)) return '';
  if (button.id) return '#' + button.id;
  const data = [...button.attributes].find(attribute => attribute.name.startsWith('data-'));
  return data ? `[${data.name}="${data.value}"]` : '';
}

function connectPanel() {
  $$('[data-rack]').forEach(button => {
    button.onclick = () => { rack = button.dataset.rack; showPanel(); };
  });
  $$('[data-pick]').forEach(button => {
    button.onclick = () => {
      const id = button.dataset.pick;
      if (state.look[rack]?.id === id) delete state.look[rack];   // clicking a worn piece takes it off
      else wear(id);
      pieceChanged();
    };
  });
  $$('[data-take-off]').forEach(button => {
    button.onclick = () => { delete state.look[button.dataset.takeOff]; outfitChanged(); };
  });
  $$('[data-keep]').forEach(button => {
    button.onclick = () => {
      const slot = button.dataset.keep;
      if (state.keep.includes(slot)) state.keep = state.keep.filter(other => other !== slot);
      else state.keep.push(slot);
      saveState();
      showPanel();
    };
  });
  $$('[data-size-for]').forEach(select => {
    select.onchange = () => { state.look[select.dataset.sizeFor].size = select.value; saveState(); };
  });

  if ($('#zip')) $('#zip').onclick = () => { state.open = !state.open; pieceChanged(); };
  if ($('#putBack')) $('#putBack').onclick = () => {
    state.look.layer = state.hung;
    state.hung = null;
    state.open = true;          // open, so the top still shows
    pieceChanged();
  };
  $('#addLook').onclick = addLookToBag;
  $('#saveLook').onclick = saveLook;
}

function addLookToBag() {
  const products = lookProducts(state.look);
  const soldOut = products.filter(product => !addToBag(product.id, product.size));
  saveState();

  if (!soldOut.length) toast('Look added to bag');
  else if (soldOut.length === products.length) toast('Every piece is sold out in these sizes');
  else toast(`Added ${products.length - soldOut.length}. Sold out in this size: ${soldOut.map(product => product.name).join(', ')}`);
}

function saveLook() {
  state.looks.unshift({
    id: 'm' + Date.now(),
    mine: true,
    name: `My look ${state.looks.length + 1}`,
    bg: state.bg,
    open: state.open,
    look: structuredClone(state.look),
  });
  saveState();
  toast('Look saved');
}
