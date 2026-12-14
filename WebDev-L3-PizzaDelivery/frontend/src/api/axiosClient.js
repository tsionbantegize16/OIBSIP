import axios from "axios";
import { getToken, getStoredUser, clearSession, SESSION_EXPIRED_EVENT } from "../utils/session";

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
  timeout: 15000,
});

// Attach the JWT to every request when we have one.
axiosClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let expiryNotified = false;

// A 401 on a request that CARRIED a token means the session is invalid or
// expired. (A 401 from the login form itself has no token and is just
// "wrong password", so it is left for the page to show.)
axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const sentToken = Boolean(error.config?.headers?.Authorization);

    if (error.response?.status === 401 && sentToken && !expiryNotified) {
      expiryNotified = true; // many parallel 401s -> one logout
      const role = getStoredUser()?.role || "user";
      clearSession();
      // AuthContext listens, resets state and navigates to the right login page.
      window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT, { detail: { role } }));
      setTimeout(() => {
        expiryNotified = false;
      }, 1000);
    }
    return Promise.reject(error);
  }
);

/** Best human-readable message from an API error. */
export const getErrorMessage = (error, fallback = "Something went wrong. Please try again.") => {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.code === "ECONNABORTED") return "The server took too long to respond. Please try again.";
  if (error?.request && !error.response) {
    return "Cannot reach the server. Make sure the backend is running.";
  }
  return fallback;
};

export default axiosClient;
