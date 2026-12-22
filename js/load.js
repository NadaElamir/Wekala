let PRODUCTS = [];
const BRANDS = {};
const productById = {};

const FILES = [
  "js/helpers.js",
  "js/store.js",
  "js/search.js",
  "js/tryon.js",
  "js/pages/home.js",
  "js/pages/shop.js",
  "js/pages/product.js",
  "js/pages/fitting.js",
  "js/pages/looks.js",
  "js/pages/challenges.js",
  "js/pages/bag.js",
  "js/pages/info.js",
  "js/app.js",
];

async function getJson(address) {
  const response = await fetch(address);
  if (!response.ok) throw new Error(address + " failed");
  return response.json();
}

async function start() {
  try {
    PRODUCTS = await getJson("/api/products");
    const brands = await getJson("/api/brands");
    PRODUCTS.forEach((product) => { productById[product.id] = product; });
    brands.forEach((brand) => { BRANDS[brand.id] = brand; });
  } catch {
    document.querySelector("#main").innerHTML =
      '<section class="wrap"><h1>The shop is not running</h1><p>Start the server with <b>node server.js</b>, then open http://localhost:3000</p></section>';
    return;
  }

  FILES.forEach((file) => {
    const script = document.createElement("script");
    script.src = file;
    script.async = false;
    document.body.append(script);
  });
}

start();
