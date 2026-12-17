import { t as usePrefersReducedMotion } from "./usePrefersReducedMotion-DB0VBHsc.js";
import { Link } from "react-router-dom";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
//#region src/components/ServiceSwitcher.jsx
/**
* Default row configuration for the featured card's detail list.
* Override via the `rowConfig` prop if a dataset needs different labels
* (e.g. "Symptom" / "Specialist" instead of "Condition" / "Route").
*/
var DEFAULT_ROW_CONFIG = [
	{
		key: "condition",
		label: "Condition"
	},
	{
		key: "need",
		label: "Need"
	},
	{
		key: "route",
		label: "Route"
	},
	{
		key: "status",
		label: "Status"
	}
];
/**
* ServiceSwitcher — a fully data-driven, reusable "service picker" widget.
*
* Renders a dark featured card for the active service, a grid of selectable
* service cards, a bottom info bar, and prev/next pagination. Auto-rotates
* through `services` on an interval, which resets whenever the user
* interacts (card click or arrow navigation).
*
* Nothing about the content is hardcoded — every page that uses this
* component supplies its own `services` array and (optionally) its own
* accent color per service, row labels, and rotation timing.
*
* @param {Array<{
*   id?: string|number,
*   icon: React.ComponentType,
*   category: string,
*   title: string,
*   subtitle?: string,
*   condition?: string,
*   need?: string,
*   route?: string,
*   status?: string,
*   tags?: string[],
*   accent?: string,
*   eyebrow?: string,
*   path?: string,
* }>} props.services - The list of services to display. Required. A
*   service with a `path` renders its grid card as an internal `<Link>`
*   (for interlinking to that service's own page) in addition to
*   selecting it; without `path` the card just selects, as a `<button>`.
* @param {string} [props.eyebrow="Wellness consultation"] - Default kicker
*   label shown above the featured card's title; a service can override it
*   with its own `eyebrow` field.
* @param {string} [props.accent="#2F5DF6"] - Default accent color used for
*   the active grid card, icons, and tag pills; a service can override it
*   with its own `accent` field.
* @param {Array<{key:string,label:string}>} [props.rowConfig] - Labels/keys
*   for the featured card's detail rows.
* @param {number} [props.autoRotateMs=5000] - Interval between automatic
*   rotations. Pass 0/false to disable auto-rotation.
* @param {string} [props.className] - Extra class name for the outer wrapper.
*/
function ServiceSwitcher({ services, eyebrow = "Wellness consultation", accent = "#2F5DF6", rowConfig = DEFAULT_ROW_CONFIG, autoRotateMs = 5e3, className = "" }) {
	const [activeIndex, setActiveIndex] = useState(0);
	const timerRef = useRef(null);
	const count = services?.length ?? 0;
	const goTo = useCallback((index) => {
		if (count === 0) return;
		setActiveIndex((index % count + count) % count);
	}, [count]);
	const reducedMotion = usePrefersReducedMotion();
	const restartTimer = useCallback(() => {
		if (timerRef.current) clearInterval(timerRef.current);
		if (!autoRotateMs || count <= 1 || reducedMotion) return;
		timerRef.current = setInterval(() => {
			setActiveIndex((prev) => (prev + 1) % count);
		}, autoRotateMs);
	}, [
		autoRotateMs,
		count,
		reducedMotion
	]);
	useEffect(() => {
		restartTimer();
		return () => clearInterval(timerRef.current);
	}, [restartTimer]);
	useEffect(() => {
		if (activeIndex >= count) setActiveIndex(0);
	}, [count, activeIndex]);
	const handleSelect = (index) => {
		goTo(index);
		restartTimer();
	};
	const handlePrev = () => {
		goTo(activeIndex - 1);
		restartTimer();
	};
	const handleNext = () => {
		goTo(activeIndex + 1);
		restartTimer();
	};
	if (!count) return null;
	const active = services[activeIndex];
	const ActiveIcon = active.icon;
	const activeAccent = active.accent || accent;
	const activeEyebrow = active.eyebrow || eyebrow;
	return /* @__PURE__ */ jsxs("div", {
		className: `svc-switcher ${className}`,
		style: { "--svc-accent": activeAccent },
		children: [
			/* @__PURE__ */ jsx(AnimatePresence, {
				mode: "wait",
				children: /* @__PURE__ */ jsxs(motion.div, {
					className: "svc-switcher__feature",
					initial: {
						opacity: 0,
						y: 10
					},
					animate: {
						opacity: 1,
						y: 0
					},
					exit: {
						opacity: 0,
						y: -10
					},
					transition: {
						duration: .28,
						ease: [
							.22,
							1,
							.36,
							1
						]
					},
					children: [/* @__PURE__ */ jsxs("div", {
						className: "svc-switcher__feature-top",
						children: [/* @__PURE__ */ jsxs("div", {
							className: "svc-switcher__feature-heading",
							children: [/* @__PURE__ */ jsx("p", {
								className: "svc-switcher__eyebrow",
								children: activeEyebrow
							}), /* @__PURE__ */ jsx("h3", {
								className: "svc-switcher__title",
								children: active.title
							})]
						}), ActiveIcon && /* @__PURE__ */ jsx("span", {
							className: "svc-switcher__icon-badge",
							"aria-hidden": "true",
							children: /* @__PURE__ */ jsx(ActiveIcon, { size: 18 })
						})]
					}), /* @__PURE__ */ jsx("div", {
						className: "svc-switcher__rows",
						children: rowConfig.map(({ key, label }) => active[key] != null && /* @__PURE__ */ jsxs("div", {
							className: "svc-switcher__row",
							children: [/* @__PURE__ */ jsx("span", {
								className: "svc-switcher__row-label",
								children: label
							}), /* @__PURE__ */ jsx("span", {
								className: "svc-switcher__row-value",
								children: active[key]
							})]
						}, key))
					})]
				}, active.id ?? activeIndex)
			}),
			/* @__PURE__ */ jsx("div", {
				className: "svc-switcher__grid",
				children: services.map((service, index) => {
					const Icon = service.icon;
					const isActive = index === activeIndex;
					const cardChildren = /* @__PURE__ */ jsxs(Fragment$1, { children: [
						Icon && /* @__PURE__ */ jsx("span", {
							className: "svc-switcher__card-icon",
							"aria-hidden": "true",
							children: /* @__PURE__ */ jsx(Icon, { size: 17 })
						}),
						/* @__PURE__ */ jsx("span", {
							className: "svc-switcher__card-title",
							children: service.category
						}),
						service.subtitle && /* @__PURE__ */ jsx("span", {
							className: "svc-switcher__card-subtitle",
							children: service.subtitle
						})
					] });
					const cardClassName = `svc-switcher__card ${isActive ? "is-active" : ""}`;
					const cardStyle = { "--svc-accent": service.accent || accent };
					return service.path ? /* @__PURE__ */ jsx(Link, {
						to: service.path,
						className: cardClassName,
						style: cardStyle,
						onClick: () => handleSelect(index),
						"aria-current": isActive ? "true" : void 0,
						children: cardChildren
					}, service.id ?? index) : /* @__PURE__ */ jsx("button", {
						type: "button",
						className: cardClassName,
						style: cardStyle,
						onClick: () => handleSelect(index),
						"aria-pressed": isActive,
						children: cardChildren
					}, service.id ?? index);
				})
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "svc-switcher__bottombar",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "svc-switcher__bottombar-left",
					children: [ActiveIcon && /* @__PURE__ */ jsx("span", {
						className: "svc-switcher__bottombar-icon",
						"aria-hidden": "true",
						children: /* @__PURE__ */ jsx(ActiveIcon, { size: 15 })
					}), /* @__PURE__ */ jsx("span", {
						className: "svc-switcher__bottombar-category",
						children: active.category
					})]
				}), active.tags?.length > 0 && /* @__PURE__ */ jsx("div", {
					className: "svc-switcher__tags",
					children: active.tags.map((tag) => /* @__PURE__ */ jsx("span", {
						className: "svc-switcher__tag",
						children: tag
					}, tag))
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "svc-switcher__pagination",
				children: [
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "svc-switcher__nav-btn",
						onClick: handlePrev,
						"aria-label": "Previous service",
						children: /* @__PURE__ */ jsx(ChevronLeft, { size: 16 })
					}),
					/* @__PURE__ */ jsx("div", {
						className: "svc-switcher__dots",
						children: services.map((service, index) => /* @__PURE__ */ jsx("span", { className: `svc-switcher__dot ${index === activeIndex ? "is-active" : ""}` }, service.id ?? index))
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "svc-switcher__nav-btn",
						onClick: handleNext,
						"aria-label": "Next service",
						children: /* @__PURE__ */ jsx(ChevronRight, { size: 16 })
					})
				]
			})
		]
	});
}
//#endregion
//#region src/components/CatHeroSection.jsx
/**
* CatHeroSection — shared two-column hero for the Categories, Specialties and
* Symptoms directory pages.
*
* Left column: optional badge, page heading, description and stat tiles.
* Right column: the interactive ServiceSwitcher card (featured panel, 2×2
* service grid, info bar, pagination). All content comes from the page.
*
* @param {string} [props.id] - Optional section id (e.g. "top" for in-page anchors).
* @param {{icon?: React.ReactNode, label: string}} [props.badge] - Optional pill above the heading.
* @param {React.ReactNode} props.title - Page <h1> content.
* @param {React.ReactNode} props.description - Supporting paragraph.
* @param {Array<{value: string, label: string}>} [props.stats] - Stat tiles under the copy.
* @param {Array<object>} props.services - Passed straight to ServiceSwitcher.
* @param {object} [props.switcherProps] - Extra ServiceSwitcher props (eyebrow, accent, rowConfig, …).
*/
function CatHeroSection({ id, badge, title, description, stats = [], services, switcherProps = {} }) {
	const headingId = useId();
	return /* @__PURE__ */ jsx("section", {
		id,
		className: "cat-hero-section",
		"aria-labelledby": headingId,
		children: /* @__PURE__ */ jsxs("div", {
			className: "cat-hero-section__inner",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "cat-hero-section__content",
				children: [
					badge && /* @__PURE__ */ jsxs("div", {
						className: "cat-hero-section__badge",
						children: [badge.icon, badge.label]
					}),
					/* @__PURE__ */ jsx("h1", {
						id: headingId,
						className: "cat-hero-section__title",
						children: title
					}),
					/* @__PURE__ */ jsx("p", {
						className: "cat-hero-section__copy",
						children: description
					}),
					stats.length > 0 && /* @__PURE__ */ jsx("div", {
						className: "cat-hero-section__stats",
						children: stats.map(({ value, label }) => /* @__PURE__ */ jsxs("div", {
							className: "cat-hero-section__stat",
							children: [/* @__PURE__ */ jsx("div", {
								className: "cat-hero-section__stat-num",
								children: value
							}), /* @__PURE__ */ jsx("div", {
								className: "cat-hero-section__stat-label",
								children: label
							})]
						}, label))
					})
				]
			}), /* @__PURE__ */ jsx("div", {
				className: "cat-hero-section__panel",
				children: /* @__PURE__ */ jsx(ServiceSwitcher, {
					services,
					...switcherProps
				})
			})]
		})
	});
}
//#endregion
//#region src/components/CareHighlightsSection.jsx
/**
* CareHighlightsSection — shared "eyebrow + heading + copy | card grid"
* section used by the Categories, Specialties and Symptoms pages.
*
* @param {string} [props.id] - Optional section id for in-page anchors.
* @param {string} props.eyebrow - Small uppercase label above the heading.
* @param {React.ReactNode} props.title - Section <h2> content.
* @param {React.ReactNode} props.description - Supporting paragraph.
* @param {Array<{title: string, desc: string}>} props.items - Cards on the right.
*/
function CareHighlightsSection({ id, eyebrow, title, description, items = [] }) {
	return /* @__PURE__ */ jsx("section", {
		id,
		className: "care-highlights",
		children: /* @__PURE__ */ jsx("div", {
			className: "care-highlights__wrap",
			children: /* @__PURE__ */ jsxs("div", {
				className: "care-highlights__grid",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "care-highlights__left",
					children: [
						/* @__PURE__ */ jsx("span", {
							className: "care-highlights__eyebrow",
							children: eyebrow
						}),
						/* @__PURE__ */ jsx("h2", {
							className: "care-highlights__title",
							children: title
						}),
						/* @__PURE__ */ jsx("p", {
							className: "care-highlights__copy",
							children: description
						})
					]
				}), /* @__PURE__ */ jsx("div", {
					className: "care-highlights__cards",
					children: items.map((item) => /* @__PURE__ */ jsxs("div", {
						className: "care-highlights__card",
						children: [/* @__PURE__ */ jsx("h3", { children: item.title }), /* @__PURE__ */ jsx("p", { children: item.desc })]
					}, item.title))
				})]
			})
		})
	});
}
//#endregion
export { CatHeroSection as n, CareHighlightsSection as t };
