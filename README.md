# Wekala

**Wekala** is an online clothing store built as our Web Programming lab project. It brings clothing brands together in one place, so shoppers can browse collections, filter by brand, category, size and price, view product details, and add items to a cart. The goal is a clean, responsive site that works well on phones and desktops, and gives our team hands-on practice with front-end and back-end web development.


A multi-brand Egyptian clothing site: search every brand at once, try the real pieces on together, and check out from one bag.

**Unofficial student demo.** Not affiliated with Gelati, Blankk or SN2 Studios. Nothing is for sale. Product photos and names belong to those brands and need their written permission before any public launch.

## Run it
Open `index.html`. There is no build step. Extra gallery photos load from the brands' servers, so they need internet; the fitting room works offline.

## What is inside
- Shop with search in English, Arabic and Franco ("بنطلون واسع", "jacket under 2000") and filters
- Product pages with sizes and sold-out sizes as listed on 22 December 2026
- 3D fitting room (WebGL): each brand photo is wrapped around a real 3D body, drag to turn, zoom to top or legs; or use your own photo (never leaves the device), or just the clothes; height, sizes, tucking, layers, spin with keep
- Looks, five styling challenges with stars and ranks, saved pieces and looks
- One bag and a demo checkout inside Wekala

## Files
- `js/data.js` products; `js/search.js` search; `js/fit.js` placement and photo mode; `js/fit3d.js` 3D engine, built from `src/fit3d.src.js` with three.js (MIT); `js/app.js` pages
- `img/fit3d` 3D bodies and garment textures
- `img/fit` background-free product photos; `img/body` mannequins

## Honest limits
Only front photos are used, so the body turns part of the way, not all the way round. Garment size on the body is an estimate until brands send measurements in cm. The site has no server or real payment yet.

Mannequin mesh: MakeHuman (CC0). Fonts: Rakkas, Lalezar, Baloo Bhaijaan 2 (OFL).
