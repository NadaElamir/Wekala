// Styling challenges: dress the model, then have the look judged. Up to three stars each.

// Questions about the current outfit
const wornPieces = () => lookProducts(state.look);
const wearsJeans = () => Boolean(state.look.bottom);
const wearsJacket = () => Boolean(state.look.layer);
const costsUnder = price => totalPrice(wornPieces()) < price;
const brandsWorn = () => new Set(wornPieces().map(product => product.brand)).size;

// The goals must be met in order: one goal, one star
const CHALLENGES = [
  {
    id: 'uni', name: 'Lecture in an hour', brief: 'Get dressed fast and cheap.',
    goals: [
      { text: 'A top and jeans', done: () => state.look.top && wearsJeans() },
      { text: 'The whole look is under 2,500 EGP', done: () => costsUnder(2500) },
      { text: 'From two different brands', done: () => brandsWorn() > 1 },
    ],
  },
  {
    id: 'pink', name: 'Pink on purpose', brief: 'One pink piece. Make it look planned.',
    goals: [
      { text: 'Wear the pink tee', done: () => state.look.top?.id === 's17' },
      { text: 'Add jeans', done: wearsJeans },
      { text: 'Put a jacket over it, open', done: () => wearsJacket() && state.open },
    ],
  },
  {
    id: 'cold', name: 'Cold night on the Corniche', brief: 'The wind off the Nile is not playing.',
    goals: [
      { text: 'A jacket with jeans', done: () => wearsJacket() && wearsJeans() },
      { text: 'A sweatshirt under the jacket', done: () => wornPieces().some(product => product.type === 'Sweatshirts') },
      { text: 'Zip the jacket up', done: () => !state.open },
    ],
  },
  {
    id: 'mix', name: 'Two stores, one look', brief: 'What Wekala is for.',
    goals: [
      { text: 'Two brands in one look', done: () => brandsWorn() > 1 },
      { text: 'A top, a jacket and jeans', done: () => wornPieces().length === 3 },
      { text: 'Every piece in stock in your size', done: () => wornPieces().every(product => hasSize(product, product.size)) },
    ],
  },
  {
    id: 'loud', name: 'Loud clothes, quiet wallet', brief: 'No black, no white, no grey.',
    goals: [
      { text: 'Three pieces', done: () => wornPieces().length === 3 },
      { text: 'No black, white or grey', done: () => !wornPieces().some(product => ['black', 'white', 'grey'].includes(product.color)) },
      { text: 'Under 4,500 EGP', done: () => costsUnder(4500) },
    ],
  },
];

const RANKS = [
  { stars: 0, name: 'Window shopper' },
  { stars: 3, name: 'Rack digger' },
  { stars: 7, name: 'Wekala regular' },
  { stars: 11, name: 'Stylist' },
  { stars: 15, name: 'Boss of the Wekala' },
];

const STAR = '<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.8 7.4.7-5.6 5 1.7 7.3L12 18l-6.5 3.8 1.7-7.3-5.6-5L9 8.8z"/></svg>';

function countStars() {
  return CHALLENGES.reduce((total, challenge) => total + (state.stars[challenge.id] || 0), 0);
}

function challengeCard(challenge) {
  const won = state.stars[challenge.id] || 0;
  return `
    <article class="ch">
      <div>
        <h2>${challenge.name}</h2>
        <p>${challenge.brief}</p>
        <ul>${challenge.goals.map((goal, i) => `<li class="${i < won ? 'on' : ''}">${STAR}<span>${goal.text}${i < won ? '<span class="vh">, won</span>' : ''}</span></li>`).join('')}</ul>
      </div>
      <div class="row"><button class="btn" data-judge="${challenge.id}">Judge my look</button><a href="#/fitting">Change my look</a></div>
    </article>`;
}

pages.challenges = function () {
  const stars = countStars();
  const rank = RANKS.filter(item => item.stars <= stars).pop();
  const next = RANKS.find(item => item.stars > stars);

  main.innerHTML = `
    <section class="wrap">
      <h1>Styling challenges</h1>
      <p class="lead">Build a look in the fitting room, then come back and have it judged.</p>
    </section>
    <section class="rank">
      <div><h2>${rank.name}</h2><p>${stars} of 15 stars${next ? `. ${next.stars - stars} more to reach ${next.name}` : ''}</p></div>
      <div class="meter" role="img" aria-label="${stars} of 15 stars"><i style="width:${stars / 15 * 100}%"></i></div>
    </section>
    <section class="wrap">${CHALLENGES.map(challengeCard).join('')}</section>`;

  $$('[data-judge]').forEach(button => { button.onclick = () => judge(button.dataset.judge); });
};

function judge(id) {
  const challenge = CHALLENGES.find(item => item.id === id);
  let stars = 0;
  while (stars < 3 && challenge.goals[stars].done()) stars++;

  state.stars[id] = Math.max(state.stars[id] || 0, stars);   // never lose stars you already won
  saveState();
  pages.challenges();
  $(`[data-judge="${id}"]`).focus({ preventScroll: true });

  if (stars === 3) toast(`Three stars for ${challenge.name}`);
  else toast(`${stars} ${stars === 1 ? 'star' : 'stars'}. Still missing: ${challenge.goals[stars].text.toLowerCase()}`);
}
