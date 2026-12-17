import { t as api } from "./api-Hy3yifFV.js";
import { t as uploadFileDirectToS3 } from "./directUpload-4hQNTDp5.js";
import { i as getFlagUrl, n as PhoneInputField, r as findCountryByName, t as COUNTRIES } from "./PhoneInputField-DaEJE0om.js";
import { useNavigate } from "react-router-dom";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { createPortal } from "react-dom";
import { Country } from "country-state-city";
//#region src/components/DatePickerField.jsx
var MONTHS = [
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December"
];
var DAY_HEADERS = [
	"S",
	"M",
	"T",
	"W",
	"T",
	"F",
	"S"
];
var VISUALLY_HIDDEN = {
	position: "absolute",
	width: 1,
	height: 1,
	padding: 0,
	margin: -1,
	overflow: "hidden",
	clip: "rect(0, 0, 0, 0)",
	whiteSpace: "nowrap",
	border: 0
};
function buildCalendar(year, month) {
	const first = new Date(year, month, 1).getDay();
	const daysInMonth = new Date(year, month + 1, 0).getDate();
	const grid = [];
	let row = [];
	for (let i = 0; i < first; i++) row.push(null);
	for (let d = 1; d <= daysInMonth; d++) {
		row.push(d);
		if (row.length === 7) {
			grid.push(row);
			row = [];
		}
	}
	if (row.length) {
		while (row.length < 7) row.push(null);
		grid.push(row);
	}
	return grid;
}
function DatePickerField({ id, name, value, onChange, min = "1880-01-01", max, placeholder = "Select date of birth" }) {
	const today = /* @__PURE__ */ new Date();
	const maxDate = max || today.toISOString().slice(0, 10);
	const parseVal = () => {
		if (value && value.length === 10) {
			const [y, m] = value.split("-").map(Number);
			if (y > 0) return {
				year: y,
				month: m - 1
			};
		}
		return {
			year: today.getFullYear() - 30,
			month: today.getMonth()
		};
	};
	const [open, setOpen] = useState(false);
	const [viewYear, setViewYear] = useState(() => parseVal().year);
	const [viewMonth, setViewMonth] = useState(() => parseVal().month);
	const [dropPos, setDropPos] = useState({
		top: 0,
		left: 0
	});
	const wrapRef = useRef(null);
	const dropRef = useRef(null);
	const minYear = parseInt(min.slice(0, 4));
	const maxYear = parseInt(maxDate.slice(0, 4));
	const yearOptions = [];
	for (let y = maxYear; y >= minYear; y--) yearOptions.push(y);
	const selDate = value && value.length === 10 ? /* @__PURE__ */ new Date(value + "T00:00:00") : null;
	const calendar = useMemo(() => buildCalendar(viewYear, viewMonth), [viewYear, viewMonth]);
	const fmt = (y, m, d) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
	const isDisabled = (d) => {
		if (!d) return true;
		const s = fmt(viewYear, viewMonth, d);
		if (min && s < min) return true;
		if (maxDate && s > maxDate) return true;
		return false;
	};
	const handleToggle = () => {
		if (!open && wrapRef.current) {
			const r = wrapRef.current.getBoundingClientRect();
			setDropPos({
				top: r.bottom + window.scrollY + 4,
				left: r.left + window.scrollX
			});
		}
		setOpen((v) => !v);
	};
	const handleSelect = (d) => {
		if (!d || isDisabled(d)) return;
		onChange(fmt(viewYear, viewMonth, d));
		setOpen(false);
	};
	const handleClear = () => {
		onChange("");
		setOpen(false);
	};
	const prevMonth = () => {
		if (viewMonth === 0) {
			setViewYear((y) => y - 1);
			setViewMonth(11);
		} else setViewMonth((m) => m - 1);
	};
	const nextMonth = () => {
		if (viewMonth === 11) {
			setViewYear((y) => y + 1);
			setViewMonth(0);
		} else setViewMonth((m) => m + 1);
	};
	const canPrev = fmt(viewMonth === 0 ? viewYear - 1 : viewYear, viewMonth === 0 ? 11 : viewMonth - 1, 1) >= min;
	const canNext = fmt(viewMonth === 11 ? viewYear + 1 : viewYear, viewMonth === 11 ? 0 : viewMonth + 1, 1) <= maxDate;
	useEffect(() => {
		if (!open) return;
		const handler = (e) => {
			if (wrapRef.current?.contains(e.target) || dropRef.current?.contains(e.target)) return;
			setOpen(false);
		};
		document.addEventListener("mousedown", handler);
		return () => document.removeEventListener("mousedown", handler);
	}, [open]);
	useEffect(() => {
		const p = parseVal();
		setViewYear(p.year);
		setViewMonth(p.month);
	}, [value]);
	const displayVal = selDate ? selDate.toLocaleDateString("en-GB", {
		day: "numeric",
		month: "long",
		year: "numeric"
	}) : "";
	const todayY = today.getFullYear();
	const todayM = today.getMonth();
	const todayD = today.getDate();
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("style", { children: `
        @keyframes dpDrop {
          from { opacity:0; transform:translateY(-6px) scale(0.97); }
          to   { opacity:1; transform:translateY(0) scale(1); }
        }
        .dp-cell {
          width:40px; height:40px; border:1.5px solid #e2e8f0;
          background:#fff; cursor:pointer; font-size:13px;
          font-family: inherit; color:#334155; border-radius:8px;
          display:flex; align-items:center; justify-content:center;
          transition:all 0.12s; font-weight:500;
        }
        .dp-cell:hover:not(.dp-dis) {
          background:#eff6ff; border-color:#93c5fd; color:#1d4ed8;
        }
        .dp-cell.dp-today {
          border-color:#3b82f6; color:#1d4ed8; font-weight:700; background:#eff6ff;
        }
        .dp-cell.dp-sel {
          background:#2563eb; border-color:#2563eb; color:#fff;
          font-weight:700; box-shadow:0 2px 8px rgba(37,99,235,0.3);
        }
        .dp-cell.dp-dis {
          opacity:0.25; cursor:default; border-color:#f1f5f9;
        }
        .dp-hdr-sel {
          height:34px; border:1.5px solid #e2e8f0; border-radius:8px;
          padding:0 28px 0 10px; font-size:13px; font-weight:600;
          font-family: inherit; color:#0f172a; background:#f8fafc;
          cursor:pointer; outline:none; appearance:none;
          background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%2364748b' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E");
          background-repeat:no-repeat; background-position:right 8px center;
          transition:border-color 0.15s;
        }
        .dp-hdr-sel:focus { border-color:#3b82f6; box-shadow:0 0 0 3px rgba(37,99,235,0.1); }
        .dp-nav-btn {
          width:30px; height:30px; border:1.5px solid #e2e8f0; border-radius:8px;
          background:#f8fafc; cursor:pointer; display:flex; align-items:center;
          justify-content:center; transition:all 0.12s; flex-shrink:0;
        }
        .dp-nav-btn:hover:not(:disabled) { background:#eff6ff; border-color:#93c5fd; }
        .dp-nav-btn:disabled { opacity:0.3; cursor:default; }
      ` }), /* @__PURE__ */ jsxs("div", {
		ref: wrapRef,
		style: {
			position: "relative",
			width: "100%"
		},
		children: [/* @__PURE__ */ jsxs("div", {
			role: "button",
			tabIndex: 0,
			onKeyDown: (e) => {
				if (e.target !== e.currentTarget) return;
				if (e.key === "Enter" || e.key === " ") {
					e.preventDefault();
					handleToggle(e);
				}
			},
			id,
			onClick: handleToggle,
			style: {
				display: "flex",
				alignItems: "center",
				width: "100%",
				height: 46,
				padding: "0 14px",
				gap: 10,
				border: open ? "1.5px solid #2563eb" : "1.5px solid #cbd5e1",
				borderRadius: 10,
				background: "#fff",
				cursor: "pointer",
				fontSize: 14,
				fontFamily: "inherit",
				color: selDate ? "#0f172a" : "#9ca3af",
				boxShadow: open ? "0 0 0 3px rgba(37,99,235,0.1)" : "0 1px 3px rgba(0,0,0,0.05)",
				transition: "all 0.2s",
				userSelect: "none"
			},
			children: [
				/* @__PURE__ */ jsxs("svg", {
					width: "17",
					height: "17",
					viewBox: "0 0 24 24",
					fill: "none",
					stroke: "#64748b",
					strokeWidth: "1.8",
					strokeLinecap: "round",
					strokeLinejoin: "round",
					style: { flexShrink: 0 },
					children: [
						/* @__PURE__ */ jsx("rect", {
							x: "3",
							y: "4",
							width: "18",
							height: "18",
							rx: "2"
						}),
						/* @__PURE__ */ jsx("line", {
							x1: "16",
							y1: "2",
							x2: "16",
							y2: "6"
						}),
						/* @__PURE__ */ jsx("line", {
							x1: "8",
							y1: "2",
							x2: "8",
							y2: "6"
						}),
						/* @__PURE__ */ jsx("line", {
							x1: "3",
							y1: "10",
							x2: "21",
							y2: "10"
						})
					]
				}),
				/* @__PURE__ */ jsx("span", {
					style: { flex: 1 },
					children: displayVal || placeholder
				}),
				selDate && /* @__PURE__ */ jsx("button", {
					type: "button",
					onClick: (e) => {
						e.stopPropagation();
						handleClear();
					},
					style: {
						background: "none",
						border: "none",
						cursor: "pointer",
						padding: 2,
						color: "#94a3b8",
						display: "flex"
					},
					children: /* @__PURE__ */ jsxs("svg", {
						width: "14",
						height: "14",
						viewBox: "0 0 24 24",
						fill: "none",
						stroke: "currentColor",
						strokeWidth: "2.2",
						strokeLinecap: "round",
						children: [/* @__PURE__ */ jsx("line", {
							x1: "18",
							y1: "6",
							x2: "6",
							y2: "18"
						}), /* @__PURE__ */ jsx("line", {
							x1: "6",
							y1: "6",
							x2: "18",
							y2: "18"
						})]
					})
				}),
				/* @__PURE__ */ jsx("svg", {
					width: "10",
					height: "6",
					viewBox: "0 0 10 6",
					fill: "none",
					style: {
						flexShrink: 0,
						color: "#64748b",
						transition: "transform 0.18s",
						transform: open ? "rotate(180deg)" : "none"
					},
					children: /* @__PURE__ */ jsx("path", {
						d: "M1 1l4 4 4-4",
						stroke: "currentColor",
						strokeWidth: "1.6",
						strokeLinecap: "round"
					})
				})
			]
		}), open && createPortal(/* @__PURE__ */ jsxs("div", {
			ref: dropRef,
			style: {
				position: "absolute",
				top: dropPos.top,
				left: dropPos.left,
				width: 320,
				background: "#fff",
				border: "1.5px solid #e2e8f0",
				borderRadius: 14,
				boxShadow: "0 16px 48px rgba(0,0,0,0.13), 0 4px 16px rgba(0,0,0,0.07)",
				zIndex: 999999,
				overflow: "hidden",
				animation: "dpDrop 0.2s cubic-bezier(0.34,1.3,0.64,1)",
				fontFamily: "inherit"
			},
			children: [
				/* @__PURE__ */ jsxs("div", {
					style: {
						display: "flex",
						alignItems: "center",
						gap: 6,
						padding: "14px 14px 10px"
					},
					children: [
						/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "dp-nav-btn",
							onClick: prevMonth,
							disabled: !canPrev,
							children: /* @__PURE__ */ jsx("svg", {
								width: "14",
								height: "14",
								viewBox: "0 0 24 24",
								fill: "none",
								stroke: "currentColor",
								strokeWidth: "2.2",
								strokeLinecap: "round",
								children: /* @__PURE__ */ jsx("polyline", { points: "15 18 9 12 15 6" })
							})
						}),
						id && /* @__PURE__ */ jsx("label", {
							htmlFor: `${id}-month`,
							style: VISUALLY_HIDDEN,
							children: "Month"
						}),
						/* @__PURE__ */ jsx("select", {
							id: id ? `${id}-month` : void 0,
							name: name ? `${name}Month` : void 0,
							className: "dp-hdr-sel",
							style: { flex: "1.4" },
							value: viewMonth,
							onChange: (e) => setViewMonth(Number(e.target.value)),
							children: MONTHS.map((m, i) => /* @__PURE__ */ jsx("option", {
								value: i,
								children: m
							}, m))
						}),
						id && /* @__PURE__ */ jsx("label", {
							htmlFor: `${id}-year`,
							style: VISUALLY_HIDDEN,
							children: "Year"
						}),
						/* @__PURE__ */ jsx("select", {
							id: id ? `${id}-year` : void 0,
							name: name ? `${name}Year` : void 0,
							className: "dp-hdr-sel",
							style: { flex: "1" },
							value: viewYear,
							onChange: (e) => setViewYear(Number(e.target.value)),
							children: yearOptions.map((y) => /* @__PURE__ */ jsx("option", {
								value: y,
								children: y
							}, y))
						}),
						/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "dp-nav-btn",
							onClick: nextMonth,
							disabled: !canNext,
							children: /* @__PURE__ */ jsx("svg", {
								width: "14",
								height: "14",
								viewBox: "0 0 24 24",
								fill: "none",
								stroke: "currentColor",
								strokeWidth: "2.2",
								strokeLinecap: "round",
								children: /* @__PURE__ */ jsx("polyline", { points: "9 18 15 12 9 6" })
							})
						})
					]
				}),
				/* @__PURE__ */ jsx("div", {
					style: {
						display: "grid",
						gridTemplateColumns: "repeat(7,1fr)",
						padding: "0 10px 4px",
						textAlign: "center"
					},
					children: DAY_HEADERS.map((d, i) => /* @__PURE__ */ jsx("div", {
						style: {
							fontSize: 11,
							fontWeight: 700,
							color: "#94a3b8",
							padding: "2px 0",
							letterSpacing: "0.5px"
						},
						children: d
					}, i))
				}),
				/* @__PURE__ */ jsx("div", {
					style: { padding: "0 10px 10px" },
					children: calendar.map((row, ri) => /* @__PURE__ */ jsx("div", {
						style: {
							display: "grid",
							gridTemplateColumns: "repeat(7,1fr)",
							gap: 2,
							justifyItems: "center",
							marginBottom: 2
						},
						children: row.map((d, ci) => {
							if (d === null) return /* @__PURE__ */ jsx("div", { style: {
								width: 40,
								height: 40
							} }, ci);
							const disabled = isDisabled(d);
							const isSel = selDate && selDate.getDate() === d && selDate.getMonth() === viewMonth && selDate.getFullYear() === viewYear;
							return /* @__PURE__ */ jsx("button", {
								type: "button",
								className: `dp-cell${d === todayD && viewMonth === todayM && viewYear === todayY && !isSel ? " dp-today" : ""}${isSel ? " dp-sel" : ""}${disabled ? " dp-dis" : ""}`,
								onClick: () => handleSelect(d),
								disabled,
								children: d
							}, ci);
						})
					}, ri))
				}),
				/* @__PURE__ */ jsxs("div", {
					style: {
						borderTop: "1px solid #f1f5f9",
						padding: "10px 14px",
						display: "flex",
						justifyContent: "space-between",
						alignItems: "center"
					},
					children: [/* @__PURE__ */ jsx("span", {
						style: {
							fontSize: 13,
							color: selDate ? "#1d4ed8" : "#94a3b8",
							fontWeight: selDate ? 600 : 400
						},
						children: selDate ? selDate.toLocaleDateString("en-GB", {
							day: "numeric",
							month: "long",
							year: "numeric"
						}) : "No date selected"
					}), /* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: () => setOpen(false),
						style: {
							background: "none",
							border: "none",
							fontSize: 13,
							fontWeight: 600,
							color: "#64748b",
							cursor: "pointer",
							padding: "4px 8px",
							fontFamily: "inherit"
						},
						children: "Close"
					})]
				})
			]
		}), document.body)]
	})] });
}
//#endregion
//#region src/pages/doctors/DoctorEnrollments.jsx
var SPECIALTIES = [
	"General Practice",
	"Internal Medicine",
	"Cardiology",
	"Dermatology",
	"Endocrinology",
	"Gastroenterology",
	"Neurology",
	"Oncology",
	"Ophthalmology",
	"Orthopedics",
	"Pediatrics",
	"Psychiatry",
	"Pulmonology",
	"Radiology",
	"Surgery",
	"Urology",
	"OB/GYN",
	"Emergency Medicine",
	"Anesthesiology",
	"Pathology",
	"Other"
];
var QUALIFICATIONS = [
	"MD",
	"DO",
	"NP",
	"PA",
	"Other"
];
var DAYS = [
	"Monday",
	"Tuesday",
	"Wednesday",
	"Thursday",
	"Friday",
	"Saturday",
	"Sunday"
];
var splitPhoneValue = (fullValue, countryMeta) => {
	const digits = String(fullValue || "").replace(/\D/g, "");
	const dial = String(countryMeta?.dial || countryMeta?.dialCode || "").replace(/\D/g, "");
	if (!dial) return {
		countryCode: "",
		phone: digits
	};
	return {
		countryCode: `+${dial}`,
		phone: digits.startsWith(dial) ? digits.slice(dial.length) : digits
	};
};
var getCountryCodeFromDialCode = (dialCode) => {
	if (!dialCode) return "auto";
	const cleanDial = String(dialCode).replace(/\D/g, "");
	return COUNTRIES.find((c) => c.dial === cleanDial)?.code || "auto";
};
var STATE_LICENSING_COUNTRIES = {
	US: {
		label: "State",
		plural: "States",
		items: [
			"Alabama",
			"Alaska",
			"Arizona",
			"Arkansas",
			"California",
			"Colorado",
			"Connecticut",
			"Delaware",
			"District of Columbia",
			"Florida",
			"Georgia",
			"Hawaii",
			"Idaho",
			"Illinois",
			"Indiana",
			"Iowa",
			"Kansas",
			"Kentucky",
			"Louisiana",
			"Maine",
			"Maryland",
			"Massachusetts",
			"Michigan",
			"Minnesota",
			"Mississippi",
			"Missouri",
			"Montana",
			"Nebraska",
			"Nevada",
			"New Hampshire",
			"New Jersey",
			"New Mexico",
			"New York",
			"North Carolina",
			"North Dakota",
			"Ohio",
			"Oklahoma",
			"Oregon",
			"Pennsylvania",
			"Rhode Island",
			"South Carolina",
			"South Dakota",
			"Tennessee",
			"Texas",
			"Utah",
			"Vermont",
			"Virginia",
			"Washington",
			"West Virginia",
			"Wisconsin",
			"Wyoming"
		]
	},
	IN: {
		label: "State/UT",
		plural: "States/UTs",
		items: [
			"Andhra Pradesh",
			"Arunachal Pradesh",
			"Assam",
			"Bihar",
			"Chhattisgarh",
			"Delhi",
			"Goa",
			"Gujarat",
			"Haryana",
			"Himachal Pradesh",
			"Jammu & Kashmir",
			"Jharkhand",
			"Karnataka",
			"Kerala",
			"Ladakh",
			"Madhya Pradesh",
			"Maharashtra",
			"Manipur",
			"Meghalaya",
			"Mizoram",
			"Nagaland",
			"Odisha",
			"Puducherry",
			"Punjab",
			"Rajasthan",
			"Sikkim",
			"Tamil Nadu",
			"Telangana",
			"Tripura",
			"Uttar Pradesh",
			"Uttarakhand",
			"West Bengal",
			"Chandigarh"
		]
	},
	AU: {
		label: "State/Territory",
		plural: "States/Territories",
		items: [
			"New South Wales",
			"Victoria",
			"Queensland",
			"South Australia",
			"Western Australia",
			"Tasmania",
			"Northern Territory",
			"Australian Capital Territory"
		]
	},
	CA: {
		label: "Province/Territory",
		plural: "Provinces/Territories",
		items: [
			"Alberta",
			"British Columbia",
			"Manitoba",
			"New Brunswick",
			"Newfoundland and Labrador",
			"Northwest Territories",
			"Nova Scotia",
			"Nunavut",
			"Ontario",
			"Prince Edward Island",
			"Quebec",
			"Saskatchewan",
			"Yukon"
		]
	},
	DE: {
		label: "Bundesland",
		plural: "Bundesländer",
		items: [
			"Baden-Württemberg",
			"Bavaria",
			"Berlin",
			"Brandenburg",
			"Bremen",
			"Hamburg",
			"Hesse",
			"Lower Saxony",
			"Mecklenburg-Vorpommern",
			"North Rhine-Westphalia",
			"Rhineland-Palatinate",
			"Saarland",
			"Saxony",
			"Saxony-Anhalt",
			"Schleswig-Holstein",
			"Thuringia"
		]
	},
	BR: {
		label: "State",
		plural: "States",
		items: [
			"Acre",
			"Alagoas",
			"Amapá",
			"Amazonas",
			"Bahia",
			"Ceará",
			"Distrito Federal",
			"Espírito Santo",
			"Goiás",
			"Maranhão",
			"Mato Grosso",
			"Mato Grosso do Sul",
			"Minas Gerais",
			"Pará",
			"Paraíba",
			"Paraná",
			"Pernambuco",
			"Piauí",
			"Rio de Janeiro",
			"Rio Grande do Norte",
			"Rio Grande do Sul",
			"Rondônia",
			"Roraima",
			"Santa Catarina",
			"São Paulo",
			"Sergipe",
			"Tocantins"
		]
	},
	MX: {
		label: "State",
		plural: "States",
		items: [
			"Aguascalientes",
			"Baja California",
			"Baja California Sur",
			"Campeche",
			"Chiapas",
			"Chihuahua",
			"Ciudad de México",
			"Coahuila",
			"Colima",
			"Durango",
			"Guanajuato",
			"Guerrero",
			"Hidalgo",
			"Jalisco",
			"México",
			"Michoacán",
			"Morelos",
			"Nayarit",
			"Nuevo León",
			"Oaxaca",
			"Puebla",
			"Querétaro",
			"Quintana Roo",
			"San Luis Potosí",
			"Sinaloa",
			"Sonora",
			"Tabasco",
			"Tamaulipas",
			"Tlaxcala",
			"Veracruz",
			"Yucatán",
			"Zacatecas"
		]
	},
	NG: {
		label: "State",
		plural: "States",
		items: [
			"Abia",
			"Adamawa",
			"Akwa Ibom",
			"Anambra",
			"Bauchi",
			"Bayelsa",
			"Benue",
			"Borno",
			"Cross River",
			"Delta",
			"Ebonyi",
			"Edo",
			"Ekiti",
			"Enugu",
			"FCT Abuja",
			"Gombe",
			"Imo",
			"Jigawa",
			"Kaduna",
			"Kano",
			"Katsina",
			"Kebbi",
			"Kogi",
			"Kwara",
			"Lagos",
			"Nasarawa",
			"Niger",
			"Ogun",
			"Ondo",
			"Osun",
			"Oyo",
			"Plateau",
			"Rivers",
			"Sokoto",
			"Taraba",
			"Yobe",
			"Zamfara"
		]
	}
};
var TIMEZONES = [
	"America/New_York (EST/EDT)",
	"America/Chicago (CST/CDT)",
	"America/Denver (MST/MDT)",
	"America/Los_Angeles (PST/PDT)",
	"America/Anchorage (AKST)",
	"Pacific/Honolulu (HST)",
	"America/Toronto (EST/EDT)",
	"America/Vancouver (PST/PDT)",
	"America/Sao_Paulo (BRT)",
	"America/Argentina/Buenos_Aires (ART)",
	"America/Mexico_City (CST/CDT)",
	"America/Bogota (COT)",
	"America/Lima (PET)",
	"Europe/London (GMT/BST)",
	"Europe/Paris (CET/CEST)",
	"Europe/Berlin (CET/CEST)",
	"Europe/Madrid (CET/CEST)",
	"Europe/Rome (CET/CEST)",
	"Europe/Amsterdam (CET/CEST)",
	"Europe/Stockholm (CET/CEST)",
	"Europe/Moscow (MSK)",
	"Europe/Istanbul (TRT)",
	"Europe/Athens (EET/EEST)",
	"Europe/Bucharest (EET/EEST)",
	"Europe/Warsaw (CET/CEST)",
	"Africa/Cairo (EET)",
	"Africa/Lagos (WAT)",
	"Africa/Nairobi (EAT)",
	"Africa/Johannesburg (SAST)",
	"Africa/Casablanca (WET)",
	"Africa/Accra (GMT)",
	"Africa/Abidjan (GMT)",
	"Africa/Addis_Ababa (EAT)",
	"Africa/Dar_es_Salaam (EAT)",
	"Asia/Dubai (GST)",
	"Asia/Riyadh (AST)",
	"Asia/Baghdad (AST)",
	"Asia/Tehran (IRST)",
	"Asia/Kuwait (AST)",
	"Asia/Muscat (GST)",
	"Asia/Bahrain (AST)",
	"Asia/Kolkata (IST)",
	"Asia/Kathmandu (NPT)",
	"Asia/Dhaka (BST)",
	"Asia/Karachi (PKT)",
	"Asia/Colombo (IST)",
	"Asia/Kabul (AFT)",
	"Asia/Bangkok (ICT)",
	"Asia/Jakarta (WIB)",
	"Asia/Yangon (MMT)",
	"Asia/Singapore (SGT)",
	"Asia/Kuala_Lumpur (MYT)",
	"Asia/Manila (PHT)",
	"Asia/Phnom_Penh (ICT)",
	"Asia/Ho_Chi_Minh (ICT)",
	"Asia/Vientiane (ICT)",
	"Asia/Hong_Kong (HKT)",
	"Asia/Shanghai (CST)",
	"Asia/Taipei (CST)",
	"Asia/Seoul (KST)",
	"Asia/Tokyo (JST)",
	"Asia/Tashkent (UZT)",
	"Asia/Almaty (ALMT)",
	"Asia/Yekaterinburg (YEKT)",
	"Australia/Sydney (AEST/AEDT)",
	"Australia/Melbourne (AEST/AEDT)",
	"Australia/Brisbane (AEST)",
	"Australia/Adelaide (ACST/ACDT)",
	"Australia/Perth (AWST)",
	"Pacific/Auckland (NZST/NZDT)",
	"Pacific/Fiji (FJT)",
	"Pacific/Guam (ChST)",
	"Other"
];
var LANGUAGES = [
	"English",
	"Spanish",
	"French",
	"German",
	"Arabic",
	"Hindi",
	"Portuguese",
	"Chinese (Mandarin)",
	"Chinese (Cantonese)",
	"Japanese",
	"Korean",
	"Italian",
	"Russian",
	"Dutch",
	"Turkish",
	"Urdu",
	"Bengali",
	"Tamil",
	"Telugu",
	"Swahili",
	"Other"
];
var GENDERS = [
	"Male",
	"Female",
	"Others"
];
var getCountryName = (countryCode) => {
	if (!countryCode) return "";
	return Country.getCountryByCode(countryCode)?.name || countryCode;
};
var css = `


:root {
  --navy: #223A5E;
  --teal: #13338e;
  --gold: #C97B1A;
  --bg: #F4F7FB;
  --section-tint: #DCE6F2;
  --white: #FFFFFF;
  --gray-50: #F8FAFC;
  --gray-100: #F1F5F9;
  --gray-200: #E2E8F0;
  --gray-300: #CBD5E1;
  --gray-400: #94A3B8;
  --gray-500: #64748B;
  --gray-600: #475569;
  --gray-700: #334155;
  --red: #DC2626;
  --green: #16A34A;
  --amber: #D97706;
  --radius: 16px;
  --radius-sm: 10px;
  --radius-xs: 6px;
  --shadow-sm: 0 1px 3px rgba(34,58,94,0.06);
  --shadow-md: 0 4px 16px rgba(34,58,94,0.08);
  --shadow-lg: 0 8px 32px rgba(34,58,94,0.12);
  --shadow-xl: 0 16px 48px rgba(34,58,94,0.16);
  --transition: 0.25s cubic-bezier(0.4,0,0.2,1);
}

* { margin:0; padding:0; box-sizing:border-box; }
body, html {
  font-family: var(--font-secondary);
  background: var(--bg);
  color: var(--navy);
  -webkit-font-smoothing: antialiased;
}
h1,h2,h3,h4,h5,h6 {
  font-family: var(--font-primary);
  font-weight: 700;
  letter-spacing: -0.02em;
}
.wizard-root {
  min-height: 100vh;
  background: var(--bg);
  padding-bottom: 40px;
  display: flex;
  flex-direction: column;
}

/* ─── Top Bar ─── */
.top-bar {
  background: var(--navy); padding: 14px 32px;
  display: flex; align-items: center; justify-content: space-between;
  position: sticky; top: 0; z-index: 100;
}
.top-bar-logo {
  font-family: var(--font-primary); font-weight: 800;
  font-size: 18px; color: var(--white); letter-spacing: -0.03em;
}
// .top-bar-logo span { color: var(--teal); }
.draft-badge {
  background: rgba(201,123,26,0.2); color: var(--gold);
  padding: 5px 14px; border-radius: 50px; font-size: 12px;
  font-weight: 600; display: flex; align-items: center; gap: 6px;
}
.draft-badge .dot {
  width: 6px; height: 6px; border-radius: 50%;
  background: var(--gold); animation: pulse-dot 2s infinite;
}
@keyframes pulse-dot { 0%,100%{opacity:1} 50%{opacity:0.3} }

/* ─── Progress ─── */
.progress-section { max-width: 880px; margin: 28px auto 0; padding: 0 24px; }
.progress-steps { display: flex; align-items: center; position: relative; }
.progress-step {
  display: flex; flex-direction: column; align-items: center;
  flex: 1; position: relative; z-index: 2; padding: 0 20px;
}
.progress-circle {
  width: 36px; height: 36px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-family: var(--font-primary); font-weight: 700; font-size: 14px;
  transition: var(--transition); border: 2.5px solid var(--gray-300);
  background: var(--white); color: var(--gray-400);
}
.progress-circle.active {
  border-color: var(--teal); background: var(--teal); color: var(--white);
  box-shadow: 0 0 0 4px rgba(37,99,235,0.15);
}
.progress-circle.done { border-color: var(--teal); background: var(--teal); color: var(--white); }
.progress-label {
  margin-top: 8px; font-size: 11px; font-weight: 500;
  color: var(--gray-400); text-align: center; white-space: nowrap;
}
.progress-label.active { color: var(--teal); font-weight: 600; }
.progress-label.done { color: var(--teal); }
.progress-line-bg {
  position: absolute; top: 18px; left: 10%; right: 10%;
  height: 3px; background: var(--gray-200); z-index: 1; border-radius: 2px;
}
.progress-line-fill {
  position: absolute; top: 18px; left: 10%; height: 3px;
  background: var(--teal); z-index: 1; border-radius: 2px;
  transition: width 0.5s cubic-bezier(0.4,0,0.2,1);
}

/* ─── Card ─── */
.de-step-card {
  max-width: 880px;
  margin: 24px auto 0;
  padding: 0 24px;
  width: 100%;
}
.de-card {
  background: var(--white); border-radius: var(--radius);
  box-shadow: var(--shadow-md); border: 1px solid rgba(34,58,94,0.06);
  overflow: visible; width: 100%;
  // max-height: min(980px, calc(100dvh - 220px));
  display: flex; flex-direction: column;
  min-height: 0;
}
.de-card-header { padding: 28px 32px 20px; border-bottom: 1px solid var(--gray-100); }
.de-card-header h2 { font-size: 22px; color: var(--navy); margin-bottom: 4px; }
.de-card-header p { font-size: 14px; color: var(--gray-500); line-height: 1.5; }
.de-card-body {
  padding: 28px 32px 32px;
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: visible;
  -webkit-overflow-scrolling: touch;
}

/* ─── Form ─── */
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; overflow: visible;  }
.form-grid .full-width { grid-column: 1 / -1; }
.location-row { grid-column: 1 / -1; display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr) minmax(0, 1.1fr); gap: 20px; width: calc(100% - 12px); margin-left: 12px; box-sizing: border-box; } /* spans both form-grid columns; 12px matches .field-group margin so it aligns with Country */
.location-row .field-group { width: 100%; min-width: 0; margin-left: 0; }
.location-row .field-input, .location-row .field-select { width: 100%; min-width: 0; box-sizing: border-box; }
.field-group {
  display: flex; flex-direction: column; gap: 6px;
  position: relative;
  overflow: visible;
  min-width: 0;
}
.field-label { font-size: 13px; font-weight: 600; color: var(--navy); display: flex; align-items: center; gap: 4px; }
.field-label .req { color: var(--red); font-size: 14px; }
.field-input, .field-select, .field-textarea {
  padding: 11px 14px; border: 1.5px solid var(--gray-200);
  border-radius: var(--radius-sm); font-family: var(--font-secondary);
  font-size: 14px; color: var(--navy); background: var(--white);
  transition: var(--transition); outline: none; width: 100%;
  box-sizing: border-box; min-width: 0;
}
.field-input:focus, .field-select:focus, .field-textarea:focus {
  border-color: var(--teal); box-shadow: 0 0 0 3px rgba(37,99,235,0.1);
}
.field-input.error, .field-select.error {
  border-color: var(--red); box-shadow: 0 0 0 3px rgba(220,38,38,0.08);
}
.field-input:disabled, .field-select:disabled {
  background: #f3f4f6; color: #9ca3af; cursor: not-allowed; opacity: 0.6; border-color: #e5e7eb;
}
.field-error { font-size: 12px; color: var(--red); font-weight: 500; }
.field-textarea { resize: vertical; min-height: 80px; }
.field-select {
  cursor: pointer; appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg width='12' height='8' viewBox='0 0 12 8' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1.5L6 6.5L11 1.5' stroke='%2364748B' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat; background-position: right 14px center;
}

/* ─── Buttons ─── */
.btn {
  padding: 12px 28px; border-radius: 50px; font-family: var(--font-secondary);
  font-size: 14px; font-weight: 600; cursor: pointer; border: none;
  transition: var(--transition); display: inline-flex; align-items: center; gap: 8px;
}
.btn-primary { background: var(--teal); color: var(--white); }
.btn-primary:hover { background: #1d4ed8; transform: translateY(-1px); box-shadow: var(--shadow-md); }
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; transform: none; box-shadow: none; }
.btn-secondary { background: var(--gray-100); color: var(--navy); }
.btn-secondary:hover { background: var(--gray-200); }
.btn-outline { background: transparent; border: 1.5px solid var(--gray-200); color: var(--navy); }
.btn-outline:hover { border-color: var(--teal); color: var(--teal); }
.btn-gold { background: var(--gold); color: var(--white); }
.btn-gold:hover { background: #b56e16; }
.btn-danger { background: rgba(220,38,38,0.08); color: var(--red); }
.btn-danger:hover { background: rgba(220,38,38,0.15); }
.btn-sm { padding: 8px 18px; font-size: 13px; }
.btn-xs { padding: 5px 12px; font-size: 12px; border-radius: 8px; }
.btn-row {
  display: flex; justify-content: space-between; align-items: center;
  padding-top: 24px; border-top: 1px solid var(--gray-100); margin-top: 28px;
}

/* ─── Success ─── */
.success-banner {
  display: flex; align-items: center; gap: 8px;
  color: var(--green); font-weight: 600; font-size: 14px;
  padding: 10px 16px; background: rgba(22,163,74,0.08); border-radius: var(--radius-sm);
}

/* ─── File Upload ─── */
.upload-zone {
  border: 2px dashed var(--gray-300); border-radius: var(--radius-sm);
  padding: 24px; text-align: center; cursor: pointer;
  transition: var(--transition); background: var(--gray-50);
}
.upload-zone:hover { border-color: var(--teal); background: rgba(37,99,235,0.03); }
.upload-zone.has-file { border-color: var(--teal); border-style: solid; background: rgba(37,99,235,0.04); }
.upload-zone.error { border-color: var(--amber) !important; background: rgba(217,119,6,0.04) !important; }
.upload-icon { font-size: 28px; margin-bottom: 8px; }
.upload-text { font-size: 13px; color: var(--gray-500); }
.upload-text strong { color: var(--teal); }
.file-preview {
  display: flex; align-items: center; gap: 12px; padding: 10px;
  background: var(--white); border-radius: var(--radius-xs);
  margin-top: 10px; border: 1px solid var(--gray-200);
}
.file-icon { font-size: 24px; }
.file-info { flex: 1; }
.file-name { font-size: 13px; font-weight: 600; color: var(--navy); }
.file-size { font-size: 11px; color: var(--gray-400); }
.file-remove { background: none; border: none; color: var(--gray-400); cursor: pointer; font-size: 16px; padding: 4px; }
.file-remove:hover { color: var(--red); }

/* ─── MultiSelect ─── */
.ms-wrapper { position: relative; }
.ms-trigger {
  display: flex; flex-wrap: wrap; gap: 6px; padding: 8px 12px;
  border: 1.5px solid var(--gray-200); border-radius: var(--radius-sm);
  min-height: 44px; align-items: center; cursor: pointer;
  transition: var(--transition); background: var(--white);
}
.ms-trigger:hover { border-color: var(--gray-300); }
.ms-trigger.open { border-color: var(--teal); box-shadow: 0 0 0 3px rgba(37,99,235,0.1); }
.ms-trigger.error { border-color: var(--red); box-shadow: 0 0 0 3px rgba(220,38,38,0.08); }
.ms-placeholder { font-size: 13px; color: var(--gray-400); }
.ms-tag {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 3px 10px; background: rgba(37,99,235,0.1);
  color: var(--teal); border-radius: 6px; font-size: 12px; font-weight: 600;
}
.ms-tag button {
  background: none; border: none; color: var(--teal);
  cursor: pointer; font-size: 14px; line-height: 1; padding: 0 2px;
}
.ms-tag button:hover { color: var(--red); }
.ms-overflow {
  font-size: 11px; font-weight: 600; color: var(--teal);
  background: rgba(37,99,235,0.08); padding: 3px 8px; border-radius: 50px;
}
.ms-dropdown {
  background: var(--white); border: 1.5px solid var(--gray-200);
  border-radius: var(--radius-sm); box-shadow: var(--shadow-lg);
  z-index: 9999; max-height: 260px; overflow: hidden;
  display: flex; flex-direction: column;
}
.ms-search {
  padding: 10px 12px; border: none; border-bottom: 1px solid var(--gray-100);
  font-family: var(--font-secondary); font-size: 13px; outline: none;
  background: var(--gray-50); flex-shrink: 0;
}
.ms-list { overflow-y: auto; flex: 1; padding: 4px 0; }
.ms-option {
  padding: 8px 14px; font-size: 13px; cursor: pointer;
  display: flex; align-items: center; gap: 10px; transition: background 0.15s;
}
.ms-option:hover { background: var(--gray-50); }
.ms-check {
  width: 18px; height: 18px; border-radius: 4px;
  border: 1.5px solid var(--gray-300); display: flex;
  align-items: center; justify-content: center;
  flex-shrink: 0; transition: var(--transition); font-size: 11px;
}
.ms-check.on { background: var(--teal); border-color: var(--teal); color: var(--white); }
.ms-empty { padding: 16px; text-align: center; font-size: 13px; color: var(--gray-400); }

/* ─── License Sections ─── */
.license-section {
  margin-top: 24px; padding: 20px; background: var(--gray-50);
  border-radius: var(--radius-sm); border: 1px solid var(--gray-200); overflow: visible;
}
.license-section-header { display: flex; align-items: center; gap: 10px; margin-bottom: 4px; }
.license-section-header h4 { font-size: 15px; }
.ls-icon {
  width: 30px; height: 30px; border-radius: 8px;
  display: flex; align-items: center; justify-content: center;
  font-size: 16px; flex-shrink: 0;
}
.ls-icon.state { background: rgba(37,99,235,0.1); }
.ls-icon.intl { background: rgba(201,123,26,0.1); }
.ls-desc { font-size: 13px; color: var(--gray-500); margin-bottom: 14px; line-height: 1.5; }
.selected-licenses-grid { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.sel-license-card {
  padding: 8px 14px; background: var(--white);
  border: 1px solid var(--gray-200); border-radius: var(--radius-xs);
  font-size: 13px; font-weight: 500; display: flex; align-items: center; gap: 8px;
}
.sel-license-card .sl-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--teal); }

/* ─── Availability ─── */
.avail-day {
  background: var(--gray-50); border-radius: var(--radius-sm);
  padding: 16px; margin-bottom: 12px; border: 1px solid var(--gray-100);
}
.avail-day-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.avail-day-name { font-family: var(--font-primary); font-weight: 600; font-size: 14px; }
.avail-toggle {
  position: relative; width: 40px; height: 22px;
  background: var(--gray-300); border-radius: 11px;
  cursor: pointer; border: none; transition: var(--transition);
}
.avail-toggle.on { background: var(--teal); }
.avail-toggle::after {
  content: ''; position: absolute; top: 2px; left: 2px;
  width: 18px; height: 18px; background: var(--white);
  border-radius: 50%; transition: var(--transition);
}
.avail-toggle.on::after { left: 20px; }
.time-block { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
.time-input {
  padding: 8px 12px; border: 1.5px solid var(--gray-200);
  border-radius: var(--radius-xs); font-family: var(--font-secondary);
  font-size: 13px; outline: none; transition: var(--transition); width: 120px;
}
.time-input:focus { border-color: var(--teal); box-shadow: 0 0 0 3px rgba(37,99,235,0.1); }
.time-sep { color: var(--gray-400); font-weight: 600; font-size: 13px; }

/* ─── Status ─── */
.status-dashboard { max-width: 700px; margin: 0 auto; }
.status-pipeline { display: flex; align-items: center; margin: 24px 0; position: relative; }
.status-node { flex: 1; display: flex; flex-direction: column; align-items: center; position: relative; z-index: 2; }
.status-dot {
  width: 44px; height: 44px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 18px; border: 2.5px solid var(--gray-300);
  background: var(--white); transition: var(--transition);
}
.status-dot.reached { border-color: var(--teal); background: rgba(37,99,235,0.08); }
.status-dot.current { border-color: var(--teal); background: var(--teal); box-shadow: 0 0 0 4px rgba(37,99,235,0.15); }
.status-dot.current .st-icon { filter: grayscale(1) brightness(10); }
.status-name { margin-top: 8px; font-size: 10px; font-weight: 500; color: var(--gray-400); text-align: center; max-width: 80px; }
.status-name.reached { color: var(--teal); }
.status-name.current { color: var(--teal); font-weight: 700; }
.status-line-bg { position: absolute; top: 22px; left: 10%; right: 10%; height: 3px; background: var(--gray-200); z-index: 1; }
.status-line-fill { position: absolute; top: 22px; left: 10%; height: 3px; background: var(--teal); z-index: 1; transition: width 0.5s ease; }
.status-info-card {
  background: var(--gray-50); border-radius: var(--radius-sm);
  padding: 20px; text-align: center; border: 1px solid var(--gray-200); margin-top: 16px;
}
.status-info-card h3 { font-size: 16px; margin-bottom: 6px; }
.status-info-card p { font-size: 13px; color: var(--gray-500); line-height: 1.6; }
.postal-section {
  margin-top: 20px; padding: 20px; background: rgba(201,123,26,0.06);
  border-radius: var(--radius-sm); border: 1px solid rgba(201,123,26,0.2);
}
.postal-section h4 { color: var(--gold); font-size: 14px; margin-bottom: 8px; }

/* ─── Step Save Banner ─── */
.step-save-banner {
  display: flex; align-items: center; gap: 8px;
  font-size: 12px; font-weight: 600; margin-left: 12px;
}
.step-save-banner.ok { color: var(--green); }
.step-save-banner.err { color: var(--red); }
.step-save-banner.saving { color: var(--gray-500); }


/* ─── Responsive ─── */
@media (max-width: 900px) {
  .de-step-card { padding: 0 16px; }
  .progress-section { padding: 0 16px; }
  .location-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 720px) {
  .form-grid { grid-template-columns: 1fr; }
  .location-row { grid-template-columns: minmax(0, 1fr); }
  .de-card-body { padding: 22px 18px 28px; }
  .de-card-header { padding: 20px 18px 16px; }
  .de-card-header h2 { font-size: 19px; }
  .progress-section { padding: 0 12px; }
  .progress-step { padding: 0 10px; }
  .progress-label { font-size: 10px; }
  .btn { padding: 11px 20px; font-size: 13px; }
}

@media (max-width: 640px) {
  .form-grid { grid-template-columns: 1fr; }
  .top-bar { padding: 12px 16px; flex-wrap: wrap; gap: 8px; }
  .top-bar-logo { font-size: 15px; }
  .de-step-card { padding: 0 10px; }
  .de-card-body { padding: 18px 14px 22px; }
  .de-card-header { padding: 18px 14px 14px; }
  .de-card-header h2 { font-size: 17px; }
  .de-card-header p { font-size: 13px; }
  .de-card { max-height: none; }
  .progress-section { margin-top: 16px; padding: 0 8px; }
  .progress-step { padding: 0 6px; }
  .progress-circle { width: 28px; height: 28px; font-size: 12px; }
  .progress-label { font-size: 8px; white-space: normal; text-align: center; }
  .progress-line-bg { top: 14px; }
  .progress-line-fill { top: 14px; }
  .btn-row { flex-direction: column-reverse; gap: 10px; }
  .btn-row .btn { width: 100%; justify-content: center; }
  .btn-row div { display: flex; flex-direction: column; gap: 8px; width: 100%; }
  .btn-row div .btn { width: 100%; }
  .time-block { flex-wrap: wrap; }
  .time-input { width: 100px; }
  .ms-dropdown { max-height: 220px; }
  .license-section { padding: 14px; }
  .upload-zone { padding: 16px; }
}

@media (max-width: 420px) {
  .progress-label { display: none; }
  .de-card-header h2 { font-size: 16px; }
  .btn { padding: 10px 16px; }
}

@keyframes fadeSlideIn {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}
.animate-in { animation: fadeSlideIn 0.35s ease forwards; }
`;
function useDropdownPosition(triggerRef, open) {
	const [position, setPosition] = useState({
		top: 0,
		left: 0,
		width: 0
	});
	useEffect(() => {
		if (!open || !triggerRef.current) return;
		const updatePosition = () => {
			const rect = triggerRef.current.getBoundingClientRect();
			setPosition({
				top: rect.bottom + window.scrollY + 4,
				left: rect.left + window.scrollX,
				width: rect.width
			});
		};
		updatePosition();
		window.addEventListener("scroll", updatePosition, true);
		window.addEventListener("resize", updatePosition);
		return () => {
			window.removeEventListener("scroll", updatePosition, true);
			window.removeEventListener("resize", updatePosition);
		};
	}, [open, triggerRef]);
	return position;
}
function MultiSelect({ items, selected, onChange, placeholder, searchPlaceholder, hasError, showFlags = false }) {
	const [open, setOpen] = useState(false);
	const [search, setSearch] = useState("");
	const wrapperRef = useRef();
	const triggerRef = useRef();
	const dropdownRef = useRef();
	const searchInputRef = useRef();
	const position = useDropdownPosition(triggerRef, open);
	useEffect(() => {
		const handler = (e) => {
			if (wrapperRef.current && !wrapperRef.current.contains(e.target) && dropdownRef.current && !dropdownRef.current.contains(e.target)) setOpen(false);
		};
		document.addEventListener("mousedown", handler);
		return () => document.removeEventListener("mousedown", handler);
	}, []);
	useEffect(() => {
		if (open && searchInputRef.current) setTimeout(() => searchInputRef.current?.focus(), 50);
	}, [open]);
	const getDisplayName = (item) => typeof item === "string" ? item : item.name;
	const filtered = items.filter((i) => getDisplayName(i).toLowerCase().includes(search.toLowerCase()));
	const toggle = (item) => {
		const displayName = getDisplayName(item);
		onChange(selected.includes(displayName) ? selected.filter((s) => s !== displayName) : [...selected, displayName]);
	};
	const dropdown = open ? createPortal(/* @__PURE__ */ jsxs("div", {
		ref: dropdownRef,
		style: {
			position: "fixed",
			top: `${position.top - window.scrollY}px`,
			left: `${position.left}px`,
			width: `${position.width}px`,
			background: "#fff",
			border: "1.5px solid #e2e8f0",
			borderRadius: 12,
			boxShadow: "0 16px 48px rgba(0,0,0,0.13), 0 4px 12px rgba(0,0,0,0.06)",
			zIndex: 9999,
			overflow: "hidden"
		},
		children: [/* @__PURE__ */ jsx("div", {
			style: {
				padding: "10px 10px 6px",
				borderBottom: "1px solid #f1f5f9"
			},
			children: /* @__PURE__ */ jsxs("div", {
				style: {
					display: "flex",
					alignItems: "center",
					gap: 8,
					padding: "8px 12px",
					background: "#f8fafc",
					border: "1.5px solid #e8edf2",
					borderRadius: 10
				},
				children: [
					/* @__PURE__ */ jsxs("svg", {
						width: "14",
						height: "14",
						viewBox: "0 0 24 24",
						fill: "none",
						stroke: "#94a3b8",
						strokeWidth: "2",
						style: { flexShrink: 0 },
						children: [/* @__PURE__ */ jsx("circle", {
							cx: "11",
							cy: "11",
							r: "8"
						}), /* @__PURE__ */ jsx("line", {
							x1: "21",
							y1: "21",
							x2: "16.65",
							y2: "16.65"
						})]
					}),
					/* @__PURE__ */ jsx("input", {
						ref: searchInputRef,
						type: "text",
						placeholder: searchPlaceholder || "Search...",
						value: search,
						onChange: (e) => setSearch(e.target.value),
						onClick: (e) => e.stopPropagation(),
						style: {
							flex: 1,
							border: "none",
							background: "transparent",
							fontSize: 13,
							fontFamily: "inherit",
							color: "#1e293b",
							outline: "none"
						}
					}),
					search && /* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: () => setSearch(""),
						style: {
							background: "none",
							border: "none",
							cursor: "pointer",
							padding: 0,
							color: "#cbd5e1",
							fontSize: 14,
							lineHeight: 1
						},
						children: "✕"
					})
				]
			})
		}), /* @__PURE__ */ jsx("div", {
			style: {
				maxHeight: 280,
				overflowY: "auto"
			},
			children: filtered.length === 0 ? /* @__PURE__ */ jsx("div", {
				style: {
					padding: "18px 16px",
					textAlign: "center",
					color: "#94a3b8",
					fontSize: 13
				},
				children: "No results found"
			}) : filtered.map((item) => {
				const displayName = getDisplayName(item);
				const countryData = typeof item === "string" ? findCountryByName(item) : null;
				const isSelected = selected.includes(displayName);
				return /* @__PURE__ */ jsxs("div", {
					style: {
						display: "flex",
						alignItems: "center",
						gap: 10,
						width: "100%",
						padding: "9px 14px",
						border: "none",
						background: isSelected ? "#f0fdf4" : "transparent",
						cursor: "pointer",
						textAlign: "left",
						fontFamily: "inherit",
						transition: "background 0.1s"
					},
					onMouseDown: (e) => {
						e.preventDefault();
						toggle(item);
					},
					onMouseEnter: (e) => {
						if (!isSelected) e.currentTarget.style.background = "#f8fafc";
					},
					onMouseLeave: (e) => {
						e.currentTarget.style.background = isSelected ? "#f0fdf4" : "transparent";
					},
					children: [
						showFlags && countryData && /* @__PURE__ */ jsx("img", {
							decoding: "async",
							src: getFlagUrl(countryData.code),
							alt: countryData.code,
							style: {
								width: 20,
								height: 15,
								objectFit: "cover",
								borderRadius: 2,
								flexShrink: 0
							}
						}),
						/* @__PURE__ */ jsx("span", {
							style: {
								fontSize: 13,
								color: "#334155",
								flex: 1
							},
							children: displayName
						}),
						/* @__PURE__ */ jsx("div", {
							style: {
								width: 16,
								height: 16,
								border: "1.5px solid #cbd5e1",
								borderRadius: 3,
								background: isSelected ? "#10b981" : "#fff",
								display: "flex",
								alignItems: "center",
								justifyContent: "center",
								flexShrink: 0
							},
							children: isSelected && /* @__PURE__ */ jsx("span", {
								style: {
									color: "#fff",
									fontSize: 12,
									fontWeight: "bold"
								},
								children: "✓"
							})
						})
					]
				}, displayName);
			})
		})]
	}), document.body) : null;
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", {
		className: "ms-wrapper",
		ref: wrapperRef,
		children: /* @__PURE__ */ jsx("div", {
			role: "button",
			tabIndex: 0,
			onKeyDown: (e) => {
				if (e.target !== e.currentTarget) return;
				if (e.key === "Enter" || e.key === " ") {
					e.preventDefault();
					(() => setOpen(!open))(e);
				}
			},
			ref: triggerRef,
			className: `ms-trigger ${open ? "open" : ""} ${hasError ? "error" : ""}`,
			onClick: () => setOpen(!open),
			children: selected.length === 0 ? /* @__PURE__ */ jsx("span", {
				className: "ms-placeholder",
				children: placeholder
			}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [selected.slice(0, 3).map((s) => /* @__PURE__ */ jsxs("span", {
				className: "ms-tag",
				children: [s, /* @__PURE__ */ jsx("button", {
					onClick: (e) => {
						e.stopPropagation();
						toggle(items.find((i) => getDisplayName(i) === s) || s);
					},
					children: "×"
				})]
			}, s)), selected.length > 3 && /* @__PURE__ */ jsxs("span", {
				className: "ms-overflow",
				children: [
					"+",
					selected.length - 3,
					" more"
				]
			})] })
		})
	}), dropdown] });
}
function SingleSelect({ items, value, onChange, placeholder, hasError }) {
	const [open, setOpen] = useState(false);
	const [search, setSearch] = useState("");
	const wrapperRef = useRef();
	const triggerRef = useRef();
	const dropdownRef = useRef();
	const position = useDropdownPosition(triggerRef, open);
	useEffect(() => {
		const handler = (e) => {
			if (wrapperRef.current && !wrapperRef.current.contains(e.target) && dropdownRef.current && !dropdownRef.current.contains(e.target)) setOpen(false);
		};
		document.addEventListener("mousedown", handler);
		return () => document.removeEventListener("mousedown", handler);
	}, []);
	const filtered = items.filter((i) => i.toLowerCase().includes(search.toLowerCase()));
	const dropdown = open ? createPortal(/* @__PURE__ */ jsxs("div", {
		ref: dropdownRef,
		className: "ms-dropdown animate-in",
		style: {
			position: "absolute",
			top: `${position.top}px`,
			left: `${position.left}px`,
			width: `${position.width}px`
		},
		children: [/* @__PURE__ */ jsx("input", {
			className: "ms-search",
			placeholder: "Search specialty...",
			value: search,
			onChange: (e) => setSearch(e.target.value),
			onClick: (e) => e.stopPropagation(),
			autoFocus: true
		}), /* @__PURE__ */ jsx("div", {
			className: "ms-list",
			onWheel: (e) => e.stopPropagation(),
			children: filtered.length === 0 ? /* @__PURE__ */ jsx("div", {
				className: "ms-empty",
				children: "No results found"
			}) : filtered.map((item) => /* @__PURE__ */ jsxs("div", {
				className: "ms-option",
				onMouseDown: (e) => {
					e.preventDefault();
					onChange(item);
					setOpen(false);
					setSearch("");
				},
				children: [/* @__PURE__ */ jsx("div", {
					className: `ms-check ${value === item ? "on" : ""}`,
					children: value === item && "✓"
				}), /* @__PURE__ */ jsx("span", { children: item })]
			}, item))
		})]
	}), document.body) : null;
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", {
		className: "ms-wrapper",
		ref: wrapperRef,
		children: /* @__PURE__ */ jsxs("div", {
			role: "button",
			tabIndex: 0,
			onKeyDown: (e) => {
				if (e.target !== e.currentTarget) return;
				if (e.key === "Enter" || e.key === " ") {
					e.preventDefault();
					(() => setOpen(!open))(e);
				}
			},
			ref: triggerRef,
			className: `field-select ${hasError ? "error" : ""}`,
			style: {
				cursor: "pointer",
				display: "flex",
				justifyContent: "space-between",
				alignItems: "center",
				userSelect: "none",
				backgroundImage: "none"
			},
			onClick: () => setOpen(!open),
			children: [/* @__PURE__ */ jsx("span", {
				style: { color: value ? "var(--navy)" : "var(--gray-400)" },
				children: value || placeholder || "Select..."
			}), /* @__PURE__ */ jsx("svg", {
				width: "12",
				height: "8",
				viewBox: "0 0 12 8",
				fill: "none",
				style: {
					flexShrink: 0,
					transform: open ? "rotate(180deg)" : "none",
					transition: "transform 0.2s"
				},
				children: /* @__PURE__ */ jsx("path", {
					d: "M1 1.5L6 6.5L11 1.5",
					stroke: "#64748B",
					strokeWidth: "1.5",
					strokeLinecap: "round",
					strokeLinejoin: "round"
				})
			})]
		})
	}), dropdown] });
}
function ProfilePhotoUpload({ file, onFile, onRemove, hasError, errorMsg, doctorId }) {
	const ref = useRef();
	const [uploading, setUploading] = useState(false);
	const [uploadErr, setUploadErr] = useState("");
	const [localPreview, setLocalPreview] = useState(null);
	const [signedUrl, setSignedUrl] = useState(null);
	useEffect(() => () => {
		if (localPreview) URL.revokeObjectURL(localPreview);
	}, []);
	useEffect(() => {
		if (!file?.url || !doctorId) {
			setSignedUrl(null);
			return;
		}
		const fileUrl = file.url;
		if (fileUrl.startsWith("http://") || fileUrl.startsWith("https://") || fileUrl.startsWith("blob:")) {
			setSignedUrl(fileUrl);
			return;
		}
		let cancelled = false;
		setSignedUrl(null);
		api.get(`/api/doctor/enrollment/${doctorId}/documents/profilePhoto/access-url`).then((response) => {
			if (!cancelled && response.data?.url) setSignedUrl(response.data.url);
		}).catch(() => {
			if (!cancelled) setSignedUrl(null);
		});
		return () => {
			cancelled = true;
		};
	}, [file?.url, doctorId]);
	const handlePick = async (rawFile) => {
		if (!rawFile) return;
		const allowedTypes = [
			"image/jpeg",
			"image/png",
			"image/webp"
		];
		const allowedExtensions = [
			".jpg",
			".jpeg",
			".png",
			".webp"
		];
		const fileExtension = rawFile.name.toLowerCase().slice(rawFile.name.lastIndexOf("."));
		if (!allowedTypes.includes(rawFile.type) || !allowedExtensions.includes(fileExtension)) {
			setUploadErr("Only JPG, JPEG, PNG, and WebP images are allowed.");
			return;
		}
		setUploadErr("");
		if (localPreview) URL.revokeObjectURL(localPreview);
		setLocalPreview(URL.createObjectURL(rawFile));
		setUploading(true);
		onFile({
			name: rawFile.name,
			url: null
		});
		try {
			const uploaded = await uploadFileDirectToS3(rawFile);
			onFile({
				name: uploaded.name || rawFile.name,
				url: uploaded.key || uploaded.url
			});
		} catch {
			setUploadErr("Upload failed — please remove and try again.");
		} finally {
			setUploading(false);
		}
	};
	const imgSrc = localPreview || signedUrl;
	const isReady = !!file?.url;
	const showValidationErr = hasError && !file && !uploadErr;
	return /* @__PURE__ */ jsxs("div", {
		className: "field-group",
		children: [/* @__PURE__ */ jsxs("label", {
			className: "field-label",
			children: ["Profile Photo ", /* @__PURE__ */ jsx("span", {
				className: "req",
				children: "*"
			})]
		}), /* @__PURE__ */ jsxs("div", {
			style: {
				display: "flex",
				alignItems: "center",
				gap: 20,
				padding: "18px 20px",
				background: "var(--gray-50)",
				borderRadius: "var(--radius-sm)",
				border: `1.5px ${showValidationErr ? "solid var(--red)" : isReady ? "solid var(--teal)" : "solid var(--gray-200)"}`,
				boxShadow: showValidationErr ? "0 0 0 3px rgba(220,38,38,0.08)" : isReady ? "0 0 0 3px rgba(37,99,235,0.08)" : "none",
				flexWrap: "wrap",
				transition: "border-color 0.2s, box-shadow 0.2s"
			},
			children: [
				/* @__PURE__ */ jsxs("div", {
					role: "button",
					tabIndex: 0,
					onKeyDown: (e) => {
						if (e.target !== e.currentTarget) return;
						if (e.key === "Enter" || e.key === " ") {
							e.preventDefault();
							(() => !uploading && ref.current?.click())(e);
						}
					},
					onClick: () => !uploading && ref.current?.click(),
					style: {
						width: 90,
						height: 90,
						borderRadius: "50%",
						flexShrink: 0,
						border: `2.5px ${isReady ? "solid var(--teal)" : showValidationErr ? "dashed var(--red)" : "dashed var(--gray-300)"}`,
						background: imgSrc ? "none" : "var(--gray-100)",
						cursor: uploading ? "default" : "pointer",
						overflow: "hidden",
						position: "relative",
						display: "flex",
						alignItems: "center",
						justifyContent: "center",
						transition: "border-color 0.2s"
					},
					children: [imgSrc ? /* @__PURE__ */ jsx("img", {
						decoding: "async",
						src: imgSrc,
						alt: "Profile preview",
						style: {
							width: "100%",
							height: "100%",
							objectFit: "cover"
						}
					}) : /* @__PURE__ */ jsxs("svg", {
						width: "40",
						height: "40",
						viewBox: "0 0 40 40",
						fill: "none",
						children: [/* @__PURE__ */ jsx("circle", {
							cx: "20",
							cy: "14",
							r: "9",
							fill: "#CBD5E1"
						}), /* @__PURE__ */ jsx("path", {
							d: "M2 40c0-9.941 8.059-18 18-18s18 8.059 18 18",
							fill: "#CBD5E1"
						})]
					}), uploading && /* @__PURE__ */ jsx("div", {
						style: {
							position: "absolute",
							inset: 0,
							background: "rgba(255,255,255,0.88)",
							display: "flex",
							alignItems: "center",
							justifyContent: "center"
						},
						children: /* @__PURE__ */ jsx("span", {
							style: { fontSize: 24 },
							children: "⏳"
						})
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					style: {
						flex: 1,
						minWidth: 160,
						display: "flex",
						flexDirection: "column",
						gap: 5
					},
					children: [
						/* @__PURE__ */ jsx("div", {
							style: {
								fontWeight: 600,
								fontSize: 14,
								color: "var(--navy)"
							},
							children: isReady ? "✅ Photo uploaded" : uploading ? "⏳ Uploading…" : file ? file.name : "No photo selected"
						}),
						/* @__PURE__ */ jsxs("div", {
							style: {
								fontSize: 12,
								color: "var(--gray-500)",
								lineHeight: 1.55
							},
							children: [
								"A professional headshot helps patients identify you.",
								/* @__PURE__ */ jsx("br", {}),
								"Accepted: JPG, PNG, Webp · Max 5 MB"
							]
						}),
						(uploadErr || showValidationErr) && /* @__PURE__ */ jsx("div", {
							className: "field-error",
							children: uploadErr || errorMsg || "Profile photo is required"
						}),
						/* @__PURE__ */ jsxs("div", {
							style: {
								display: "flex",
								gap: 8,
								marginTop: 4,
								flexWrap: "wrap"
							},
							children: [/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "btn btn-outline btn-xs",
								onClick: () => ref.current?.click(),
								disabled: uploading,
								children: file ? "Change Photo" : "Choose Photo"
							}), file && /* @__PURE__ */ jsx("button", {
								type: "button",
								className: "btn btn-danger btn-xs",
								onClick: () => {
									setLocalPreview(null);
									setUploadErr("");
									onRemove();
								},
								children: "Remove"
							})]
						})
					]
				}),
				/* @__PURE__ */ jsx("input", {
					ref,
					type: "file",
					hidden: true,
					accept: "image/jpeg,image/jpg,image/png,image/webp",
					onChange: (e) => handlePick(e.target.files[0])
				})
			]
		})]
	});
}
function FileUpload({ label, file, onFile, onRemove, required }) {
	const ref = useRef();
	const [uploading, setUploading] = useState(false);
	const [uploadErr, setUploadErr] = useState("");
	const handlePick = async (rawFile) => {
		if (!rawFile) return;
		setUploadErr("");
		setUploading(true);
		onFile({
			name: rawFile.name,
			url: null
		});
		try {
			const uploaded = await uploadFileDirectToS3(rawFile);
			onFile({
				name: uploaded.name || rawFile.name,
				url: uploaded.key || uploaded.url
			});
		} catch {
			setUploadErr("Upload failed — please remove and try again.");
		} finally {
			setUploading(false);
		}
	};
	const handleDrop = (e) => {
		e.preventDefault();
		handlePick(e.dataTransfer.files[0]);
	};
	const hasUrl = !!file?.url;
	return /* @__PURE__ */ jsxs("div", {
		className: "field-group",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "field-label",
			children: [
				label,
				" ",
				required && /* @__PURE__ */ jsx("span", {
					className: "req",
					children: "*"
				})
			]
		}), !!!file ? /* @__PURE__ */ jsxs("div", {
			role: "button",
			tabIndex: 0,
			onKeyDown: (e) => {
				if (e.target !== e.currentTarget) return;
				if (e.key === "Enter" || e.key === " ") {
					e.preventDefault();
					(() => ref.current?.click())(e);
				}
			},
			className: "upload-zone",
			onClick: () => ref.current?.click(),
			onDragOver: (e) => e.preventDefault(),
			onDrop: handleDrop,
			children: [
				/* @__PURE__ */ jsx("div", {
					className: "upload-icon",
					children: "📁"
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "upload-text",
					children: [/* @__PURE__ */ jsx("strong", { children: "Click to upload" }), " or drag and drop"]
				}),
				/* @__PURE__ */ jsx("div", {
					className: "upload-text",
					style: {
						fontSize: 11,
						marginTop: 4
					},
					children: "PDF only, up to 10MB"
				}),
				/* @__PURE__ */ jsx("input", {
					ref,
					type: "file",
					hidden: true,
					accept: ".pdf",
					onChange: (e) => handlePick(e.target.files[0])
				})
			]
		}) : uploading ? /* @__PURE__ */ jsxs("div", {
			className: "upload-zone has-file",
			style: {
				justifyContent: "center",
				flexDirection: "column",
				gap: 6
			},
			children: [/* @__PURE__ */ jsx("div", {
				style: { fontSize: 22 },
				children: "⏳"
			}), /* @__PURE__ */ jsxs("div", {
				className: "upload-text",
				children: [
					"Uploading ",
					/* @__PURE__ */ jsx("strong", { children: file.name }),
					"…"
				]
			})]
		}) : /* @__PURE__ */ jsxs("div", {
			role: "button",
			tabIndex: 0,
			onKeyDown: (e) => {
				if (e.target !== e.currentTarget) return;
				if (e.key === "Enter" || e.key === " ") {
					e.preventDefault();
					(() => ref.current?.click())(e);
				}
			},
			className: `upload-zone has-file ${uploadErr ? "error" : ""}`,
			onClick: () => ref.current?.click(),
			onDragOver: (e) => e.preventDefault(),
			onDrop: handleDrop,
			title: "Click to replace",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "file-preview",
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "file-icon",
						children: hasUrl ? "✅" : "⚠️"
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "file-info",
						children: [/* @__PURE__ */ jsx("div", {
							className: "file-name",
							children: file.name
						}), /* @__PURE__ */ jsx("div", {
							className: "file-size",
							style: {
								color: hasUrl ? "var(--green)" : "var(--amber)",
								fontWeight: 600
							},
							children: hasUrl ? "Uploaded ✓" : uploadErr || "Not yet on server — click to retry"
						})]
					}),
					/* @__PURE__ */ jsx("button", {
						className: "file-remove",
						onClick: (e) => {
							e.stopPropagation();
							setUploadErr("");
							onRemove();
						},
						children: "✕"
					})
				]
			}), /* @__PURE__ */ jsx("input", {
				ref,
				type: "file",
				hidden: true,
				accept: ".pdf",
				onChange: (e) => handlePick(e.target.files[0])
			})]
		})]
	});
}
function DoctorOnboardingWizard({ doctorId, initialData, onComplete }) {
	const navigate = useNavigate();
	const [step, setStep] = useState(1);
	const [draftSaved, setDraftSaved] = useState(false);
	const draftTimerRef = useRef(null);
	const lastProgressKeyRef = useRef("");
	const progressSyncTimerRef = useRef(null);
	const [stepSaveStatus, setStepSaveStatus] = useState("idle");
	const stepSaveBannerTimerRef = useRef(null);
	const hasLoadedRef = useRef(false);
	const [s1, setS1] = useState({
		firstName: "",
		surname: "",
		countryCode: "",
		phone: "",
		email: "",
		gender: "",
		dob: "",
		country: "",
		state: "",
		city: "",
		zip: "",
		address: "",
		referralSource: "",
		referralSourceOther: ""
	});
	const [countryApi, setCountryApi] = useState(null);
	const [stateApi, setStateApi] = useState(null);
	useEffect(() => {
		let active = true;
		import("country-state-city/lib/country.js").then(({ default: Country }) => {
			if (active) setCountryApi(Country);
		});
		return () => {
			active = false;
		};
	}, []);
	useEffect(() => {
		if (!s1.country || stateApi) return void 0;
		let active = true;
		import("country-state-city/lib/state.js").then(({ default: State }) => {
			if (active) setStateApi(State);
		});
		return () => {
			active = false;
		};
	}, [s1.country, stateApi]);
	const countries = countryApi?.getAllCountries() || [];
	const states = s1.country && stateApi ? stateApi.getStatesOfCountry(s1.country) : [];
	const hasStates = states.length > 0;
	const hasCities = false;
	useEffect(() => {
		if (!hasStates && s1.state) setS1((prev) => ({
			...prev,
			state: ""
		}));
	}, [hasStates]);
	const [languagesKnown, setLanguagesKnown] = useState([]);
	const [s1Errors, setS1Errors] = useState({});
	const [phoneCountryCode, setPhoneCountryCode] = useState("auto");
	const [s2, setS2] = useState({
		npi: "",
		licenseNum: "",
		specialty: "",
		customSpecialty: "",
		subSpecialization: "",
		qualification: "",
		school: "",
		gradYear: "",
		experience: "",
		medicalCouncilName: "",
		consultationMode: "",
		consultantFees: "",
		feeCurrency: "USD",
		clinicName: "",
		clinicAddress: "",
		aboutDoctor: "",
		certifications: ""
	});
	const [files, setFiles] = useState({
		profilePhoto: null,
		govId: null,
		degree: null,
		medicalLicense: null,
		malpractice: null
	});
	const [s2Errors, setS2Errors] = useState({});
	const [licensedStates, setLicensedStates] = useState([]);
	const [otherLicenseCountries, setOtherLicenseCountries] = useState([]);
	const [availability, setAvailability] = useState(DAYS.reduce((a, d) => ({
		...a,
		[d]: {
			enabled: false,
			blocks: [{
				start: "09:00",
				end: "17:00"
			}]
		}
	}), {}));
	const [timezone, setTimezone] = useState("");
	const [payoutFreq, setPayoutFreq] = useState("monthly");
	const [s4, setS4] = useState({
		bankName: "",
		accountNum: "",
		swift: "",
		paypalId: ""
	});
	const [s4Errors, setS4Errors] = useState({});
	const [regStatus, setRegStatus] = useState("pending");
	const [submitBusy, setSubmitBusy] = useState(false);
	const [submitError, setSubmitError] = useState("");
	const [submitSuccess, setSubmitSuccess] = useState("");
	const isUS = s1.country === "US";
	const stateConfig = s1.country === "US" || s1.country === "CA" ? STATE_LICENSING_COUNTRIES[s1.country] : void 0;
	const otherCountryOptions = countries.filter((c) => c.isoCode !== s1.country);
	`${s1.countryCode || ""}${s1.phone || ""}`;
	const handleMobileChange = (value, countryMeta) => {
		const nextPhone = splitPhoneValue(value, countryMeta);
		setS1((prev) => ({
			...prev,
			...nextPhone
		}));
	};
	const handleMobileCountryChange = (countryMeta) => {
		setPhoneCountryCode(countryMeta.code || "auto");
		setS1((prev) => ({
			...prev,
			countryCode: countryMeta.dialCode || prev.countryCode
		}));
	};
	const STEP_LABELS = [
		"Identity",
		"Professional",
		"Availability",
		"Payout",
		"Status"
	];
	const loadFromData = useCallback((data) => {
		if (!data) return;
		setS1({
			firstName: data.firstName || "",
			surname: data.surname || "",
			countryCode: data.countryCode || "",
			phone: data.phoneNumber || "",
			email: data.email || "",
			gender: data.gender || "",
			dob: data.dob || "",
			country: data.country || "",
			state: data.state || "",
			city: data.city || "",
			zip: data.zip || "",
			address: data.address || "",
			referralSource: data.referralSource || "",
			referralSourceOther: data.referralSourceOther || ""
		});
		if (data.countryCode) setPhoneCountryCode(getCountryCodeFromDialCode(data.countryCode));
		const rawLangs = data.languagesKnown;
		setLanguagesKnown(Array.isArray(rawLangs) ? rawLangs : typeof rawLangs === "string" && rawLangs.trim() ? rawLangs.split(",").map((l) => l.trim()).filter(Boolean) : []);
		const savedSpecialty = data.specialization || "";
		const isCustomSpecialty = savedSpecialty && !SPECIALTIES.includes(savedSpecialty);
		setS2({
			npi: data.medicalRegistrationNumber || "",
			licenseNum: data.medicalLicense || data.medicalRegistrationNumber || "",
			specialty: isCustomSpecialty ? "Other" : savedSpecialty,
			customSpecialty: isCustomSpecialty ? savedSpecialty : "",
			subSpecialization: data.subSpecialization || "",
			qualification: data.qualification || "",
			school: data.medicalSchool || "",
			gradYear: data.registrationYear || "",
			experience: data.experience ? String(data.experience) : "",
			medicalCouncilName: data.medicalCouncilName || "",
			consultationMode: data.consultationMode || "",
			consultantFees: data.consultantFees ? String(data.consultantFees) : "",
			feeCurrency: data.feeCurrency || "USD",
			clinicName: data.clinicName || "",
			clinicAddress: data.clinicAddress || "",
			aboutDoctor: data.aboutDoctor || "",
			certifications: ""
		});
		setS4({
			bankName: data.bankName || "",
			accountNum: data.accountNumber || "",
			swift: data.ifscCode || "",
			paypalId: data.paypalId || ""
		});
		if (data.timezone) setTimezone(data.timezone);
		if (Array.isArray(data.licensedStates) && data.licensedStates.length) setLicensedStates(data.licensedStates);
		else if (data.state && (data.country === "US" || data.country === "CA")) setLicensedStates([data.state]);
		if (Array.isArray(data.internationalLicenses) && data.internationalLicenses.length) setOtherLicenseCountries(data.internationalLicenses);
		if (Array.isArray(data.availability)) {}
		if (data.availability && typeof data.availability === "object") setAvailability((prev) => ({
			...prev,
			...data.availability
		}));
		const makeFileRef = (nameOrUrl) => {
			if (!nameOrUrl) return null;
			return {
				name: decodeURIComponent(String(nameOrUrl).split("?")[0].split("/").pop() || "document"),
				url: nameOrUrl
			};
		};
		setFiles({
			profilePhoto: makeFileRef(data.profilePhoto),
			govId: makeFileRef(data.idProof),
			degree: makeFileRef(data.degreeFile),
			medicalLicense: makeFileRef(data.medicalLicenseFile),
			malpractice: makeFileRef(data.malpracticeInsuranceFile)
		});
	}, []);
	const loadFromLocalDraft = useCallback(() => {
		if (!doctorId) return null;
		const saved = localStorage.getItem(`hc_enroll_draft_${doctorId}`);
		if (!saved) return null;
		try {
			return JSON.parse(saved);
		} catch {
			return null;
		}
	}, [doctorId]);
	const applyLocalDraft = useCallback((d) => {
		if (!d) return;
		if (d.s1) setS1((prev) => ({
			...prev,
			...d.s1
		}));
		if (d.s2) setS2((prev) => ({
			...prev,
			...d.s2
		}));
		if (Array.isArray(d.languagesKnown)) setLanguagesKnown(d.languagesKnown);
		if (d.availability) setAvailability((prev) => ({
			...prev,
			...d.availability
		}));
		if (d.timezone) setTimezone(d.timezone);
		if (d.s4) setS4((prev) => ({
			...prev,
			...d.s4
		}));
		if (d.payoutFreq) setPayoutFreq(d.payoutFreq);
		if (Array.isArray(d.licensedStates)) setLicensedStates(d.licensedStates);
		if (Array.isArray(d.otherLicenseCountries)) setOtherLicenseCountries(d.otherLicenseCountries);
		if (d.files) setFiles((prev) => {
			const merged = { ...prev };
			Object.keys(d.files).forEach((key) => {
				const cached = d.files[key];
				if (cached && cached.url) merged[key] = cached;
			});
			return merged;
		});
	}, []);
	useEffect(() => {
		const IANA_ALIASES = {
			"Asia/Calcutta": "Asia/Kolkata",
			"Asia/Saigon": "Asia/Ho_Chi_Minh",
			"Europe/Kiev": "Europe/Bucharest",
			"Asia/Ulaanbaatar": "Asia/Shanghai"
		};
		const matchTz = (iana) => {
			const canonical = IANA_ALIASES[iana] || iana;
			return TIMEZONES.find((t) => t.startsWith(canonical)) || TIMEZONES.find((t) => t.startsWith(iana)) || iana;
		};
		try {
			const iana = Intl.DateTimeFormat().resolvedOptions().timeZone;
			if (iana) setTimezone((prev) => prev || matchTz(iana));
		} catch {}
		const fetchTz = async (url, extract) => {
			const ctrl = new AbortController();
			const tid = setTimeout(() => ctrl.abort(), 5e3);
			try {
				const res = await fetch(url, { signal: ctrl.signal });
				clearTimeout(tid);
				if (!res.ok) return null;
				return extract(await res.json()) || null;
			} catch {
				clearTimeout(tid);
				return null;
			}
		};
		(async () => {
			const tz = await fetchTz("https://ipapi.co/json/", (d) => d.timezone) || await fetchTz("https://worldtimeapi.org/api/ip", (d) => d.timezone) || await fetchTz("https://ipwho.is/", (d) => d.timezone);
			if (tz) setTimezone((prev) => prev || matchTz(tz));
		})();
	}, []);
	useEffect(() => {
		const localDraft = loadFromLocalDraft();
		if (initialData) {
			setRegStatus([
				"pending",
				"approved",
				"rejected"
			].includes(initialData.approvalStatus) ? initialData.approvalStatus : "pending");
			if (initialData.formCompleted) {
				setStep(5);
				hasLoadedRef.current = true;
				return;
			}
			loadFromData(initialData);
			if (localDraft) applyLocalDraft(localDraft);
			let nextStep = 1;
			if (localDraft?.step && localDraft.step >= 1 && localDraft.step <= 4) nextStep = localDraft.step;
			else {
				const apiStep = Number(initialData.currentStep);
				const apiCompleted = Number(initialData.completedSteps);
				if (Number.isFinite(apiStep) && apiStep >= 1 && apiStep <= 4) nextStep = Math.trunc(apiStep);
				else if (Number.isFinite(apiCompleted)) nextStep = Math.max(1, Math.min(4, Math.trunc(apiCompleted) + 1));
			}
			setStep(nextStep);
		} else if (localDraft) {
			applyLocalDraft(localDraft);
			if (localDraft.step && localDraft.step >= 1 && localDraft.step <= 4) setStep(localDraft.step);
		}
		hasLoadedRef.current = true;
		window.scrollTo(0, 0);
	}, [
		initialData,
		loadFromData,
		loadFromLocalDraft,
		applyLocalDraft
	]);
	const handleEditResubmit = () => {
		loadFromData(initialData);
		setStep(1);
	};
	const persistProgress = useCallback((wizardStep) => {
		if (!doctorId) return;
		const normalizedStep = Math.max(1, Math.min(5, Number(wizardStep) || 1));
		if (normalizedStep >= 5) return;
		const completedSteps = Math.max(0, Math.min(4, normalizedStep - 1));
		const currentStep = Math.max(1, Math.min(4, normalizedStep));
		const progressKey = `${completedSteps}:${currentStep}`;
		if (lastProgressKeyRef.current === progressKey) return;
		lastProgressKeyRef.current = progressKey;
		if (progressSyncTimerRef.current) clearTimeout(progressSyncTimerRef.current);
		progressSyncTimerRef.current = setTimeout(() => {
			api.patch("/api/doctor/enrollment/progress", {
				doctorId,
				completedSteps,
				currentStep
			}).catch(() => {});
		}, 250);
	}, [doctorId]);
	useEffect(() => {
		if (!hasLoadedRef.current) return;
		persistProgress(step);
		window.scrollTo(0, 0);
	}, [step, persistProgress]);
	useEffect(() => {
		return () => {
			if (progressSyncTimerRef.current) clearTimeout(progressSyncTimerRef.current);
			if (stepSaveBannerTimerRef.current) clearTimeout(stepSaveBannerTimerRef.current);
		};
	}, []);
	const validateS1 = () => {
		const e = {};
		if (!files.profilePhoto) e.profilePhoto = "Profile photo is required";
		else if (!files.profilePhoto.url) e.profilePhoto = "Please wait for the photo upload to complete";
		if (!s1.firstName.trim()) e.firstName = "Required";
		if (!s1.phone.trim()) e.phone = "Required";
		if (!s1.email.trim()) e.email = "Required";
		else if (!/\S+@\S+\.\S+/.test(s1.email)) e.email = "Invalid email";
		if (!s1.gender) e.gender = "Required";
		if (!s1.dob) e.dob = "Required";
		if (!s1.country) e.country = "Required";
		if (s1.country === "US" && !s1.state.trim()) e.state = "Required for US";
		if (!s1.zip.trim()) e.zip = "Required";
		if (languagesKnown.length === 0) e.languages = "Required";
		if (!s1.referralSource && regStatus !== "approved") e.referralSource = "Please select how you heard about us.";
		setS1Errors(e);
		return Object.keys(e).length === 0;
	};
	const validateS2 = () => {
		const e = {};
		if (isUS && !s2.npi.trim()) e.npi = "NPI required for US";
		if (!isUS && !s2.licenseNum.trim()) e.licenseNum = "License number required";
		if (!s2.specialty) e.specialty = "Required";
		if (s2.specialty === "Other" && !s2.customSpecialty.trim()) e.customSpecialty = "Required";
		if (!s2.qualification) e.qualification = "Required";
		if (!s2.school.trim()) e.school = "Required";
		const gradYearNum = Number(s2.gradYear.trim());
		if (!s2.gradYear.trim()) e.gradYear = "Required";
		else if (!/^\d{4}$/.test(s2.gradYear.trim())) e.gradYear = "Enter a valid 4-digit year";
		else if (gradYearNum < 1950 || gradYearNum > (/* @__PURE__ */ new Date()).getFullYear()) e.gradYear = `Year must be between 1950 and ${(/* @__PURE__ */ new Date()).getFullYear()}`;
		if (!String(s2.experience).trim()) e.experience = "Required";
		if (!files.degree) e.degree = "Required";
		else if (!files.degree.url) e.degree = "Upload still in progress or failed — please wait or re-upload";
		if (!files.medicalLicense) e.medicalLicense = "Required";
		else if (!files.medicalLicense.url) e.medicalLicense = "Upload still in progress or failed — please wait or re-upload";
		setS2Errors(e);
		return Object.keys(e).length === 0;
	};
	const validateS4 = () => {
		setS4Errors({});
		return true;
	};
	const buildStepPayload = useCallback((wizardStep) => {
		switch (wizardStep) {
			case 1: return {
				firstName: s1.firstName.trim(),
				surname: s1.surname.trim(),
				email: s1.email.trim(),
				countryCode: s1.countryCode.trim(),
				phoneNumber: s1.phone.trim(),
				gender: s1.gender,
				dob: s1.dob,
				country: s1.country,
				state: licensedStates[0] || s1.state,
				city: s1.city.trim(),
				zip: s1.zip.trim(),
				address: s1.address.trim(),
				languagesKnown,
				referralSource: s1.referralSource,
				referralSourceOther: s1.referralSource === "others" ? s1.referralSourceOther.trim() : "",
				profilePhoto: files.profilePhoto?.url || files.profilePhoto?.name || ""
			};
			case 2: return {
				specialization: s2.specialty === "Other" ? s2.customSpecialty.trim() || "Other" : s2.specialty,
				subSpecialization: s2.subSpecialization.trim(),
				qualification: s2.qualification,
				experience: s2.experience ? Number(s2.experience) : void 0,
				medicalSchool: s2.school.trim(),
				registrationYear: s2.gradYear.trim(),
				medicalCouncilName: s2.medicalCouncilName.trim(),
				medicalRegistrationNumber: isUS ? s2.npi.trim() : s2.licenseNum.trim(),
				medicalLicense: s2.licenseNum.trim(),
				consultationMode: s2.consultationMode,
				clinicName: s2.clinicName.trim(),
				clinicAddress: s2.clinicAddress.trim(),
				aboutDoctor: s2.aboutDoctor.trim() || s2.certifications.trim(),
				licensedStates,
				internationalLicenses: otherLicenseCountries,
				idProof: files.govId?.url || files.govId?.name || "",
				degreeFile: files.degree?.url || files.degree?.name || "",
				medicalLicenseFile: files.medicalLicense?.url || files.medicalLicense?.name || "",
				malpracticeInsuranceFile: files.malpractice?.url || files.malpractice?.name || ""
			};
			case 3: return {
				availability,
				timezone
			};
			case 4: return {
				accountHolderName: `${s1.firstName} ${s1.surname}`.trim(),
				payoutEmail: s1.email.trim(),
				payoutFrequency: payoutFreq,
				bankName: s4.bankName.trim(),
				accountNumber: s4.accountNum.trim(),
				ifscCode: s4.swift.trim() || s4.iban.trim(),
				paypalId: s4.paypalId.trim()
			};
			default: return {};
		}
	}, [
		s1,
		s2,
		s4,
		languagesKnown,
		licensedStates,
		otherLicenseCountries,
		files,
		availability,
		timezone,
		payoutFreq,
		isUS
	]);
	const saveStepToServer = useCallback(async (wizardStep) => {
		if (!doctorId) return { ok: false };
		setStepSaveStatus("saving");
		try {
			await api.patch("/api/doctor/enrollment/step", {
				doctorId,
				step: wizardStep,
				data: buildStepPayload(wizardStep)
			});
			setStepSaveStatus("saved");
			return { ok: true };
		} catch (err) {
			setStepSaveStatus("error");
			return {
				ok: false,
				error: err
			};
		} finally {
			if (stepSaveBannerTimerRef.current) clearTimeout(stepSaveBannerTimerRef.current);
			stepSaveBannerTimerRef.current = setTimeout(() => setStepSaveStatus("idle"), 2500);
		}
	}, [doctorId, buildStepPayload]);
	const handleNext = async () => {
		if (submitBusy) return;
		if (step === 1 && validateS1()) {
			await saveStepToServer(1);
			saveDraft();
			setStep(2);
		} else if (step === 2 && validateS2()) {
			await saveStepToServer(2);
			saveDraft();
			setStep(3);
		} else if (step === 3) {
			await saveStepToServer(3);
			saveDraft();
			setStep(4);
		} else if (step === 4 && validateS4()) {
			await saveStepToServer(4);
			submitEnrollment();
		}
	};
	const handleBack = () => {
		if (step > 1) setStep(step - 1);
	};
	const saveDraft = useCallback(() => {
		if (!doctorId) return;
		const draftData = {
			s1,
			s2,
			languagesKnown,
			availability,
			timezone,
			s4,
			payoutFreq,
			licensedStates,
			otherLicenseCountries,
			files: Object.fromEntries(Object.entries(files).filter(([, f]) => f && f.url)),
			step
		};
		try {
			localStorage.setItem(`hc_enroll_draft_${doctorId}`, JSON.stringify(draftData));
		} catch {}
		setDraftSaved(true);
		if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
		draftTimerRef.current = setTimeout(() => setDraftSaved(false), 2500);
	}, [
		s1,
		s2,
		languagesKnown,
		availability,
		timezone,
		s4,
		payoutFreq,
		licensedStates,
		otherLicenseCountries,
		files,
		step,
		doctorId
	]);
	const handleSaveStep = async () => {
		await saveStepToServer(step);
		saveDraft();
	};
	const submitEnrollment = async () => {
		if (!doctorId) {
			setSubmitError("Doctor session not found. Please sign in again.");
			return;
		}
		setSubmitBusy(true);
		setSubmitError("");
		setSubmitSuccess("");
		const payload = {
			doctorId,
			firstName: s1.firstName.trim(),
			surname: s1.surname.trim(),
			email: s1.email.trim(),
			countryCode: s1.countryCode.trim(),
			phoneNumber: s1.phone.trim(),
			gender: s1.gender,
			dob: s1.dob,
			country: s1.country,
			state: licensedStates[0] || s1.state,
			licensedStates,
			internationalLicenses: otherLicenseCountries,
			city: s1.city.trim(),
			zip: s1.zip.trim(),
			address: s1.address.trim(),
			languagesKnown,
			referralSource: s1.referralSource,
			referralSourceOther: s1.referralSource === "others" ? s1.referralSourceOther.trim() : "",
			specialization: s2.specialty === "Other" ? s2.customSpecialty.trim() || "Other" : s2.specialty,
			subSpecialization: s2.subSpecialization.trim(),
			qualification: s2.qualification,
			experience: s2.experience ? Number(s2.experience) : void 0,
			medicalSchool: s2.school.trim(),
			registrationYear: s2.gradYear.trim(),
			medicalCouncilName: s2.medicalCouncilName.trim(),
			medicalRegistrationNumber: isUS ? s2.npi.trim() : s2.licenseNum.trim(),
			medicalLicense: s2.licenseNum.trim(),
			consultationMode: s2.consultationMode,
			clinicName: s2.clinicName.trim(),
			clinicAddress: s2.clinicAddress.trim(),
			aboutDoctor: s2.aboutDoctor.trim() || s2.certifications.trim(),
			profilePhoto: files.profilePhoto?.url || files.profilePhoto?.name || "",
			hasProfilePhoto: !!files.profilePhoto?.url,
			idProof: files.govId?.url || files.govId?.name || "",
			degreeFile: files.degree?.url || files.degree?.name || "",
			medicalLicenseFile: files.medicalLicense?.url || files.medicalLicense?.name || "",
			malpracticeInsuranceFile: files.malpractice?.url || files.malpractice?.name || "",
			accountHolderName: `${s1.firstName} ${s1.surname}`.trim(),
			payoutEmail: s1.email.trim(),
			bankName: s4.bankName.trim(),
			accountNumber: s4.accountNum.trim(),
			ifscCode: s4.swift.trim(),
			paypalId: s4.paypalId.trim(),
			availability,
			timezone
		};
		try {
			const enrollment = (await api.post("/api/doctor/enrollment", payload)).data?.enrollment || null;
			setRegStatus(enrollment?.approvalStatus === "approved" ? "approved" : "pending");
			try {
				localStorage.removeItem(`hc_enroll_draft_${doctorId}`);
			} catch {}
			setStep(5);
			if (enrollment && typeof onComplete === "function") onComplete(enrollment);
		} catch (err) {
			setSubmitError(err.response?.data?.message || "Failed to submit enrollment. Please try again.");
		} finally {
			setSubmitBusy(false);
		}
	};
	const renderStepSaveControl = () => /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx("button", {
			type: "button",
			className: "btn btn-outline btn-sm",
			onClick: handleSaveStep,
			disabled: stepSaveStatus === "saving",
			children: stepSaveStatus === "saving" ? "Saving..." : "Save"
		}),
		stepSaveStatus === "saved" && /* @__PURE__ */ jsx("span", {
			className: "step-save-banner ok",
			children: "✓ Saved"
		}),
		stepSaveStatus === "error" && /* @__PURE__ */ jsx("span", {
			className: "step-save-banner err",
			children: "⚠ Save failed — kept locally"
		})
	] });
	const renderStep1 = () => /* @__PURE__ */ jsxs("div", {
		className: "animate-in",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "de-card-header",
			children: [/* @__PURE__ */ jsx("h2", { children: "Personal & Contact Details" }), /* @__PURE__ */ jsx("p", { children: "Enter your details exactly as they appear on your official documents." })]
		}), /* @__PURE__ */ jsxs("div", {
			className: "de-card-body",
			children: [
				/* @__PURE__ */ jsx(ProfilePhotoUpload, {
					file: files.profilePhoto,
					onFile: (f) => setFiles({
						...files,
						profilePhoto: f
					}),
					onRemove: () => setFiles({
						...files,
						profilePhoto: null
					}),
					hasError: !!s1Errors.profilePhoto,
					errorMsg: s1Errors.profilePhoto,
					doctorId
				}),
				/* @__PURE__ */ jsx("h4", {
					style: {
						fontSize: 13,
						margin: "24px 0 16px",
						color: "var(--gray-600)"
					},
					children: "Name"
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "form-grid",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "field-group",
						children: [
							/* @__PURE__ */ jsxs("label", {
								className: "field-label",
								children: ["First Name ", /* @__PURE__ */ jsx("span", {
									className: "req",
									children: "*"
								})]
							}),
							/* @__PURE__ */ jsx("input", {
								className: `field-input ${s1Errors.firstName ? "error" : ""}`,
								placeholder: "First name",
								value: s1.firstName,
								onChange: (e) => setS1({
									...s1,
									firstName: e.target.value
								})
							}),
							s1Errors.firstName && /* @__PURE__ */ jsx("div", {
								className: "field-error",
								children: s1Errors.firstName
							})
						]
					}), /* @__PURE__ */ jsxs("div", {
						className: "field-group",
						children: [/* @__PURE__ */ jsx("label", {
							className: "field-label",
							children: "Last Name"
						}), /* @__PURE__ */ jsx("input", {
							className: "field-input",
							placeholder: "Last name",
							value: s1.surname,
							onChange: (e) => setS1({
								...s1,
								surname: e.target.value
							})
						})]
					})]
				}),
				/* @__PURE__ */ jsx("h4", {
					style: {
						fontSize: 13,
						margin: "24px 0 16px",
						color: "var(--gray-600)"
					},
					children: "Contact"
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "form-grid",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "field-group",
							children: [
								/* @__PURE__ */ jsxs("label", {
									className: "field-label ",
									children: ["Mobile Number ", /* @__PURE__ */ jsx("span", {
										className: "req",
										children: "*"
									})]
								}),
								/* @__PURE__ */ jsx("div", {
									className: `de-phone-input ${s1Errors.phone ? "error" : ""}`,
									children: /* @__PURE__ */ jsx(PhoneInputField, {
										value: s1.countryCode + s1.phone,
										onChange: handleMobileChange,
										onCountryChange: handleMobileCountryChange,
										defaultCountry: phoneCountryCode,
										placeholder: "Mobile number",
										showCountryNameInDropdown: true
									})
								}),
								s1Errors.phone && /* @__PURE__ */ jsx("div", {
									className: "field-error",
									children: s1Errors.phone
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "field-group",
							children: [
								/* @__PURE__ */ jsxs("label", {
									className: "field-label",
									children: ["Email Address ", /* @__PURE__ */ jsx("span", {
										className: "req",
										children: "*"
									})]
								}),
								/* @__PURE__ */ jsx("input", {
									className: "field-input",
									type: "email",
									value: s1.email,
									disabled: true,
									readOnly: true,
									title: "This is your verified account email and cannot be changed here."
								}),
								/* @__PURE__ */ jsx("div", {
									style: {
										fontSize: 12,
										color: "var(--gray-500)",
										marginTop: 4
									},
									children: "🔒 Verified via OTP — this is your login email."
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "field-group",
							children: [
								/* @__PURE__ */ jsxs("label", {
									className: "field-label",
									children: ["Gender ", /* @__PURE__ */ jsx("span", {
										className: "req",
										children: "*"
									})]
								}),
								/* @__PURE__ */ jsxs("select", {
									className: `field-select ${s1Errors.gender ? "error" : ""}`,
									value: s1.gender,
									onChange: (e) => setS1({
										...s1,
										gender: e.target.value
									}),
									children: [/* @__PURE__ */ jsx("option", {
										value: "",
										children: "Select..."
									}), GENDERS.map((g) => /* @__PURE__ */ jsx("option", {
										value: g,
										children: g
									}, g))]
								}),
								s1Errors.gender && /* @__PURE__ */ jsx("div", {
									className: "field-error",
									children: s1Errors.gender
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "field-group",
							children: [
								/* @__PURE__ */ jsxs("label", {
									className: "field-label",
									children: ["Date of Birth ", /* @__PURE__ */ jsx("span", {
										className: "req",
										children: "*"
									})]
								}),
								/* @__PURE__ */ jsx(DatePickerField, {
									value: s1.dob,
									onChange: (v) => setS1({
										...s1,
										dob: v
									}),
									min: "1900-01-01",
									max: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
									placeholder: "Select date of birth"
								}),
								s1Errors.dob && /* @__PURE__ */ jsx("div", {
									className: "field-error",
									children: s1Errors.dob
								})
							]
						})
					]
				}),
				/* @__PURE__ */ jsx("h4", {
					style: {
						fontSize: 13,
						margin: "24px 0 16px",
						color: "var(--gray-600)"
					},
					children: "Location"
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "form-grid",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "field-group full-width",
							children: [
								/* @__PURE__ */ jsxs("label", {
									className: "field-label",
									children: ["Country ", /* @__PURE__ */ jsx("span", {
										className: "req",
										children: "*"
									})]
								}),
								/* @__PURE__ */ jsxs("select", {
									className: `field-select ${s1Errors.country ? "error" : ""}`,
									value: s1.country,
									onChange: (e) => {
										setS1({
											...s1,
											country: e.target.value,
											state: "",
											city: ""
										});
										setLicensedStates([]);
										setOtherLicenseCountries([]);
									},
									children: [/* @__PURE__ */ jsx("option", {
										value: "",
										children: countryApi ? "Select country..." : "Loading countries..."
									}), countries.map((country) => /* @__PURE__ */ jsx("option", {
										value: country.isoCode,
										children: country.name
									}, country.isoCode))]
								}),
								s1Errors.country && /* @__PURE__ */ jsx("div", {
									className: "field-error",
									children: s1Errors.country
								}),
								!hasStates && s1.country && /* @__PURE__ */ jsx("div", {
									style: {
										fontSize: 13,
										color: "var(--red-500)",
										marginTop: 6
									},
									children: "This country does not have state or city data available."
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "location-row",
							children: [
								hasStates && /* @__PURE__ */ jsxs("div", {
									className: "field-group",
									children: [
										/* @__PURE__ */ jsxs("label", {
											className: "field-label",
											children: [
												"State / Province",
												s1.country === "US" && /* @__PURE__ */ jsx("span", {
													className: "req",
													children: "*"
												}),
												!s1.country && /* @__PURE__ */ jsx("span", {
													style: {
														fontSize: "12px",
														fontWeight: "600",
														color: "red",
														marginLeft: "auto"
													},
													children: "ⓘ Select country first"
												})
											]
										}),
										/* @__PURE__ */ jsxs("select", {
											className: `field-select ${s1Errors.state ? "error" : ""}`,
											value: s1.state,
											disabled: !s1.country,
											onChange: (e) => setS1((prev) => ({
												...prev,
												state: e.target.value,
												city: ""
											})),
											children: [/* @__PURE__ */ jsx("option", {
												value: "",
												children: "Select state"
											}), states.map((state) => /* @__PURE__ */ jsx("option", {
												value: state.isoCode,
												children: state.name
											}, state.isoCode))]
										}),
										s1Errors.state && /* @__PURE__ */ jsx("div", {
											className: "field-error",
											children: s1Errors.state
										})
									]
								}),
								hasCities,
								/* @__PURE__ */ jsxs("div", {
									className: "field-group",
									children: [/* @__PURE__ */ jsx("label", {
										className: "field-label",
										children: "City"
									}), /* @__PURE__ */ jsx("input", {
										className: "field-input",
										placeholder: "City",
										value: s1.city,
										onChange: (e) => setS1((prev) => ({
											...prev,
											city: e.target.value
										}))
									})]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "field-group",
									children: [
										/* @__PURE__ */ jsxs("label", {
											className: "field-label",
											children: ["ZIP / Postal Code ", /* @__PURE__ */ jsx("span", {
												className: "req",
												children: "*"
											})]
										}),
										/* @__PURE__ */ jsx("input", {
											className: `field-input ${s1Errors.zip ? "error" : ""}`,
											placeholder: "ZIP or postal code",
											value: s1.zip,
											onChange: (e) => setS1({
												...s1,
												zip: e.target.value
											})
										}),
										s1Errors.zip && /* @__PURE__ */ jsx("div", {
											className: "field-error",
											children: s1Errors.zip
										})
									]
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "field-group full-width",
							children: [/* @__PURE__ */ jsx("label", {
								className: "field-label",
								children: "Street Address"
							}), /* @__PURE__ */ jsx("input", {
								className: "field-input",
								placeholder: "Full street address",
								value: s1.address,
								onChange: (e) => setS1({
									...s1,
									address: e.target.value
								})
							})]
						})
					]
				}),
				/* @__PURE__ */ jsx("h4", {
					style: {
						fontSize: 13,
						margin: "24px 0 16px",
						color: "var(--gray-600)"
					},
					children: "Languages"
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "form-grid",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "field-group",
						children: [
							/* @__PURE__ */ jsxs("label", {
								className: "field-label",
								children: ["Languages Known ", /* @__PURE__ */ jsx("span", {
									className: "req",
									children: "*"
								})]
							}),
							/* @__PURE__ */ jsx(MultiSelect, {
								items: LANGUAGES,
								selected: languagesKnown,
								onChange: setLanguagesKnown,
								placeholder: "Select languages you speak...",
								searchPlaceholder: "Search languages...",
								hasError: !!s1Errors.languages
							}),
							s1Errors.languages && /* @__PURE__ */ jsx("div", {
								className: "field-error",
								children: s1Errors.languages
							})
						]
					}), /* @__PURE__ */ jsxs("div", {
						className: "field-group",
						children: [
							/* @__PURE__ */ jsxs("label", {
								className: "field-label",
								children: ["How did you hear about us? ", /* @__PURE__ */ jsx("span", {
									className: "req",
									children: "*"
								})]
							}),
							/* @__PURE__ */ jsxs("select", {
								className: `field-select ${s1Errors.referralSource ? "error" : ""}`,
								value: s1.referralSource,
								onChange: (e) => setS1((prev) => ({
									...prev,
									referralSource: e.target.value,
									referralSourceOther: e.target.value === "others" ? prev.referralSourceOther : ""
								})),
								children: [
									/* @__PURE__ */ jsx("option", {
										value: "",
										disabled: true,
										children: "Select an option"
									}),
									/* @__PURE__ */ jsx("option", {
										value: "indeed",
										children: "Indeed"
									}),
									/* @__PURE__ */ jsx("option", {
										value: "facebook",
										children: "Facebook"
									}),
									/* @__PURE__ */ jsx("option", {
										value: "instagram",
										children: "Instagram"
									}),
									/* @__PURE__ */ jsx("option", {
										value: "linkedin",
										children: "LinkedIn"
									}),
									/* @__PURE__ */ jsx("option", {
										value: "ai",
										children: "AI (ChatGPT, Claude, etc.)"
									}),
									/* @__PURE__ */ jsx("option", {
										value: "google",
										children: "Google"
									}),
									/* @__PURE__ */ jsx("option", {
										value: "others",
										children: "Others"
									})
								]
							}),
							s1Errors.referralSource && /* @__PURE__ */ jsx("div", {
								className: "field-error",
								children: s1Errors.referralSource
							}),
							s1.referralSource === "others" && /* @__PURE__ */ jsx("input", {
								className: "field-input",
								style: { marginTop: 8 },
								placeholder: "Please specify (optional)",
								maxLength: 100,
								value: s1.referralSourceOther,
								onChange: (e) => setS1((prev) => ({
									...prev,
									referralSourceOther: e.target.value
								}))
							})
						]
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "btn-row",
					children: [/* @__PURE__ */ jsx("div", {}), /* @__PURE__ */ jsxs("div", {
						style: {
							display: "flex",
							gap: 10,
							alignItems: "center"
						},
						children: [renderStepSaveControl(), /* @__PURE__ */ jsx("button", {
							className: "btn btn-primary",
							onClick: handleNext,
							children: "Continue to Professional Info →"
						})]
					})]
				})
			]
		})]
	});
	const renderStep2 = () => /* @__PURE__ */ jsxs("div", {
		className: "animate-in",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "de-card-header",
			children: [/* @__PURE__ */ jsx("h2", { children: "Professional Information" }), /* @__PURE__ */ jsx("p", { children: "Provide your medical credentials, licensing details, and upload required documents." })]
		}), /* @__PURE__ */ jsxs("div", {
			className: "de-card-body",
			children: [
				/* @__PURE__ */ jsx("h4", {
					style: {
						fontSize: 13,
						marginBottom: 16,
						color: "var(--gray-600)"
					},
					children: "Credentials & Licensing"
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "form-grid",
					children: [
						isUS ? /* @__PURE__ */ jsxs("div", {
							className: "field-group",
							children: [
								/* @__PURE__ */ jsxs("label", {
									className: "field-label",
									children: ["NPI Number ", /* @__PURE__ */ jsx("span", {
										className: "req",
										children: "*"
									})]
								}),
								/* @__PURE__ */ jsx("input", {
									className: `field-input ${s2Errors.npi ? "error" : ""}`,
									placeholder: "10-digit NPI",
									value: s2.npi,
									onChange: (e) => setS2({
										...s2,
										npi: e.target.value
									})
								}),
								s2Errors.npi && /* @__PURE__ */ jsx("div", {
									className: "field-error",
									children: s2Errors.npi
								})
							]
						}) : /* @__PURE__ */ jsxs("div", {
							className: "field-group",
							children: [
								/* @__PURE__ */ jsxs("label", {
									className: "field-label",
									children: ["Medical License Number ", /* @__PURE__ */ jsx("span", {
										className: "req",
										children: "*"
									})]
								}),
								/* @__PURE__ */ jsx("input", {
									className: `field-input ${s2Errors.licenseNum ? "error" : ""}`,
									placeholder: "License number",
									value: s2.licenseNum,
									onChange: (e) => setS2({
										...s2,
										licenseNum: e.target.value
									})
								}),
								s2Errors.licenseNum && /* @__PURE__ */ jsx("div", {
									className: "field-error",
									children: s2Errors.licenseNum
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "field-group",
							children: [/* @__PURE__ */ jsx("label", {
								className: "field-label",
								children: "Medical Council Name"
							}), /* @__PURE__ */ jsx("input", {
								className: "field-input",
								placeholder: "e.g. MCI, GMC, AMA",
								value: s2.medicalCouncilName,
								onChange: (e) => setS2({
									...s2,
									medicalCouncilName: e.target.value
								})
							})]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "field-group",
							children: [
								/* @__PURE__ */ jsxs("label", {
									className: "field-label",
									children: ["Specialty ", /* @__PURE__ */ jsx("span", {
										className: "req",
										children: "*"
									})]
								}),
								/* @__PURE__ */ jsx(SingleSelect, {
									items: SPECIALTIES,
									value: s2.specialty,
									onChange: (v) => setS2({
										...s2,
										specialty: v,
										customSpecialty: v !== "Other" ? "" : s2.customSpecialty
									}),
									placeholder: "Select specialty...",
									hasError: !!s2Errors.specialty
								}),
								s2Errors.specialty && /* @__PURE__ */ jsx("div", {
									className: "field-error",
									children: s2Errors.specialty
								})
							]
						}),
						s2.specialty === "Other" && /* @__PURE__ */ jsxs("div", {
							className: "field-group",
							children: [
								/* @__PURE__ */ jsxs("label", {
									className: "field-label",
									children: ["Specify Your Specialty ", /* @__PURE__ */ jsx("span", {
										className: "req",
										children: "*"
									})]
								}),
								/* @__PURE__ */ jsx("input", {
									className: `field-input ${s2Errors.customSpecialty ? "error" : ""}`,
									placeholder: "e.g. Sports Medicine, Addiction Psychiatry...",
									value: s2.customSpecialty,
									onChange: (e) => setS2({
										...s2,
										customSpecialty: e.target.value
									}),
									autoFocus: true
								}),
								s2Errors.customSpecialty && /* @__PURE__ */ jsx("div", {
									className: "field-error",
									children: s2Errors.customSpecialty
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "field-group",
							children: [/* @__PURE__ */ jsx("label", {
								className: "field-label",
								children: "Sub-Specialization"
							}), /* @__PURE__ */ jsx("input", {
								className: "field-input",
								placeholder: "e.g. Interventional Cardiology",
								value: s2.subSpecialization,
								onChange: (e) => setS2({
									...s2,
									subSpecialization: e.target.value
								})
							})]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "field-group",
							children: [
								/* @__PURE__ */ jsxs("label", {
									className: "field-label",
									children: ["Qualification ", /* @__PURE__ */ jsx("span", {
										className: "req",
										children: "*"
									})]
								}),
								/* @__PURE__ */ jsxs("select", {
									className: `field-select ${s2Errors.qualification ? "error" : ""}`,
									value: s2.qualification,
									onChange: (e) => setS2({
										...s2,
										qualification: e.target.value
									}),
									children: [/* @__PURE__ */ jsx("option", {
										value: "",
										children: "Select..."
									}), QUALIFICATIONS.map((q) => /* @__PURE__ */ jsx("option", {
										value: q,
										children: q
									}, q))]
								}),
								s2Errors.qualification && /* @__PURE__ */ jsx("div", {
									className: "field-error",
									children: s2Errors.qualification
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "field-group",
							children: [
								/* @__PURE__ */ jsxs("label", {
									className: "field-label",
									children: ["Years of Experience ", /* @__PURE__ */ jsx("span", {
										className: "req",
										children: "*"
									})]
								}),
								/* @__PURE__ */ jsx("input", {
									className: `field-input ${s2Errors.experience ? "error" : ""}`,
									type: "text",
									inputMode: "numeric",
									pattern: "[0-9]*",
									placeholder: "e.g. 10",
									value: s2.experience,
									onChange: (e) => setS2({
										...s2,
										experience: e.target.value.replace(/[^0-9]/g, "")
									}),
									onKeyDown: (e) => {
										if (![
											"Backspace",
											"Delete",
											"ArrowLeft",
											"ArrowRight",
											"ArrowUp",
											"ArrowDown",
											"Tab",
											"Enter",
											"Home",
											"End"
										].includes(e.key) && !/^[0-9]$/.test(e.key)) e.preventDefault();
									}
								}),
								s2Errors.experience && /* @__PURE__ */ jsx("div", {
									className: "field-error",
									children: s2Errors.experience
								})
							]
						})
					]
				}),
				stateConfig && /* @__PURE__ */ jsxs("div", {
					className: "license-section animate-in",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "license-section-header",
							children: [/* @__PURE__ */ jsx("div", {
								className: "ls-icon state",
								children: "🏛️"
							}), /* @__PURE__ */ jsxs("h4", { children: [
								stateConfig.label,
								" Licensing — ",
								getCountryName(s1.country)
							] })]
						}),
						/* @__PURE__ */ jsxs("p", {
							className: "ls-desc",
							children: [
								"In ",
								getCountryName(s1.country),
								", doctors require",
								" ",
								stateConfig.label.toLowerCase(),
								"-level licensing. Select all ",
								stateConfig.plural.toLowerCase(),
								" ",
								"where you are currently licensed to practice medicine."
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "field-group",
							children: [/* @__PURE__ */ jsxs("label", {
								className: "field-label",
								children: ["Licensed ", stateConfig.plural]
							}), /* @__PURE__ */ jsx(MultiSelect, {
								items: stateConfig.items,
								selected: licensedStates,
								onChange: setLicensedStates,
								placeholder: `Select ${stateConfig.plural.toLowerCase()}...`,
								searchPlaceholder: `Search ${stateConfig.plural.toLowerCase()}...`
							})]
						}),
						licensedStates.length > 0 && /* @__PURE__ */ jsx("div", {
							className: "selected-licenses-grid",
							children: licensedStates.map((st) => /* @__PURE__ */ jsxs("div", {
								className: "sel-license-card",
								children: [/* @__PURE__ */ jsx("div", { className: "sl-dot" }), st]
							}, st))
						})
					]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "license-section animate-in",
					style: { marginTop: stateConfig ? 16 : 24 },
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "license-section-header",
							children: [/* @__PURE__ */ jsx("div", {
								className: "ls-icon intl",
								children: "🌍"
							}), /* @__PURE__ */ jsx("h4", { children: "International Medical Licenses" })]
						}),
						/* @__PURE__ */ jsxs("p", {
							className: "ls-desc",
							children: [
								"Do you hold a valid medical license in any other countries besides",
								" ",
								getCountryName(s1.country) || "your primary country",
								"? This helps us determine cross-border telehealth eligibility and widen your patient reach."
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "field-group",
							children: [/* @__PURE__ */ jsx("label", {
								className: "field-label",
								children: "Other Countries Where You Hold a Medical License"
							}), /* @__PURE__ */ jsx(MultiSelect, {
								items: otherCountryOptions,
								selected: otherLicenseCountries,
								onChange: setOtherLicenseCountries,
								placeholder: "Select countries (if applicable)...",
								searchPlaceholder: "Search countries...",
								showFlags: true
							})]
						}),
						otherLicenseCountries.length > 0 && /* @__PURE__ */ jsx("div", {
							className: "selected-licenses-grid",
							children: otherLicenseCountries.map((c) => /* @__PURE__ */ jsxs("div", {
								className: "sel-license-card",
								children: [/* @__PURE__ */ jsx("div", {
									className: "sl-dot",
									style: { background: "var(--gold)" }
								}), c]
							}, c))
						})
					]
				}),
				/* @__PURE__ */ jsx("h4", {
					style: {
						fontSize: 13,
						margin: "24px 0 16px",
						color: "var(--gray-600)"
					},
					children: "Education"
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "form-grid",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "field-group",
							children: [
								/* @__PURE__ */ jsxs("label", {
									className: "field-label",
									children: ["Medical School ", /* @__PURE__ */ jsx("span", {
										className: "req",
										children: "*"
									})]
								}),
								/* @__PURE__ */ jsx("input", {
									className: `field-input ${s2Errors.school ? "error" : ""}`,
									placeholder: "School name",
									value: s2.school,
									onChange: (e) => setS2({
										...s2,
										school: e.target.value
									})
								}),
								s2Errors.school && /* @__PURE__ */ jsx("div", {
									className: "field-error",
									children: s2Errors.school
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "field-group",
							children: [
								/* @__PURE__ */ jsxs("label", {
									className: "field-label",
									children: ["Graduation Year ", /* @__PURE__ */ jsx("span", {
										className: "req",
										children: "*"
									})]
								}),
								/* @__PURE__ */ jsx("input", {
									className: `field-input ${s2Errors.gradYear ? "error" : ""}`,
									placeholder: "YYYY",
									value: s2.gradYear,
									inputMode: "numeric",
									pattern: "[0-9]*",
									maxLength: 4,
									onChange: (e) => setS2({
										...s2,
										gradYear: e.target.value.replace(/[^0-9]/g, "")
									}),
									onKeyDown: (e) => {
										if (![
											"Backspace",
											"Delete",
											"ArrowLeft",
											"ArrowRight",
											"Tab",
											"Enter",
											"Home",
											"End"
										].includes(e.key) && !/^[0-9]$/.test(e.key)) e.preventDefault();
									}
								}),
								s2Errors.gradYear && /* @__PURE__ */ jsx("div", {
									className: "field-error",
									children: s2Errors.gradYear
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "field-group full-width",
							children: [/* @__PURE__ */ jsx("label", {
								className: "field-label",
								children: "Additional Certifications"
							}), /* @__PURE__ */ jsx("textarea", {
								className: "field-textarea",
								placeholder: "Board certifications, fellowships, etc.",
								value: s2.certifications,
								onChange: (e) => setS2({
									...s2,
									certifications: e.target.value
								})
							})]
						})
					]
				}),
				/* @__PURE__ */ jsx("h4", {
					style: {
						fontSize: 13,
						margin: "24px 0 16px",
						color: "var(--gray-600)"
					},
					children: "Consultation & Practice"
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "form-grid",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "field-group",
							children: [/* @__PURE__ */ jsx("label", {
								className: "field-label",
								children: "Clinic / Practice Name"
							}), /* @__PURE__ */ jsx("input", {
								className: "field-input",
								placeholder: "e.g. City Health Clinic",
								value: s2.clinicName,
								onChange: (e) => setS2({
									...s2,
									clinicName: e.target.value
								})
							})]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "field-group",
							children: [/* @__PURE__ */ jsx("label", {
								className: "field-label",
								children: "Clinic Address"
							}), /* @__PURE__ */ jsx("input", {
								className: "field-input",
								placeholder: "Clinic street address",
								value: s2.clinicAddress,
								onChange: (e) => setS2({
									...s2,
									clinicAddress: e.target.value
								})
							})]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "field-group full-width",
							children: [/* @__PURE__ */ jsx("label", {
								className: "field-label",
								children: "About You"
							}), /* @__PURE__ */ jsx("textarea", {
								className: "field-textarea",
								placeholder: "Brief professional bio, areas of focus, patient care philosophy...",
								value: s2.aboutDoctor,
								onChange: (e) => setS2({
									...s2,
									aboutDoctor: e.target.value.replace(/[-+=*^%$#@!~`|\\<>{}[\]]/g, "")
								})
							})]
						})
					]
				}),
				/* @__PURE__ */ jsx("h4", {
					style: {
						fontSize: 13,
						margin: "24px 0 16px",
						color: "var(--gray-600)"
					},
					children: "Required Documents"
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "form-grid",
					children: [
						/* @__PURE__ */ jsx(FileUpload, {
							label: "Medical Degree Certificate",
							required: true,
							file: files.degree,
							onFile: (f) => setFiles({
								...files,
								degree: f
							}),
							onRemove: () => setFiles({
								...files,
								degree: null
							})
						}),
						/* @__PURE__ */ jsx(FileUpload, {
							label: "Medical License Document",
							required: true,
							file: files.medicalLicense,
							onFile: (f) => setFiles({
								...files,
								medicalLicense: f
							}),
							onRemove: () => setFiles({
								...files,
								medicalLicense: null
							})
						}),
						/* @__PURE__ */ jsx(FileUpload, {
							label: "Government ID / Nationality Proof",
							file: files.govId,
							onFile: (f) => setFiles({
								...files,
								govId: f
							}),
							onRemove: () => setFiles({
								...files,
								govId: null
							})
						}),
						/* @__PURE__ */ jsx(FileUpload, {
							label: "Malpractice Insurance License",
							file: files.malpractice,
							onFile: (f) => setFiles({
								...files,
								malpractice: f
							}),
							onRemove: () => setFiles({
								...files,
								malpractice: null
							})
						})
					]
				}),
				(s2Errors.degree || s2Errors.medicalLicense) && /* @__PURE__ */ jsx("div", {
					className: "field-error",
					style: { marginTop: 8 },
					children: "Please upload all required documents (Medical Degree & License)."
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "btn-row",
					children: [/* @__PURE__ */ jsx("button", {
						className: "btn btn-secondary",
						onClick: handleBack,
						children: "← Back"
					}), /* @__PURE__ */ jsxs("div", {
						style: {
							display: "flex",
							gap: 10,
							alignItems: "center"
						},
						children: [renderStepSaveControl(), /* @__PURE__ */ jsx("button", {
							className: "btn btn-primary",
							onClick: handleNext,
							children: "Continue →"
						})]
					})]
				})
			]
		})]
	});
	const toggleDay = (day) => setAvailability((p) => ({
		...p,
		[day]: {
			...p[day],
			enabled: !p[day].enabled
		}
	}));
	const updateBlock = (day, idx, field, val) => setAvailability((p) => {
		const blocks = [...p[day].blocks];
		blocks[idx] = {
			...blocks[idx],
			[field]: val
		};
		return {
			...p,
			[day]: {
				...p[day],
				blocks
			}
		};
	});
	const addBlock = (day) => setAvailability((p) => ({
		...p,
		[day]: {
			...p[day],
			blocks: [...p[day].blocks, {
				start: "09:00",
				end: "17:00"
			}]
		}
	}));
	const removeBlock = (day, idx) => setAvailability((p) => {
		const blocks = p[day].blocks.filter((_, i) => i !== idx);
		return {
			...p,
			[day]: {
				...p[day],
				blocks: blocks.length ? blocks : [{
					start: "09:00",
					end: "17:00"
				}]
			}
		};
	});
	const renderStep3 = () => /* @__PURE__ */ jsxs("div", {
		className: "animate-in",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "de-card-header",
			children: [/* @__PURE__ */ jsx("h2", { children: "Availability Setup" }), /* @__PURE__ */ jsx("p", { children: "Set your weekly schedule. Patients will book based on these time slots." })]
		}), /* @__PURE__ */ jsxs("div", {
			className: "de-card-body",
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "field-group",
					style: { marginBottom: 20 },
					children: [
						/* @__PURE__ */ jsxs("label", {
							className: "field-label",
							children: ["Timezone ", /* @__PURE__ */ jsx("span", {
								className: "req",
								children: "*"
							})]
						}),
						/* @__PURE__ */ jsxs("select", {
							className: "field-select",
							value: timezone,
							onChange: (e) => setTimezone(e.target.value),
							children: [
								/* @__PURE__ */ jsx("option", {
									value: "",
									children: "Select timezone..."
								}),
								timezone && !TIMEZONES.includes(timezone) && /* @__PURE__ */ jsxs("option", {
									value: timezone,
									children: [
										"🌐 ",
										timezone,
										" (auto-detected)"
									]
								}),
								TIMEZONES.map((t) => /* @__PURE__ */ jsx("option", {
									value: t,
									children: t
								}, t))
							]
						}),
						timezone && /* @__PURE__ */ jsxs("div", {
							style: {
								fontSize: 11,
								color: "var(--gray-500)",
								marginTop: 4
							},
							children: [
								"🌐 Auto-detected: ",
								/* @__PURE__ */ jsx("strong", { children: timezone }),
								" — you can change this if needed."
							]
						})
					]
				}),
				DAYS.map((day) => /* @__PURE__ */ jsxs("div", {
					className: "avail-day",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "avail-day-header",
						children: [/* @__PURE__ */ jsx("span", {
							className: "avail-day-name",
							children: day
						}), /* @__PURE__ */ jsx("button", {
							className: `avail-toggle ${availability[day].enabled ? "on" : ""}`,
							onClick: () => toggleDay(day),
							"aria-label": `Toggle ${day}`
						})]
					}), availability[day].enabled && /* @__PURE__ */ jsxs("div", {
						className: "animate-in",
						children: [availability[day].blocks.map((block, i) => /* @__PURE__ */ jsxs("div", {
							className: "time-block",
							children: [
								/* @__PURE__ */ jsx("input", {
									type: "time",
									className: "time-input",
									value: block.start,
									onChange: (e) => updateBlock(day, i, "start", e.target.value)
								}),
								/* @__PURE__ */ jsx("span", {
									className: "time-sep",
									children: "to"
								}),
								/* @__PURE__ */ jsx("input", {
									type: "time",
									className: "time-input",
									value: block.end,
									onChange: (e) => updateBlock(day, i, "end", e.target.value)
								}),
								availability[day].blocks.length > 1 && /* @__PURE__ */ jsx("button", {
									className: "btn btn-danger btn-xs",
									onClick: () => removeBlock(day, i),
									children: "✕"
								})
							]
						}, i)), /* @__PURE__ */ jsx("button", {
							className: "btn btn-outline btn-xs",
							style: { marginTop: 4 },
							onClick: () => addBlock(day),
							children: "+ Add Time Block"
						})]
					})]
				}, day)),
				/* @__PURE__ */ jsxs("div", {
					className: "btn-row",
					children: [/* @__PURE__ */ jsx("button", {
						className: "btn btn-secondary",
						onClick: handleBack,
						children: "← Back"
					}), /* @__PURE__ */ jsxs("div", {
						style: {
							display: "flex",
							gap: 10,
							alignItems: "center"
						},
						children: [renderStepSaveControl(), /* @__PURE__ */ jsx("button", {
							className: "btn btn-primary",
							onClick: handleNext,
							children: "Continue →"
						})]
					})]
				})
			]
		})]
	});
	const renderStep4 = () => /* @__PURE__ */ jsxs("div", {
		className: "animate-in",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "de-card-header",
			children: [/* @__PURE__ */ jsx("h2", { children: "Payout Setup" }), /* @__PURE__ */ jsx("p", { children: "Configure how and when you'd like to receive payments." })]
		}), /* @__PURE__ */ jsxs("div", {
			className: "de-card-body",
			children: [
				/* @__PURE__ */ jsx("div", {
					style: {
						display: "flex",
						gap: 10,
						marginBottom: 24
					},
					children: ["weekly", "monthly"].map((f) => /* @__PURE__ */ jsxs("button", {
						className: `btn ${payoutFreq === f ? "btn-primary" : "btn-outline"} btn-sm`,
						onClick: () => setPayoutFreq(f),
						children: [f.charAt(0).toUpperCase() + f.slice(1), " Payout"]
					}, f))
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "form-grid",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "field-group",
							children: [/* @__PURE__ */ jsx("label", {
								className: "field-label",
								children: "Bank Name"
							}), /* @__PURE__ */ jsx("input", {
								className: "field-input",
								placeholder: "Bank name",
								value: s4.bankName,
								onChange: (e) => setS4({
									...s4,
									bankName: e.target.value
								})
							})]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "field-group",
							children: [/* @__PURE__ */ jsx("label", {
								className: "field-label",
								children: "Account Number"
							}), /* @__PURE__ */ jsx("input", {
								className: "field-input",
								placeholder: "Account number",
								value: s4.accountNum,
								onChange: (e) => setS4({
									...s4,
									accountNum: e.target.value
								})
							})]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "field-group",
							children: [/* @__PURE__ */ jsx("label", {
								className: "field-label",
								children: "SWIFT / BIC Code"
							}), /* @__PURE__ */ jsx("input", {
								className: "field-input",
								placeholder: "SWIFT / BIC Code",
								value: s4.swift,
								onChange: (e) => setS4({
									...s4,
									swift: e.target.value
								})
							})]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "field-group",
							children: [/* @__PURE__ */ jsx("label", {
								className: "field-label",
								children: "PayPal ID"
							}), /* @__PURE__ */ jsx("input", {
								className: "field-input",
								placeholder: "PayPal email or username",
								value: s4.paypalId,
								onChange: (e) => setS4({
									...s4,
									paypalId: e.target.value
								})
							})]
						})
					]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "btn-row",
					children: [/* @__PURE__ */ jsx("button", {
						className: "btn btn-secondary",
						onClick: handleBack,
						children: "← Back"
					}), /* @__PURE__ */ jsx("button", {
						className: "btn btn-primary",
						onClick: handleNext,
						children: "Submit Application →"
					})]
				})
			]
		})]
	});
	const approvalPipeline = [{
		key: "pending",
		label: "Awaiting Approval",
		icon: "⏳"
	}, {
		key: "approved",
		label: "Approved",
		icon: "✅"
	}];
	const statusIdx = approvalPipeline.findIndex((s) => s.key === regStatus);
	const safeStatusIdx = statusIdx === -1 ? 0 : statusIdx;
	const isRejected = regStatus === "rejected";
	const renderStep5 = () => /* @__PURE__ */ jsxs("div", {
		className: "animate-in",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "de-card-header",
			children: [/* @__PURE__ */ jsx("h2", { children: "Registration Status" }), /* @__PURE__ */ jsx("p", { children: "Your application has been submitted and sent to admin for approval." })]
		}), /* @__PURE__ */ jsx("div", {
			className: "de-card-body",
			children: /* @__PURE__ */ jsxs("div", {
				className: "status-dashboard",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "status-pipeline",
						children: [
							/* @__PURE__ */ jsx("div", { className: "status-line-bg" }),
							/* @__PURE__ */ jsx("div", {
								className: "status-line-fill",
								style: { width: `${safeStatusIdx / (approvalPipeline.length - 1) * 80}%` }
							}),
							approvalPipeline.map((st, i) => /* @__PURE__ */ jsxs("div", {
								className: "status-node",
								children: [/* @__PURE__ */ jsx("div", {
									className: `status-dot ${i < safeStatusIdx ? "reached" : ""} ${i === safeStatusIdx ? "current" : ""}`,
									children: /* @__PURE__ */ jsx("span", {
										className: "st-icon",
										children: st.icon
									})
								}), /* @__PURE__ */ jsx("div", {
									className: `status-name ${i < safeStatusIdx ? "reached" : ""} ${i === safeStatusIdx ? "current" : ""}`,
									children: st.label
								})]
							}, st.key))
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "status-info-card",
						children: [/* @__PURE__ */ jsx("h3", { children: isRejected ? "❌ Rejected" : `${approvalPipeline[safeStatusIdx]?.icon} ${approvalPipeline[safeStatusIdx]?.label}` }), /* @__PURE__ */ jsxs("p", { children: [
							regStatus === "pending" && "Your request has been sent to admin and is awaiting approval.",
							regStatus === "approved" && "Your application has been approved by admin.",
							regStatus === "rejected" && "Your application was rejected by admin. Please update details and resubmit."
						] })]
					}),
					/* @__PURE__ */ jsx("div", {
						style: {
							marginTop: 20,
							padding: 16,
							background: "var(--gray-50)",
							borderRadius: "var(--radius-sm)",
							border: "1px dashed var(--gray-300)"
						},
						children: /* @__PURE__ */ jsx("div", {
							style: {
								fontSize: 12,
								fontWeight: 600,
								color: "var(--gray-500)"
							},
							children: "Status updates are managed by admin review."
						})
					}),
					regStatus === "approved" && /* @__PURE__ */ jsxs("div", {
						style: { marginTop: 16 },
						children: [/* @__PURE__ */ jsx("div", {
							className: "success-banner animate-in",
							style: { marginBottom: 12 },
							children: "✓ Approved by admin — your profile is now live on the platform."
						}), /* @__PURE__ */ jsx("button", {
							className: "btn btn-primary btn-sm",
							onClick: () => navigate("/doctor-dashboard"),
							children: "Go to Dashboard →"
						})]
					}),
					regStatus === "pending" && /* @__PURE__ */ jsx("div", {
						style: {
							marginTop: 16,
							display: "flex",
							gap: 10,
							flexWrap: "wrap"
						},
						children: /* @__PURE__ */ jsx("button", {
							className: "btn btn-outline btn-sm",
							onClick: handleEditResubmit,
							children: "Edit Application"
						})
					}),
					regStatus === "rejected" && /* @__PURE__ */ jsx("div", {
						style: {
							marginTop: 16,
							display: "flex",
							gap: 10,
							flexWrap: "wrap"
						},
						children: /* @__PURE__ */ jsx("button", {
							className: "btn btn-primary btn-sm",
							onClick: handleEditResubmit,
							children: "Edit & Resubmit"
						})
					})
				]
			})
		})]
	});
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("style", { children: css }), /* @__PURE__ */ jsxs("div", {
		className: "wizard-root",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "top-bar",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "top-bar-logo",
					children: ["Humancare", /* @__PURE__ */ jsx("span", { children: "Connect" })]
				}), step < 5 && /* @__PURE__ */ jsxs("div", {
					className: "draft-badge",
					style: draftSaved ? {
						background: "rgba(37,99,235,0.2)",
						color: "#93c5fd"
					} : {},
					children: [
						/* @__PURE__ */ jsx("div", { className: "dot" }),
						" ",
						draftSaved ? "Draft Saved ✓" : "In Progress"
					]
				})]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "progress-section",
				children: /* @__PURE__ */ jsxs("div", {
					className: "progress-steps",
					children: [
						/* @__PURE__ */ jsx("div", { className: "progress-line-bg" }),
						/* @__PURE__ */ jsx("div", {
							className: "progress-line-fill",
							style: { width: `${(step - 1) / (STEP_LABELS.length - 1) * 80}%` }
						}),
						STEP_LABELS.map((label, i) => /* @__PURE__ */ jsxs("div", {
							className: "progress-step",
							children: [/* @__PURE__ */ jsx("div", {
								className: `progress-circle ${i + 1 === step ? "active" : ""} ${i + 1 < step ? "done" : ""}`,
								children: i + 1 < step ? "✓" : i + 1
							}), /* @__PURE__ */ jsx("div", {
								className: `progress-label ${i + 1 === step ? "active" : ""} ${i + 1 < step ? "done" : ""}`,
								children: label
							})]
						}, label))
					]
				})
			}),
			/* @__PURE__ */ jsx("div", {
				className: "de-step-card",
				children: /* @__PURE__ */ jsxs("div", {
					className: "de-card",
					children: [
						step === 1 && renderStep1(),
						step === 2 && renderStep2(),
						step === 3 && renderStep3(),
						step === 4 && renderStep4(),
						step === 5 && renderStep5()
					]
				})
			})
		]
	})] });
}
//#endregion
export { DoctorOnboardingWizard as default };
