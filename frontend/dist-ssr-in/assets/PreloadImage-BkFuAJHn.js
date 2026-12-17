import { preload } from "react-dom";
//#region src/components/PreloadImage.jsx
function PreloadImage({ src }) {
	if (src) preload(src, {
		as: "image",
		fetchPriority: "high"
	});
	return null;
}
//#endregion
export { PreloadImage as t };
