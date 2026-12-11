const express = require("express");
const cors = require("cors");
const db = require("./db");
const servicesRouter = require("./routes/services");
const billsRouter = require("./routes/bills");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// App domain routes
app.use("/api/services", servicesRouter);
app.use("/api/bills", billsRouter);

// Generic items endpoints
app.get("/api/items", (req, res) => {
  try {
    const items = db
      .prepare("SELECT * FROM items ORDER BY created_at DESC, id DESC")
      .all();
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch items" });
  }
});

app.post("/api/items", (req, res) => {
  const { code = "", name, price, category = "service" } = req.body || {};

  if (typeof name !== "string" || name.trim().length === 0) {
    return res.status(400).json({ error: "Item 'name' is required" });
  }

  const numericPrice = Number(price);
  if (price === undefined || price === null || Number.isNaN(numericPrice) || numericPrice < 0) {
    return res.status(400).json({ error: "Item 'price' must be a non-negative number" });
  }

  try {
    const stmt = db.prepare(
      "INSERT INTO items (code, name, price, category) VALUES (?, ?, ?, ?)"
    );
    const info = stmt.run(
      String(code).trim(),
      name.trim(),
      numericPrice,
      String(category).trim() || "service"
    );
    const created = db
      .prepare("SELECT * FROM items WHERE id = ?")
      .get(info.lastInsertRowid);
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: "Failed to create item" });
  }
});

app.delete("/api/items/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid item ID" });
  }

  try {
    const info = db.prepare("DELETE FROM items WHERE id = ?").run(id);
    if (info.changes === 0) {
      return res.status(404).json({ error: "Item not found" });
    }
    res.json({ deleted: true, id });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete item" });
  }
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
