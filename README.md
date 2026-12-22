# Wekala

**Wekala** is an online clothing store built as our Web Programming lab project. It brings clothing brands together in one place, so shoppers can browse collections, filter by brand, category, size and price, view product details, and add items to a cart. The goal is a clean, responsive site that works well on phones and desktops, and gives our team hands-on practice with front-end and back-end web development.


A multi-brand Egyptian clothing site: search every brand at once, try the real pieces on together, and check out from one bag.

**Unofficial student demo.** Not affiliated with Gelati, Blankk or SN2 Studios. Nothing is for sale. Product photos and names belong to those brands and need their written permission before any public launch.

## Run it
You need Node.js 22.13 or newer. Run `npm install` once, then `node server.js`, and open http://localhost:3000. Extra gallery photos load from the brands' servers, so they need internet; the fitting room works offline.

## What is inside
- Shop with search in English, Arabic and Franco ("بنطلون واسع", "jacket under 2000") and filters
- Product pages with sizes and sold-out sizes as listed on 22 December 2026
- 3D fitting room with 8 real 3D pieces (2 tees, 2 sweatshirts, 2 jackets, 2 jeans) on a 170 cm model: turn him all the way round, zip or open the jacket, spin a look. The piece you just picked is always visible: a new top takes the jacket off, with a button to put it back
- Looks, five styling challenges with stars and ranks, saved pieces and looks
- One bag and a demo checkout inside Wekala

## How the 3D clothes were made
1. `src/tryon/garm.py`: flat sizes in cm, and matching outline points on the brand photos
2. `src/tryon/pattern.py`: cuts front and back patterns and prints the photos on them
3. `src/tryon/sim.py`: sews the pieces and drops them on the model with our own cloth simulation (NVIDIA Warp)
4. `src/tryon/export.py`: hides covered layers and bakes the shading for all 50 combinations into `img/tryon`
5. `src/tryon/viewer.src.js`: the viewer (three.js, MIT), built into `js/tryon.js`

The scripts need the cutouts, brand photos and model files, which are not in this repo.

## Files
- `index.html` the frame of the site: top bar, footer, and the list of files to load
- `css/base.css` fonts, colours, buttons; `css/header-footer.css`; `css/pages.css`; `css/fitting-room.css`; `css/responsive.css` tablet and phone
- `js/data.js` products and brands; `js/search.js` search; `js/store.js` outfit, bag and saved pieces; `js/helpers.js` shared tools and the product card
- `js/pages/` one file per page; `js/app.js` reads the address and opens the right page
- `js/tryon.js` the 3D viewer (built file, do not edit)
- `img/tryon` model, clothes and shading; `img/fit` background-free product photos

## Honest limits
- Only 8 pieces are in 3D, always shown in size M (34 in jeans) on one 170 cm man. Choosing another size changes the bag, not the picture.
- Measured from the brands: Weirdo tee, both jackets, blue jeans. The grey jeans are assumed to share the blue pair's chart. The pink tee and both sweatshirts are estimates.
- The pink tee has no back photo, so its back is made from the front. Sleeves under a jacket are not shown.
- There is no login or real payment yet.

Model: Nathan by Renderpeople. Check its licence before making this repo or site public. Fonts: Rakkas, Lalezar, Baloo Bhaijaan 2 (OFL).

## Where the back end connects

`js/load.js` gets the products and brands from the server, and `placeOrder()` sends the order to it. The bag, saved pieces and looks are still in the browser's localStorage. This was the plan:

| Now | File | Suggested API |
| --- | --- | --- |
| `PRODUCTS` and `BRANDS` lists | `js/data.js` | `GET /api/products`, `GET /api/brands` |
| `loadState()` and `saveState()` | `js/store.js` | `GET/POST/PUT/DELETE /api/bag`, `/api/wishlist`, `/api/looks` |
| `placeOrder()` | `js/pages/bag.js` | `POST /api/orders` |

The other files use the lists as soon as they load, so load the products before running them. The server must work out the total itself and never trust a price sent by the browser.
