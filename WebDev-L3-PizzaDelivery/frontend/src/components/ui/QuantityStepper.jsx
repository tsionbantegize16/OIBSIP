import { Minus, Plus } from "lucide-react";

/** − [n] + control. Disables the buttons at min/max. */
export default function QuantityStepper({ value, onChange, min = 1, max = 20, label = "Quantity", size = "md" }) {
  const canDec = value > min;
  const canInc = value < max;
  return (
    <div className={`stepper stepper-${size}`} role="group" aria-label={label}>
      <button
        type="button"
        onClick={() => canDec && onChange(value - 1)}
        disabled={!canDec}
        aria-label={`Decrease ${label.toLowerCase()}`}
      >
        <Minus size={16} aria-hidden="true" />
      </button>
      <output aria-live="polite" aria-label={label}>
        {value}
      </output>
      <button
        type="button"
        onClick={() => canInc && onChange(value + 1)}
        disabled={!canInc}
        aria-label={`Increase ${label.toLowerCase()}`}
      >
        <Plus size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
