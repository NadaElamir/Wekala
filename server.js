const express = require("express");
const fs = require("fs");
const { DatabaseSync } = require("node:sqlite");

const app = express();

app.use(express.json());

const isNew = !fs.existsSync("wekala.db");
const db = new DatabaseSync("wekala.db");
if (isNew) {
  db.exec(fs.readFileSync("database.sql", "utf8"));
}

app.use("/css", express.static("css"));
app.use("/js", express.static("js"));
app.use("/img", express.static("img"));
app.use("/fonts", express.static("fonts"));

app.get("/", (req, res) => {
  res.sendFile("index.html", { root: __dirname });
});

app.get("/api/brands", (req, res) => {
  const brands = db.prepare("SELECT * FROM brands").all();
  res.json(brands);
});

function findProduct(id) {
  return db.prepare("SELECT * FROM products WHERE id = ?").get(id);
}

function addDetails(product) {
  const rows = db.prepare("SELECT size, stock FROM product_sizes WHERE product_id = ? ORDER BY rowid").all(product.id);
  product.sizes = rows.map((row) => [row.size, row.stock > 0]);
  product.imgs = JSON.parse(product.imgs);
  product.fit = JSON.parse(product.fit);
  return product;
}

app.get("/api/products", (req, res) => {
  const products = db.prepare("SELECT * FROM products").all();
  res.json(products.map(addDetails));
});

app.get("/api/products/:id", (req, res) => {
  const product = findProduct(req.params.id);
  if (!product) {
    return res.status(404).send("Not Found");
  }
  res.json(addDetails(product));
});

app.post("/api/orders", (req, res) => {
  const { name, phone, gov, address, pay, bag } = req.body || {};
  if (!name || !phone || !gov || !address || !pay || !Array.isArray(bag) || !bag.length) {
    return res.status(400).send("name, phone, gov, address, pay and bag are required");
  }

  let total = 0;
  for (const line of bag) {
    const product = findProduct(String(line.id));
    const row = db.prepare("SELECT stock FROM product_sizes WHERE product_id = ? AND size = ?").get(String(line.id), String(line.size));
    if (!product || !row || !Number.isInteger(line.n) || line.n < 1) {
      return res.status(400).send("Something in your bag is not valid");
    }
    if (row.stock < line.n) {
      return res.status(400).send(`Only ${row.stock} left of ${product.name} in size ${line.size}`);
    }
    total += product.price * line.n;
  }

  db.exec("BEGIN");
  try {
    const order = db.prepare("INSERT INTO orders (name, phone, governorate, address, payment, total) VALUES (?, ?, ?, ?, ?, ?)")
      .run(name, phone, gov, address, pay, total);
    for (const line of bag) {
      db.prepare("INSERT INTO order_items (order_id, product_id, size, quantity, price) VALUES (?, ?, ?, ?, ?)")
        .run(order.lastInsertRowid, line.id, line.size, line.n, findProduct(line.id).price);
      db.prepare("UPDATE product_sizes SET stock = stock - ? WHERE product_id = ? AND size = ?").run(line.n, line.id, line.size);
    }
    db.exec("COMMIT");
    res.status(201).json({ id: order.lastInsertRowid, total });
  } catch {
    db.exec("ROLLBACK");
    res.status(500).send("The order could not be saved");
  }
});

app.get("/api/orders", (req, res) => {
  const orders = db.prepare("SELECT id, governorate, payment, total, created_at FROM orders").all();
  for (const order of orders) {
    order.items = db.prepare("SELECT product_id, size, quantity, price FROM order_items WHERE order_id = ?").all(order.id);
  }
  res.json(orders);
});

// UPDATE: change where an order is delivered
app.put("/api/orders/:id", (req, res) => {
  const { gov, address } = req.body || {};
  if (!gov || !address) {
    return res.status(400).send("gov and address are required");
  }
  const result = db.prepare("UPDATE orders SET governorate = ?, address = ? WHERE id = ?").run(gov, address, req.params.id);
  if (!result.changes) {
    return res.status(404).send("Order not found");
  }
  res.json({ id: Number(req.params.id), gov, address });
});

// DELETE: cancel an order and put its pieces back in stock
app.delete("/api/orders/:id", (req, res) => {
  const order = db.prepare("SELECT id FROM orders WHERE id = ?").get(req.params.id);
  if (!order) {
    return res.status(404).send("Order not found");
  }

  db.exec("BEGIN");
  try {
    const items = db.prepare("SELECT product_id, size, quantity FROM order_items WHERE order_id = ?").all(order.id);
    for (const item of items) {
      db.prepare("UPDATE product_sizes SET stock = stock + ? WHERE product_id = ? AND size = ?").run(item.quantity, item.product_id, item.size);
    }
    db.prepare("DELETE FROM order_items WHERE order_id = ?").run(order.id);
    db.prepare("DELETE FROM orders WHERE id = ?").run(order.id);
    db.exec("COMMIT");
    res.status(204).end();
  } catch {
    db.exec("ROLLBACK");
    res.status(500).send("The order could not be cancelled");
  }
});

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});
