# Wekala

**Wekala** is an online clothing store built as our Web Programming lab project. It brings clothing brands together in one place, so shoppers can browse collections, filter by brand, category, size and price, view product details, and add items to a cart. The goal is a clean, responsive site that works well on phones and desktops, and gives our team hands-on practice with front-end and back-end web development.


**Every local brand under one roof. Search once, dress your character, check out once.**

Right now, finding a pair of parachute pants means opening ten brand sites and searching each one. On Wekala you search once and every brand that has them answers. Then you try pieces from different brands together on a character drawn to your own height, see where the hem really lands, and buy the whole look from one bag.

It is named after the *wekala*, the old Cairo trading house where many merchants sold around one courtyard, and Wekalet El Balah, the clothing market. *Balah* means dates, which is why our mascot is a date in sunglasses.

## What it does

- **One search, every brand.** Works in English, Arabic and Franco, and understands budgets: `parachute pants under 900`, `بنطلون واسع`.
- **A fitting room in centimetres.** Set your height, build and inside leg. Each garment is drawn from its flat measurements, so pants that are 8 cm too long visibly bunch on your shoes.
- **Three ways to try on.** A Gen Z character, a plain mannequin, or just the clothes.
- **Styling challenges.** Dress for Eid at Teta's or a Sahel weekend, on a budget. Earn stars, climb from Window shopper to El Me3allem, unlock backdrops.
- **Spin a look.** Keep the pieces you love and shuffle the rest.
- **One bag, one checkout.** Buy from several brands in a single order inside Wekala.

## Run it

Open `index.html`. There is nothing to install and it works offline.

## Status

University Web Programming project, front-end prototype. Brands, products and prices are invented samples, checkout is a demo that takes no payment, and fit is an estimate. State is kept in the visitor's browser.

## Files

| File | What is in it |
|---|---|
| `js/catalog.js` | Brands, products, and `WekalaAPI.search()`, the one function to replace with a back-end call |
| `js/draw.js` | Body model, garments, character and backdrops, all in SVG at 1 unit = 1 cm |
| `js/app.js` | Fitting room, racks, challenges, bag and checkout |
| `css/style.css` | The look |

## Add a real brand

1. Get the brand's written permission to use its name, photos and prices.
2. Put front-view PNGs with a transparent background in `photos/`, cropped tight to the garment.
3. In `js/catalog.js`, add the brand to `BRANDS`:

   ```js
   mybrand: { name: 'My Brand', area: 'Cairo', color: '#ffd21f' },
   ```

4. Add each product to `PRODUCTS`. Measurements are cm for size M laid flat; `w` and `h` are the photo's pixel size.

   ```js
   { ...P('x1', 'Wide cargo', 'mybrand', 'bottom', 'cargo pants', 900, '#8d9440', 'green',
       { inseam: 80, hem: 24, knee: 30 }), photo: 'photos/x1.png', w: 800, h: 1600 },
   { ...P('x2', 'Box hoodie', 'mybrand', 'layer', 'hoodie', 1100, '#23212b', 'black',
       { chest: 62, len: 70, sl: 60, sw: 12 }), photo: 'photos/x2.png', w: 1200, h: 1100 },
   ```

The photo is placed on the character at its true length, and it moves with the shopper's height.

## Next

1. Back end: products, stock per size, accounts, orders split per brand.
2. Real payments through a licensed provider, with payouts to brands.
3. Brand dashboard for uploading products and tracking orders.
4. Share a look, vote on friends' looks, weekly brand-sponsored challenges.
5. AI photo try-on, once brands supply consistent product photos.
