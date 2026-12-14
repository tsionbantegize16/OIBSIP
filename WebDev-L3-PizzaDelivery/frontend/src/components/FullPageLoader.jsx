import { LoaderCircle } from "lucide-react";

export default function FullPageLoader({ label = "Loading…" }) {
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <LoaderCircle className="spin" size={32} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
