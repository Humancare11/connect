import { t as BookingCard } from "./BookingCard-CKZqtVg2.js";
import { jsx } from "react/jsx-runtime";
//#region src/components/SpecialityBookingCard.jsx
function SpecialityBookingCard({ priceInfo, categoryId, name, isPcp = false }) {
	return /* @__PURE__ */ jsx(BookingCard, {
		priceInfo,
		ctaHref: `/category-consultant?category=${categoryId}&specialty=${encodeURIComponent(name)}${isPcp ? "&pcp=1" : ""}`
	});
}
//#endregion
export { SpecialityBookingCard as t };
