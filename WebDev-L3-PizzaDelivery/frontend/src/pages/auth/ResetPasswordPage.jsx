import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { KeyRound, Lock } from "lucide-react";
import { authApi } from "@/features/auth/api/authApi";
import { getErrorMessage } from "@/shared/api/axiosClient";
import AuthCard from "@/features/auth/components/AuthCard";
import FormField from "@/shared/ui/FormField";
import SubmitButton from "@/shared/ui/SubmitButton";
import Alert from "@/shared/ui/Alert";
import PasswordChecklist from "@/features/auth/components/PasswordChecklist";
import { validatePassword, validateConfirm } from "@/features/auth/lib/validation";

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const urlToken = params.get("token") || "";

  const [form, setForm] = useState({ token: urlToken, password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {
      token: form.token.trim() ? "" : "Reset token is required",
      password: validatePassword(form.password),
      confirm: validateConfirm(form.password, form.confirm),
    };
    setErrors(next);
    setApiError("");
    if (Object.values(next).some(Boolean)) return;

    setSubmitting(true);
    try {
      const data = await authApi.resetPassword(form.token.trim(), form.password);
      setSuccessMessage(data.message);
    } catch (err) {
      setApiError(getErrorMessage(err, "Could not reset your password."));
    } finally {
      setSubmitting(false);
    }
  };

  if (successMessage) {
    return (
      <AuthCard icon={KeyRound} title="Password updated">
        <Alert type="success" title="All done">
          {successMessage}
        </Alert>
        <Link to="/login" className="btn btn-primary btn-block">
          Sign in with your new password
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      icon={KeyRound}
      title="Set a new password"
      subtitle={urlToken ? "Choose a new password for your account" : "Paste the token from your reset email"}
      footer={
        <>
          Link expired? <Link to="/forgot-password">Request a new one</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate>
        {apiError && <Alert type="error">{apiError}</Alert>}
        {!urlToken && (
          <FormField
            label="Reset token"
            icon={KeyRound}
            value={form.token}
            onChange={update("token")}
            error={errors.token}
            hint="The long code after ?token= in the reset link"
            autoComplete="off"
            spellCheck={false}
          />
        )}
        {urlToken && errors.token && <Alert type="error">{errors.token}</Alert>}
        <FormField
          label="New password"
          type="password"
          icon={Lock}
          autoComplete="new-password"
          value={form.password}
          onChange={update("password")}
          error={errors.password}
        />
        <PasswordChecklist password={form.password} />
        <FormField
          label="Confirm new password"
          type="password"
          icon={Lock}
          autoComplete="new-password"
          value={form.confirm}
          onChange={update("confirm")}
          error={errors.confirm}
        />
        <SubmitButton loading={submitting} loadingText="Saving…">
          Reset password
        </SubmitButton>
      </form>
    </AuthCard>
  );
}
