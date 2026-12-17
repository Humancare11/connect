//#region src/utils/activityEvents.js
var USER_ACTIVITY_UPDATED_EVENT = "user-activity-updated";
function notifyUserActivityUpdated(detail = {}) {
	if (typeof window === "undefined") return;
	window.dispatchEvent(new CustomEvent(USER_ACTIVITY_UPDATED_EVENT, { detail }));
}
//#endregion
export { notifyUserActivityUpdated as n, USER_ACTIVITY_UPDATED_EVENT as t };
