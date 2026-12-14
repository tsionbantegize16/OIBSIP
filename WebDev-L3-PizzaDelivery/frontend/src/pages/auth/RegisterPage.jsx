import { useState } from "react";
import { Link } from "react-router-dom";
import { Lock, Mail, MailCheck, User, UserPlus } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { getErrorMessage } from "@/shared/api/axiosClient";
import AuthCard from "@/features/auth/components/AuthCard";
import FormField from "@/shared/ui/FormField";
import SubmitButton from "@/shared/ui/SubmitButton";
import Alert from "@/shared/ui/Alert";
import PasswordChecklist from "@/features/auth/components/PasswordChecklist";
import {
  validateName,
  validateEmail,
  validatePassword,
  fieldErrorsFromApi,
} from "@/features/auth/lib/validation";

export default function RegisterPage() {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null); // { email, emailSent, message }

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {
      name: validateName(form.name),
      email: validateEmail(form.email),
      password: validatePassword(form.password),
    };
    setErrors(next);
    setApiError("");
    if (Object.values(next).some(Boolean)) return;

    setSubmitting(true);
    try {
      const data = await register(form.name.trim(), form.email.trim(), form.password);
      setDone({ email: form.email.trim(), emailSent: data.emailSent, message: data.message });
    } catch (err) {
      setErrors((er) => ({ ...er, ...fieldErrorsFromApi(err) }));
      setApiError(getErrorMessage(err, "Registration failed."));
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <AuthCard icon={MailCheck} title="Check your email" subtitle="One more step to activate your account">
        <Alert type={done.emailSent ? "success" : "warning"} title="Account created">
          {done.message}
        </Alert>
        <div className="steps">
          <p>
            We sent a verification link to <strong>{done.email}</strong>.
          </p>
          <ol>
            <li>Open the email from Oasis Pizza (check your spam folder too).</li>
            <li>Click <em>Verify my email</em>. The link is valid for 24 hours.</li>
            <li>Come back and sign in.</li>
          </ol>
          <p className="muted small">
            Have the token instead of the link? Paste it on the{" "}
            <Link to="/verify-email">verify email page</Link>. Developers: with SMTP not configured,
            the link is printed in the backend log.
          </p>
        </div>
        <Link to="/login" className="btn btn-primary btn-block">
          Go to sign in
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      icon={UserPlus}
      title="Create your account"
      subtitle="Order classic pizzas or build your own"
      footer={
        <>
          Already have an account? <Link to="/login">Sign in</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate>
        {apiError && <Alert type="error">{apiError}</Alert>}
        <FormField
          label="Full name"
          icon={User}
          autoComplete="name"
          value={form.name}
          onChange={update("name")}
          error={errors.name}
          maxLength={60}
        />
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
          autoComplete="new-password"
          value={form.password}
          onChange={update("password")}
          error={errors.password}
        />
        <PasswordChecklist password={form.password} />
        <SubmitButton loading={submitting} loadingText="Creating account…">
          Create account
        </SubmitButton>
      </form>
    </AuthCard>
  );
}
