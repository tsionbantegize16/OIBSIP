import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { KeyRound, LoaderCircle, MailCheck } from "lucide-react";
import { authApi } from "@/features/auth/api/authApi";
import { getErrorMessage } from "@/shared/api/axiosClient";
import { useAuth } from "@/features/auth/hooks/useAuth";
import AuthCard from "@/features/auth/components/AuthCard";
import Alert from "@/shared/ui/Alert";
import FormField from "@/shared/ui/FormField";
import SubmitButton from "@/shared/ui/SubmitButton";

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const urlToken = params.get("token") || "";
  const { isAuthenticated, refreshUser } = useAuth();

  // idle | verifying | success | error
  const [status, setStatus] = useState(urlToken ? "verifying" : "idle");
  const [message, setMessage] = useState("");
  const [manualToken, setManualToken] = useState("");
  const [manualError, setManualError] = useState("");
  // A token works only once; React StrictMode runs effects twice in dev, so
  // remember which tokens were already sent.
  const attempted = useRef(new Set());

  // Sends the token; resolves to the next { status, message } (never rejects).
  const sendToken = (token) => {
    attempted.current.add(token);
    return authApi.verifyEmail(token).then(
      (data) => {
        if (isAuthenticated) refreshUser(); // update the "verified" badge if signed in
        return { status: "success", message: data.message };
      },
      (err) => ({ status: "error", message: getErrorMessage(err, "Verification failed.") })
    );
  };

  const applyResult = (result) => {
    setMessage(result.message);
    setStatus(result.status);
  };

  // Verify the token from the email link (status already starts as "verifying").
  useEffect(() => {
    if (!urlToken || attempted.current.has(urlToken)) return;
    sendToken(urlToken).then(applyResult);
    // sendToken/applyResult only read refs, setters and auth state; the
    // attempted-set guard makes extra runs harmless.
  }, [urlToken]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleManual = (e) => {
    e.preventDefault();
    const token = manualToken.trim();
    if (!token) {
      setManualError("Paste the token from your verification email");
      return;
    }
    setManualError("");
    setStatus("verifying");
    sendToken(token).then(applyResult);
  };

  if (status === "verifying") {
    return (
      <AuthCard icon={MailCheck} title="Verifying your email…">
        <div className="center-stack" role="status">
          <LoaderCircle size={36} className="spin" aria-hidden="true" />
          <p className="muted">This only takes a moment.</p>
        </div>
      </AuthCard>
    );
  }

  if (status === "success") {
    return (
      <AuthCard icon={MailCheck} title="Email verified">
        <Alert type="success" title="You're all set">
          {message}
        </Alert>
        <Link to={isAuthenticated ? "/dashboard" : "/login"} className="btn btn-primary btn-block">
          {isAuthenticated ? "Go to dashboard" : "Sign in"}
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      icon={KeyRound}
      title="Verify your email"
      subtitle="Open the link from your email, or paste the token below"
      footer={
        <>
          Back to <Link to="/login">sign in</Link>
        </>
      }
    >
      {status === "error" && (
        <Alert type="error" title="Link invalid or expired">
          {message} Links are valid for 24 hours and work only once. If yours expired, contact
          support or register again.
        </Alert>
      )}
      <form onSubmit={handleManual} noValidate>
        <FormField
          label="Verification token"
          icon={KeyRound}
          value={manualToken}
          onChange={(e) => setManualToken(e.target.value)}
          error={manualError}
          hint="The long code after ?token= in the email link"
          autoComplete="off"
          spellCheck={false}
        />
        <SubmitButton loading={false}>Verify email</SubmitButton>
      </form>
    </AuthCard>
  );
}
