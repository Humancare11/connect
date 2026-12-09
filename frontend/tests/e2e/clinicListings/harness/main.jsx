/* eslint-disable react-refresh/only-export-components -- a test entry point, not an app module */
// Mounts the real clinic listing screens. Sign-in state is stubbed (stubContexts); the API is the backend's own
// admin and doctor routers over the local MongoDB (apiServer.mjs).
//   ?view=admin&role=admin|superadmin&start=/admin-dashboard/clinic-listings   the admin list / detail in the admin layout
//   ?view=form&doctorId=<id>                                                    the doctor's "List your clinic" form
import React from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import "../../../../src/fonts.css";
import "../../../../src/index.css";
import "../../../../src/App.css";

const params = new URLSearchParams(window.location.search);
window.__HARNESS_ROLE = params.get("role") || "admin";

function TrackLocation() {
  const { pathname, search } = useLocation();
  React.useEffect(() => { window.__path = pathname + search; }, [pathname, search]);
  return null;
}

async function main() {
  const root = createRoot(document.getElementById("root"));
  if (params.get("view") === "form") {
    await import("../../../../src/pages/doctors/DoctorEnrollments.css");
    const { default: Form } = await import("../../../../src/pages/doctors/enrollment/ClinicListingForm.jsx");
    root.render(
      <div className="de-root"><div className="de-wrap"><Form doctorId={params.get("doctorId")} onBack={() => { window.__back = true; }} /></div></div>,
    );
    return;
  }
  const [{ default: Layout }, { default: List }, { default: Detail }] = await Promise.all([
    import("../../../../src/pages/admin/AdminLayout.jsx"),
    import("../../../../src/pages/admin/ClinicListings.jsx"),
    import("../../../../src/pages/admin/ClinicListingDetail.jsx"),
  ]);
  root.render(
    <MemoryRouter initialEntries={[params.get("start") || "/admin-dashboard/clinic-listings"]}>
      <TrackLocation />
      <Routes>
        <Route path="/admin-dashboard/clinic-listings" element={<Layout><List /></Layout>} />
        <Route path="/admin-dashboard/clinic-listings/:id" element={<Layout><Detail /></Layout>} />
        <Route path="*" element={<Layout><div id="other-page">Other page</div></Layout>} />
      </Routes>
    </MemoryRouter>,
  );
}
main();
