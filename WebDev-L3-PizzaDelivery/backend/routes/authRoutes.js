const express = require("express");
const { body, query } = require("express-validator");
const validate = require("../middleware/validate");
const { protect, requireAdmin } = require("../middleware/authMiddleware");
const auth = require("../controllers/authController");

const router = express.Router();

// ---- Validation rules -------------------------------------------------------

const emailRule = body("email")
  .trim()
  .notEmpty().withMessage("Email is required")
  .bail()
  .isEmail().withMessage("Please provide a valid email")
  .normalizeEmail({ gmail_remove_dots: false });

const strongPassword = (field) =>
  body(field)
    .isString().withMessage(`${field} is required`)
    .bail()
    .isLength({ min: 8 }).withMessage("Password must be at least 8 characters")
    .matches(/\d/).withMessage("Password must contain at least 1 number");

const loginRules = [
  emailRule,
  body("password").notEmpty().withMessage("Password is required"),
];

// ---- Swagger: shared schemas ------------------------------------------------

/**
 * @openapi
 * tags:
 *   - name: Auth
 *     description: Registration, login, email verification and password reset
 * components:
 *   schemas:
 *     PublicUser:
 *       type: object
 *       properties:
 *         id: { type: string, example: 6650f1c2a1b2c3d4e5f60718 }
 *         name: { type: string, example: Tsion }
 *         email: { type: string, example: user@example.com }
 *         role: { type: string, enum: [user, admin], example: user }
 *         isEmailVerified: { type: boolean, example: false }
 *     AuthResponse:
 *       type: object
 *       properties:
 *         success: { type: boolean, example: true }
 *         token: { type: string, example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9... }
 *         user: { $ref: '#/components/schemas/PublicUser' }
 *     MessageResponse:
 *       type: object
 *       properties:
 *         success: { type: boolean, example: true }
 *         message: { type: string }
 *     LoginRequest:
 *       type: object
 *       required: [email, password]
 *       properties:
 *         email: { type: string, example: user@example.com }
 *         password: { type: string, example: Password123 }
 */

// ---- Routes -----------------------------------------------------------------

/**
 * @openapi
 * /api/auth/register:
 *   post:
 *     summary: Register a new user account (role is always "user")
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name: { type: string, example: Tsion }
 *               email: { type: string, example: user@example.com }
 *               password: { type: string, example: Password123, description: "Min 8 characters, at least 1 number" }
 *     responses:
 *       201:
 *         description: Account created; verification email sent
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 emailSent: { type: boolean }
 *                 user: { $ref: '#/components/schemas/PublicUser' }
 *       400: { description: Validation error, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *       409: { description: Email already registered, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 */
router.post(
  "/register",
  [
    body("name").trim().notEmpty().withMessage("Name is required")
      .isLength({ max: 60 }).withMessage("Name must be at most 60 characters"),
    emailRule,
    strongPassword("password"),
  ],
  validate,
  auth.register
);

/**
 * @openapi
 * /api/auth/verify-email:
 *   get:
 *     summary: Verify an email address with the token from the email link
 *     tags: [Auth]
 *     parameters:
 *       - in: query
 *         name: token
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Email verified, content: { application/json: { schema: { $ref: '#/components/schemas/MessageResponse' } } } }
 *       400: { description: Missing, invalid or expired token, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 */
router.get(
  "/verify-email",
  [query("token").optional().isString().trim()],
  validate,
  auth.verifyEmail
);

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     summary: Log in (users and admins)
 *     description: >
 *       Unverified users can log in. Check `user.isEmailVerified` in the response;
 *       a reminder `message` is included when the email is not verified yet.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/LoginRequest' }
 *     responses:
 *       200: { description: Logged in, content: { application/json: { schema: { $ref: '#/components/schemas/AuthResponse' } } } }
 *       400: { description: Validation error, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *       401: { description: Invalid email or password, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 */
router.post("/login", loginRules, validate, auth.login);

/**
 * @openapi
 * /api/auth/admin/login:
 *   post:
 *     summary: Admin-only login
 *     description: There is no public admin sign-up. Admin accounts are created with `npm run seed:admin`.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/LoginRequest' }
 *     responses:
 *       200: { description: Logged in as admin, content: { application/json: { schema: { $ref: '#/components/schemas/AuthResponse' } } } }
 *       401: { description: Invalid email or password, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *       403: { description: Valid credentials but not an admin, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 */
router.post("/admin/login", loginRules, validate, auth.adminLogin);

/**
 * @openapi
 * /api/auth/forgot-password:
 *   post:
 *     summary: Request a password reset link
 *     description: Always returns the same message, whether or not the email is registered.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string, example: user@example.com }
 *     responses:
 *       200: { description: Generic confirmation, content: { application/json: { schema: { $ref: '#/components/schemas/MessageResponse' } } } }
 *       400: { description: Validation error, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 */
router.post("/forgot-password", [emailRule], validate, auth.forgotPassword);

/**
 * @openapi
 * /api/auth/reset-password:
 *   post:
 *     summary: Set a new password using the token from the reset email
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [token, newPassword]
 *             properties:
 *               token: { type: string }
 *               newPassword: { type: string, example: NewPassword123, description: "Min 8 characters, at least 1 number" }
 *     responses:
 *       200: { description: Password updated, content: { application/json: { schema: { $ref: '#/components/schemas/MessageResponse' } } } }
 *       400: { description: Validation error or invalid/expired token, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 */
router.post(
  "/reset-password",
  [
    body("token").isString().trim().notEmpty().withMessage("Reset token is required"),
    strongPassword("newPassword"),
  ],
  validate,
  auth.resetPassword
);

/**
 * @openapi
 * /api/auth/me:
 *   get:
 *     summary: Get the logged-in user (tests the protect middleware)
 *     tags: [Auth]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Current user
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 user: { $ref: '#/components/schemas/PublicUser' }
 *       401: { description: Missing, invalid or expired token, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 */
router.get("/me", protect, auth.getMe);

/**
 * @openapi
 * /api/auth/admin/me:
 *   get:
 *     summary: Get the logged-in admin (tests protect + requireAdmin)
 *     tags: [Auth]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Current admin
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 user: { $ref: '#/components/schemas/PublicUser' }
 *       401: { description: Missing, invalid or expired token, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *       403: { description: "Forbidden: Admin access required", content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 */
router.get("/admin/me", protect, requireAdmin, auth.getMe);

module.exports = router;
