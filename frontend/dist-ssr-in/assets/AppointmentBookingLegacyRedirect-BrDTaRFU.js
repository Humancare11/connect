import { Navigate, useSearchParams } from "react-router-dom";
import { jsx } from "react/jsx-runtime";
//#region src/pages/AppointmentBookingLegacyRedirect.jsx
function AppointmentBookingLegacyRedirect() {
	const [searchParams] = useSearchParams();
	const category = searchParams.get("category");
	const specialty = searchParams.get("specialty");
	const condition = searchParams.get("condition");
	if (category && specialty && condition) return /* @__PURE__ */ jsx(Navigate, {
		to: `/appointment-booking/${category}/${specialty}/${condition}`,
		replace: true
	});
	return /* @__PURE__ */ jsx(Navigate, {
		to: "/appointment-booking",
		replace: true
	});
}
//#endregion
export { AppointmentBookingLegacyRedirect as default };
