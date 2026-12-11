import { useEffect, useState } from "react";
import BillTable from "./components/BillTable";
import ManageServicesTab from "./components/ManageServicesTab";
import SavedBillsTab from "./components/SavedBillsTab";
import ShopHeader from "./components/ShopHeader";
import {
  createService,
  deleteBill,
  deleteService,
  fetchBills,
  fetchServices,
  saveBill,
  updateService,
} from "./api/client";
import { buildStandaloneBillHtml, formatINR, numberToIndianWords } from "./utils/format";

const todayStr = () => new Date().toISOString().slice(0, 10);

function getNextBillNo(bills) {
  let maxNum = 0;
  for (const b of bills) {
    const m = String(b.billNumber || "").match(/(\d+)$/);
    if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
  }
  return "BILL-" + String(maxNum + 1).padStart(3, "0");
}

export default function App() {
  const [activeTab, setActiveTab] = useState("new-bill");
  const [toastMsg, setToastMsg] = useState("");

  const [services, setServices] = useState([]);
  const [savedBills, setSavedBills] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [billNumber, setBillNumber] = useState("BILL-001");
  const [date, setDate] = useState(todayStr);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [acBrand, setAcBrand] = useState("");
  const [acTonnage, setAcTonnage] = useState("");
  const [acSerial, setAcSerial] = useState("");
  const [rows, setRows] = useState([
    { type: "service", code: "AC-GEN-01", description: "General Service (Split / Window)", qty: 1, rate: 500 },
  ]);
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [paymentStatus, setPaymentStatus] = useState("Paid");
  const [remarks, setRemarks] = useState("");
  const [discountType, setDiscountType] = useState("flat");
  const [discountValue, setDiscountValue] = useState(0);
  const [discountNote, setDiscountNote] = useState("");

  useEffect(() => {
    let active = true;
    async function loadInitialData() {
      try {
        const [svcList, billList] = await Promise.all([fetchServices(), fetchBills()]);
        if (!active) return;
        setServices(svcList);
        setSavedBills(billList);
        setBillNumber(getNextBillNo(billList));
      } catch (err) {
        if (!active) return;
        setToastMsg(`Failed to load data: ${err.message}`);
      } finally {
        if (active) setIsLoading(false);
      }
    }
    loadInitialData();
    return () => {
      active = false;
    };
  }, []);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 3000);
  };

  const subtotal = rows.reduce((sum, r) => sum + (Number(r.qty) || 0) * (Number(r.rate) || 0), 0);
  const discVal = Math.max(0, Number(discountValue) || 0);
  const discountAmount =
    discountType === "percent" ? Math.min(subtotal, (subtotal * discVal) / 100) : Math.min(subtotal, discVal);
  const grandTotal = Math.max(0, subtotal - discountAmount);

  const buildBillObject = () => ({
    billNumber: billNumber.trim() || getNextBillNo(savedBills),
    date,
    customerName: customerName.trim(),
    customerPhone: customerPhone.trim(),
    customerAddress: customerAddress.trim(),
    acBrand: acBrand.trim(),
    acTonnage: acTonnage.trim(),
    acSerial: acSerial.trim(),
    items: rows.map((r) => ({ ...r })),
    subtotal,
    discountType,
    discountValue: discVal,
    discountAmount,
    discountNote: discountNote.trim(),
    grandTotal,
    paymentMode,
    paymentStatus,
    remarks: remarks.trim(),
  });

  const handleReset = () => {
    setBillNumber(getNextBillNo(savedBills));
    setDate(todayStr());
    setCustomerName("");
    setCustomerPhone("");
    setCustomerAddress("");
    setAcBrand("");
    setAcTonnage("");
    setAcSerial("");
    setRows([{ type: "service", code: "", description: "", qty: 1, rate: 0 }]);
    setPaymentMode("Cash");
    setPaymentStatus("Paid");
    setRemarks("");
    setDiscountType("flat");
    setDiscountValue(0);
    setDiscountNote("");
    showToast("Started a fresh bill");
  };

  const handleSaveBill = async () => {
    const bill = buildBillObject();
    if (!bill.customerName) {
      showToast("Please enter Customer Name first");
      return;
    }
    try {
      const saved = await saveBill(bill);
      setSavedBills((prev) => [saved, ...prev.filter((b) => b.billNumber !== saved.billNumber)]);
      setBillNumber(saved.billNumber);
      showToast(`Saved ${saved.billNumber}`);
    } catch (err) {
      showToast(`Save failed: ${err.message}`);
    }
  };

  const handleDownloadHtml = () => {
    const bill = buildBillObject();
    const html = buildStandaloneBillHtml(bill);
    const blob = new Blob([html], { type: "text/html" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    const safeCust = (bill.customerName || "Customer").replace(/[^A-Za-z0-9_-]+/g, "_");
    a.download = `${bill.billNumber}_${safeCust}_${bill.date}.html`;
    a.click();
    showToast(`Downloaded ${a.download}`);
  };

  const handleLoadBill = (b) => {
    setBillNumber(b.billNumber || "");
    setDate(b.date || todayStr());
    setCustomerName(b.customerName || "");
    setCustomerPhone(b.customerPhone || "");
    setCustomerAddress(b.customerAddress || "");
    setAcBrand(b.acBrand || "");
    setAcTonnage(b.acTonnage || "");
    setAcSerial(b.acSerial || "");
    setRows((b.items || []).map((i) => ({ ...i })));
    setPaymentMode(b.paymentMode || "Cash");
    setPaymentStatus(b.paymentStatus || "Paid");
    setRemarks(b.remarks || "");
    setDiscountType(b.discountType || "flat");
    setDiscountValue(b.discountValue || 0);
    setDiscountNote(b.discountNote || "");
    setActiveTab("new-bill");
    showToast(`Loaded ${b.billNumber}`);
  };

  const handleDeleteBill = async (billNo) => {
    try {
      await deleteBill(billNo);
      setSavedBills((prev) => prev.filter((b) => b.billNumber !== billNo));
      showToast(`Deleted ${billNo}`);
    } catch (err) {
      showToast(`Delete failed: ${err.message}`);
    }
  };

  const handleAddService = async (service) => {
    try {
      const created = await createService(service);
      setServices((prev) => [...prev, created]);
      showToast(`Added ${created.code}`);
      return true;
    } catch (err) {
      showToast(`Add service failed: ${err.message}`);
      return false;
    }
  };

  const handleUpdateServiceLocal = (id, patch) => {
    setServices((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const handleCommitService = async (service) => {
    try {
      const updated = await updateService(service.id, service);
      setServices((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    } catch (err) {
      showToast(`Update failed: ${err.message}`);
      const fresh = await fetchServices().catch(() => null);
      if (fresh) setServices(fresh);
    }
  };

  const handleDeleteService = async (id) => {
    try {
      await deleteService(id);
      setServices((prev) => prev.filter((s) => s.id !== id));
      showToast("Deleted service");
    } catch (err) {
      showToast(`Delete failed: ${err.message}`);
    }
  };

  const handleUpdateRow = (idx, patch) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const handleRemoveRow = (idx) => {
    setRows((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      return next.length ? next : [{ type: "service", code: "", description: "", qty: 1, rate: 0 }];
    });
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      {/* Top Navigation */}
      <header className="no-print sticky top-0 z-20 bg-slate-900 text-white border-b border-slate-700 px-4 py-3 shadow-sm">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm tracking-tight">Kutty&amp;Sons Billing</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-sky-300">React UI &bull; INR (₹)</span>
          </div>
          <nav className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "new-bill", label: "New Bill" },
              { id: "saved-bills", label: `Saved Bills (${savedBills.length})` },
              { id: "manage-services", label: "Manage Services" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                  activeTab === tab.id
                    ? "bg-[#0f4c81] text-white"
                    : "bg-slate-800 text-slate-200 hover:bg-slate-700"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {toastMsg && (
        <div className="no-print fixed bottom-4 right-4 z-50 px-4 py-2.5 rounded-lg text-xs font-semibold bg-slate-900 text-white shadow-lg">
          {toastMsg}
        </div>
      )}

      <main className="max-w-5xl mx-auto p-3 sm:p-5 space-y-4">
        {isLoading && (
          <div className="bg-white border border-slate-200 rounded-lg p-6 text-center text-xs text-slate-500 shadow-sm">
            Loading services and bills from server...
          </div>
        )}

        {!isLoading && activeTab === "new-bill" && (
          <section className="space-y-3">
            <div className="no-print flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-500">
                Select a service code to auto-fill ₹ cost, or add custom typed lines.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-3 py-1.5 rounded-md text-xs font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                >
                  + New Bill
                </button>
                <button
                  type="button"
                  onClick={handleSaveBill}
                  className="px-3 py-1.5 rounded-md text-xs font-semibold bg-[#0f4c81] text-white hover:opacity-90"
                >
                  Save Bill
                </button>
                <button
                  type="button"
                  onClick={handleDownloadHtml}
                  className="px-3 py-1.5 rounded-md text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  Download Printable HTML
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-md text-xs font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                >
                  Print A4
                </button>
              </div>
            </div>

            <div id="bill-sheet" className="bg-white border border-slate-200 rounded-lg p-4 sm:p-7 space-y-5 shadow-sm">
              <ShopHeader
                billNumber={billNumber}
                date={date}
                onBillNumberChange={setBillNumber}
                onDateChange={setDate}
              />

              {/* Customer & AC Unit Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-md border border-slate-200 bg-slate-50 space-y-2.5">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#0f4c81]">Customer Details</h2>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">
                      Customer Name <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g., Ravi Kumar"
                      className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-slate-800 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Contact Number</label>
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="e.g., 9876543210"
                      maxLength={15}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-slate-800 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Address</label>
                    <textarea
                      rows={2}
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                      placeholder="House/Flat No, Street, Area"
                      className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-slate-800 text-xs"
                    />
                  </div>
                </div>

                <div className="p-3.5 rounded-md border border-slate-200 bg-slate-50 space-y-2.5">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#0f4c81]">AC Unit Details</h2>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">AC Brand</label>
                    <input
                      type="text"
                      value={acBrand}
                      onChange={(e) => setAcBrand(e.target.value)}
                      placeholder="e.g., Daikin, LG, Voltas, Blue Star"
                      className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-slate-800 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Tonnage &amp; Type</label>
                    <input
                      type="text"
                      value={acTonnage}
                      onChange={(e) => setAcTonnage(e.target.value)}
                      placeholder="e.g., 1.5 Ton Split / 1.0 Ton Window"
                      className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-slate-800 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Serial Number (Optional)</label>
                    <input
                      type="text"
                      value={acSerial}
                      onChange={(e) => setAcSerial(e.target.value)}
                      placeholder="Indoor / Outdoor unit serial no."
                      className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-slate-800 text-xs"
                    />
                  </div>
                </div>
              </div>

              <BillTable
                rows={rows}
                services={services}
                onAddServiceRow={() =>
                  setRows((prev) => [...prev, { type: "service", code: "", description: "", qty: 1, rate: 0 }])
                }
                onAddCustomRow={() =>
                  setRows((prev) => [...prev, { type: "custom", code: "", description: "", qty: 1, rate: 0 }])
                }
                onUpdateRow={handleUpdateRow}
                onRemoveRow={handleRemoveRow}
              />

              {/* Totals & Payment */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-md border border-slate-200 bg-slate-50 space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1">Payment Mode</label>
                      <select
                        value={paymentMode}
                        onChange={(e) => setPaymentMode(e.target.value)}
                        className="w-full px-2 py-1.5 rounded border border-slate-300 bg-white text-slate-800 text-xs"
                      >
                        <option value="Cash">Cash</option>
                        <option value="UPI">UPI (GPay / PhonePe)</option>
                        <option value="Card">Card</option>
                        <option value="Bank Transfer">Bank Transfer</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1">Payment Status</label>
                      <select
                        value={paymentStatus}
                        onChange={(e) => setPaymentStatus(e.target.value)}
                        className="w-full px-2 py-1.5 rounded border border-slate-300 bg-white text-slate-800 text-xs"
                      >
                        <option value="Paid">Paid</option>
                        <option value="Pending">Pending / Unpaid</option>
                        <option value="Partial">Partially Paid</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Remarks / Warranty Notes</label>
                    <textarea
                      rows={2}
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="e.g., 30-day service warranty, next service due in 4 months"
                      className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-slate-800 text-xs"
                    />
                  </div>
                </div>

                <div className="p-3.5 rounded-md border border-slate-200 bg-slate-50 space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-semibold">Subtotal</span>
                    <span className="font-mono font-semibold">{formatINR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between items-center gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-500 font-semibold">Discount</span>
                      <select
                        value={discountType}
                        onChange={(e) => setDiscountType(e.target.value)}
                        className="px-1.5 py-0.5 rounded border border-slate-300 bg-white text-slate-800 text-xs"
                      >
                        <option value="flat">₹</option>
                        <option value="percent">%</option>
                      </select>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={discountValue}
                        onChange={(e) => setDiscountValue(e.target.value)}
                        className="w-16 px-1.5 py-0.5 rounded border border-slate-300 bg-white text-slate-800 text-xs text-right"
                      />
                    </div>
                    <span className="font-mono text-red-600">- {formatINR(discountAmount)}</span>
                  </div>
                  <div>
                    <input
                      type="text"
                      value={discountNote}
                      onChange={(e) => setDiscountNote(e.target.value)}
                      placeholder="Discount reason (e.g., Regular Customer / Bulk Order)"
                      className="w-full px-2 py-1 rounded border border-slate-300 bg-white text-slate-800 text-xs"
                    />
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t-2 border-[#0f4c81] text-sm font-extrabold">
                    <span>Grand Total</span>
                    <span className="font-mono text-[#0f4c81]">{formatINR(grandTotal)}</span>
                  </div>
                  <div className="text-right text-xs italic text-slate-500">
                    {numberToIndianWords(grandTotal)}
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-4 border-t border-dashed border-slate-300 text-xs text-slate-500">
                <div className="font-semibold">Thank you for trusting us since the late 1990s!</div>
                <div className="w-40 text-center">
                  <div className="h-7 border-b border-slate-700 mb-1"></div>
                  <span>Authorized Signatory</span>
                </div>
              </div>
            </div>
          </section>
        )}

        {!isLoading && activeTab === "saved-bills" && (
          <SavedBillsTab bills={savedBills} onLoadBill={handleLoadBill} onDeleteBill={handleDeleteBill} />
        )}

        {!isLoading && activeTab === "manage-services" && (
          <ManageServicesTab
            services={services}
            onAddService={handleAddService}
            onUpdateServiceLocal={handleUpdateServiceLocal}
            onCommitService={handleCommitService}
            onDeleteService={handleDeleteService}
          />
        )}
      </main>
    </div>
  );
}
