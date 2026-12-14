const env = require("../config/env");

// 404 for any route that didn't match; forwards to errorHandler.
const notFound = (req, res, next) => {
  const err = new Error(`Route not found - ${req.originalUrl}`);
  err.statusCode = 404;
  next(err);
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let statusCode =
    err.statusCode || err.status || (res.statusCode >= 400 ? res.statusCode : 500);
  let message = err.message || "Internal Server Error";
  let errors;

  // Mongoose schema validation failed
  if (err.name === "ValidationError" && err.errors) {
    statusCode = 400;
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = errors.map((e) => e.message).join(", ");
  }

  // Invalid ObjectId or other bad cast
  if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // Duplicate unique key
  if (err.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyValue || {});
    message = fields.length
      ? `Duplicate value for ${fields.join(", ")}`
      : "Duplicate key error";
  }

  // Malformed JSON body
  if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Malformed JSON in request body";
  }

  if (statusCode >= 500) {
    console.error("[error]", err);
    if (env.isProduction) message = "Internal Server Error";
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors && { errors }),
    ...(!env.isProduction && { stack: err.stack }),
  });
};

module.exports = { notFound, errorHandler };
