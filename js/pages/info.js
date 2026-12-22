// Pages that are only text

function textPage(title, html) {
  main.innerHTML = `<section class="wrap prose"><h1>${title}</h1>${html}</section>`;
}

pages.about = function () {
  textPage('One roof, every brand', `
    <p>A wekala was a trading house: many merchants, one courtyard. This is that idea for Egyptian clothes. You search once, every brand answers, and you see the pieces together on a body before you buy.</p>
    <h2>What is real here</h2>
    <p>The product photos, names, prices and sizes come from the brands’ public listings on 22 December 2026. The eight pieces in the fitting room are made in 3D from those photos and the brands’ size charts. The shop, bag and checkout are a demo.</p>
    <h2>How the fitting room works</h2>
    <p>Each piece is cut as a flat pattern in centimetres, sewn together on the computer and dropped onto a 170 cm 3D model, so it hangs and folds like cloth. Then the brand’s own front and back photos are printed on it. Every mix of top, jacket and jeans is worked out before you open the site, so nothing cuts through.</p>
    <p>You see size M (34 in jeans). Two brands’ listings gave numbers; for the pink tee and the two sweatshirts we estimated them from the photos. The back of the pink tee is made from its front photo.</p>`);
};

pages['for-brands'] = function () {
  textPage('Hang your rack here', `
    <p>You keep your name on every piece. Shoppers find you when they search for what you make, and can try your clothes with what they are already wearing.</p>
    <h2>What we need for each piece</h2>
    <ul>
      <li>Photos of the front and back, laid flat or on a ghost mannequin, on a plain background</li>
      <li>Name, price, colours and sizes in stock</li>
      <li>Garment measurements in cm for each size: chest, length and sleeve for tops; waist, inseam, outseam and hem for bottoms</li>
      <li>Written permission to show your photos and logo</li>
    </ul>`);
};

pages.help = function () {
  textPage('Delivery and returns', `
    <p>This is a demo, so nothing is delivered. This is how the real shop is planned to work.</p>
    <h2>Delivery</h2>
    <p>You pay once. Each brand packs its own pieces, and your order page shows every parcel.</p>
    <h2>Returns</h2>
    <p>You would start a return from Wekala, whichever brand made the piece. Terms will be agreed with each brand before launch.</p>
    <h2>Sizes</h2>
    <p>The fitting room shows size M on a 170 cm model. Check the brand’s size guide before choosing.</p>`);
};

pages.missing = function () {
  textPage('That page is not here', `
    <p>The link may be old.</p>
    <p><a class="btn" href="#/shop">Shop all brands</a></p>`);
};
