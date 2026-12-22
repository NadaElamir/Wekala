# Who does what

Discussion: Wednesday 23 December 2026, 2:40 PM. Phase 2 is due the same day at 11:59 PM.

| Person | Role | Phase 1 | Phase 2 |
| --- | --- | --- | --- |
| Youssef Ahmed | Front end | Pages, search, fitting room, bag (`js/`, `css/`) | Connect the pages to the API; technical overview of the front end |
| Yousef Essam | Back end | Reviews the data the pages need (`js/data.js`) | Server, API, database, SQL file; how to run it |
| Nada Elamir | Design, small HTML and CSS | Design Report: idea, users, roles, wireframes. Footer in `index.html` and `css/header-footer.css` | Implementation Report, with Yousef's database diagram |
| Mariam Gamal | Design, small HTML and CSS | Design Report: colours, fonts, design decisions, screenshots. Phone and tablet sizes in `css/responsive.css` | Slides and user guide |

Everyone presents their own part, commits their own work from their own account, and can explain the rest.

## Back end steps (Yousef Essam)

1. Tables: `brands`, `products`, `product_sizes`, `users`, `bag_items`, `wishlist`, `looks`, `orders`, `order_items`. Save them as `database.sql`.
2. Load the products and brands from `js/data.js` into the database.
3. `GET /api/products` and `GET /api/brands`.
4. Bag: `POST` adds, `GET` reads, `PUT` changes the amount, `DELETE` removes. This covers all of CRUD.
5. `POST /api/orders`: check the stock and work out the total on the server.

The README lists the exact places in the front end to connect.

## Small HTML and CSS tasks

- Nada: add a "Team" link and the four names to the footer, then style it.
- Mariam: check every page at 375 px and 768 px wide, and adjust spacing where it looks tight.
