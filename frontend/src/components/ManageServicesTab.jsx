import { useState } from "react";

export default function ManageServicesTab({
  services,
  onAddService,
  onUpdateServiceLocal,
  onCommitService,
  onDeleteService,
}) {
  const [newCode, setNewCode] = useState("");
  const [newName, setNewName] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newCode.trim() || !newName.trim() || submitting) return;
    setSubmitting(true);
    const ok = await onAddService({
      code: newCode.trim(),
      name: newName.trim(),
      price: Number(newPrice) || 0,
    });
    setSubmitting(false);
    if (ok) {
      setNewCode("");
      setNewName("");
      setNewPrice("");
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 shadow-sm">
      <h2 className="text-sm font-bold text-slate-800">Manage Service Codes &amp; Default Prices (₹)</h2>
      <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
        <input
          type="text"
          value={newCode}
          onChange={(e) => setNewCode(e.target.value)}
          placeholder="Code (e.g., AC-PIP-10)"
          required
          className="px-2.5 py-1.5 rounded border border-slate-300 bg-slate-50 text-slate-800 text-xs"
        />
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Service Name"
          required
          className="sm:col-span-2 px-2.5 py-1.5 rounded border border-slate-300 bg-slate-50 text-slate-800 text-xs"
        />
        <div className="flex gap-2">
          <input
            type="number"
            min="0"
            value={newPrice}
            onChange={(e) => setNewPrice(e.target.value)}
            placeholder="₹ Price"
            required
            className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-slate-50 text-slate-800 text-xs"
          />
          <button
            type="submit"
            disabled={submitting}
            className="px-3 py-1.5 rounded text-xs font-semibold bg-[#0f4c81] text-white shrink-0 hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? "Adding..." : "+ Add"}
          </button>
        </div>
      </form>

      <div className="overflow-x-auto border border-slate-200 rounded-md">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <th className="p-2 text-left w-36">Service Code</th>
              <th className="p-2 text-left">Service Name</th>
              <th className="p-2 text-right w-28">Default Rate (₹)</th>
              <th className="p-2 text-center w-16">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {services.map((s) => (
              <tr key={s.id}>
                <td className="p-2">
                  <input
                    type="text"
                    value={s.code}
                    onChange={(e) => onUpdateServiceLocal(s.id, { code: e.target.value })}
                    onBlur={() => onCommitService(s)}
                    className="w-full px-2 py-1 rounded border border-slate-300 bg-white text-slate-800 text-xs"
                  />
                </td>
                <td className="p-2">
                  <input
                    type="text"
                    value={s.name}
                    onChange={(e) => onUpdateServiceLocal(s.id, { name: e.target.value })}
                    onBlur={() => onCommitService(s)}
                    className="w-full px-2 py-1 rounded border border-slate-300 bg-white text-slate-800 text-xs"
                  />
                </td>
                <td className="p-2">
                  <input
                    type="number"
                    min="0"
                    value={s.price}
                    onChange={(e) => onUpdateServiceLocal(s.id, { price: Number(e.target.value) || 0 })}
                    onBlur={() => onCommitService(s)}
                    className="w-full px-2 py-1 rounded border border-slate-300 bg-white text-slate-800 text-xs text-right"
                  />
                </td>
                <td className="p-2 text-center">
                  <button
                    type="button"
                    onClick={() => onDeleteService(s.id)}
                    className="text-red-600 font-bold hover:text-red-800"
                  >
                    Del
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
