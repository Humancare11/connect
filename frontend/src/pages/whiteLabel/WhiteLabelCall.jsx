// White label video consultation: the normal patient call page (pages/VideoCall.jsx, same socket events, TURN
// credentials and WebRTC flow) shown full screen inside the white label app, without the dashboard sidebar or the
// normal site header. VideoCall runs in exitMode "white-label": the patient is the white label session's user, every
// call request and the socket use the white label token, and leaving the call returns to
// /white-label/:slug/appointments. The doctor joins from the normal doctor dashboard as before.
import { lazy, Suspense, useMemo } from "react";
import { CallPageMark } from "../../analytics/PrivacyGuards";
import CallErrorBoundary from "../../components/CallErrorBoundary";
import { useWhiteLabel } from "../../context/WhiteLabelContext";
import { WHITE_LABEL_EXIT } from "../../utils/callExit";

// Loaded only when a patient joins: the call page is large and the other white label pages do not need it.
const VideoCall = lazy(() => import("../VideoCall"));

export default function WhiteLabelCall() {
  const { session } = useWhiteLabel();
  const id = session?.user?.id || "";
  const name = session?.user?.name || "";
  // Stable while the call runs: a renewed session (same patient) must not look like a new user, which would reload
  // the appointment and restart the call.
  const whiteLabelUser = useMemo(() => (id ? { _id: id, name: name || "Patient" } : null), [id, name]);

  return (
    <>
      <h1 className="sr-only">Video consultation</h1>
      {/* While the call is on screen the privacy reload (src/analytics/PrivacyGuards.jsx) never runs. */}
      <CallPageMark>
        <CallErrorBoundary>
          <Suspense
            fallback={
              <p role="status" aria-live="polite" style={{ padding: 24, textAlign: "center", fontFamily: "system-ui, sans-serif" }}>
                Opening your consultation…
              </p>
            }
          >
            <VideoCall exitMode={WHITE_LABEL_EXIT} whiteLabelUser={whiteLabelUser} />
          </Suspense>
        </CallErrorBoundary>
      </CallPageMark>
    </>
  );
}
