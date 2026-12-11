import { useState } from "react";
import { formatINR } from "../utils/format";

export default function SavedBillsTab({ bills, onLoadBill, onDeleteBill }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const filtered = bills.filter(
    (b) =>
      !q ||
      (b.billNumber || "").toLowerCase().includes(q) ||
      (b.customerName || "").toLowerCase().includes(q) ||
      (b.customerPhone || "").toLowerCase().includes(q)
  );

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-slate-800">Saved Bills</h2>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by Bill No, Name, or Phone..."
          className="w-full sm:w-72 px-3 py-1.5 rounded border border-slate-300 bg-slate-50 text-slate-800 text-xs"
        />
      </div>

      {filtered.length === 0 ? (
        <p className="text-xs text-slate-500 text-center py-6">No matching bills found.</p>
      ) : (
        <div className="space-y-2">
          {filtered.map((b) => (
            <div
              key={b.billNumber}
              className="flex flex-wrap items-center justify-between gap-2 p-3 rounded border border-slate-200 bg-slate-50 text-xs"
            >
              <div>
                <div className="font-bold text-slate-800">
                  {b.billNumber} — {b.customerName}{" "}
                  <span className="font-mono text-[#0f4c81]">({formatINR(b.grandTotal)})</span>
                </div>
                <div className="text-slate-500">
                  {b.date} &bull; {b.customerPhone || "No phone"} &bull; {b.paymentMode} ({b.paymentStatus})
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onLoadBill(b)}
                  className="px-2.5 py-1 rounded bg-[#0f4c81] text-white font-semibold hover:opacity-90"
                >
                  Open in Editor
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteBill(b.billNumber)}
                  className="px-2.5 py-1 rounded bg-red-600 text-white font-semibold hover:bg-red-700"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
