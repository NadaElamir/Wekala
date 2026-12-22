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

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});
