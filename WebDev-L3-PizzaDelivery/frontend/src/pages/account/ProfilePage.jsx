import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BadgeCheck, KeyRound, LogOut, Mail, MailWarning, ShieldCheck, User } from "lucide-react";
import Alert from "@/shared/ui/Alert";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { authApi } from "@/features/auth/api/authApi";
import { getErrorMessage } from "@/shared/api/axiosClient";
import { getMyOrders } from "@/features/tracking/api/trackingApi";
import { formatPrice, formatDateTime } from "@/shared/lib/format";
import { API_DOCS_URL } from "@/shared/config/env";

const orderStats = (orders) => {
  const paid = orders.filter((o) => o.paymentStatus === "PAID");
  return {
    total: orders.length,
    paid: paid.length,
    active: paid.filter((o) => o.orderStatus !== "Sent to Delivery").length,
    spent: paid.reduce((sum, o) => sum + (o.totalAmount || 0), 0),
    last: orders[0]?.createdAt,
  };
};

/** Account page for customers and admins (GET /api/auth/me, /api/auth/admin/me). */
export default function ProfilePage() {
  const { user, role, refreshUser, logout } = useAuth();
  const isAdmin = role === "admin";
  const [stats, setStats] = useState(null);
  const [adminCheck, setAdminCheck] = useState("checking");
  const [reset, setReset] = useState({ status: "idle", message: "" });

  // Re-read the account from the server (picks up a just-verified email).
  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    let active = true;
    if (isAdmin) {
      authApi
        .adminMe()
        .then(() => active && setAdminCheck("ok"))
        .catch(() => active && setAdminCheck("failed"));
    } else {
      getMyOrders()
        .then((d) => active && setStats(orderStats(d.orders || [])))
        .catch(() => active && setStats(null));
    }
    return () => {
      active = false;
    };
  }, [isAdmin]);

  const sendReset = async () => {
    setReset({ status: "sending", message: "" });
    try {
      const d = await authApi.forgotPassword(user.email);
      setReset({ status: "sent", message: d.message || "Password reset link sent. Check your email." });
    } catch (err) {
      setReset({ status: "error", message: getErrorMessage(err, "Could not send the reset link.") });
    }
  };

  if (!user) return null;

  return (
    <main className="dashboard narrow">
      <section className="profile-head">
        <span className="avatar avatar-lg" aria-hidden="true">
          {(user.name || "?").charAt(0).toUpperCase()}
        </span>
        <div>
          <h1>{user.name}</h1>
          <p className="muted">{isAdmin ? "Administrator account" : "Customer account"}</p>
        </div>
      </section>

      {!isAdmin && !user.isEmailVerified && (
        <Alert type="warning" title="Email not verified">
          We sent a verification link to {user.email} when you registered. Open it to verify your account, then come
          back to this page.
        </Alert>
      )}

      <section className="card">
        <h2 className="section-title">Account details</h2>
        <dl className="detail-list">
          <div>
            <dt>
              <User size={16} aria-hidden="true" /> Name
            </dt>
            <dd>{user.name}</dd>
          </div>
          <div>
            <dt>
              <Mail size={16} aria-hidden="true" /> Email
            </dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt>
              {user.isEmailVerified ? (
                <BadgeCheck size={16} aria-hidden="true" />
              ) : (
                <MailWarning size={16} aria-hidden="true" />
              )}{" "}
              Email status
            </dt>
            <dd>
              <span className={`stock-badge ${user.isEmailVerified ? "stock-in" : "stock-low"}`}>
                {user.isEmailVerified ? "Verified" : "Not verified"}
              </span>
            </dd>
          </div>
          <div>
            <dt>
              <ShieldCheck size={16} aria-hidden="true" /> Role
            </dt>
            <dd>
              {isAdmin ? "Admin" : "Customer"}
              {isAdmin && adminCheck === "ok" && <span className="muted small"> · access confirmed by the server</span>}
              {isAdmin && adminCheck === "failed" && <span className="text-error small"> · admin check failed</span>}
            </dd>
          </div>
          <div>
            <dt>Account ID</dt>
            <dd>
              <code>{user.id || user._id}</code>
            </dd>
          </div>
        </dl>
      </section>

      {!isAdmin && (
        <section className="card">
          <div className="section-head">
            <h2 className="section-title">My order stats</h2>
            <Link to="/orders" className="btn btn-ghost btn-sm">
              View orders
            </Link>
          </div>
          {stats ? (
            <div className="stat-tiles">
              <div className="stat-tile">
                <span className="stat-value">{stats.total}</span>
                <span className="small">Orders placed</span>
              </div>
              <div className="stat-tile">
                <span className="stat-value">{stats.active}</span>
                <span className="small">On the way</span>
              </div>
              <div className="stat-tile">
                <span className="stat-value">{formatPrice(stats.spent)}</span>
                <span className="small">Total spent ({stats.paid} paid)</span>
              </div>
            </div>
          ) : (
            <p className="muted">Loading…</p>
          )}
          {stats?.last && <p className="muted small">Last order: {formatDateTime(stats.last)}</p>}
        </section>
      )}

      <section className="card">
        <h2 className="section-title">Security</h2>
        <p className="muted">
          To change your password we email a secure reset link to <strong>{user.email}</strong> (valid for a limited
          time).
        </p>
        {reset.message && <Alert type={reset.status === "error" ? "error" : "success"}>{reset.message}</Alert>}
        <div className="head-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={sendReset}
            disabled={reset.status === "sending" || reset.status === "sent"}
          >
            <KeyRound size={18} aria-hidden="true" />
            {reset.status === "sending" ? "Sending…" : reset.status === "sent" ? "Link sent" : "Send password reset link"}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => logout()}>
            <LogOut size={18} aria-hidden="true" /> Log out
          </button>
        </div>
      </section>

      {isAdmin && (
        <section className="card">
          <h2 className="section-title">Developer tools</h2>
          <p className="muted">Every backend endpoint is documented and can be tried in Swagger UI.</p>
          <a href={API_DOCS_URL} target="_blank" rel="noreferrer" className="btn btn-secondary">
            Open API docs
          </a>
        </section>
      )}
    </main>
  );
}
