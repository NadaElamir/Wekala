# Wekala: Documentation

## How to run
1. Install Node.js 22.13 or newer.
2. In the project folder run `npm install` (first time only).
3. Run `node server.js`.
4. Open http://localhost:3000

The database `wekala.db` is created from `database.sql` on the first run. To start again with fresh data, stop the server and delete `wekala.db`. Opening `index.html` by double-click does not work.

## User guide
- **Shop:** search in English, Arabic or Franco, and filter the results.
- **Product page:** choose a size, add to the bag, save for later, or try the piece on.
- **Fitting room:** try pieces on the 3D model and turn him around.
- **Looks and challenges:** save outfits and earn stars.
- **Bag and checkout:** change amounts, enter name, Egyptian mobile number and address, choose payment, place the order.
- **After ordering:** on the order page, save a new address or cancel the order. This page is only available until the site is reloaded.

## Technical overview
| File | Job |
| --- | --- |
| server.js | API and serving the site files |
| database.sql | Tables and starting data |
| js/load.js | Gets data from the server, then loads the other scripts (add new script files to its list) |
| js/app.js | Picks the page from the address |
| js/pages/ | One file per page |
| js/store.js | Bag, saved pieces, outfit |
| js/search.js | Search |
| js/tryon.js | 3D viewer, built from src/tryon/viewer.src.js |
| css/ | Base, header and footer, pages, fitting room, responsive |

See `implementation-report.md` for the architecture, database and API.
