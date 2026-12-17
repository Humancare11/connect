/* empty css                         */
import { useEffect } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/PrivacyPolicies/PrivacyPolicy1.jsx
var PrivacyPolicy1 = () => {
	useEffect(() => {
		const hash = typeof window !== "undefined" ? window.location.hash : "";
		if (!hash || hash.length < 2) return;
		let id = hash.slice(1);
		try {
			id = decodeURIComponent(id);
		} catch {}
		document.getElementById(id)?.scrollIntoView();
	}, []);
	return /* @__PURE__ */ jsx("div", {
		className: "rcp-page",
		children: /* @__PURE__ */ jsxs("div", {
			className: "rcp-content",
			children: [
				/* @__PURE__ */ jsxs("header", {
					className: "rcp-hero",
					children: [/* @__PURE__ */ jsx("h1", {
						className: "rcp-title",
						children: "Privacy Policy"
					}), /* @__PURE__ */ jsx("p", {
						className: "rcp-intro",
						children: "This Privacy Policy describes how Humancare Connect, Inc. (\"we,\" \"us,\" or \"our\") collects, uses, shares, and protects information about you when you visit or use the Humancare Connect telehealth platform at humancareconnect.co (the \"Platform\"). By using the Platform, you agree to the practices described in this policy. If you do not agree, please do not use the Platform."
					})]
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "rcp-section",
					children: [
						/* @__PURE__ */ jsx("h2", {
							className: "rcp-heading",
							children: "Information We Collect"
						}),
						/* @__PURE__ */ jsx("p", { children: "We collect information you provide directly, such as your name, date of birth, contact details, health and medical information submitted during consultations or intake forms, and payment information processed through our secure payment provider. When you communicate with us by email, chat, or through our support channels, we retain those communications." }),
						/* @__PURE__ */ jsx("p", { children: "We also collect information automatically when you use the Platform, including your device identifiers, IP address, browser type, operating system, pages visited, and session activity. When you create an account, we also use your IP address to estimate your approximate location (country, state or province, and city) so we can pre-fill your profile; you can review and change it at any time from your profile settings. We use cookies and similar technologies for this purpose — see our Cookie Policy for full details. Where you connect to us through a referring provider, insurer, or identity verification service, we may receive information from those third parties as well." }),
						/* @__PURE__ */ jsxs("p", { children: [
							"IP geolocation by DB-IP (",
							/* @__PURE__ */ jsx("a", {
								href: "https://db-ip.com",
								target: "_blank",
								rel: "noopener noreferrer",
								children: "https://db-ip.com"
							}),
							")."
						] })
					]
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "rcp-section",
					children: [/* @__PURE__ */ jsx("h2", {
						className: "rcp-heading",
						children: "How We Use Your Information"
					}), /* @__PURE__ */ jsx("p", { children: "We use the information we collect to provide, operate, and improve our telehealth services, including scheduling and facilitating virtual consultations with licensed providers, processing payments and managing billing, and sending appointment confirmations, reminders, and follow-up communications. We use your information to respond to support requests, detect and prevent fraud or security incidents, conduct internal quality improvement, and comply with applicable federal and state laws including HIPAA." })]
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "rcp-section",
					children: [/* @__PURE__ */ jsx("h2", {
						className: "rcp-heading",
						children: "How We Share Your Information"
					}), /* @__PURE__ */ jsx("p", { children: "We do not sell your personal information. We share your information with licensed healthcare providers on our platform for the purpose of delivering care, and with business associates who perform services on our behalf under signed Business Associate Agreements. We may share information with pharmacies and laboratories to fulfill prescriptions or diagnostic orders, and with insurance companies and payers for billing and claims processing. We may disclose information to law enforcement or government agencies when required by law, and to successor entities in the event of a merger, acquisition, or sale of assets." })]
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "rcp-section",
					id: "website-chat",
					children: [
						/* @__PURE__ */ jsx("h2", {
							className: "rcp-heading",
							children: "Website Chat and AI Assistant"
						}),
						/* @__PURE__ */ jsx("p", { children: "Our website has a chat window. When you open it, you first chat with Connect AI, an automated assistant. You can ask for a live member of our team at any time." }),
						/* @__PURE__ */ jsxs("p", { children: [/* @__PURE__ */ jsx("strong", { children: "Connect AI is not a doctor." }), " It does not diagnose conditions, recommend treatments or medications, or interpret symptoms or test results. It can answer questions about our services, prices and booking, and help you book a visit with a licensed Humancare clinician. The chat is not for emergencies. If you have a medical emergency, call 911 or your local emergency number."] }),
						/* @__PURE__ */ jsxs("p", { children: [/* @__PURE__ */ jsx("strong", { children: "What we collect in chat." }), " Your name and email address (required), your phone number (optional), the messages and files you send, the language you write in, and technical details such as your device, browser, the pages you visit on our site and your approximate location (city, state and country) based on your IP address."] }),
						/* @__PURE__ */ jsxs("p", { children: [/* @__PURE__ */ jsx("strong", { children: "How we use it." }), " To answer your questions, connect you with our team, translate messages between you and our staff, email you if we could not reply in the chat, keep a record of the conversation, and protect the chat from abuse."] }),
						/* @__PURE__ */ jsxs("p", { children: [/* @__PURE__ */ jsx("strong", { children: "How the AI assistant processes your messages." }), " Your messages are processed by our AI service provider, OpenAI, under a Business Associate Agreement as required by HIPAA. Before your messages are sent, we remove your name, email address and phone number. We instruct OpenAI not to store the requests, and OpenAI does not use them to train its models. The same provider helps our staff with translations, reply suggestions and conversation summaries."] }),
						/* @__PURE__ */ jsxs("p", { children: [/* @__PURE__ */ jsx("strong", { children: "Human review." }), " Members of our support and clinical team can read chat conversations, including those handled only by Connect AI. Conversations about medical topics are flagged and reviewed by our team to check the assistant's answers."] }),
						/* @__PURE__ */ jsxs("p", { children: [/* @__PURE__ */ jsx("strong", { children: "Who else receives your information." }), " Our hosting, database and email providers, each under an agreement that protects your information. We do not sell your chat information or use it for advertising."] }),
						/* @__PURE__ */ jsxs("p", { children: [/* @__PURE__ */ jsx("strong", { children: "Security and retention." }), " Chat messages and contact details are encrypted when stored. Conversations are kept for 365 days and then deleted, unless the law requires us to keep them longer. Ending a chat or clearing it from your device does not delete our record of it; conversations are kept for 365 days, as above."] }),
						/* @__PURE__ */ jsxs("p", { children: [/* @__PURE__ */ jsx("strong", { children: "Chat on your device." }), " We keep a first-party visitor identifier and a chat session token in your browser so your chat continues when you come back. The chat window shows an earlier conversation on that device for up to 30 days after your last message. You can end the chat and, if you wish, tick \"Also clear this chat from this device\" so it no longer appears on this device. Closing the tab, locking your phone or losing your connection does not end your chat."] }),
						/* @__PURE__ */ jsxs("p", { children: [
							/* @__PURE__ */ jsx("strong", { children: "Your choices and rights." }),
							" You can ask to chat with a person instead of Connect AI at any time. You can request a copy of your chat or ask us to delete it by emailing",
							" ",
							/* @__PURE__ */ jsx("a", {
								href: "mailto:support@humancareconnect.co",
								className: "rcp-link",
								children: "support@humancareconnect.co"
							}),
							". You may have other rights under the laws of your state, as described elsewhere in this policy."
						] }),
						/* @__PURE__ */ jsx("p", { children: /* @__PURE__ */ jsx("em", { children: "Last updated: October 16, 2026" }) })
					]
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "rcp-section",
					children: [/* @__PURE__ */ jsx("h2", {
						className: "rcp-heading",
						children: "Health Information and HIPAA"
					}), /* @__PURE__ */ jsx("p", { children: "Your protected health information (PHI) is handled in accordance with the Health Insurance Portability and Accountability Act (HIPAA) and its implementing regulations. Humancare Connect, Inc. is a covered entity under HIPAA. Please review our Notice of Privacy Practices for a complete description of your rights and our obligations regarding your PHI." })]
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "rcp-section",
					children: [/* @__PURE__ */ jsx("h2", {
						className: "rcp-heading",
						children: "Data Retention"
					}), /* @__PURE__ */ jsx("p", { children: "We retain personal information for as long as necessary to provide services, comply with legal obligations, resolve disputes, and enforce our agreements. Medical records are retained in accordance with applicable state and federal law, including after account deletion." })]
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "rcp-section",
					children: [/* @__PURE__ */ jsx("h2", {
						className: "rcp-heading",
						children: "Your Rights"
					}), /* @__PURE__ */ jsx("p", { children: "Depending on your location, you may have the right to access and receive a copy of your personal information, correct inaccurate or incomplete information, request deletion of your information subject to legal retention requirements, opt out of certain uses of your information, and receive your information in a portable format. California residents have additional rights under the CCPA/CPRA — please see our California Privacy Rights Notice for details. To exercise any of these rights, contact us using the information below." })]
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "rcp-section",
					children: [/* @__PURE__ */ jsx("h2", {
						className: "rcp-heading",
						children: "Security"
					}), /* @__PURE__ */ jsx("p", { children: "We implement administrative, technical, and physical safeguards designed to protect your information against unauthorized access, disclosure, alteration, or destruction. No system is completely secure. If you believe your account has been compromised, please contact us immediately." })]
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "rcp-section",
					children: [/* @__PURE__ */ jsx("h2", {
						className: "rcp-heading",
						children: "Children's Privacy"
					}), /* @__PURE__ */ jsx("p", { children: "The Platform is not directed to children under 13. We do not knowingly collect personal information from children under 13 without verifiable parental consent. If you believe we have inadvertently collected such information, please contact us so we may delete it." })]
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "rcp-section",
					children: [/* @__PURE__ */ jsx("h2", {
						className: "rcp-heading",
						children: "Changes to This Policy"
					}), /* @__PURE__ */ jsx("p", { children: "We may update this Privacy Policy from time to time. When we do, we will revise the effective date at the top of this page. Material changes will be communicated through the Platform or by email. Your continued use of the Platform after changes are posted constitutes your acceptance of the updated policy." })]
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
							children: ["Phone: ", /* @__PURE__ */ jsx("a", {
								href: "tel:+13023033993",
								className: "rcp-link",
								children: "+1 302 303 3993"
							})]
						}),
						/* @__PURE__ */ jsxs("p", { children: ["Email: ", /* @__PURE__ */ jsx("a", {
							href: "mailto:support@humancareconnect.co ",
							className: "rcp-link",
							children: "support@humancareconnect.co "
						})] })
					]
				})
			]
		})
	});
};
//#endregion
export { PrivacyPolicy1 as default };
