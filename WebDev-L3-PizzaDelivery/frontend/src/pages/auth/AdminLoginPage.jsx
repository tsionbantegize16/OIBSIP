import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Lock, Mail, ShieldCheck } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { getErrorMessage } from "@/shared/api/axiosClient";
import AuthCard from "@/features/auth/components/AuthCard";
import FormField from "@/shared/ui/FormField";
import SubmitButton from "@/shared/ui/SubmitButton";
import Alert from "@/shared/ui/Alert";
import FullPageLoader from "@/shared/ui/FullPageLoader";
import { validateEmail } from "@/features/auth/lib/validation";
import { postLoginPath } from "@/features/auth/lib/redirect";

export default function AdminLoginPage() {
  const { adminLogin, isAuthenticated, isLoading, role, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (isLoading) return <FullPageLoader />;
  if (isAuthenticated && role === "admin") return <Navigate to="/admin/dashboard" replace />;

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {
      email: validateEmail(form.email),
      password: form.password ? "" : "Password is required",
    };
    setErrors(next);
    setApiError("");
    if (Object.values(next).some(Boolean)) return;

    setSubmitting(true);
    try {
      await adminLogin(form.email.trim(), form.password);
      navigate(postLoginPath("admin", location.state?.from), { replace: true });
    } catch (err) {
      const status = err.response?.status;
      setApiError(
        status === 403
          ? "This account does not have admin access. Customers should use the regular sign in."
          : getErrorMessage(err, "Admin sign in failed.")
      );
      setSubmitting(false);
    }
  };

  return (
    <AuthCard
      icon={ShieldCheck}
      variant="admin"
      title="Admin console"
      subtitle="Restricted to Oasis Pizza staff"
      footer={
        <>
          Not an admin? <Link to="/login">Customer sign in</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate>
        {isAuthenticated && role !== "admin" && !apiError && (
          <Alert type="warning">
            You're signed in as a customer ({user?.email}). Sign in with an admin account to
            continue.
          </Alert>
        )}
        {location.state?.expired && !apiError && (
          <Alert type="warning">Your admin session expired. Please sign in again.</Alert>
        )}
        {apiError && <Alert type="error">{apiError}</Alert>}
        <FormField
          label="Admin email"
          type="email"
          icon={Mail}
          autoComplete="username"
          value={form.email}
          onChange={update("email")}
          error={errors.email}
        />
        <FormField
          label="Password"
          type="password"
          icon={Lock}
          autoComplete="current-password"
          value={form.password}
          onChange={update("password")}
          error={errors.password}
        />
        <SubmitButton loading={submitting} loadingText="Signing in…" variant="dark">
          Sign in to admin
        </SubmitButton>
      </form>
    </AuthCard>
  );
}
