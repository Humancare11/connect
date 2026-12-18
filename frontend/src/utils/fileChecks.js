// Checks on a picked file before it is uploaded. The server checks the name, type and size again.
export const EMPTY_FILE_MESSAGE = "The file is empty. Please choose another file.";
export const NOT_PDF_MESSAGE = "This file is not a real PDF. Please choose a PDF document.";
export const NOT_ID_MESSAGE = "This file is not a real PDF, JPG or PNG. Please choose another file.";

// An ID document is a PDF, a JPEG (FF D8 FF) or a PNG (89 50 4E 47): same kind of early catch as hasPdfHeader.
export async function hasIdHeader(file) {
  try {
    const b = new Uint8Array(await file.slice(0, 5).arrayBuffer());
    const pdf = String.fromCharCode(...b) === "%PDF-";
    const jpeg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    const png = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
    return pdf || jpeg || png;
  } catch {
    return false;
  }
}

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
