import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import LiveOrdersSection from "@/features/tracking/components/LiveOrdersSection";

// /orders: full order history with live status tracking.
export default function MyOrdersPage() {
  return (
    <main className="dashboard narrow">
      <Link to="/dashboard" className="back-link">
        <ArrowLeft size={16} aria-hidden="true" /> Back to menu
      </Link>
      <LiveOrdersSection variant="page" />
    </main>
  );
}
