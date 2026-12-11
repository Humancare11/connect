// Checks on a picked file before it is uploaded. The server checks the name, type and size again.
export const EMPTY_FILE_MESSAGE = "The file is empty. Please choose another file.";
export const NOT_PDF_MESSAGE = "This file is not a real PDF. Please choose a PDF document.";

// A PDF starts with "%PDF-". Catches other files renamed to .pdf before they are uploaded; it is not a
// security check (the browser can be bypassed).
export async function hasPdfHeader(file) {
  try {
    const bytes = new Uint8Array(await file.slice(0, 5).arrayBuffer());
    return String.fromCharCode(...bytes) === "%PDF-";
  } catch {
    return false;
  }
}
