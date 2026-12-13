// Where a patient goes when they leave a video call (hang up, call ended, access denied) and where "View" for a new
// prescription leads. The normal app goes to the patient dashboard; exitMode "white-label" keeps a partner's customer
// inside their white label pages (/white-label/:slug/...), which never show the normal patient dashboard.
// The doctor's exits are not decided here (always the doctor dashboard).

export const WHITE_LABEL_EXIT = "white-label";

// "/white-label/acko-test/call/123" -> "/white-label/acko-test"; "" when the address is not a white label page.
export function whiteLabelBaseFrom(pathname = "") {
  const match = /^\/white-label\/([^/?#]+)/.exec(String(pathname || ""));
  return match ? `/white-label/${match[1]}` : "";
}

// "/white-label/acko-test/call/6b19…" -> "6b19…"; "" when the address is not a white label call.
function whiteLabelCallId(pathname = "") {
  const match = /^\/white-label\/[^/?#]+\/call\/([A-Za-z0-9]{1,40})(?:[/?#]|$)/.exec(String(pathname || ""));
  return match ? match[1] : "";
}

// White label: leaving the call opens that visit's "Visit complete" screen (or Home when there is no call id).
export function patientCallExits({ exitMode = "", pathname = "" } = {}) {
  const base = exitMode === WHITE_LABEL_EXIT ? whiteLabelBaseFrom(pathname) : "";
  if (base) {
    const id = whiteLabelCallId(pathname);
    return { home: id ? `${base}/complete/${id}` : base, records: `${base}/records` };
  }
  return { home: "/user/dashboard", records: "/user/my-records" };
}
