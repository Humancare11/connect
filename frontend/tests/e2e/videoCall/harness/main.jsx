/* eslint-disable react-refresh/only-export-components -- a test page, never hot-reloaded */
// Tests only. The REAL call pages inside the REAL providers, plus a few handles a browser test needs and the app does not offer:
// replace the signed-in user / doctor OBJECT (same content) through the providers' own update functions, and see every peer
// connection and every outgoing socket event. Opened as /tests/e2e/videoCall/harness/index.html?path=/video-call/<id>&query=...
import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AppProviders from "../../../../src/AppProviders";
import { useAuth } from "../../../../src/context/AuthContext";
import { useDoctorAuth } from "../../../../src/context/DoctorAuthContext";
import VideoCall from "../../../../src/pages/VideoCall";
import DirectVideoCall from "../../../../src/pages/DirectVideoCall";
import socket from "../../../../src/socket";

const params = new URLSearchParams(window.location.search);
// the pages (and the auth providers) look at the address, so put the real one there before anything renders
window.history.replaceState(null, "", `${params.get("path")}${params.get("query") || ""}`);

const NativePeerConnection = window.RTCPeerConnection;
window.__pcs = [];
window.RTCPeerConnection = class extends NativePeerConnection {
  constructor(...args) {
    super(...args);
    window.__pcs.push(this);
  }
};
window.__emits = [];
socket.onAnyOutgoing((event) => window.__emits.push(event));
// let a test hand the page an event as if the server had sent it (e.g. a caption of the other person)
window.__receive = (event, payload) => socket.emitReserved(event, payload);
window.__received = [];
socket.onAny((event, payload) => window.__received.push({ event, reason: payload?.reason }));
// send one of the app's own signaling events (e.g. "please restart ICE"), exactly as the other code paths do
window.__send = (event, payload) => socket.emit(event, payload);
// Make the live connection REPORT that it has lost its path (no events are fired, the network is untouched), because the app
// only acts on a restart request when the connection looks unhealthy. __healthyAgain() removes the pretence.
let pretending = null;
window.__reportDisconnected = () => {
  pretending = window.__pcs.findLast((pc) => pc.connectionState === "connected");
  for (const name of ["connectionState", "iceConnectionState"]) Object.defineProperty(pretending, name, { configurable: true, get: () => "disconnected" });
};
window.__healthyAgain = () => {
  if (!pretending) return;
  delete pretending.connectionState;
  delete pretending.iceConnectionState;
  pretending = null;
};
// Signaling goes away for `ms` while peer-to-peer media is left alone: close the transport and let the client's own automatic
// reconnect (so the app sees a real "reconnect") wait that long.
window.__cutSignaling = (ms) => {
  socket.io.reconnectionDelay(ms);
  socket.io.reconnectionDelayMax(ms);
  socket.io.randomizationFactor(0);
  socket.io.engine.close();
};

function Handles() {
  const { user, updateUser } = useAuth();
  const { doctor, updateDoctor } = useDoctorAuth();
  useEffect(() => {
    window.__app = {
      hasUser: Boolean(user),
      hasDoctor: Boolean(doctor),
      replaceUser: () => updateUser({ ...(user || { id: "harness-user" }) }),
      replaceDoctor: () => updateDoctor({ ...(doctor || { id: "harness-doctor" }) }),
    };
  });
  return null;
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <HelmetProvider>
      <AppProviders>
        <BrowserRouter>
          <Handles />
          <Routes>
            <Route path="/video-call/:appointmentId" element={<VideoCall />} />
            <Route path="/direct-video-call/:roomId" element={<DirectVideoCall />} />
            <Route path="*" element={<div id="left-the-call">left the call</div>} />
          </Routes>
        </BrowserRouter>
      </AppProviders>
    </HelmetProvider>
  </StrictMode>,
);
