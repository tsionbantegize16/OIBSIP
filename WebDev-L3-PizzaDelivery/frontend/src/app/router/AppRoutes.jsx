import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import ProtectedRoute from "@/features/auth/guards/ProtectedRoute";
import AdminRoute from "@/features/auth/guards/AdminRoute";
import GuestRoute from "@/features/auth/guards/GuestRoute";
import FullPageLoader from "@/shared/ui/FullPageLoader";
import { PATHS } from "./paths";

// Each page is its own chunk: visitors only download the screens they open.
const HomePage = lazy(() => import("@/pages/public/HomePage"));
const NotFoundPage = lazy(() => import("@/pages/public/NotFoundPage"));
const RegisterPage = lazy(() => import("@/pages/auth/RegisterPage"));
const LoginPage = lazy(() => import("@/pages/auth/LoginPage"));
const ForgotPasswordPage = lazy(() => import("@/pages/auth/ForgotPasswordPage"));
const VerifyEmailPage = lazy(() => import("@/pages/auth/VerifyEmailPage"));
const ResetPasswordPage = lazy(() => import("@/pages/auth/ResetPasswordPage"));
const AdminLoginPage = lazy(() => import("@/pages/auth/AdminLoginPage"));
const ProfilePage = lazy(() => import("@/pages/account/ProfilePage"));
const UserDashboardPage = lazy(() => import("@/pages/customer/UserDashboardPage"));
const OrderSummaryPage = lazy(() => import("@/pages/customer/OrderSummaryPage"));
const MyOrdersPage = lazy(() => import("@/pages/customer/MyOrdersPage"));
const AdminDashboardPage = lazy(() => import("@/pages/admin/AdminDashboardPage"));
const AdminOrdersPage = lazy(() => import("@/pages/admin/AdminOrdersPage"));
const AdminInventoryPage = lazy(() => import("@/pages/admin/AdminInventoryPage"));
const AdminMenuPage = lazy(() => import("@/pages/admin/AdminMenuPage"));

// "/" is the public landing page for guests; signed-in users go to their dashboard.
function HomeRedirect() {
  const { isAuthenticated, isLoading, role } = useAuth();
  if (isLoading) return <FullPageLoader />;
  if (!isAuthenticated) return <HomePage />;
  return <Navigate to={role === "admin" ? PATHS.adminDashboard : PATHS.dashboard} replace />;
}

/** The route table: which page renders at which URL, and who may see it. */
export default function AppRoutes() {
  return (
    <Suspense fallback={<FullPageLoader label="Loading page…" />}>
      <Routes>
        <Route path={PATHS.home} element={<HomeRedirect />} />
        <Route path={PATHS.menu} element={<HomePage />} />

        {/* Guests only (signed-in users are sent to their dashboard) */}
        <Route element={<GuestRoute />}>
          <Route path={PATHS.register} element={<RegisterPage />} />
          <Route path={PATHS.login} element={<LoginPage />} />
          <Route path={PATHS.forgotPassword} element={<ForgotPasswordPage />} />
        </Route>

        {/* Open to everyone: these come from email links */}
        <Route path={PATHS.verifyEmail} element={<VerifyEmailPage />} />
        <Route path={PATHS.resetPassword} element={<ResetPasswordPage />} />
        <Route path={PATHS.adminLogin} element={<AdminLoginPage />} />

        {/* Any signed-in user (customer or admin) */}
        <Route element={<ProtectedRoute allowAdmin />}>
          <Route path={PATHS.profile} element={<ProfilePage />} />
        </Route>

        {/* Customers */}
        <Route element={<ProtectedRoute />}>
          <Route path={PATHS.dashboard} element={<UserDashboardPage />} />
          <Route path={PATHS.orderSummary} element={<OrderSummaryPage />} />
          <Route path={PATHS.myOrders} element={<MyOrdersPage />} />
        </Route>

        {/* Admins */}
        <Route element={<AdminRoute />}>
          <Route path={PATHS.adminDashboard} element={<AdminDashboardPage />} />
          <Route path={PATHS.adminOrders} element={<AdminOrdersPage />} />
          <Route path={PATHS.adminInventory} element={<AdminInventoryPage />} />
          <Route path={PATHS.adminMenu} element={<AdminMenuPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
