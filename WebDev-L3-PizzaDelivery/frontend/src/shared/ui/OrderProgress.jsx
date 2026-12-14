import { Bike, Check, ChefHat, ClipboardList } from "lucide-react";
import { ORDER_FLOW, stageTimes } from "@/domain/orderStatus";
import { formatTime } from "@/shared/lib/format";

const ICONS = {
  "Order Received": ClipboardList,
  "In Kitchen": ChefHat,
  "Sent to Delivery": Bike,
};

/**
 * Order Received -> In Kitchen -> Sent to Delivery.
 * Stages before the current one are "done"; the current one is "active"
 * (the final stage counts as done once reached).
 */
export default function OrderProgress({ order, compact = false }) {
  const current = ORDER_FLOW.indexOf(order.orderStatus);
  const times = stageTimes(order);

  return (
    <ol className={`order-progress${compact ? " compact" : ""}`} aria-label="Order progress">
      {ORDER_FLOW.map((stage, i) => {
        const done = i < current || (i === current && i === ORDER_FLOW.length - 1);
        const active = i === current && !done;
        const state = done ? "done" : active ? "active" : "todo";
        const Icon = ICONS[stage];
        return (
          <li key={stage} className={`progress-step is-${state}`} aria-current={active ? "step" : undefined}>
            <span className="progress-icon" aria-hidden="true">
              {done ? <Check size={compact ? 14 : 18} /> : <Icon size={compact ? 14 : 18} />}
            </span>
            <span className="progress-text">
              <span className="progress-label">{stage}</span>
              {!compact && (
                <span className="progress-time">
                  {i <= current && times[stage] ? formatTime(times[stage]) : state === "todo" ? "Pending" : ""}
                </span>
              )}
              <span className="sr-only">
                {done ? " (completed)" : active ? " (current)" : " (not started)"}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
