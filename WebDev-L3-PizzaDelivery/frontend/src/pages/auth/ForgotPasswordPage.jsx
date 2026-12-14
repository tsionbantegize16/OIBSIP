import { useState } from "react";
import { Link } from "react-router-dom";
import { KeyRound, Mail } from "lucide-react";
import { authApi } from "@/features/auth/api/authApi";
import { getErrorMessage } from "@/shared/api/axiosClient";
import AuthCard from "@/features/auth/components/AuthCard";
import FormField from "@/shared/ui/FormField";
import SubmitButton from "@/shared/ui/SubmitButton";
import Alert from "@/shared/ui/Alert";
import { validateEmail } from "@/features/auth/lib/validation";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [apiError, setApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sentMessage, setSentMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    const err = validateEmail(email);
    setError(err);
    setApiError("");
    if (err) return;

    setSubmitting(true);
    try {
      const data = await authApi.forgotPassword(email.trim());
      setSentMessage(data.message);
    } catch (e2) {
      setApiError(getErrorMessage(e2, "Could not send the reset link."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCard
      icon={KeyRound}
      title="Forgot your password?"
      subtitle="We'll email you a link to set a new one"
      footer={
        <>
          Remembered it? <Link to="/login">Back to sign in</Link>
        </>
      }
    >
      {sentMessage ? (
        <>
          <Alert type="success" title="Check your inbox">
            {sentMessage} The link is valid for 1 hour.
          </Alert>
          <p className="muted small">
            Didn't get it? Check spam, or{" "}
            <button type="button" className="link-button" onClick={() => setSentMessage("")}>
              try another email
            </button>
            . Already have a token? <Link to="/reset-password">Enter it here</Link>.
          </p>
        </>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          {apiError && <Alert type="error">{apiError}</Alert>}
          <FormField
            label="Email"
            type="email"
            icon={Mail}
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError("");
            }}
            error={error}
          />
          <SubmitButton loading={submitting} loadingText="Sending…">
            Send reset link
          </SubmitButton>
        </form>
      )}
    </AuthCard>
  );
}
