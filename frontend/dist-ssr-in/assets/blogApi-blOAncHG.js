import axios from "axios";
//#region src/api/blogApi.js
var apiBase = "".replace(/\/+$/, "");
var blogClient = axios.create({
	baseURL: apiBase,
	withCredentials: false,
	timeout: 1e4,
	adapter: "fetch",
	fetchOptions: { credentials: "omit" }
});
var BLOG_IMAGE_PATH = "/api/blogs/image/";
function blogImageSrc(url) {
	if (typeof url === "string" && url.startsWith("/api/blogs/image/")) return `${apiBase}${url}`;
	return url || "";
}
function resolveBlogImages(html) {
	if (!apiBase) return html;
	return String(html || "").split(`src="${BLOG_IMAGE_PATH}`).join(`src="${apiBase}${BLOG_IMAGE_PATH}`);
}
function relativizeBlogImages(html) {
	if (!apiBase) return html;
	return String(html || "").split(`src="${apiBase}${BLOG_IMAGE_PATH}`).join(`src="${BLOG_IMAGE_PATH}`);
}
async function fetchBlogs({ page = 1, limit = 9, search = "", category = "" } = {}, signal) {
	const params = {
		page,
		limit
	};
	if (search) params.search = search;
	if (category) params.category = category;
	return (await blogClient.get("/api/blogs", {
		params,
		signal
	})).data;
}
async function fetchBlog(slug, signal) {
	return (await blogClient.get(`/api/blogs/${encodeURIComponent(slug)}`, { signal })).data;
}
//#endregion
export { resolveBlogImages as a, relativizeBlogImages as i, fetchBlog as n, fetchBlogs as r, blogImageSrc as t };
