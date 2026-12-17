//#region src/utils/slug.js
function slugify(text) {
	return (text || "").toString().trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
//#endregion
export { slugify as t };
