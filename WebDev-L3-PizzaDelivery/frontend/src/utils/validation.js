// Mirrors the backend rules in routes/authRoutes.js so users see problems
// before submitting. The backend still validates everything.

const EMAIL_RE = /^\S+@\S+\.\S+$/;

export const PASSWORD_RULES = [
  { id: "length", label: "At least 8 characters", test: (p) => p.length >= 8 },
  { id: "number", label: "At least 1 number", test: (p) => /\d/.test(p) },
];

export const validateEmail = (email) => {
  if (!email.trim()) return "Email is required";
  if (!EMAIL_RE.test(email.trim())) return "Please enter a valid email";
  return "";
};

export const validateName = (name) => {
  if (!name.trim()) return "Name is required";
  if (name.trim().length > 60) return "Name must be at most 60 characters";
  return "";
};

export const validatePassword = (password) => {
  if (!password) return "Password is required";
  const failed = PASSWORD_RULES.find((r) => !r.test(password));
  return failed ? `Password needs: ${failed.label.toLowerCase()}` : "";
};

export const validateConfirm = (password, confirm) => {
  if (!confirm) return "Please confirm your password";
  return password === confirm ? "" : "Passwords do not match";
};

/** Maps backend `errors: [{ field, message }]` onto form field errors. */
export const fieldErrorsFromApi = (error) => {
  const list = error?.response?.data?.errors;
  if (!Array.isArray(list)) return {};
  return list.reduce((acc, e) => {
    if (e.field && !acc[e.field]) acc[e.field] = e.message;
    return acc;
  }, {});
};
