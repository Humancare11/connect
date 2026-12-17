/* empty css                         */
import { Link } from "react-router-dom";
import "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/PrivacyPolicies/DeleteAccount.jsx
var DeleteAccountPolicyPage = () => {
	return /* @__PURE__ */ jsx("div", {
		className: "rcp-page",
		children: /* @__PURE__ */ jsxs("div", {
			className: "rcp-content",
			children: [
				/* @__PURE__ */ jsxs("header", {
					className: "rcp-hero",
					children: [/* @__PURE__ */ jsx("h1", {
						className: "rcp-title",
						children: "Delete Your Account"
					}), /* @__PURE__ */ jsx("p", {
						className: "rcp-intro",
						children: "You can ask us to delete your Humancare Connect account from this website or from the mobile app. This page explains how to submit a request, what happens next, which information we delete and which we keep, and how to reach us if you need help."
					})]
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "rcp-section",
					children: [
						/* @__PURE__ */ jsx("h2", {
							className: "rcp-heading",
							children: "How to Request Deletion on the Website"
						}),
						/* @__PURE__ */ jsxs("ol", {
							className: "rcp-list",
							children: [
								/* @__PURE__ */ jsx("li", { children: "Log in to your account at humancareconnect.co with your registered email and password, or with Google." }),
								/* @__PURE__ */ jsxs("li", { children: [
									"Open ",
									/* @__PURE__ */ jsx("strong", { children: "Profile Settings" }),
									" from the account menu."
								] }),
								/* @__PURE__ */ jsxs("li", { children: [
									"Scroll to the ",
									/* @__PURE__ */ jsx("strong", { children: "Delete account" }),
									" section at the bottom of the page and select ",
									/* @__PURE__ */ jsx("strong", { children: "Delete my account" }),
									"."
								] }),
								/* @__PURE__ */ jsxs("li", { children: [
									"Read the information shown, optionally tell us why you are leaving, tick the confirmation box and select",
									" ",
									/* @__PURE__ */ jsx("strong", { children: "Submit deletion request" }),
									"."
								] })
							]
						}),
						/* @__PURE__ */ jsx("p", { children: /* @__PURE__ */ jsx(Link, {
							to: "/login",
							state: { from: "/user/profile-settings" },
							className: "rcp-link",
							children: "Log in and go to Profile Settings"
						}) })
					]
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "rcp-section",
					children: [/* @__PURE__ */ jsx("h2", {
						className: "rcp-heading",
						children: "How to Request Deletion in the Mobile App"
					}), /* @__PURE__ */ jsxs("ol", {
						className: "rcp-list",
						children: [
							/* @__PURE__ */ jsx("li", { children: "Open the Humancare Connect app and sign in." }),
							/* @__PURE__ */ jsxs("li", { children: [
								"On the Home screen, tap your profile circle (your initial, at the top right) to open your ",
								/* @__PURE__ */ jsx("strong", { children: "Account" }),
								" page."
							] }),
							/* @__PURE__ */ jsxs("li", { children: [
								"In the ",
								/* @__PURE__ */ jsx("strong", { children: "Danger Zone" }),
								" section, select",
								" ",
								/* @__PURE__ */ jsx("strong", { children: "Delete My Account" }),
								"."
							] }),
							/* @__PURE__ */ jsx("li", { children: "Review the information, optionally add a reason, confirm, and submit your request." })
						]
					})]
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "rcp-section",
					children: [/* @__PURE__ */ jsx("h2", {
						className: "rcp-heading",
						children: "What Happens Next"
					}), /* @__PURE__ */ jsxs("ul", {
						className: "rcp-list",
						children: [
							/* @__PURE__ */ jsx("li", { children: "Deletion is not instant. Your request is sent to our team, who review it. We email you when we receive it and again once it has been processed." }),
							/* @__PURE__ */ jsx("li", { children: "Until your request is processed your account stays active and you can keep using it." }),
							/* @__PURE__ */ jsx("li", { children: "While a request is pending you can cancel it from Profile Settings on the website." }),
							/* @__PURE__ */ jsx("li", { children: "If we are unable to complete a request we will email you, and your account will remain active. You can submit a new request at any time." })
						]
					})]
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "rcp-section",
					children: [
						/* @__PURE__ */ jsx("h2", {
							className: "rcp-heading",
							children: "What We Delete"
						}),
						/* @__PURE__ */ jsx("p", { children: "When your request is approved, your account is deleted and you can no longer sign in. This removes the information stored in your account profile, including:" }),
						/* @__PURE__ */ jsxs("ul", {
							className: "rcp-list",
							children: [
								/* @__PURE__ */ jsx("li", { children: "Your name, email address and mobile number" }),
								/* @__PURE__ */ jsx("li", { children: "Your date of birth, gender and location details" }),
								/* @__PURE__ */ jsx("li", { children: "Your sign-in details (your password and any linked Google or Apple sign-in)" }),
								/* @__PURE__ */ jsx("li", { children: "Your consent settings stored on the account" })
							]
						})
					]
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "rcp-section",
					children: [
						/* @__PURE__ */ jsx("h2", {
							className: "rcp-heading",
							children: "What We Keep"
						}),
						/* @__PURE__ */ jsx("p", { children: "Some information is not removed when your account is deleted because we are required to keep it, or need it to run and protect the service. This includes:" }),
						/* @__PURE__ */ jsxs("ul", {
							className: "rcp-list",
							children: [
								/* @__PURE__ */ jsx("li", { children: "Appointment and consultation history, including consultation notes" }),
								/* @__PURE__ */ jsx("li", { children: "Payment records and invoices" }),
								/* @__PURE__ */ jsx("li", { children: "Medical records, such as prescriptions and medical certificates" }),
								/* @__PURE__ */ jsx("li", { children: "Activity and security logs, and records of the consents you gave" })
							]
						}),
						/* @__PURE__ */ jsx("p", { children: "Medical and billing records are retained as required by applicable law. Records that are no longer required are deleted in line with our data-retention schedule." }),
						/* @__PURE__ */ jsxs("p", { children: [
							"To understand how your information is used and kept, please read our",
							" ",
							/* @__PURE__ */ jsx("a", {
								href: "https://humancareconnect.co/privacy-policy",
								target: "_blank",
								rel: "noopener noreferrer",
								className: "rcp-link",
								children: "Privacy Policy"
							}),
							"."
						] })
					]
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "rcp-section",
					children: [/* @__PURE__ */ jsx("h2", {
						className: "rcp-heading",
						children: "Need Help?"
					}), /* @__PURE__ */ jsxs("p", { children: [
						"If you cannot sign in, cannot complete the steps above, or have questions about your personal data, email our support team at",
						" ",
						/* @__PURE__ */ jsx("a", {
							href: "mailto:support@humancareconnect.co?subject=Account%20Deletion%20Request",
							className: "rcp-link",
							children: "support@humancareconnect.co"
						}),
						" ",
						"from the email address registered on your account, and we will help."
					] })]
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "rcp-section",
					children: [
						/* @__PURE__ */ jsx("h2", {
							className: "rcp-heading",
							children: "Contact Us"
						}),
						/* @__PURE__ */ jsx("p", { children: "For any questions or to exercise your rights under this policy, contact us at:" }),
						/* @__PURE__ */ jsxs("p", {
							className: "rcp-address",
							children: [
								"Humancare Connect, Inc.,",
								/* @__PURE__ */ jsx("br", {}),
								"4 Peddlers Row, 1091, Newark, DE 19702, USA"
							]
						}),
						/* @__PURE__ */ jsxs("p", {
							className: "rcp-address",
							children: [
								"Phone:",
								" ",
								/* @__PURE__ */ jsx("a", {
									href: "tel:+13023033993",
									className: "rcp-link",
									children: "+1 302 303 3993"
								})
							]
						}),
						/* @__PURE__ */ jsxs("p", { children: [
							"Email:",
							" ",
							/* @__PURE__ */ jsx("a", {
								href: "mailto:support@humancareconnect.co",
								className: "rcp-link",
								children: "support@humancareconnect.co"
							})
						] })
					]
				})
			]
		})
	});
};
//#endregion
export { DeleteAccountPolicyPage as default };
