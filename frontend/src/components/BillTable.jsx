import { formatINR } from "../utils/format";

export default function BillTable({
  rows,
  services,
  onAddServiceRow,
  onAddCustomRow,
  onUpdateRow,
  onRemoveRow,
}) {
  const handleServiceSelect = (idx, code) => {
    const match = services.find((s) => s.code === code);
    onUpdateRow(idx, {
      code,
      description: match ? match.name : rows[idx].description,
      rate: match ? Number(match.price) || 0 : rows[idx].rate,
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#0f4c81]">Services &amp; Charges</h2>
        <div className="no-print flex gap-2">
          <button
            type="button"
            onClick={onAddServiceRow}
            className="px-2.5 py-1 rounded text-xs font-semibold bg-[#0f4c81] text-white hover:opacity-90"
          >
            + Add Service Row
          </button>
          <button
            type="button"
            onClick={onAddCustomRow}
            className="px-2.5 py-1 rounded text-xs font-semibold bg-slate-200 text-slate-800 hover:bg-slate-300"
          >
            + Add Custom Line
          </button>
        </div>
      </div>

      <div className="overflow-x-auto border border-slate-300 rounded-md">
        <table className="w-full text-xs border-collapse min-w-[600px]">
          <thead>
            <tr className="bg-[#e8f1f8] text-[#0f4c81] border-b border-slate-300">
              <th className="p-2 text-left w-8">#</th>
              <th className="p-2 text-left w-52">Service Code / Type</th>
              <th className="p-2 text-left">Description</th>
              <th className="p-2 text-right w-16">Qty</th>
              <th className="p-2 text-right w-24">Rate (₹)</th>
              <th className="p-2 text-right w-28">Amount (₹)</th>
              <th className="no-print p-2 w-8"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {rows.map((row, idx) => {
              const amount = (Number(row.qty) || 0) * (Number(row.rate) || 0);
              return (
                <tr key={idx}>
                  <td className="p-2 text-slate-500">{idx + 1}</td>
                  <td className="p-2">
                    {row.type === "service" ? (
                      <select
                        value={row.code}
                        onChange={(e) => handleServiceSelect(idx, e.target.value)}
                        className="w-full px-2 py-1 rounded border border-slate-300 bg-white text-slate-800 text-xs"
                      >
                        <option value="">-- Select Service --</option>
                        {services.map((s) => (
                          <option key={s.code} value={s.code}>
                            {s.code} — {s.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                        Custom Line
                      </span>
                    )}
                  </td>
                  <td className="p-2">
                    <input
                      type="text"
                      value={row.description}
                      onChange={(e) => onUpdateRow(idx, { description: e.target.value })}
                      placeholder={
                        row.type === "service"
                          ? "Auto-filled or edit description"
                          : "Type spare part or extra work..."
                      }
                      className="w-full px-2 py-1 rounded border border-slate-300 bg-white text-slate-800 text-xs"
                    />
                  </td>
                  <td className="p-2">
                    <input
                      type="number"
                      min="1"
                      value={row.qty}
                      onChange={(e) => onUpdateRow(idx, { qty: Math.max(0, Number(e.target.value) || 0) })}
                      className="w-full px-2 py-1 rounded border border-slate-300 bg-white text-slate-800 text-xs text-right"
                    />
                  </td>
                  <td className="p-2">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={row.rate}
                      onChange={(e) => onUpdateRow(idx, { rate: Math.max(0, Number(e.target.value) || 0) })}
                      className="w-full px-2 py-1 rounded border border-slate-300 bg-white text-slate-800 text-xs text-right"
                    />
                  </td>
                  <td className="p-2 text-right font-mono font-semibold text-slate-800">
                    {formatINR(amount)}
                  </td>
                  <td className="no-print p-2 text-center">
                    <button
                      type="button"
                      onClick={() => onRemoveRow(idx)}
                      title="Remove row"
                      className="text-red-600 font-bold text-base leading-none hover:text-red-800"
                    >
                      &times;
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
