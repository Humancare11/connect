//#region src/pages/admin/appointments/copyText.js
async function copyText(text, { clipboard = globalThis.navigator?.clipboard, select, execCopy } = {}) {
	try {
		if (clipboard?.writeText) {
			await clipboard.writeText(text);
			return "copied";
		}
	} catch {}
	try {
		select?.();
		if (execCopy?.()) return "copied";
	} catch {}
	return "selected";
}
//#endregion
export { copyText as t };
