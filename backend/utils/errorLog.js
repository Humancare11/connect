// What the global error handler writes to the log: the error's name, the status and the path, plus the stack trace for
// everything except a body-parser error. Those (malformed JSON and the like) keep the raw request body on the error
// (`err.body`) and quote a piece of it in the message and stack, so a booking's address or ZIP would reach the log. The
// error object itself is never logged (its extra properties can hold request data), nor is the query string.
function fromBodyParser(err) {
  return err?.body !== undefined || String(err?.type || "").startsWith("entity.");
}

// The arguments for console.error.
function errorLogArgs(err, req, status) {
  const path = String(req.originalUrl || "").split("?")[0];
  const line = `[error] ${err?.name || "Error"} status=${status} path=${path}`;
  return fromBodyParser(err) ? [line] : [line, err?.stack || String(err)];
}

module.exports = { errorLogArgs };
