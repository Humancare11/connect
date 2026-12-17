import { t as hub } from "./liveChatHub-C_CUeVbR.js";
import { useSyncExternalStore } from "react";
//#region src/pages/admin/livechat/useLiveChatAdmin.js
function useLiveChatAdmin() {
	return useSyncExternalStore(hub.subscribe, hub.getSnapshot, hub.getSnapshot);
}
//#endregion
export { useLiveChatAdmin as t };
