# Who does what

Discussion: Wednesday 23 December 2026, 2:40 PM. Phase 2 is due the same day at 11:59 PM.

Team rules and tasks for each person

Youssef Shehata:
1. Front end (pages, search, fitting room, bag or cart)
2. Connect the front end with the API and Back-end after receiving it from Youssef Essam


Youssef Essam:
1. Back end and Server, API, database, SQL file 
2. Work after receiving work from Youssef Shehata


Nada Elamir
1. Design parts of the HTML and CSS 
2. Design report including: idea, users, roles, wireframes.
3. Footer in `index.html` and `css/header-footer.css`


Mariam Gamal:
1. Design parts of the HTML and CSS as Nada
2. Continue the design report, adding colours, fonts, design decisions and screenshots
3. Phone and tablet sizes in `css/responsive.css`


Everyone presents their own part, commits their own work from their own account, and can explain the rest.
PLEASE READ THE COMMENTS MADE BY EVERYONE AND ASK ON THE GROUP IF YOU MISSED ANYTHING AND ATTEND THE MEETINGS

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
