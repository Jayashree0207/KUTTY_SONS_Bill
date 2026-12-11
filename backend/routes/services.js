const express = require("express");
const db = require("../db");

const router = express.Router();

function validateServicePayload(body) {
  const { code, name, price } = body || {};
  if (typeof code !== "string" || code.trim().length === 0) {
    return { error: "Service 'code' is required" };
  }
  if (typeof name !== "string" || name.trim().length === 0) {
    return { error: "Service 'name' is required" };
  }
  const numericPrice = Number(price ?? 0);
  if (Number.isNaN(numericPrice) || numericPrice < 0) {
    return { error: "Service 'price' must be a non-negative number" };
  }
  return {
    data: {
      code: code.trim(),
      name: name.trim(),
      price: numericPrice,
    },
  };
}

// List all services
router.get("/", (req, res) => {
  try {
    const services = db.prepare("SELECT * FROM services ORDER BY id ASC").all();
    res.json(services);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch services" });
  }
});

// Create a new service
router.post("/", (req, res) => {
  const { error, data } = validateServicePayload(req.body);
  if (error) return res.status(400).json({ error });

  try {
    const info = db
      .prepare("INSERT INTO services (code, name, price) VALUES (@code, @name, @price)")
      .run(data);
    const created = db
      .prepare("SELECT * FROM services WHERE id = ?")
      .get(info.lastInsertRowid);
    res.status(201).json(created);
  } catch (err) {
    if (err.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({ error: `Service code '${data.code}' already exists` });
    }
    res.status(500).json({ error: "Failed to create service" });
  }
});

// Update an existing service
router.put("/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid service ID" });
  }

  const { error, data } = validateServicePayload(req.body);
  if (error) return res.status(400).json({ error });

  try {
    const info = db
      .prepare("UPDATE services SET code = @code, name = @name, price = @price WHERE id = @id")
      .run({ ...data, id });
    if (info.changes === 0) {
      return res.status(404).json({ error: "Service not found" });
    }
    const updated = db.prepare("SELECT * FROM services WHERE id = ?").get(id);
    res.json(updated);
  } catch (err) {
    if (err.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({ error: `Service code '${data.code}' already exists` });
    }
    res.status(500).json({ error: "Failed to update service" });
  }
});

// Delete a service
router.delete("/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid service ID" });
  }

  try {
    const info = db.prepare("DELETE FROM services WHERE id = ?").run(id);
    if (info.changes === 0) {
      return res.status(404).json({ error: "Service not found" });
    }
    res.json({ deleted: true, id });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete service" });
  }
});

module.exports = router;
