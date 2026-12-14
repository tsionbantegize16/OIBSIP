import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import FullPageLoader from "@/shared/ui/FullPageLoader";

/**
 * Customer-only routes.
 * - Not logged in  -> /login (remembers where the user wanted to go)
 * - Admin          -> /admin/dashboard (customer pages are for ordering;
 *                     pass allowAdmin to let admins in)
 */
export default function ProtectedRoute({ allowAdmin = false, children }) {
  const { isAuthenticated, isLoading, role } = useAuth();
  const location = useLocation();

  if (isLoading) return <FullPageLoader label="Checking your session…" />;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (role === "admin" && !allowAdmin) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return children ?? <Outlet />;
}
