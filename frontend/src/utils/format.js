import { SHOP_CONFIG } from "../data/defaults";

export function formatINR(amount) {
  return (
    "₹ " +
    (Number(amount) || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

export function numberToIndianWords(amount) {
  const num = Math.round(Number(amount) || 0);
  if (num === 0) return "Zero Rupees Only";

  const ones = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
    "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
  ];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  const twoDigits = (n) =>
    n < 20 ? ones[n] : tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
  const threeDigits = (n) => {
    const h = Math.floor(n / 100);
    const rem = n % 100;
    return (h ? ones[h] + " Hundred" + (rem ? " " : "") : "") + (rem ? twoDigits(rem) : "");
  };

  let words = "";
  const crore = Math.floor(num / 10000000);
  const lakh = Math.floor((num % 10000000) / 100000);
  const thousand = Math.floor((num % 100000) / 1000);
  const rest = num % 1000;

  if (crore) words += twoDigits(crore) + " Crore ";
  if (lakh) words += twoDigits(lakh) + " Lakh ";
  if (thousand) words += twoDigits(thousand) + " Thousand ";
  if (rest) words += threeDigits(rest);

  return words.trim() + " Rupees Only";
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildStandaloneBillHtml(bill) {
  const rowsHtml = (bill.items || [])
    .map((item, idx) => {
      const qty = Number(item.qty) || 0;
      const rate = Number(item.rate) || 0;
      return `
        <tr>
          <td>${idx + 1}</td>
          <td>${escapeHtml(item.type === "service" ? item.code || "Service" : "Custom")}</td>
          <td>${escapeHtml(item.description || "-")}</td>
          <td class="num">${qty}</td>
          <td class="num">${formatINR(rate)}</td>
          <td class="num">${formatINR(qty * rate)}</td>
        </tr>`;
    })
    .join("");

  const discLabel = bill.discountNote
    ? `Discount (${escapeHtml(bill.discountNote)})`
    : "Discount";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(bill.billNumber)} - ${escapeHtml(bill.customerName || "Bill")}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: "Segoe UI", system-ui, sans-serif; margin: 0; padding: 20px; background: #f1f5f9; color: #1e293b; }
  .print-bar { max-width: 210mm; margin: 0 auto 12px; text-align: right; }
  .print-btn { background: #0f4c81; color: #fff; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 600; cursor: pointer; }
  .sheet { width: 210mm; max-width: 100%; margin: 0 auto; background: #fff; padding: 16mm; border-radius: 6px; box-shadow: 0 4px 16px rgba(0,0,0,0.08); }
  .header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
  .brand { display: flex; align-items: center; gap: 14px; }
  h1 { margin: 0; font-size: 22px; color: #0f4c81; }
  .heritage { margin: 2px 0; font-size: 12.5px; font-weight: 600; color: #0369a1; }
  .contact { margin: 2px 0 0; font-size: 12px; color: #64748b; }
  .meta { text-align: right; font-size: 13px; }
  .meta-title { font-size: 18px; font-weight: 800; color: #0f4c81; margin-bottom: 4px; }
  hr { border: 0; border-top: 2px solid #0f4c81; margin: 12px 0 14px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 16px; }
  .card { border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 12px; font-size: 13px; }
  .card h3 { margin: 0 0 6px; font-size: 12px; text-transform: uppercase; color: #0f4c81; }
  .card p { margin: 3px 0; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 16px; }
  th, td { border: 1px solid #cbd5e1; padding: 7px 8px; }
  th { background: #e8f1f8; color: #0f4c81; text-align: left; }
  .num { text-align: right; }
  .summary { display: grid; grid-template-columns: 1.15fr 0.85fr; gap: 16px; }
  .box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 12px; font-size: 13px; }
  .tot-row { display: flex; justify-content: space-between; padding: 4px 0; }
  .grand { border-top: 2px solid #0f4c81; margin-top: 6px; padding-top: 8px; font-size: 16px; font-weight: 800; color: #0f4c81; }
  .words { margin-top: 6px; font-size: 11.5px; font-style: italic; color: #64748b; text-align: right; }
  .footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 32px; padding-top: 10px; border-top: 1px dashed #cbd5e1; font-size: 12px; color: #64748b; }
  .sig { text-align: center; width: 170px; }
  .sig-line { border-bottom: 1px solid #1e293b; height: 28px; margin-bottom: 4px; }
  @media print {
    @page { size: A4; margin: 10mm; }
    body { background: #fff; padding: 0; }
    .print-bar { display: none; }
    .sheet { box-shadow: none; padding: 0; width: 100%; }
  }
</style>
</head>
<body>
  <div class="print-bar"><button class="print-btn" onclick="window.print()">Print A4 Bill</button></div>
  <div class="sheet">
    <div class="header">
      <div class="brand">
        <svg viewBox="0 0 64 64" width="52" height="52" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="12" fill="#0F4C81" />
          <rect x="12" y="16" width="40" height="20" rx="4" fill="#FFFFFF" />
          <line x1="16" y1="28" x2="48" y2="28" stroke="#0F4C81" stroke-width="2.2" stroke-linecap="round" />
          <circle cx="45" cy="22" r="2" fill="#0EA5E9" />
          <path d="M22 42C22 45 20 47 20 50M32 42C32 45 30 47 30 50M42 42C42 45 40 47 40 50" stroke="#7DD3FC" stroke-width="2.4" stroke-linecap="round" />
        </svg>
        <div>
          <h1>${escapeHtml(SHOP_CONFIG.name)}</h1>
          <p class="heritage">${escapeHtml(SHOP_CONFIG.heritage)}</p>
          <p class="contact">${escapeHtml(SHOP_CONFIG.address)} &bull; Ph: ${escapeHtml(SHOP_CONFIG.phone)}</p>
        </div>
      </div>
      <div class="meta">
        <div class="meta-title">SERVICE BILL</div>
        <div><strong>Bill No:</strong> ${escapeHtml(bill.billNumber)}</div>
        <div><strong>Date:</strong> ${escapeHtml(bill.date)}</div>
      </div>
    </div>
    <hr />
    <div class="grid">
      <div class="card">
        <h3>Customer Details</h3>
        <p><strong>Name:</strong> ${escapeHtml(bill.customerName || "-")}</p>
        <p><strong>Phone:</strong> ${escapeHtml(bill.customerPhone || "-")}</p>
        <p><strong>Address:</strong> ${escapeHtml(bill.customerAddress || "-")}</p>
      </div>
      <div class="card">
        <h3>AC Unit Details</h3>
        <p><strong>Brand:</strong> ${escapeHtml(bill.acBrand || "-")}</p>
        <p><strong>Tonnage &amp; Type:</strong> ${escapeHtml(bill.acTonnage || "-")}</p>
        <p><strong>Serial No:</strong> ${escapeHtml(bill.acSerial || "-")}</p>
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th style="width:38px;">#</th>
          <th style="width:120px;">Code / Type</th>
          <th>Description</th>
          <th class="num" style="width:55px;">Qty</th>
          <th class="num" style="width:105px;">Rate (₹)</th>
          <th class="num" style="width:110px;">Amount (₹)</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div class="summary">
      <div class="box">
        <p style="margin:0 0 6px;"><strong>Payment Mode:</strong> ${escapeHtml(bill.paymentMode)} &nbsp;|&nbsp; <strong>Status:</strong> ${escapeHtml(bill.paymentStatus)}</p>
        <p style="margin:0;"><strong>Remarks:</strong> ${escapeHtml(bill.remarks || "-")}</p>
      </div>
      <div class="box">
        <div class="tot-row"><span>Subtotal</span><span>${formatINR(bill.subtotal)}</span></div>
        <div class="tot-row"><span>${discLabel}</span><span>- ${formatINR(bill.discountAmount)}</span></div>
        <div class="tot-row grand"><span>Grand Total</span><span>${formatINR(bill.grandTotal)}</span></div>
        <div class="words">${escapeHtml(numberToIndianWords(bill.grandTotal))}</div>
      </div>
    </div>
    <div class="footer">
      <div>Thank you for trusting us since the late 1990s!</div>
      <div class="sig"><div class="sig-line"></div><span>Authorized Signatory</span></div>
    </div>
  </div>
</body>
</html>`;
}
