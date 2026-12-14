const jwt = require("jsonwebtoken");
const env = require("../config/env");
const User = require("../models/User");
const { sendEmail } = require("../utils/mailer");
const httpError = require("../utils/httpError");

const signToken = (user) => {
  if (!env.JWT_SECRET) throw httpError(500, "JWT_SECRET is not configured");
  return jwt.sign({ id: user._id.toString(), role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
};

const sendVerificationEmail = (user, rawToken) => {
  const link = `${env.CLIENT_URL}/verify-email?token=${rawToken}`;
  return sendEmail({
    to: user.email,
    subject: "Verify your Oasis Pizza account",
    text: `Hi ${user.name},\n\nPlease verify your email by opening this link (valid for 24 hours):\n${link}\n\nIf you did not sign up, you can ignore this email.`,
    html: `<p>Hi ${user.name},</p><p>Please verify your email (link valid for 24 hours):</p><p><a href="${link}">Verify my email</a></p><p>If you did not sign up, you can ignore this email.</p>`,
  });
};

const sendResetEmail = (user, rawToken) => {
  const link = `${env.CLIENT_URL}/reset-password?token=${rawToken}`;
  return sendEmail({
    to: user.email,
    subject: "Reset your Oasis Pizza password",
    text: `Hi ${user.name},\n\nReset your password with this link (valid for 1 hour):\n${link}\n\nIf you did not request this, you can ignore this email.`,
    html: `<p>Hi ${user.name},</p><p>Reset your password (link valid for 1 hour):</p><p><a href="${link}">Reset my password</a></p><p>If you did not request this, you can ignore this email.</p>`,
  });
};

// POST /api/auth/register
const register = async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw httpError(409, "An account with this email already exists");

  // role is never taken from the request: public sign-ups are always "user".
  const user = new User({ name, email, password, role: "user" });
  const rawToken = user.createEmailVerificationToken();
  await user.save();

  const mail = await sendVerificationEmail(user, rawToken);

  res.status(201).json({
    success: true,
    message: mail.success
      ? "Registration successful. Please check your email to verify your account."
      : "Registration successful, but the verification email could not be sent. Use forgot password or contact support.",
    emailSent: mail.success,
    user: user.toPublicJSON(),
  });
};

// GET /api/auth/verify-email?token=...
const verifyEmail = async (req, res) => {
  const token = req.query.token || (req.body && req.body.token);
  if (!token) throw httpError(400, "Verification token is required");

  const user = await User.findOne({
    emailVerificationToken: User.hashToken(token),
    emailVerificationExpires: { $gt: Date.now() },
  });
  if (!user) throw httpError(400, "Verification link is invalid or has expired");

  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  await user.save();

  res.json({ success: true, message: "Email verified successfully. You can now log in." });
};

// Shared credential check for user and admin login.
const checkCredentials = async (email, password) => {
  const user = await User.findOne({ email: email.toLowerCase() }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    throw httpError(401, "Invalid email or password");
  }
  return user;
};

// POST /api/auth/login
// Unverified users CAN log in; the response exposes isEmailVerified so the
// frontend can show a banner, and later modules (e.g. placing orders) can
// require a verified email.
const login = async (req, res) => {
  const user = await checkCredentials(req.body.email, req.body.password);

  res.json({
    success: true,
    token: signToken(user),
    user: user.toPublicJSON(),
    ...(!user.isEmailVerified && {
      message: "Logged in. Please verify your email to unlock all features.",
    }),
  });
};

// POST /api/auth/admin/login
const adminLogin = async (req, res) => {
  // Password is checked first so this endpoint never reveals the role of an
  // account to someone without valid credentials.
  const user = await checkCredentials(req.body.email, req.body.password);
  if (user.role !== "admin") {
    throw httpError(403, "Forbidden: Admin access required");
  }

  res.json({ success: true, token: signToken(user), user: user.toPublicJSON() });
};

// POST /api/auth/forgot-password
const GENERIC_RESET_MESSAGE =
  "If an account with that email exists, a password reset link has been sent.";

const forgotPassword = async (req, res) => {
  const user = await User.findOne({ email: req.body.email.toLowerCase() });

  if (user) {
    const rawToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    const mail = await sendResetEmail(user, rawToken);
    if (!mail.success) {
      // Don't leave a usable token behind if the email never went out.
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;
      await user.save({ validateBeforeSave: false });
    }
  }

  // Same response either way so account existence is not leaked.
  res.json({ success: true, message: GENERIC_RESET_MESSAGE });
};

// POST /api/auth/reset-password
const resetPassword = async (req, res) => {
  const { token, newPassword } = req.body;

  const user = await User.findOne({
    resetPasswordToken: User.hashToken(token),
    resetPasswordExpires: { $gt: Date.now() },
  });
  if (!user) throw httpError(400, "Reset link is invalid or has expired");

  user.password = newPassword; // hashed by the pre("save") hook
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.json({ success: true, message: "Password reset successful. You can now log in." });
};

// GET /api/auth/me
const getMe = (req, res) => {
  res.json({ success: true, user: req.user.toPublicJSON() });
};

module.exports = {
  register,
  verifyEmail,
  login,
  adminLogin,
  forgotPassword,
  resetPassword,
  getMe,
};
