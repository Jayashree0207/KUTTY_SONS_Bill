import { SHOP_CONFIG } from "../data/defaults";

export default function ShopHeader({ billNumber, date, onBillNumberChange, onDateChange }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b-2 border-[#0f4c81]">
      <div className="flex items-center gap-3.5">
        <svg viewBox="0 0 64 64" width="54" height="54" className="shrink-0" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="12" fill="#0F4C81" />
          <rect x="12" y="16" width="40" height="20" rx="4" fill="#FFFFFF" />
          <line x1="16" y1="28" x2="48" y2="28" stroke="#0F4C81" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="45" cy="22" r="2" fill="#0EA5E9" />
          <path d="M22 42C22 45 20 47 20 50M32 42C32 45 30 47 30 50M42 42C42 45 40 47 40 50" stroke="#7DD3FC" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#0f4c81] tracking-tight">{SHOP_CONFIG.name}</h1>
          <p className="text-xs font-semibold text-sky-700">{SHOP_CONFIG.heritage}</p>
          <p className="text-xs text-slate-500">
            {SHOP_CONFIG.address} &bull; Ph: {SHOP_CONFIG.phone}
          </p>
        </div>
      </div>

      <div className="sm:text-right space-y-1.5">
        <div className="text-base font-extrabold tracking-wider text-[#0f4c81]">SERVICE BILL</div>
        <div className="flex sm:justify-end items-center gap-2 text-xs">
          <label htmlFor="bill-no" className="text-slate-500 font-semibold">Bill No:</label>
          <input
            id="bill-no"
            type="text"
            value={billNumber}
            onChange={(e) => onBillNumberChange(e.target.value)}
            className="w-28 px-2 py-1 rounded border border-slate-300 bg-white text-slate-800 text-xs font-semibold sm:text-right"
          />
        </div>
        <div className="flex sm:justify-end items-center gap-2 text-xs">
          <label htmlFor="bill-date" className="text-slate-500 font-semibold">Date:</label>
          <input
            id="bill-date"
            type="date"
            value={date}
            onChange={(e) => onDateChange(e.target.value)}
            className="w-32 px-2 py-1 rounded border border-slate-300 bg-white text-slate-800 text-xs font-semibold"
          />
        </div>
      </div>
    </div>
  );
}
