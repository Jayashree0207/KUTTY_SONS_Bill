const express = require("express");
const db = require("../db");

const router = express.Router();

function formatBillRow(row, items) {
  return {
    id: row.id,
    billNumber: row.bill_number,
    date: row.date,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    customerAddress: row.customer_address,
    acBrand: row.ac_brand,
    acTonnage: row.ac_tonnage,
    acSerial: row.ac_serial,
    items: items.map((item) => ({
      id: item.id,
      type: item.type,
      code: item.code,
      description: item.description,
      qty: item.qty,
      rate: item.rate,
    })),
    subtotal: row.subtotal,
    discountType: row.discount_type,
    discountValue: row.discount_value,
    discountAmount: row.discount_amount,
    discountNote: row.discount_note,
    grandTotal: row.grand_total,
    paymentMode: row.payment_mode,
    paymentStatus: row.payment_status,
    remarks: row.remarks,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function getNextBillNumber() {
  const rows = db.prepare("SELECT bill_number FROM bills").all();
  let maxNum = 0;
  for (const r of rows) {
    const m = String(r.bill_number || "").match(/(\d+)$/);
    if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
  }
  return "BILL-" + String(maxNum + 1).padStart(3, "0");
}

function findBillRow(billNumberOrId) {
  if (/^\d+$/.test(String(billNumberOrId))) {
    return db.prepare("SELECT * FROM bills WHERE id = ?").get(Number(billNumberOrId));
  }
  return db.prepare("SELECT * FROM bills WHERE bill_number = ?").get(String(billNumberOrId));
}

function normalizeAndValidateBill(body, fallbackBillNumber) {
  const b = body || {};
  const customerName = typeof b.customerName === "string" ? b.customerName.trim() : "";
  if (!customerName) {
    return { error: "Bill 'customerName' is required" };
  }

  const rawItems = Array.isArray(b.items) ? b.items : [];
  if (rawItems.length === 0) {
    return { error: "Bill must contain at least one item" };
  }

  const items = [];
  for (let i = 0; i < rawItems.length; i++) {
    const item = rawItems[i] || {};
    const description = typeof item.description === "string" ? item.description.trim() : "";
    const qty = Number(item.qty ?? 1);
    const rate = Number(item.rate ?? 0);
    if (!description) {
      return { error: `Item at index ${i} is missing 'description'` };
    }
    if (Number.isNaN(qty) || qty < 0 || Number.isNaN(rate) || rate < 0) {
      return { error: `Item at index ${i} must have non-negative 'qty' and 'rate'` };
    }
    items.push({
      type: item.type === "custom" ? "custom" : "service",
      code: typeof item.code === "string" ? item.code.trim() : "",
      description,
      qty,
      rate,
    });
  }

  const subtotal = items.reduce((sum, item) => sum + item.qty * item.rate, 0);
  const discountType = b.discountType === "percent" ? "percent" : "flat";
  const discountValue = Math.max(0, Number(b.discountValue) || 0);
  const discountAmount =
    discountType === "percent"
      ? Math.min(subtotal, (subtotal * discountValue) / 100)
      : Math.min(subtotal, discountValue);
  const grandTotal = Math.max(0, subtotal - discountAmount);

  const billNumber =
    typeof b.billNumber === "string" && b.billNumber.trim()
      ? b.billNumber.trim()
      : fallbackBillNumber || getNextBillNumber();

  const date =
    typeof b.date === "string" && b.date.trim()
      ? b.date.trim()
      : new Date().toISOString().slice(0, 10);

  return {
    data: {
      billNumber,
      date,
      customerName,
      customerPhone: typeof b.customerPhone === "string" ? b.customerPhone.trim() : "",
      customerAddress: typeof b.customerAddress === "string" ? b.customerAddress.trim() : "",
      acBrand: typeof b.acBrand === "string" ? b.acBrand.trim() : "",
      acTonnage: typeof b.acTonnage === "string" ? b.acTonnage.trim() : "",
      acSerial: typeof b.acSerial === "string" ? b.acSerial.trim() : "",
      subtotal,
      discountType,
      discountValue,
      discountAmount,
      discountNote: typeof b.discountNote === "string" ? b.discountNote.trim() : "",
      grandTotal,
      paymentMode: typeof b.paymentMode === "string" && b.paymentMode.trim() ? b.paymentMode.trim() : "Cash",
      paymentStatus: typeof b.paymentStatus === "string" && b.paymentStatus.trim() ? b.paymentStatus.trim() : "Paid",
      remarks: typeof b.remarks === "string" ? b.remarks.trim() : "",
      items,
    },
  };
}

// List all bills (with optional ?q= search)
router.get("/", (req, res) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    let bills;
    if (q) {
      const like = `%${q}%`;
      bills = db
        .prepare(
          `SELECT * FROM bills
           WHERE bill_number LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ?
           ORDER BY date DESC, id DESC`
        )
        .all(like, like, like);
    } else {
      bills = db.prepare("SELECT * FROM bills ORDER BY date DESC, id DESC").all();
    }

    const selectItems = db.prepare(
      "SELECT * FROM bill_items WHERE bill_id = ? ORDER BY sort_order ASC, id ASC"
    );
    const result = bills.map((bill) => formatBillRow(bill, selectItems.all(bill.id)));
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch bills" });
  }
});

// Get next suggested bill number
router.get("/next-number", (req, res) => {
  try {
    res.json({ billNumber: getNextBillNumber() });
  } catch (err) {
    res.status(500).json({ error: "Failed to compute next bill number" });
  }
});

