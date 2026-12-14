import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Lock, LogIn, Mail } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { getErrorMessage } from "@/shared/api/axiosClient";
import AuthCard from "@/features/auth/components/AuthCard";
import FormField from "@/shared/ui/FormField";
import SubmitButton from "@/shared/ui/SubmitButton";
import Alert from "@/shared/ui/Alert";
import { validateEmail } from "@/features/auth/lib/validation";
import { postLoginPath } from "@/features/auth/lib/redirect";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);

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
      const data = await login(form.email.trim(), form.password);
      // Admins who use this form go to their own dashboard.
      navigate(postLoginPath(data.user.role, location.state?.from), {
        replace: true,
        state: data.message ? { notice: data.message } : undefined,
      });
    } catch (err) {
      setApiError(getErrorMessage(err, "Sign in failed."));
      setSubmitting(false);
    }
  };

  return (
    <AuthCard
      icon={LogIn}
      title="Welcome back"
      subtitle="Sign in to order your pizza"
      footer={
        <div className="footer-links">
          <span>
            New here? <Link to="/register">Create an account</Link>
          </span>
          <Link to="/admin/login" className="muted small">
            Admin sign in
          </Link>
        </div>
      }
    >
      <form onSubmit={handleSubmit} noValidate>
        {location.state?.expired && !apiError && (
          <Alert type="warning">Your session expired. Please sign in again.</Alert>
        )}
        {location.state?.from && !location.state?.expired && !apiError && (
          <Alert type="info">Please sign in to continue.</Alert>
        )}
        {apiError && <Alert type="error">{apiError}</Alert>}
        <FormField
          label="Email"
          type="email"
          icon={Mail}
          autoComplete="email"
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
        <div className="form-row-end">
          <Link to="/forgot-password" className="small">
            Forgot password?
          </Link>
        </div>
        <SubmitButton loading={submitting} loadingText="Signing in…">
          Sign in
        </SubmitButton>
      </form>
    </AuthCard>
  );
}
