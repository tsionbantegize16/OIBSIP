import { CircleCheck, CircleX, TriangleAlert } from "lucide-react";
import { STOCK_LABELS } from "../../utils/stock";

const ICONS = { in: CircleCheck, low: TriangleAlert, out: CircleX };

/** "In Stock (80)" / "Low Stock (12)" / "Out of Stock". */
export default function StockBadge({ status, count, showCount = true }) {
  const Icon = ICONS[status];
  return (
    <span className={`stock-badge stock-${status}`}>
      <Icon size={13} aria-hidden="true" />
      {STOCK_LABELS[status]}
      {showCount && status !== "out" && typeof count === "number" && ` (${count})`}
    </span>
  );
}