// Get a single bill by ID or billNumber
router.get("/:billNumberOrId", (req, res) => {
  try {
    const bill = findBillRow(req.params.billNumberOrId);
    if (!bill) return res.status(404).json({ error: "Bill not found" });

    const items = db
      .prepare("SELECT * FROM bill_items WHERE bill_id = ? ORDER BY sort_order ASC, id ASC")
      .all(bill.id);
    res.json(formatBillRow(bill, items));
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch bill" });
  }
});

// Create or update (upsert) a bill by billNumber
router.post("/", (req, res) => {
  const { error, data } = normalizeAndValidateBill(req.body);
  if (error) return res.status(400).json({ error });

  try {
    const existing = db
      .prepare("SELECT id FROM bills WHERE bill_number = ?")
      .get(data.billNumber);

    const saveBillTx = db.transaction((payload) => {
      let billId;
      if (existing) {
        db.prepare(`
          UPDATE bills SET
            date = @date,
            customer_name = @customerName,
            customer_phone = @customerPhone,
            customer_address = @customerAddress,
            ac_brand = @acBrand,
            ac_tonnage = @acTonnage,
            ac_serial = @acSerial,
            subtotal = @subtotal,
            discount_type = @discountType,
            discount_value = @discountValue,
            discount_amount = @discountAmount,
            discount_note = @discountNote,
            grand_total = @grandTotal,
            payment_mode = @paymentMode,
            payment_status = @paymentStatus,
            remarks = @remarks,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = @id
        `).run({ ...payload, id: existing.id });
        billId = existing.id;
        db.prepare("DELETE FROM bill_items WHERE bill_id = ?").run(billId);
      } else {
        const info = db.prepare(`
          INSERT INTO bills (
            bill_number, date, customer_name, customer_phone, customer_address,
            ac_brand, ac_tonnage, ac_serial, subtotal,
            discount_type, discount_value, discount_amount, discount_note,
            grand_total, payment_mode, payment_status, remarks
          ) VALUES (
            @billNumber, @date, @customerName, @customerPhone, @customerAddress,
            @acBrand, @acTonnage, @acSerial, @subtotal,
            @discountType, @discountValue, @discountAmount, @discountNote,
            @grandTotal, @paymentMode, @paymentStatus, @remarks
          )
        `).run(payload);
        billId = info.lastInsertRowid;
      }

      const insertItem = db.prepare(`
        INSERT INTO bill_items (bill_id, sort_order, type, code, description, qty, rate)
        VALUES (@billId, @sortOrder, @type, @code, @description, @qty, @rate)
      `);
      payload.items.forEach((item, idx) => {
        insertItem.run({ billId, sortOrder: idx, ...item });
      });

      return billId;
    });

    const billId = saveBillTx(data);
    const saved = db.prepare("SELECT * FROM bills WHERE id = ?").get(billId);
    const savedItems = db
      .prepare("SELECT * FROM bill_items WHERE bill_id = ? ORDER BY sort_order ASC, id ASC")
      .all(billId);

    res.status(existing ? 200 : 201).json(formatBillRow(saved, savedItems));
  } catch (err) {
    res.status(500).json({ error: "Failed to save bill" });
  }
});

// Explicit update by ID or billNumber
router.put("/:billNumberOrId", (req, res) => {
  const existing = findBillRow(req.params.billNumberOrId);
  if (!existing) return res.status(404).json({ error: "Bill not found" });

  const { error, data } = normalizeAndValidateBill(req.body, existing.bill_number);
  if (error) return res.status(400).json({ error });

  try {
    const updateTx = db.transaction((payload) => {
      db.prepare(`
        UPDATE bills SET
          bill_number = @billNumber,
          date = @date,
          customer_name = @customerName,
          customer_phone = @customerPhone,
          customer_address = @customerAddress,
          ac_brand = @acBrand,
          ac_tonnage = @acTonnage,
          ac_serial = @acSerial,
          subtotal = @subtotal,
          discount_type = @discountType,
          discount_value = @discountValue,
          discount_amount = @discountAmount,
          discount_note = @discountNote,
          grand_total = @grandTotal,
          payment_mode = @paymentMode,
          payment_status = @paymentStatus,
          remarks = @remarks,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = @id
      `).run({ ...payload, id: existing.id });

      db.prepare("DELETE FROM bill_items WHERE bill_id = ?").run(existing.id);
      const insertItem = db.prepare(`
        INSERT INTO bill_items (bill_id, sort_order, type, code, description, qty, rate)
        VALUES (@billId, @sortOrder, @type, @code, @description, @qty, @rate)
      `);
      payload.items.forEach((item, idx) => {
        insertItem.run({ billId: existing.id, sortOrder: idx, ...item });
      });
    });

    updateTx(data);
    const updated = db.prepare("SELECT * FROM bills WHERE id = ?").get(existing.id);
    const updatedItems = db
      .prepare("SELECT * FROM bill_items WHERE bill_id = ? ORDER BY sort_order ASC, id ASC")
      .all(existing.id);

    res.json(formatBillRow(updated, updatedItems));
  } catch (err) {
    if (err.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({ error: `Bill number '${data.billNumber}' already exists` });
    }
    res.status(500).json({ error: "Failed to update bill" });
  }
});

// Delete a bill by ID or billNumber (bill_items cascade automatically)
router.delete("/:billNumberOrId", (req, res) => {
  try {
    const existing = findBillRow(req.params.billNumberOrId);
    if (!existing) return res.status(404).json({ error: "Bill not found" });

    db.prepare("DELETE FROM bills WHERE id = ?").run(existing.id);
    res.json({ deleted: true, id: existing.id, billNumber: existing.bill_number });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete bill" });
  }
});

module.exports = router;
