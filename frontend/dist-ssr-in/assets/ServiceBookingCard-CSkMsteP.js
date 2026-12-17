import { t as BookingCard } from "./BookingCard-CKZqtVg2.js";
import { jsx } from "react/jsx-runtime";
//#region src/components/booking/ServiceBookingCard.jsx
function ServiceBookingCard({ priceInfo, name, slug }) {
	return /* @__PURE__ */ jsx(BookingCard, {
		priceInfo,
		ctaHref: `/service-consultant?service=${slug || encodeURIComponent(name)}`
	});
}
//#endregion
export { ServiceBookingCard as t };
