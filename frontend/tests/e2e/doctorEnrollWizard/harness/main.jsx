// Mounts the real doctor enrollment wizard. Sign-in state is stubbed (stubContexts); the API is the backend's own
// doctor router over the local MongoDB (apiServer.mjs).   ?doctorId=<mongo id of the test doctor>
import React from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import "../../../../src/fonts.css";
import "../../../../src/index.css";
import "../../../../src/App.css";

const doctorId = new URLSearchParams(window.location.search).get("doctorId");

async function main() {
  const [{ default: Wizard }, { ToastProvider }, { ConfirmProvider }] = await Promise.all([
    import("../../../../src/pages/doctors/DoctorEnrollments.jsx"),
    import("../../../../src/components/ui/Toast.jsx"),
    import("../../../../src/components/ui/ConfirmDialog.jsx"),
  ]);
  createRoot(document.getElementById("root")).render(
    <ToastProvider>
      <ConfirmProvider>
        <MemoryRouter>
          <Wizard doctorId={doctorId} onComplete={() => { window.__completed = true; }} />
        </MemoryRouter>
      </ConfirmProvider>
    </ToastProvider>,
  );
}
main();
