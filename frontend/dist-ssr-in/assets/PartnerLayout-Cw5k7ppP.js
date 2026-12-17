import { a as ErrorBoundary, m as usePartner } from "../entry-server.js";
/* empty css                        */
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/partner/PartnerLayout.jsx
function DashboardIcon() {
	return /* @__PURE__ */ jsxs("svg", {
		width: "17",
		height: "17",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "1.8",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [
			/* @__PURE__ */ jsx("rect", {
				x: "3",
				y: "3",
				width: "7",
				height: "7",
				rx: "1"
			}),
			/* @__PURE__ */ jsx("rect", {
				x: "14",
				y: "3",
				width: "7",
				height: "7",
				rx: "1"
			}),
			/* @__PURE__ */ jsx("rect", {
				x: "3",
				y: "14",
				width: "7",
				height: "7",
				rx: "1"
			}),
			/* @__PURE__ */ jsx("rect", {
				x: "14",
				y: "14",
				width: "7",
				height: "7",
				rx: "1"
			})
		]
	});
}
function SubmitIcon() {
	return /* @__PURE__ */ jsxs("svg", {
		width: "17",
		height: "17",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "1.8",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [/* @__PURE__ */ jsx("path", { d: "M12 5v14" }), /* @__PURE__ */ jsx("path", { d: "M5 12h14" })]
	});
}
function CasesIcon() {
	return /* @__PURE__ */ jsxs("svg", {
		width: "17",
		height: "17",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "1.8",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [
			/* @__PURE__ */ jsx("line", {
				x1: "8",
				y1: "6",
				x2: "21",
				y2: "6"
			}),
			/* @__PURE__ */ jsx("line", {
				x1: "8",
				y1: "12",
				x2: "21",
				y2: "12"
			}),
			/* @__PURE__ */ jsx("line", {
				x1: "8",
				y1: "18",
				x2: "21",
				y2: "18"
			}),
			/* @__PURE__ */ jsx("line", {
				x1: "3",
				y1: "6",
				x2: "3.01",
				y2: "6"
			}),
			/* @__PURE__ */ jsx("line", {
				x1: "3",
				y1: "12",
				x2: "3.01",
				y2: "12"
			}),
			/* @__PURE__ */ jsx("line", {
				x1: "3",
				y1: "18",
				x2: "3.01",
				y2: "18"
			})
		]
	});
}
function BillingIcon() {
	return /* @__PURE__ */ jsxs("svg", {
		width: "17",
		height: "17",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "1.8",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [
			/* @__PURE__ */ jsx("path", { d: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" }),
			/* @__PURE__ */ jsx("polyline", { points: "14 2 14 8 20 8" }),
			/* @__PURE__ */ jsx("line", {
				x1: "16",
				y1: "13",
				x2: "8",
				y2: "13"
			}),
			/* @__PURE__ */ jsx("line", {
				x1: "16",
				y1: "17",
				x2: "8",
				y2: "17"
			})
		]
	});
}
function HamburgerIcon() {
	return /* @__PURE__ */ jsxs("svg", {
		width: "20",
		height: "20",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [
			/* @__PURE__ */ jsx("line", {
				x1: "3",
				y1: "6",
				x2: "21",
				y2: "6"
			}),
			/* @__PURE__ */ jsx("line", {
				x1: "3",
				y1: "12",
				x2: "21",
				y2: "12"
			}),
			/* @__PURE__ */ jsx("line", {
				x1: "3",
				y1: "18",
				x2: "21",
				y2: "18"
			})
		]
	});
}
var PARTNER_NAV_ITEMS = [
	{
		section: "Overview",
		items: [{
			path: "/partner-dashboard",
			label: "Dashboard",
			icon: DashboardIcon
		}]
	},
	{
		section: "Cases",
		items: [{
			path: "/partner-dashboard/submit-case",
			label: "Submit Care",
			icon: SubmitIcon
		}, {
			path: "/partner-dashboard/cases",
			label: "All Cases",
			icon: CasesIcon
		}]
	},
	{
		section: "Billing",
		items: [{
			path: "/partner-dashboard/billing",
			label: "Billing",
			icon: BillingIcon
		}]
	}
];
function isNavActive(itemPath, pathname) {
	if (itemPath === "/partner-dashboard") return pathname === itemPath;
	return pathname === itemPath || pathname.startsWith(`${itemPath}/`);
}
function PartnerLayout({ children }) {
	const { partnerUser, partner, logout } = usePartner();
	const navigate = useNavigate();
	const location = useLocation();
	const [sidebarOpen, setSidebarOpen] = useState(false);
	const handleLogout = async () => {
		await logout();
		navigate("/partner-login", { replace: true });
	};
	const companyName = partner?.companyName || partnerUser?.name || "Partner";
	const initials = companyName.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
	const pageTitle = PARTNER_NAV_ITEMS.flatMap((section) => section.items).find((item) => isNavActive(item.path, location.pathname))?.label || "Partner";
	return /* @__PURE__ */ jsxs("div", {
		className: "ad-root",
		children: [
			sidebarOpen && /* @__PURE__ */ jsx("div", {
				style: {
					position: "fixed",
					inset: 0,
					background: "rgba(0,0,0,.4)",
					zIndex: 199
				},
				onClick: () => setSidebarOpen(false)
			}),
			/* @__PURE__ */ jsxs("aside", {
				className: `ad-sidebar${sidebarOpen ? " open" : ""}`,
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "ad-profile",
						children: [/* @__PURE__ */ jsx("div", {
							className: "ad-profile-avatar",
							children: initials
						}), /* @__PURE__ */ jsxs("div", {
							className: "ad-profile-info",
							children: [/* @__PURE__ */ jsx("div", {
								className: "ad-profile-name",
								children: companyName
							}), /* @__PURE__ */ jsx("div", {
								className: "ad-profile-role",
								children: "Partner"
							})]
						})]
					}),
					/* @__PURE__ */ jsx("nav", {
						className: "ad-nav",
						children: PARTNER_NAV_ITEMS.map((section) => /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
							className: "ad-nav-section-label",
							children: section.section
						}), section.items.map((item) => {
							const Icon = item.icon;
							const active = isNavActive(item.path, location.pathname);
							return /* @__PURE__ */ jsxs(Link, {
								to: item.path,
								className: `ad-nav-item${active ? " active" : ""}`,
								onClick: () => setSidebarOpen(false),
								children: [/* @__PURE__ */ jsx("span", {
									className: "ad-nav-icon",
									children: /* @__PURE__ */ jsx(Icon, {})
								}), item.label]
							}, item.path);
						})] }, section.section))
					}),
					/* @__PURE__ */ jsx("div", {
						className: "ad-sidebar-footer",
						children: /* @__PURE__ */ jsxs("button", {
							className: "ad-logout-btn",
							onClick: handleLogout,
							children: [/* @__PURE__ */ jsxs("svg", {
								width: "16",
								height: "16",
								viewBox: "0 0 24 24",
								fill: "none",
								stroke: "currentColor",
								strokeWidth: "1.8",
								strokeLinecap: "round",
								strokeLinejoin: "round",
								children: [
									/* @__PURE__ */ jsx("path", { d: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" }),
									/* @__PURE__ */ jsx("polyline", { points: "16 17 21 12 16 7" }),
									/* @__PURE__ */ jsx("line", {
										x1: "21",
										y1: "12",
										x2: "9",
										y2: "12"
									})
								]
							}), "Sign Out"]
						})
					})
				]
			}),
			/* @__PURE__ */ jsxs("main", {
				className: "ad-main",
				id: "main-content",
				tabIndex: -1,
				children: [/* @__PURE__ */ jsxs("header", {
					className: "ad-topbar",
					children: [/* @__PURE__ */ jsxs("div", {
						style: {
							display: "flex",
							alignItems: "center",
							gap: 14
						},
						children: [/* @__PURE__ */ jsx("button", {
							onClick: () => setSidebarOpen((v) => !v),
							style: {
								background: "none",
								border: "none",
								cursor: "pointer",
								display: "flex",
								color: "#cbd5e1",
								padding: 4
							},
							"aria-label": "Toggle menu",
							children: /* @__PURE__ */ jsx(HamburgerIcon, {})
						}), /* @__PURE__ */ jsx("div", {
							className: "ad-topbar-title",
							children: pageTitle
						})]
					}), /* @__PURE__ */ jsx("div", {
						className: "ad-topbar-right",
						children: /* @__PURE__ */ jsx("span", {
							className: "ad-topbar-user",
							children: companyName
						})
					})]
				}), /* @__PURE__ */ jsx("div", {
					className: "ad-content",
					children: /* @__PURE__ */ jsx(ErrorBoundary, {
						resetKey: location.pathname,
						children
					})
				})]
			})
		]
	});
}
//#endregion
export { PartnerLayout as default };
