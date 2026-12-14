import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { postLoginPath } from "@/features/auth/lib/redirect";
import FullPageLoader from "@/shared/ui/FullPageLoader";

/**
 * Login/register pages: signed-in users go to their dashboard (or the page
 * they were trying to reach - same target LoginPage uses after sign-in).
 */
export default function GuestRoute({ children }) {
  const { isAuthenticated, isLoading, role } = useAuth();
  const location = useLocation();

  if (isLoading) return <FullPageLoader />;
  if (isAuthenticated) {
    return <Navigate to={postLoginPath(role, location.state?.from)} replace />;
  }
  return children ?? <Outlet />;
}
