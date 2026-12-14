import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "./authContextValue";
import { authApi } from "@/features/auth/api/authApi";
import {
  getToken,
  getStoredUser,
  saveSession,
  saveUser,
  clearSession,
  isSessionKey,
  SESSION_EXPIRED_EVENT,
} from "@/shared/lib/session";

const loginPathFor = (role) => (role === "admin" ? "/admin/login" : "/login");

/**
 * Provides: user, token, role, isAuthenticated, isLoading,
 *           login, adminLogin, register, logout, refreshUser.
 * Must be rendered inside <BrowserRouter> (it navigates on logout/expiry).
 */
export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [token, setToken] = useState(getToken);
  const [user, setUser] = useState(getStoredUser);
  // With a stored token we confirm it with the server before trusting it.
  const [isLoading, setIsLoading] = useState(() => Boolean(getToken()));

  const resetState = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!getToken()) {
      resetState();
      return null;
    }
    try {
      const { user: fresh } = await authApi.me();
      saveUser(fresh);
      setUser(fresh);
      return fresh;
    } catch (err) {
      // 401 -> the axios interceptor already cleared storage and fired the
      // expiry event. Network errors keep the stored session (offline-friendly).
      if (err.response?.status === 401) resetState();
      return null;
    }
  }, [resetState]);

  // Validate the stored session once on load.
  useEffect(() => {
    if (!getToken()) return undefined;
    let active = true;
    authApi
      .me()
      .then(({ user: fresh }) => {
        if (!active) return;
        saveUser(fresh);
        setUser(fresh);
      })
      .catch((err) => {
        // 401 -> interceptor already cleared storage; network errors keep the session.
        if (active && err.response?.status === 401) resetState();
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [resetState]);

  // Token rejected by the API -> drop the session and go to the right login page.
  useEffect(() => {
    const onExpired = (event) => {
      resetState();
      const target = loginPathFor(event.detail?.role);
      if (window.location.pathname !== target) {
        navigate(target, {
          replace: true,
          state: {
            expired: true,
            from: { pathname: window.location.pathname, search: window.location.search },
          },
        });
      }
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [navigate, resetState]);

  // Keep several open tabs in sync (login/logout in one tab updates the others).
  useEffect(() => {
    const onStorage = (event) => {
      if (!isSessionKey(event.key)) return;
      setToken(getToken());
      setUser(getStoredUser());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const startSession = useCallback((data) => {
    saveSession(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
  }, []);

  const login = useCallback(
    async (email, password) => {
      const data = await authApi.login({ email, password });
      startSession(data);
      return data;
    },
    [startSession]
  );

  const adminLogin = useCallback(
    async (email, password) => {
      const data = await authApi.adminLogin({ email, password });
      // The backend already returns 403 for non-admins; double-check anyway.
      if (data.user?.role !== "admin") {
        throw new Error("Forbidden: Admin access required");
      }
      startSession(data);
      return data;
    },
    [startSession]
  );

  // Registration does not log in: the user verifies their email first.
  const register = useCallback((name, email, password) => authApi.register({ name, email, password }), []);

  const logout = useCallback(
    ({ redirect = true } = {}) => {
      const role = user?.role;
      clearSession();
      resetState();
      if (redirect) navigate(loginPathFor(role), { replace: true });
    },
    [user, navigate, resetState]
  );

  const value = useMemo(
    () => ({
      user,
      token,
      role: user?.role ?? null,
      isAuthenticated: Boolean(token && user),
      isLoading,
      login,
      adminLogin,
      register,
      logout,
      refreshUser,
    }),
    [user, token, isLoading, login, adminLogin, register, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
