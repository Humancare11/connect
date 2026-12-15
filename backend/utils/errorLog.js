// What the global error handler writes to the log: the error's name, the status and the path, nothing else. A request
// body (a booking's address and ZIP) must never get there, and body-parser keeps the raw body on the error (`err.body`)
// and quotes a piece of it in the message and stack, so neither the error object, its message nor its stack is logged.
// The query string is left out of the path.
function errorLogLine(err, req, status) {
  const path = String(req.originalUrl || "").split("?")[0];
  return `[error] ${err?.name || "Error"} status=${status} path=${path}`;
}

module.exports = { errorLogLine };
