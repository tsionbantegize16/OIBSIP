import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { OrderDraftProvider } from "./context/OrderDraftContext";
import { useAuth } from "./hooks/useAuth";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";
import GuestRoute from "./components/GuestRoute";
import FullPageLoader from "./components/FullPageLoader";
import RegisterPage from "./pages/RegisterPage";
import VerifyEmailPage from "./pages/VerifyEmailPage";
import LoginPage from "./pages/LoginPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import AdminLoginPage from "./pages/AdminLoginPage";
import UserDashboardPage from "./pages/UserDashboardPage";
import OrderSummaryPage from "./pages/OrderSummaryPage";
import MyOrdersPage from "./pages/MyOrdersPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import AdminOrdersPage from "./pages/AdminOrdersPage";
import AdminInventoryPage from "./pages/AdminInventoryPage";
import NotFoundPage from "./pages/NotFoundPage";
import HomePage from "./pages/HomePage";
import ProfilePage from "./pages/ProfilePage";
import AdminMenuPage from "./pages/AdminMenuPage";

// "/" is the public landing page for guests; signed-in users go to their dashboard.
function HomeRedirect() {
  const { isAuthenticated, isLoading, role } = useAuth();
  if (isLoading) return <FullPageLoader />;
  if (!isAuthenticated) return <HomePage />;
  return <Navigate to={role === "admin" ? "/admin/dashboard" : "/dashboard"} replace />;
}

// One order draft per signed-in user (re-mounts when the user changes).
function DraftScope({ children }) {
  const { user } = useAuth();
  const userId = user?.id || user?._id || null;
  return (
    <OrderDraftProvider key={userId || "guest"} userId={userId}>
      {children}
    </OrderDraftProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <DraftScope>
          <Navbar />
          <Routes>
            <Route path="/" element={<HomeRedirect />} />

            {/* Guests only (signed-in users are sent to their dashboard) */}
            <Route element={<GuestRoute />}>
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            </Route>

            {/* Open to everyone: these come from email links */}
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/menu" element={<HomePage />} />
            <Route
              path="/profile"
              element={
                <ProtectedRoute allowAdmin>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />

            {/* Customers */}
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<UserDashboardPage />} />
              <Route path="/order-summary" element={<OrderSummaryPage />} />
              <Route path="/orders" element={<MyOrdersPage />} />
            </Route>

            {/* Admins */}
            <Route element={<AdminRoute />}>
              <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
              <Route path="/admin/orders" element={<AdminOrdersPage />} />
              <Route path="/admin/inventory" element={<AdminInventoryPage />} />
              <Route path="/admin/menu" element={<AdminMenuPage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </DraftScope>
      </AuthProvider>
    </BrowserRouter>
  );
}
