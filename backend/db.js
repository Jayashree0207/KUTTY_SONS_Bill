const path = require("path");
const Database = require("better-sqlite3");

const dbPath = path.join(__dirname, "database.sqlite");
const db = new Database(dbPath);

// Enable WAL mode and foreign key cascades
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL DEFAULT '',
    name TEXT NOT NULL,
    price REAL NOT NULL DEFAULT 0,
    category TEXT NOT NULL DEFAULT 'service',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    price REAL NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS bills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    bill_number TEXT NOT NULL UNIQUE,
    date TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL DEFAULT '',
    customer_address TEXT NOT NULL DEFAULT '',
    ac_brand TEXT NOT NULL DEFAULT '',
    ac_tonnage TEXT NOT NULL DEFAULT '',
    ac_serial TEXT NOT NULL DEFAULT '',
    subtotal REAL NOT NULL DEFAULT 0,
    discount_type TEXT NOT NULL DEFAULT 'flat',
    discount_value REAL NOT NULL DEFAULT 0,
    discount_amount REAL NOT NULL DEFAULT 0,
    discount_note TEXT NOT NULL DEFAULT '',
    grand_total REAL NOT NULL DEFAULT 0,
    payment_mode TEXT NOT NULL DEFAULT 'Cash',
    payment_status TEXT NOT NULL DEFAULT 'Paid',
    remarks TEXT NOT NULL DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS bill_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    bill_id INTEGER NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    type TEXT NOT NULL DEFAULT 'service',
    code TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL,
    qty REAL NOT NULL DEFAULT 1,
    rate REAL NOT NULL DEFAULT 0,
    FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE CASCADE
  );
`);

function seedItems() {
  const { count } = db.prepare("SELECT COUNT(*) AS count FROM items").get();
  if (count > 0) return;

  const insert = db.prepare(
    "INSERT INTO items (code, name, price, category) VALUES (@code, @name, @price, @category)"
  );
  const rows = [
    { code: "AC-GEN-01", name: "General Service (Split / Window)", price: 500, category: "service" },
    { code: "AC-JET-02", name: "Jet Pump / Foam Wash Service", price: 700, category: "service" },
  ];
  db.transaction((list) => {
    for (const row of list) insert.run(row);
  })(rows);
}

function seedServices() {
  const { count } = db.prepare("SELECT COUNT(*) AS count FROM services").get();
  if (count > 0) return;

  const insert = db.prepare(
    "INSERT INTO services (code, name, price) VALUES (@code, @name, @price)"
  );
  const defaults = [
    { code: "AC-GEN-01", name: "General Service (Split / Window)", price: 500 },
    { code: "AC-JET-02", name: "Jet Pump / Foam Wash Service", price: 700 },
    { code: "AC-GAS-03", name: "Refrigerant Gas Refill (Full)", price: 2500 },
    { code: "AC-GAS-04", name: "Refrigerant Gas Top-Up", price: 1200 },
    { code: "AC-INS-05", name: "New AC Installation", price: 1500 },
    { code: "AC-UNI-06", name: "AC Uninstallation", price: 600 },
    { code: "AC-REP-07", name: "Inspection / Fault Diagnosis", price: 300 },
    { code: "AC-PCB-08", name: "PCB Repair / Replacement", price: 1800 },
    { code: "AC-AMC-09", name: "Annual Maintenance Contract (AMC)", price: 2000 },
  ];
  db.transaction((list) => {
    for (const row of list) insert.run(row);
  })(defaults);
}

function seedBills() {
  const { count } = db.prepare("SELECT COUNT(*) AS count FROM bills").get();
  if (count > 0) return;

  const insertBill = db.prepare(`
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
  `);

  const insertItem = db.prepare(`
    INSERT INTO bill_items (bill_id, sort_order, type, code, description, qty, rate)
    VALUES (@billId, @sortOrder, @type, @code, @description, @qty, @rate)
  `);

  const sampleBills = [
    {
      billNumber: "BILL-001",
      date: "2026-12-08",
      customerName: "Suresh Nair",
      customerPhone: "9845012345",
      customerAddress: "14, MG Road, Indiranagar",
      acBrand: "Daikin",
      acTonnage: "1.5 Ton Split",
      acSerial: "DK-88412",
      items: [
        { type: "service", code: "AC-JET-02", description: "Jet Pump / Foam Wash Service", qty: 2, rate: 700 },
        { type: "custom", code: "", description: "Drain pipe replacement (3 ft)", qty: 1, rate: 250 },
      ],
      subtotal: 1650,
      discountType: "flat",
      discountValue: 150,
      discountAmount: 150,
      discountNote: "Regular Customer",
      grandTotal: 1500,
      paymentMode: "UPI",
      paymentStatus: "Paid",
      remarks: "Next service due in 4 months.",
    },
    {
      billNumber: "BILL-002",
      date: "2026-12-09",
      customerName: "Anitha Sharma",
      customerPhone: "9900112233",
      customerAddress: "22, 4th Cross, Jayanagar",
      acBrand: "Voltas",
      acTonnage: "1.0 Ton Window",
      acSerial: "",
      items: [
        { type: "service", code: "AC-GAS-04", description: "Refrigerant Gas Top-Up", qty: 1, rate: 1200 },
      ],
      subtotal: 1200,
      discountType: "flat",
      discountValue: 0,
      discountAmount: 0,
      discountNote: "",
      grandTotal: 1200,
      paymentMode: "Cash",
      paymentStatus: "Paid",
      remarks: "Checked for leaks; pressure normal.",
    },
  ];

  db.transaction((bills) => {
    for (const bill of bills) {
      const info = insertBill.run(bill);
      bill.items.forEach((item, idx) => {
        insertItem.run({
          billId: info.lastInsertRowid,
          sortOrder: idx,
          type: item.type || "service",
          code: item.code || "",
          description: item.description,
          qty: item.qty ?? 1,
          rate: item.rate ?? 0,
        });
      });
    }
  })(sampleBills);
}

seedItems();
seedServices();
seedBills();

module.exports = db;
