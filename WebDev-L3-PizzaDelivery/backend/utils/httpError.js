/** Create an Error carrying an HTTP status for the central errorHandler. */
const httpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

module.exports = httpError;
