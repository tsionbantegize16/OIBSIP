import axiosClient from "@/shared/api/axiosClient";

// Thin wrappers around /api/auth/* so pages never hard-code URLs.
export const authApi = {
  register: (data) => axiosClient.post("/auth/register", data).then((r) => r.data),
  verifyEmail: (token) =>
    axiosClient.get("/auth/verify-email", { params: { token } }).then((r) => r.data),
  login: (data) => axiosClient.post("/auth/login", data).then((r) => r.data),
  adminLogin: (data) => axiosClient.post("/auth/admin/login", data).then((r) => r.data),
  forgotPassword: (email) =>
    axiosClient.post("/auth/forgot-password", { email }).then((r) => r.data),
  resetPassword: (token, newPassword) =>
    axiosClient.post("/auth/reset-password", { token, newPassword }).then((r) => r.data),
  me: () => axiosClient.get("/auth/me").then((r) => r.data),
  adminMe: () => axiosClient.get("/auth/admin/me").then((r) => r.data),
};
