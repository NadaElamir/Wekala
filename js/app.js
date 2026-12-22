// Starts the site. Reads the address (like #/p/g56) and shows the right page.

let firstPage = true;

function showPage() {
  const [path, query] = location.hash.replace(/^#\/?/, '').split('?');
  const [name, id] = path.split('/');
  const page = Object.hasOwn(pages, name || 'home') ? pages[name || 'home'] : pages.missing;

  drawNumber++;                 // stop any 3D drawing from the page we are leaving
  page(id, new URLSearchParams(query));

  if (name !== 'shop') $('#q').value = '';
  $$('#nav a').forEach(link => {
    if (link.getAttribute('href') === '#/' + name) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  document.title = name ? `${$('h1', main).textContent} | Wekala` : 'Wekala';

  if (!firstPage) {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
  firstPage = false;
}

// Buttons that appear on many pages. One listener looks at every click.
document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const { wish, try: tryId, wear: wearId, removeLook } = button.dataset;
  if (wish) toggleSaved(wish);
  if (tryId) tryOn(tryId);
  if (wearId) wearLook(findLook(wearId));
  if (removeLook) {
    state.looks = state.looks.filter(item => item.id !== removeLook);
    saveState();
    showPage();
  }
});

function toggleSaved(id) {
  const saved = !state.wish.includes(id);
  if (saved) state.wish.push(id);
  else state.wish = state.wish.filter(other => other !== id);
  saveState();
  toast(saved ? 'Saved' : 'Removed from saved');

  $$(`[data-wish="${id}"]`).forEach(button => {
    button.setAttribute('aria-pressed', saved);
    if (button.classList.contains('txt')) button.textContent = saved ? 'Saved' : 'Save for later';
  });
}

function wearLook(item) {
  state.look = structuredClone(item.look);
  state.hung = null;
  state.open = item.open ?? true;
  state.bg = item.bg;
  saveState();
  location.hash = '#/fitting';
}

$('#find').onsubmit = event => {
  event.preventDefault();
  const query = $('#q').value.trim();
  location.hash = query ? '#/shop?q=' + encodeURIComponent(query) : '#/shop';
};

$('.skip').onclick = event => {
  event.preventDefault();
  main.focus();
};

// Redraw the 3D pictures when the window changes size
let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    drawStage();
    drawLookCards();
    drawHero();
  }, 150);
});

window.addEventListener('hashchange', showPage);
saveState();
showPage();
