import { Link, NavLink } from "react-router-dom";
import { BookOpen, Boxes, ClipboardList, LayoutDashboard, LogIn, LogOut, Pizza, ShieldCheck, ShoppingBag, UserPlus } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useOrderDraft } from "@/features/checkout/hooks/useOrderDraft";

const navClass = ({ isActive }) => `nav-link${isActive ? " active" : ""}`;

export default function Navbar() {
  const { user, role, isAuthenticated, isLoading, logout } = useAuth();
  const { itemCount } = useOrderDraft();
  const isAdmin = role === "admin";

  return (
    <header className={`navbar${isAdmin ? " navbar-admin" : ""}`}>
      <div className="navbar-inner">
        <Link to={isAdmin ? "/admin/dashboard" : isAuthenticated ? "/dashboard" : "/"} className="brand">
          <Pizza size={26} aria-hidden="true" />
          <span>
            Oasis <strong>Pizza</strong>
          </span>
          {isAdmin && <span className="badge badge-admin">Admin</span>}
        </Link>

        {!isLoading && (
          <nav aria-label="Main" className="nav-links">
            {isAuthenticated ? (
              <>
                <NavLink to={isAdmin ? "/admin/dashboard" : "/dashboard"} className={navClass}>
                  <LayoutDashboard size={18} aria-hidden="true" />
                  Dashboard
                </NavLink>
                {isAdmin && (
                  <>
                    <NavLink to="/admin/orders" className={navClass}>
                      <ClipboardList size={18} aria-hidden="true" />
                      Orders
                    </NavLink>
                    <NavLink to="/admin/inventory" className={navClass}>
                      <Boxes size={18} aria-hidden="true" />
                      Inventory
                    </NavLink>
                    <NavLink to="/admin/menu" className={navClass}>
                      <BookOpen size={18} aria-hidden="true" />
                      Menu
                    </NavLink>
                  </>
                )}
                {!isAdmin && (
                  <NavLink to="/orders" className={navClass}>
                    <ClipboardList size={18} aria-hidden="true" />
                    My orders
                  </NavLink>
                )}
                {!isAdmin && (
                  <NavLink to="/order-summary" className={navClass}>
                    <ShoppingBag size={18} aria-hidden="true" />
                    Order
                    {itemCount > 0 && (
                      <span className="badge" aria-label={`${itemCount} items`}>
                        {itemCount}
                      </span>
                    )}
                  </NavLink>
                )}

                <NavLink to="/profile" className="nav-user" title={`${user?.email} · View profile`}>
                  <span className="avatar" aria-hidden="true">
                    {(user?.name || "?").charAt(0).toUpperCase()}
                  </span>
                  <span className="nav-user-text">
                    <span className="nav-user-name">{user?.name}</span>
                    <span className="nav-user-role">
                      {isAdmin ? (
                        <>
                          <ShieldCheck size={12} aria-hidden="true" /> Administrator
                        </>
                      ) : user?.isEmailVerified ? (
                        "Verified customer"
                      ) : (
                        "Email not verified"
                      )}
                    </span>
                  </span>
                </NavLink>

                <button type="button" className="btn btn-ghost" onClick={() => logout()}>
                  <LogOut size={18} aria-hidden="true" />
                  Logout
                </button>
              </>
            ) : (
              <>
                <NavLink to="/" end className={navClass}>
                  <BookOpen size={18} aria-hidden="true" />
                  Menu
                </NavLink>
                <NavLink to="/login" className={navClass}>
                  <LogIn size={18} aria-hidden="true" />
                  Sign in
                </NavLink>
                <NavLink to="/register" className={navClass}>
                  <UserPlus size={18} aria-hidden="true" />
                  Register
                </NavLink>
                <NavLink to="/admin/login" className={navClass}>
                  <ShieldCheck size={18} aria-hidden="true" />
                  Admin
                </NavLink>
              </>
            )}
          </nav>
        )}
      </div>
    </header>
  );
}
