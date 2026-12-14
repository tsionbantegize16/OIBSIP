// Persists the JWT + public user info in localStorage so sessions survive
// reloads. Only the token and non-sensitive profile fields are stored.

const TOKEN_KEY = "oasis_pizza_token";
const USER_KEY = "oasis_pizza_user";

export const SESSION_EXPIRED_EVENT = "auth:expired";

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const saveSession = (token, user) => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const saveUser = (user) => {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

export const isSessionKey = (key) => key === TOKEN_KEY || key === USER_KEY || key === null;
