// Mounts the real admin layout with the real View Profile page inside it. Sign-in state is stubbed by the test (stubContexts);
// the API is the backend's own admin router over the local MongoDB (apiServer.mjs).
//   ?role=admin|superadmin   who is signed in (the menu and the Reveal button follow the role)
//   &start=/admin-dashboard/doctor-profile/<id>   the first URL
//   &list=real   the real Manage Doctors page at /admin-dashboard/manage-doctors (otherwise a placeholder)
/* eslint-disable react-refresh/only-export-components -- a test entry point, not an app module */
import React, { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import "../../../../src/fonts.css";
import "../../../../src/index.css";
import "../../../../src/App.css";

const params = new URLSearchParams(window.location.search);
window.__HARNESS_ROLE = params.get("role") || "admin";
const start = params.get("start") || "/admin-dashboard/doctor-profile/missing";

function TrackLocation() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.__path = pathname;
  }, [pathname]);
  return null;
}

async function main() {
  const [{ default: Layout }, { default: Page }, { default: ManageDoctors }, { ToastProvider }, { ConfirmProvider }] = await Promise.all([
    import("../../../../src/pages/admin/AdminLayout.jsx"),
    import("../../../../src/pages/admin/AdminDoctorProfile.jsx"),
    import("../../../../src/pages/admin/ManageDoctors.jsx"),
    import("../../../../src/components/ui/Toast.jsx"),
    import("../../../../src/components/ui/ConfirmDialog.jsx"),
  ]);
  createRoot(document.getElementById("root")).render(
    <ToastProvider>
      <ConfirmProvider>
        <MemoryRouter initialEntries={[start]}>
          <TrackLocation />
          <Routes>
            <Route path="/admin-dashboard/doctor-profile/:id" element={<Layout><Page /></Layout>} />
            {params.get("list") === "real" && <Route path="/admin-dashboard/manage-doctors" element={<Layout><ManageDoctors /></Layout>} />}
            <Route path="*" element={<Layout><div id="list-page">Doctor list page</div></Layout>} />
          </Routes>
        </MemoryRouter>
      </ConfirmProvider>
    </ToastProvider>,
  );
}
main();
