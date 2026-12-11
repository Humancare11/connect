// Mounts the real doctor dashboard profile page (/doctor-dashboard/profile). Sign-in state is stubbed (stubContexts,
// which reads the doctor id below); the API is the backend's own doctor router over the local MongoDB (apiServer.mjs).
//   ?doctorId=<mongo id of the test doctor>
//   ?publicId=<enrollment id>   the public profile page instead
import React from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import "../../../../src/fonts.css";
import "../../../../src/index.css";
import "../../../../src/App.css";

const params = new URLSearchParams(window.location.search);
window.__HARNESS_DOCTOR_ID = params.get("doctorId");
const publicId = params.get("publicId");

async function main() {
  const [{ default: DoctorProfile }, { default: PublicProfile }, { ToastProvider }, { ConfirmProvider }] = await Promise.all([
    import("../../../../src/pages/doctors/DoctorProfile.jsx"),
    import("../../../../src/pages/doctors/DoctorProfileForUser.jsx"),
    import("../../../../src/components/ui/Toast.jsx"),
    import("../../../../src/components/ui/ConfirmDialog.jsx"),
  ]);
  createRoot(document.getElementById("root")).render(
    <ToastProvider>
      <ConfirmProvider>
        <MemoryRouter initialEntries={[publicId ? `/doctor/${publicId}` : "/"]}>
          <Routes>
            <Route path="/" element={<DoctorProfile />} />
            <Route path="/doctor/:id" element={<PublicProfile legacyId />} />
          </Routes>
        </MemoryRouter>
      </ConfirmProvider>
    </ToastProvider>,
  );
}
main();
