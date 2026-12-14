const jwt = require("jsonwebtoken");
const env = require("../config/env");
const User = require("../models/User");
const httpError = require("../utils/httpError");

/** Requires a valid `Authorization: Bearer <JWT>` and sets req.user. */
const protect = async (req, res, next) => {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return next(httpError(401, "Not authorized: no token provided"));
  }

  if (!env.JWT_SECRET) {
    return next(httpError(500, "JWT_SECRET is not configured"));
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.JWT_SECRET);
  } catch (err) {
    const message =
      err.name === "TokenExpiredError"
        ? "Not authorized: token expired"
        : "Not authorized: invalid token";
    return next(httpError(401, message));
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    return next(httpError(401, "Not authorized: user no longer exists"));
  }

  req.user = user;
  next();
};

/** Use after `protect`. Allows only admins. */
const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return next(httpError(403, "Forbidden: Admin access required"));
  }
  next();
};

module.exports = { protect, requireAdmin };
