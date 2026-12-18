// How a stored upload is served. The type comes from the file's extension, never from what the uploader told S3,
// so a "PDF" that is really a web page cannot run as one.
const path = require("path");

const INLINE = {
  ".pdf": "application/pdf", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
  ".webp": "image/webp", ".gif": "image/gif",
};
const DOWNLOAD = {
  ".txt": "text/plain; charset=utf-8",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

function servedFileType(key) {
  const ext = path.extname(String(key || "")).toLowerCase();
  const inline = Object.prototype.hasOwnProperty.call(INLINE, ext);
  const known = inline || Object.prototype.hasOwnProperty.call(DOWNLOAD, ext);
  const name = path.posix.basename(String(key || "")).replace(/[^A-Za-z0-9._ -]+/g, "-").slice(-150) || "file";
  return {
    contentType: inline ? INLINE[ext] : known ? DOWNLOAD[ext] : "application/octet-stream",
    disposition: `${inline ? "inline" : "attachment"}; filename="${name}"`,
  };
}

module.exports = { servedFileType };
