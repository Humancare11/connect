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

export function patientCallExits({ exitMode = "", pathname = "" } = {}) {
  const base = exitMode === WHITE_LABEL_EXIT ? whiteLabelBaseFrom(pathname) : "";
  if (base) return { home: `${base}/appointments`, records: `${base}/records` };
  return { home: "/user/dashboard", records: "/user/my-records" };
}
