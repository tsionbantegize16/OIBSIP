const { validationResult } = require("express-validator");

/** Runs after express-validator chains; responds 400 with field errors. */
const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array().map((e) => ({ field: e.path, message: e.msg }));
  return res.status(400).json({
    success: false,
    message: errors.map((e) => e.message).join(", "),
    errors,
  });
};

module.exports = validate;
