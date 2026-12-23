# Wekala: Implementation Report
CSE211 Web Programming, Team 5: Nada Elamir Ali (24102204), Mariam Gamal Ali (24102298), Yousef Essam Soubhi Ahmed (24102211), Youssef Ahmed (24102350)

## System architecture
    Browser (HTML, CSS, JavaScript)
          |  fetch() with JSON
    Node.js + Express server (server.js)
          |  SQL
    SQLite database (wekala.db, built from database.sql)

1. `index.html` loads `js/load.js`.
2. `load.js` asks the server for products and brands, then loads the page scripts.
3. The pages are drawn in the browser. The part of the address after `#` picks the page.
4. Checkout sends the order to the server, which checks stock, works out the total and saves it.

The bag, saved pieces and looks stay in the browser (localStorage).

## Database design
    brands (id PK) 1 --- * products (id PK, brand FK)
    products 1 --- * product_sizes (product_id FK, size)   primary key: both
    orders (id PK) 1 --- * order_items (id PK, order_id FK, product_id FK)

| Table | Columns |
| --- | --- |
| brands | id, name, url, bg, fg, line |
| products | id, brand, name, type, price, color, url, imgs, cut, fit |
| product_sizes | product_id, size, stock |
| orders | id, name, phone, governorate, address, payment, total, created_at |
| order_items | id, order_id, product_id, size, quantity, price |

`order_items.price` keeps the price at the time of the order. `imgs` and `fit` are stored as JSON text.

## API
| Method | Address | CRUD | What it does |
| --- | --- | --- | --- |
| GET | /api/brands | Read | All brands |
| GET | /api/products | Read | All products with sizes |
| GET | /api/products/:id | Read | One product, 404 if missing |
| POST | /api/orders | Create | Checks stock, saves the order, lowers stock |
| GET | /api/orders | Read | Orders without name, phone or address |
| PUT | /api/orders/:id | Update | Changes governorate and address |
| DELETE | /api/orders/:id | Delete | Cancels the order and returns stock |

Saving and cancelling an order use a transaction, so they happen completely or not at all. All queries use `?` placeholders to prevent SQL injection.

## Technologies
HTML, CSS, JavaScript, Node.js 22.13 or newer (with its built-in `node:sqlite`), Express 5, SQLite, three.js for the 3D viewer. Python scripts in `src/tryon` were used beforehand to prepare the 3D clothes; the website does not run them.

## Limitations
No login, so anyone who knows an order number can change or cancel it. No real payment. Stock numbers are demo data.
