// Home page

const HOME_TYPES = [
  { type: 'Jackets', photo: 'g44', style: 'background:#1f3fd1;color:#fff' },
  { type: 'Jeans', photo: 's35', style: 'background:#ffd21f' },
  { type: 'Knitwear', photo: 'g28', style: 'background:#ffc8ff' },
  { type: 'Hoodies', photo: 's10', style: 'background:#ff4f9a' },
  { type: 'Pants', photo: 'g41', style: 'background:#a2dcc9' },
  { type: 'T-shirts', photo: 'g56', style: 'background:#ff9433' },
];
const HOME_PRODUCTS = ['g56', 's27', 'g9', 's35', 'g8', 's3', 's17', 's33'];
const HOME_SEARCHES = ['parachute pants', 'pink', 'بنطلون واسع', 'jacket under 2000'];

pages.home = function () {
  main.innerHTML = `
    <section class="hero">
      <div class="say">
        <h1>Try on every brand at once</h1>
        <p class="lead">Search Egyptian labels together, try their pieces on a 3D model from every side, and check out from one bag.</p>
        <div class="acts">
          <a class="btn" href="#/fitting">Open the fitting room</a>
          <a class="btn line" href="#/shop">Shop all brands</a>
        </div>
        <p class="hot">${HOME_SEARCHES.map(text => `<a href="#/shop?q=${encodeURIComponent(text)}">${text}</a>`).join('')}</p>
      </div>
      <div class="window"><canvas id="heroCanvas" role="img" aria-label="The 3D model three times, wearing pieces from Gelati and SN2 Studios"></canvas></div>
    </section>

    <nav class="types" aria-label="Shop by type">
      ${HOME_TYPES.map(item => `<a href="#/shop?type=${item.type}" style="${item.style}"><img src="img/fit/${item.photo}.webp" alt="">${item.type}</a>`).join('')}
    </nav>

    <section class="wrap">
      <div class="sec"><h2>On the racks</h2><a href="#/shop">See all ${PRODUCTS.length} pieces</a></div>
      <div class="grid">${HOME_PRODUCTS.map(id => productCard(productById[id])).join('')}</div>
    </section>

    <section class="wrap band">
      <div class="sec"><h2>Mixed across brands</h2><a href="#/looks">See every look</a></div>
      <div class="looks">${READY_LOOKS.slice(0, 4).map(lookCard).join('')}</div>
    </section>

    <section class="rank">
      <div><h2>Win the styling challenges</h2><p>Five briefs, three stars each. You have ${countStars()} of 15.</p></div>
      <a class="btn" href="#/challenges">Play a challenge</a>
    </section>

    <section class="brow">${brandTiles()}</section>`;

  drawLookCards();
  drawHero();
};

// Three outfits side by side in one picture
async function drawHero() {
  const canvas = $('#heroCanvas');
  if (!canvas || !Tryon.supported()) return;
  const box = canvas.getBoundingClientRect();
  const sharpness = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = box.width * sharpness;
  canvas.height = box.height * sharpness;

  // Draw each model on a spare canvas first, then copy it onto the page
  const spare = document.createElement('canvas');
  spare.width = canvas.width;
  spare.height = canvas.height;

  const models = [
    { look: 's17 s3 s33', shift: -.28, yaw: -.43 },
    { look: 'g8 s33', shift: .28, yaw: .19 },
    { look: 'g9 s27 s35', shift: 0, yaw: -.12 },   // last one stands in front
  ];
  try {
    for (const model of models) {
      await Tryon.draw(spare, makeLook(model.look), { yaw: model.yaw, shift: model.shift, open: true, k: 1.04 });
      canvas.getContext('2d').drawImage(spare, 0, 0);
    }
  } catch (error) {
    console.warn(error);
  }
}
