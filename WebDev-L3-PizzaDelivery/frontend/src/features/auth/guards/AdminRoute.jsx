import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import FullPageLoader from "@/shared/ui/FullPageLoader";

/**
 * Admin-only routes. Anyone who is not a logged-in admin (including a
 * logged-in customer) is sent to /admin/login. The backend enforces the
 * same rule on every /api/admin/* request.
 */
export default function AdminRoute({ children }) {
  const { isAuthenticated, isLoading, role } = useAuth();
  const location = useLocation();

  if (isLoading) return <FullPageLoader label="Checking your session…" />;

  if (!isAuthenticated || role !== "admin") {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: location, notAdmin: isAuthenticated && role !== "admin" }}
      />
    );
  }

  return children ?? <Outlet />;
}
