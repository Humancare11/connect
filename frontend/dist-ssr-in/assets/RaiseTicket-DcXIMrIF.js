import { n as notifyUserActivityUpdated } from "./activityEvents-DgFPf_Qw.js";
import { n as PATIENT_CATEGORIES, r as MySupportTickets } from "./supportCategories-CvPJLJHO.js";
import { jsx } from "react/jsx-runtime";
//#region src/pages/user/RaiseTicket.jsx
function UserRaiseTicket() {
	return /* @__PURE__ */ jsx(MySupportTickets, {
		role: "patient",
		categories: PATIENT_CATEGORIES,
		onCreated: (ticket) => notifyUserActivityUpdated({
			source: "ticket",
			id: ticket?._id
		})
	});
}
//#endregion
export { UserRaiseTicket as default };
