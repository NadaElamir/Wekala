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

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});
