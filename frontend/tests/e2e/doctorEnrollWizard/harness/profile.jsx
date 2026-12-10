// Mounts the real doctor dashboard profile page (/doctor-dashboard/profile). Sign-in state is stubbed (stubContexts,
// which reads the doctor id below); the API is the backend's own doctor router over the local MongoDB (apiServer.mjs).
//   ?doctorId=<mongo id of the test doctor>
import React from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import "../../../../src/fonts.css";
import "../../../../src/index.css";
import "../../../../src/App.css";

window.__HARNESS_DOCTOR_ID = new URLSearchParams(window.location.search).get("doctorId");

async function main() {
  const [{ default: DoctorProfile }, { ToastProvider }, { ConfirmProvider }] = await Promise.all([
    import("../../../../src/pages/doctors/DoctorProfile.jsx"),
    import("../../../../src/components/ui/Toast.jsx"),
    import("../../../../src/components/ui/ConfirmDialog.jsx"),
  ]);
  createRoot(document.getElementById("root")).render(
    <ToastProvider>
      <ConfirmProvider>
        <MemoryRouter>
          <DoctorProfile />
        </MemoryRouter>
      </ConfirmProvider>
    </ToastProvider>,
  );
}
main();
