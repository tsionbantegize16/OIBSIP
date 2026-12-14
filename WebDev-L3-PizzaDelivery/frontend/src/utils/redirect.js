// Where to send a user after sign-in. Only internal paths that make sense for
// the role are honoured (never back to a login page, never cross-role).

const AUTH_PAGES = ["/login", "/register", "/forgot-password", "/admin/login"];

export const postLoginPath = (role, from) => {
  const path = from?.pathname;
  const usable = path && path.startsWith("/") && !path.startsWith("//") && !AUTH_PAGES.includes(path);

  if (role === "admin") {
    return usable && path.startsWith("/admin/") ? path + (from.search || "") : "/admin/dashboard";
  }
  return usable && !path.startsWith("/admin") ? path + (from.search || "") : "/dashboard";
};
