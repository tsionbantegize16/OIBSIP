import { useState } from "react";
import { LoaderCircle, RotateCcw, Save } from "lucide-react";
import StockBadge from "@/shared/ui/StockBadge";
import { updateInventoryItem } from "@/features/admin/api/adminApi";
import { getErrorMessage } from "@/shared/api/axiosClient";
import { stockStatus } from "@/domain/stock";

const FIELDS = ["stockQty", "lowStockThreshold", "price", "isAvailable"];

const validate = (draft) => {
  const errors = {};
  for (const f of ["stockQty", "lowStockThreshold"]) {
    const n = Number(draft[f]);
    if (draft[f] === "" || !Number.isInteger(n) || n < 0) errors[f] = "Whole number ≥ 0";
  }
  const p = Number(draft.price);
  if (draft.price === "" || Number.isNaN(p) || p < 0) errors.price = "Number ≥ 0";
  return errors;
};

/** One editable ingredient row. Saves only the fields that changed (PATCH). */
export default function InventoryRow({ item, onSaved }) {
  const [draft, setDraft] = useState(null); // null = not editing
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const values = draft ?? item;
  const errors = draft ? validate(draft) : {};
  const changes = draft
    ? Object.fromEntries(
        FIELDS.filter((f) => String(draft[f]) !== String(item[f])).map((f) => [
          f,
          f === "isAvailable" ? draft[f] : Number(draft[f]),
        ])
      )
    : {};
  const dirty = Object.keys(changes).length > 0;

  const edit = (field, value) => {
    setSaved(false);
    setError("");
    setDraft((d) => ({ ...(d ?? item), [field]: value }));
  };

  const restock = (amount) => edit("stockQty", String(Number(values.stockQty || 0) + amount));

  const save = async () => {
    if (!dirty || Object.keys(errors).length) return;
    setBusy(true);
    setError("");
    try {
      const updated = await updateInventoryItem(item._id, changes);
      onSaved(updated);
      setDraft(null);
      setSaved(true);
    } catch (err) {
      setError(getErrorMessage(err, "Could not save."));
    } finally {
      setBusy(false);
    }
  };

  const status = item.isAvailable ? stockStatus(item) : "out";
  const id = (f) => `${f}-${item._id}`;

  return (
    <tr className={`inv-row inv-${status}${dirty ? " is-dirty" : ""}`}>
      <th scope="row">
        <span className="inv-name">{item.name}</span>
        {!item.isAvailable && <span className="muted small"> (hidden from menu)</span>}
      </th>
      <td>
        {item.isAvailable ? (
          <StockBadge status={stockStatus(item)} showCount={false} />
        ) : (
          <span className="stock-badge stock-out">Unavailable</span>
        )}
      </td>
      <td>
        <label className="sr-only" htmlFor={id("stockQty")}>
          Stock for {item.name}
        </label>
        <div className="inv-stock">
          <input
            id={id("stockQty")}
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            className={`text-input num${errors.stockQty ? " invalid" : ""}`}
            value={values.stockQty}
            onChange={(e) => edit("stockQty", e.target.value)}
            disabled={busy}
          />
          <button type="button" className="chip chip-sm" onClick={() => restock(10)} disabled={busy}>
            +10
          </button>
          <button type="button" className="chip chip-sm" onClick={() => restock(50)} disabled={busy}>
            +50
          </button>
        </div>
      </td>
      <td>
        <label className="sr-only" htmlFor={id("lowStockThreshold")}>
          Low-stock threshold for {item.name}
        </label>
        <input
          id={id("lowStockThreshold")}
          type="number"
          min="0"
          step="1"
          inputMode="numeric"
          className={`text-input num${errors.lowStockThreshold ? " invalid" : ""}`}
          value={values.lowStockThreshold}
          onChange={(e) => edit("lowStockThreshold", e.target.value)}
          disabled={busy}
        />
      </td>
      <td>
        <label className="sr-only" htmlFor={id("price")}>
          Price of {item.name} in rupees
        </label>
        <input
          id={id("price")}
          type="number"
          min="0"
          step="1"
          className={`text-input num${errors.price ? " invalid" : ""}`}
          value={values.price}
          onChange={(e) => edit("price", e.target.value)}
          disabled={busy}
        />
      </td>
      <td>
        <label className="switch">
          <input
            type="checkbox"
            checked={values.isAvailable}
            onChange={(e) => edit("isAvailable", e.target.checked)}
            disabled={busy}
          />
          <span className="sr-only">{item.name} available</span>
          <span aria-hidden="true">{values.isAvailable ? "On" : "Off"}</span>
        </label>
      </td>
      <td className="inv-actions">
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={save}
          disabled={!dirty || busy || Object.keys(errors).length > 0}
        >
          {busy ? <LoaderCircle size={15} className="spin" aria-hidden="true" /> : <Save size={15} aria-hidden="true" />}
          Save
        </button>
        {dirty && (
          <button
            type="button"
            className="icon-button"
            onClick={() => setDraft(null)}
            aria-label={`Undo changes to ${item.name}`}
            title="Undo changes"
          >
            <RotateCcw size={15} />
          </button>
        )}
        <span className="inv-feedback small" role="status">
          {error && <span className="text-error">{error}</span>}
          {!error && Object.keys(errors).length > 0 && (
            <span className="text-error">{Object.values(errors)[0]}</span>
          )}
          {saved && !dirty && <span className="text-success">Saved</span>}
        </span>
      </td>
    </tr>
  );
}
