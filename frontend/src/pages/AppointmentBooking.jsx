import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import "./AppointmentBooking.css";
import api from "../api";
import HealthcareIcon from "../components/HealthcareIcon";
import SEO from "../components/Seo";
import FAQ from "../components/FAQ/FAQ";
import { slugify } from "../utils/slug";
import { normalizeAppointmentTree } from "../utils/appointmentTree";
import RetryButton from "../components/ui/RetryButton";

// --- Search helpers ---------------------------------------------------------
// Plain `.includes()` matches a query ANYWHERE inside a string, including
// mid-word - e.g. searching "men" would match "Manage**men**t" or "Women's".
// matchQuery() instead matches only at word boundaries (start of a word),
// so "men" matches "Men's Health", "Mental Health", "Menstrual Cramps"
// but NOT "Weight Management" or "Women's Health".
function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchQuery(text, q) {
  if (!q) return true;
  if (!text) return false;
  const re = new RegExp(`\\b${escapeRegExp(q)}`, "i");
  return re.test(text);
}

// Build flat helpers from the price-enriched tree. `label`, `cost`, and
// `currency` all originate from the API (attached in enrichedTree).
function buildFlatHelpers(tree) {
  const specialties = [];
  const conditions = [];
  tree.forEach((cat) =>
    cat.specialties.forEach((s) => {
      specialties.push({ ...s, catId: cat.id, catLabel: cat.label });
      s.conditions.forEach(([name, icon]) =>
        conditions.push({
          name,
          icon,
          to: s.name,
          catId: cat.id,
          catLabel: cat.label,
          cost: s.cost,
          currency: s.currency,
          priceAvailable: s.priceAvailable,
          priceMessage: s.priceMessage,
        }),
      );
    }),
  );
  return { specialties, conditions };
}

// --- Time slots ---------------------------------------------------------------
const ALL_TIME_SLOTS = [
  "8:00 AM",
  "8:30 AM",
  "9:00 AM",
  "9:30 AM",
  "10:00 AM",
  "10:30 AM",
  "11:00 AM",
  "11:30 AM",
  "12:00 PM",
  "12:30 PM",
  "1:00 PM",
  "1:30 PM",
  "2:00 PM",
  "2:30 PM",
  "3:00 PM",
  "3:30 PM",
  "4:00 PM",
  "4:30 PM",
  "5:00 PM",
  "5:30 PM",
  "6:00 PM",
  "6:30 PM",
  "7:00 PM",
  "7:30 PM",
];

function isSlotPassed(dateStr, slot) {
  const today = new Date().toISOString().split("T")[0];
  if (dateStr !== today) return false;
  const now = new Date();
  const [time, ampm] = slot.split(" ");
  let [h, m] = time.split(":").map(Number);
  if (ampm === "PM" && h !== 12) h += 12;
  if (ampm === "AM" && h === 12) h = 0;
  return now.getHours() > h || (now.getHours() === h && now.getMinutes() >= m);
}

function formatDisplayDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-GB", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

// --- Breadcrumb ---------------------------------------------------------------
function Breadcrumb({ items, onNavigate }) {
  return (
    <div className="hcc-breadcrumb">
      {items.map((item, i) => (
        <span key={i} className="hcc-bc-item">
          {i > 0 && <span className="hcc-bc-sep">&gt;</span>}
          {i < items.length - 1 ? (
            <button className="hcc-bc-link" onClick={() => onNavigate(i)}>
              {item}
            </button>
          ) : (
            <span className="hcc-bc-current">{item}</span>
          )}
        </span>
      ))}
    </div>
  );
}

// --- Main Component -----------------------------------------------------------
const APPOINTMENT_FAQS = [
  {
    title: "Finding a Doctor",
    items: [
      {
        question: "How do I choose the right online doctor for my symptoms?",
        answer:
          "You can find the right online doctor by reviewing provider specialties, areas of expertise, experience, and availability. Choosing a doctor who matches your health concerns helps ensure you receive personalized and appropriate care.",
      },
      {
        question: "Can I search for doctors by specialty?",
        answer:
          "Yes. Humancare Connect allows you to search for providers based on medical specialty, helping you find the right doctor for your specific health needs.",
      },
      {
        question:
          "Can I view a doctor’s qualifications before booking an appointment?",
        answer:
          "Yes. You can review provider information, professional background, specialties, and available appointment times before selecting your doctor.",
      },
      {
        question: "How do I know which specialist I need?",
        answer:
          "If you are unsure which provider is right for your symptoms, you can explore available specialties or get assistance in choosing the most appropriate healthcare professional.",
      },
    ],
  },
  {
    title: "Booking & Availability",
    items: [
      {
        question: "Can I choose a specific doctor for my virtual appointment?",
        answer:
          "Yes. You can select your preferred healthcare provider based on specialty, availability, and your personal healthcare preferences.",
      },
      {
        question:
          "What information should I provide when booking an online doctor appointment?",
        answer:
          "You may be asked to share basic details such as your symptoms, medical history, current medications, and the reason for your visit to help your provider prepare for the consultation.",
      },
      {
        question: "How can I prepare for my first online doctor visit?",
        answer:
          "Before your appointment, make sure you have a stable internet connection, a quiet environment, your medical information, medication list, and any questions you want to discuss.",
      },
      {
        question: "Can I book an appointment for a future date and time?",
        answer:
          "Yes. You can choose from available appointment slots and schedule a virtual doctor visit at a time that works best for your schedule.",
      },
    ],
  },
  {
    title: "Rescheduling & Records",
    items: [
      {
        question: "Can I reschedule or cancel my online appointment?",
        answer:
          "Yes. Online appointment management allows you to modify or cancel your appointment in accordance with the platform’s scheduling policies.",
      },
      {
        question:
          "Will my doctor have access to my previous medical information?",
        answer:
          "You can share relevant medical records, previous diagnoses, medications, and test results to help your provider better understand your healthcare needs.",
      },
      {
        question:
          "Can I upload reports or medical documents before my appointment?",
        answer:
          "Yes. Digital healthcare platforms may allow patients to securely upload medical records, lab reports, prescriptions, and other relevant documents before a consultation.",
      },
      {
        question:
          "What happens after my online doctor appointment is completed?",
        answer:
          "After your consultation, your provider may share treatment recommendations, prescriptions when appropriate, follow-up instructions, or suggest additional medical evaluation if needed.",
      },
    ],
  },
  {
    title: "Care & Follow-Up",
    items: [
      {
        question: "Can I schedule follow-up appointments with the same doctor?",
        answer:
          "Yes. When available, you can continue your care journey by scheduling follow-up appointments with the same provider for continuity of care.",
      },
      {
        question:
          "Can family members have separate appointments with different doctors?",
        answer:
          "Yes. Family members can book individual appointments with healthcare providers based on their own symptoms and medical requirements.",
      },
      {
        question:
          "How do I find available doctors near my preferred appointment time?",
        answer:
          "You can search for available providers, compare schedules, and select a doctor whose appointment times best match your availability.",
      },
      {
        question:
          "Why book your online doctor appointment through Humancare Connect?",
        answer:
          "Humancare Connect makes it simple to find qualified healthcare providers, compare available doctors, choose convenient appointment times, and receive secure virtual care tailored to your health needs.",
      },
    ],
  },
];

export default function Ab() {
  const navigate = useNavigate();

  const { catSlug, specSlug } = useParams();

  const { state: locationState } = useLocation();
  const [appointmentTree, setAppointmentTree] = useState([]);
  const [treeLoading, setTreeLoading] = useState(true);
  const [treeError, setTreeError] = useState("");
  const [drillLevel, setDrillLevel] = useState("cat");
  const [activeCat, setActiveCat] = useState(null);
  const [activeSpec, setActiveSpec] = useState(null);
  const [browseTab, setBrowseTab] = useState(() =>
    locationState?.tab === "cond" || locationState?.tab === "spec"
      ? locationState.tab
      : null,
  );

  // Re-sync when navigating to this route again with new state (e.g. clicking
  // a "spec"/"cond" deep link while already on /appointment-booking) - the
  // useState initializer above only runs on first mount, not on subsequent
  // navigations to the same route element.
  useEffect(() => {
    setBrowseTab(
      locationState?.tab === "cond" || locationState?.tab === "spec"
        ? locationState.tab
        : null,
    );
  }, [locationState]);
  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const searchWrapRef = useRef(null);

  const fetchAppointmentTree = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setTreeLoading(true);
    try {
      const res = await api.get("/api/appointment-tree");
      setAppointmentTree(normalizeAppointmentTree(res.data));
      setTreeError("");
    } catch (err) {
      setTreeError(
        err.response?.data?.msg || "Unable to load healthcare categories.",
      );
    } finally {
      if (!silent) setTreeLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAppointmentTree();
  }, [fetchAppointmentTree]);

  useEffect(() => {
    const refresh = () => fetchAppointmentTree({ silent: true });
    const intervalId = window.setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refresh);
    };
  }, [fetchAppointmentTree]);

  // Category, specialty, condition, and pricing data comes only from /api/appointment-tree.
  const enrichedTree = useMemo(() => {
    return appointmentTree.map((cat) => {
      const price = Number(cat.price);
      const priceAvailable = Number.isFinite(price) && price > 0;
      return {
        ...cat,
        currency: "USD",
        specialties: cat.specialties.map((specialty) => ({
          ...specialty,
          cost: priceAvailable ? price : undefined,
          currency: "USD",
          priceAvailable,
          priceMessage:
            "No valid database price is configured for this category.",
        })),
      };
    });
  }, [appointmentTree]);

  useEffect(() => {
    if (!activeCat) return;
    const refreshedCat = enrichedTree.find((cat) => cat.id === activeCat.id);
    if (!refreshedCat) {
      setActiveCat(null);
      setActiveSpec(null);
      setDrillLevel("cat");
      return;
    }
    setActiveCat(refreshedCat);
    if (activeSpec) {
      const refreshedSpec = refreshedCat.specialties.find(
        (spec) => spec.id === activeSpec.id,
      );
      if (refreshedSpec) {
        setActiveSpec({
          ...refreshedSpec,
          catId: refreshedCat.id,
          catLabel: refreshedCat.label,
        });
      } else {
        setActiveSpec(null);
        setDrillLevel("spec");
      }
    }
  }, [enrichedTree, activeCat?.id, activeSpec?.id]);

  // Resolve activeCat/activeSpec/drillLevel from the URL — the reverse
  // direction of the navigate() calls in the click handlers above. Runs on
  // initial load, browser back/forward, and pasted/shared links. Click
  // handlers never read useParams(), so this is the only place params flow
  // into state, which keeps the two mechanisms from fighting each other.
  useEffect(() => {
    if (treeLoading) return;
    if (!catSlug) {
      if (drillLevel !== "cat" && !browseTab) {
        setActiveCat(null);
        setActiveSpec(null);
        setDrillLevel("cat");
      }
      return;
    }
    const cat = enrichedTree.find((c) => slugify(c.label) === catSlug);
    if (!cat) {
      navigate("/appointment-booking", { replace: true });
      return;
    }
    if (!specSlug) {
      setActiveCat(cat);
      setActiveSpec(null);
      setDrillLevel("spec");
      return;
    }
    const spec = cat.specialties.find((s) => slugify(s.name) === specSlug);
    if (!spec) {
      navigate(`/appointment-booking/${catSlug}`, { replace: true });
      return;
    }
    setActiveCat(cat);
    setActiveSpec({ ...spec, catId: cat.id, catLabel: cat.label });
    setDrillLevel("cond");
  }, [treeLoading, enrichedTree, catSlug, specSlug]);

  const { specialties: flatSpecialties, conditions: flatConditions } = useMemo(
    () => buildFlatHelpers(enrichedTree),
    [enrichedTree],
  );

  // Close the global search dropdown on outside click.
  useEffect(() => {
    if (!searchFocused) return;
    const handleClickOutside = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [searchFocused]);

  const tabs = [
    { id: "cat", label: "Categories" },
    { id: "spec", label: "Specialties" },
    { id: "cond", label: "Conditions" },
  ];

  const activeTabId = browseTab ?? drillLevel;

  const q = query.trim().toLowerCase();

  const visibleFlatSpecialties = useMemo(
    () => flatSpecialties.filter((s) => !q || s.name.toLowerCase().includes(q)),
    [q, flatSpecialties],
  );
  const visibleFlatConditions = useMemo(
    () =>
      flatConditions.filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.to.toLowerCase().includes(q),
      ),
    [q, flatConditions],
  );
  const visibleCats = useMemo(
    () =>
      enrichedTree.filter(
        (c) =>
          !q ||
          c.label?.toLowerCase().includes(q) ||
          c.specialties.some((s) => s.name.toLowerCase().includes(q)),
      ),
    [q, enrichedTree],
  );

  // Unified search across categories + specialties + conditions/symptoms,
  // shown as a dropdown below the search box regardless of the active tab.
  // Uses matchQuery() (word-boundary match) for more precise suggestions
  // than the plain substring filters used by the per-tab panels above.
  const trimmedQuery = query.trim();
  const searchResults = useMemo(() => {
    if (!trimmedQuery) {
      return { categories: [], specialties: [], conditions: [] };
    }
    return {
      categories: enrichedTree
        .filter((c) => matchQuery(c.label, trimmedQuery))
        .slice(0, 4),
      specialties: flatSpecialties
        .filter((s) => matchQuery(s.name, trimmedQuery))
        .slice(0, 5),
      conditions: flatConditions
        .filter((c) => matchQuery(c.name, trimmedQuery))
        .slice(0, 6),
    };
  }, [trimmedQuery, enrichedTree, flatSpecialties, flatConditions]);

  const hasSearchResults =
    searchResults.categories.length > 0 ||
    searchResults.specialties.length > 0 ||
    searchResults.conditions.length > 0;

  const showSearchDropdown = searchFocused && trimmedQuery.length > 0;

  const handleTabSwitch = (tabId) => {
    if (tabId === "cat") {
      setBrowseTab(null);
      setDrillLevel("cat");
      setActiveCat(null);
      setActiveSpec(null);
      if (catSlug) navigate("/appointment-booking", { replace: true });
    } else if (tabId === "spec") {
      setBrowseTab("spec");
    } else {
      setBrowseTab("cond");
    }
    setQuery("");
  };

  const handleOpenCat = (cat) => {
    setBrowseTab(null);
    setActiveCat(cat);
    setDrillLevel("spec");
    setQuery("");
    navigate(`/appointment-booking/${slugify(cat.label)}`);
  };

  const handleOpenSpec = (specialty) => {
    setBrowseTab(null);
    setActiveSpec(specialty);
    setDrillLevel("cond");
    setQuery("");
    navigate(
      `/appointment-booking/${slugify(specialty.catLabel)}/${slugify(specialty.name)}`,
    );
  };

  const handleSelectCond = (condName, condIcon, specialty) => {
    const catSlugForUrl = slugify(specialty.catLabel);
    const specSlugForUrl = slugify(specialty.name);
    const condSlugForUrl =
      condName === "General Consultation" && condIcon === "stethoscope"
        ? "general-consultation"
        : slugify(condName);
    // The pricing slug (key of the public price table) of this category, so the booking page can show its EUR / GBP / INR price.
    const pricingSlug =
      enrichedTree.find((c) => c.id === specialty.catId)?.pricingSlug || "";
    navigate(
      `/appointment-booking/${catSlugForUrl}/${specSlugForUrl}/${condSlugForUrl}`,
      {
        state: {
          selection: {
            specName: specialty.name,
            specIco: specialty.icon, // payload key kept for the booking form contract
            catId: specialty.catId,
            pricingSlug,
            catLabel: specialty.catLabel,
            cost: specialty.cost,
            currency: specialty.currency ?? "USD", // dynamic currency for booking form
            condName,
            condIco: condIcon, // payload key kept for the booking form contract
          },
        },
      },
    );
  };

  const handleFlatCondClick = (condition) => {
    const specialty = flatSpecialties.find(
      (s) => s.name === condition.to && s.catId === condition.catId,
    );
    if (specialty) handleSelectCond(condition.name, condition.icon, specialty);
  };

  const handleFlatSpecClick = (specialty) => {
    const cat = enrichedTree.find((c) => c.id === specialty.catId);
    setBrowseTab(null);
    setActiveCat(cat);
    setActiveSpec(specialty);
    setDrillLevel("cond");
    setQuery("");
    if (cat) {
      navigate(
        `/appointment-booking/${slugify(cat.label)}/${slugify(specialty.name)}`,
      );
    }
  };

  // Dispatches a global search-dropdown pick to the existing navigation
  // handlers used by the category/specialty/condition cards, so a search
  // result lands on exactly the same page a manual click would.
  const handleSelectSearchResult = (type, item) => {
    setSearchFocused(false);
    if (type === "category") handleOpenCat(item);
    else if (type === "specialty") handleFlatSpecClick(item);
    else if (type === "condition") handleFlatCondClick(item);
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === "Escape") {
      setSearchFocused(false);
      e.currentTarget.blur();
    }
  };

  const handleBreadcrumb = (idx) => {
    if (idx === 0) {
      setDrillLevel("cat");
      setActiveCat(null);
      setActiveSpec(null);
      navigate("/appointment-booking");
    }
    if (idx === 1) {
      setDrillLevel("spec");
      setActiveSpec(null);
      if (activeCat)
        navigate(`/appointment-booking/${slugify(activeCat.label)}`);
    }
  };

  const handleCardClick = (e, action) => {
    const selection = window.getSelection();
    if (selection && selection.toString().length > 0) {
      return;
    }
    action();
  };

  const breadcrumbItems = ["All Categories"];
  if (activeCat) breadcrumbItems.push(activeCat.label);
  if (activeSpec) breadcrumbItems.push(activeSpec.name);

  const searchPlaceholder =
    activeTabId === "cat"
      ? "Search categories..."
      : activeTabId === "spec"
        ? "Search specialties..."
        : "Search for conditions...";

  const drillConditions = activeSpec ? activeSpec.conditions : [];

  const activeCatIndex = activeCat
    ? enrichedTree.findIndex((c) => c.id === activeCat.id)
    : -1;
  const catNumLabel =
    activeCatIndex >= 0 ? String(activeCatIndex + 1).padStart(2, "0") : null;

  return (
    <>
      <SEO />
      <section className="hcc-sx">
        <div className="wrap">
          {/* -- CENTERED HERO -- */}
          <div className="head">
            {/* <span className="eyebrow">
              <span className="eyebrow-dot" />
              Discover Care
            </span> */}

            <h1>Find the right online doctor for your needs.</h1>

            <p className="lead">
              Book an online doctor appointment in minutes and access secure
              virtual healthcare services without long wait times or unnecessary
              clinic visits.
            </p>
          </div>

          <div className="top-controls">
            {/* -- NUMBERED TAB BAR -- */}
            <div className="tab-bar-wrap">
              <div className="switch">
                {tabs.map((t) => (
                  <button
                    key={t.id}
                    data-tab={t.id}
                    className={activeTabId === t.id ? "active" : ""}
                    onClick={() => handleTabSwitch(t.id)}
                  >
                    <span className="tab-num">{t.num}</span>
                    <span className="tab-label">{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* -- SEARCH TOOLBAR -- */}
            <div className="toolbar">
              <div className="search-wrap" ref={searchWrapRef}>
                <div className="search">
                  <svg
                    width="19"
                    height="19"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="11" cy="11" r="7" />
                    <path d="m21 21-4.3-4.3" />
                  </svg>
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => setSearchFocused(true)}
                    onKeyDown={handleSearchKeyDown}
                    placeholder={searchPlaceholder}
                    autoComplete="off"
                    role="combobox"
                    aria-expanded={showSearchDropdown}
                    aria-autocomplete="list"
                    aria-controls="hcc-search-listbox"
                  />
                </div>

                {showSearchDropdown && (
                  <div
                    className="search-dropdown"
                    id="hcc-search-listbox"
                    role="listbox"
                  >
                    {hasSearchResults ? (
                      <>
                        {searchResults.categories.length > 0 && (
                          <div className="search-group">
                            <div className="search-group-label">Categories</div>
                            {searchResults.categories.map((c) => (
                              <button
                                key={`cat-${c.id}`}
                                type="button"
                                role="option"
                                aria-selected="false"
                                className="search-result"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() =>
                                  handleSelectSearchResult("category", c)
                                }
                              >
                                <span className="search-result-ico">
                                  <HealthcareIcon name={c.icon} size={18} />
                                </span>
                                <span className="search-result-text">
                                  <span className="search-result-name">
                                    {c.label}
                                  </span>
                                </span>
                                <span className="search-result-type">
                                  Category
                                </span>
                              </button>
                            ))}
                          </div>
                        )}

                        {searchResults.specialties.length > 0 && (
                          <div className="search-group">
                            <div className="search-group-label">
                              Specialties
                            </div>
                            {searchResults.specialties.map((s) => (
                              <button
                                key={`spec-${s.catId}-${s.id || s.name}`}
                                type="button"
                                role="option"
                                aria-selected="false"
                                className="search-result"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() =>
                                  handleSelectSearchResult("specialty", s)
                                }
                              >
                                <span className="search-result-ico">
                                  <HealthcareIcon name={s.icon} size={18} />
                                </span>
                                <span className="search-result-text">
                                  <span className="search-result-name">
                                    {s.name}
                                  </span>
                                  <span className="search-result-sub">
                                    {s.catLabel}
                                  </span>
                                </span>
                                <span className="search-result-type">
                                  Specialty
                                </span>
                              </button>
                            ))}
                          </div>
                        )}

                        {searchResults.conditions.length > 0 && (
                          <div className="search-group">
                            <div className="search-group-label">Conditions</div>
                            {searchResults.conditions.map((c, i) => (
                              <button
                                key={`cond-${c.catId}-${c.to}-${c.name}-${i}`}
                                type="button"
                                role="option"
                                aria-selected="false"
                                className="search-result"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() =>
                                  handleSelectSearchResult("condition", c)
                                }
                              >
                                <span className="search-result-ico">
                                  <HealthcareIcon name={c.icon} size={18} />
                                </span>
                                <span className="search-result-text">
                                  <span className="search-result-name">
                                    {c.name}
                                  </span>
                                  <span className="search-result-sub">
                                    {c.to} · {c.catLabel}
                                  </span>
                                </span>
                                <span className="search-result-type">
                                  Condition
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="search-empty">
                        No matches for "{trimmedQuery}"
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
          {/* -- CONTENT CARD (white rounded container) -- */}
          <div className="content-card">
            {/* -- DRILL MODE -- */}
            {!browseTab && (
              <>
                {drillLevel !== "cat" && (
                  <div style={{ padding: "28px 40px 0" }}>
                    <Breadcrumb
                      items={breadcrumbItems}
                      onNavigate={handleBreadcrumb}
                    />
                  </div>
                )}

                {/* -- Category grid -- */}
                {drillLevel === "cat" && (
                  <div className="panel">
                    <div className="catgrid">
                      {visibleCats.length ? (
                        visibleCats.map((c) => {
                          const specialtyCount = c.specialties.length;
                          const conditionCount = c.specialties.reduce(
                            (n, s) => n + s.conditions.length,
                            0,
                          );
                          const description =
                            c.description || "No description added yet.";
                          return (
                            <div
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.target !== e.currentTarget) return;
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  ((e) =>
                                    handleCardClick(e, () => handleOpenCat(c)))(
                                    e,
                                  );
                                }
                              }}
                              key={c.id}
                              className="catcard"
                              onClick={(e) =>
                                handleCardClick(e, () => handleOpenCat(c))
                              }
                            >
                              <div className="ic">
                                <HealthcareIcon name={c.icon} size={30} />
                              </div>
                              <h3>{c.label}</h3>
                              <div className="meta">
                                {specialtyCount}{" "}
                                {specialtyCount === 1
                                  ? "specialty"
                                  : "specialties"}{" "}
                                - {conditionCount}{" "}
                                {conditionCount === 1
                                  ? "condition"
                                  : "conditions"}
                              </div>{" "}
                              <div className="samp">{description}</div>
                              <div className="go">Explore → </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="empty">
                          <div className="big">Search</div>
                          {treeLoading
                            ? "Loading categories..."
                            : treeError || "No categories match."}
                          {treeError && !treeLoading && (
                            <div>
                              <RetryButton
                                onRetry={() => fetchAppointmentTree()}
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* -- Specialty list -- */}
                {drillLevel === "spec" && activeCat && (
                  <div className="panel">
                    <div className="hcc-level-label">
                      {catNumLabel && <>{catNumLabel} -</>}
                      <span style={{ fontSize: 20 }}>
                        <HealthcareIcon name={activeCat.icon} size={20} />
                      </span>
                      {activeCat.label}
                    </div>
                    <div className="grid">
                      {activeCat.specialties
                        .filter((s) => !q || s.name.toLowerCase().includes(q))
                        .map((s) => {
                          const specialtyWithCat = {
                            ...s,
                            catId: activeCat.id,
                            catLabel: activeCat.label,
                          };
                          return (
                            <div
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.target !== e.currentTarget) return;
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  ((e) =>
                                    handleCardClick(e, () =>
                                      handleOpenSpec(specialtyWithCat),
                                    ))(e);
                                }
                              }}
                              key={s.id || s.name}
                              className="spec"
                              onClick={(e) =>
                                handleCardClick(e, () =>
                                  handleOpenSpec(specialtyWithCat),
                                )
                              }
                            >
                              <div className="ic">
                                <HealthcareIcon name={s.icon} size={30} />
                              </div>
                              <h3>{s.name}</h3>
                              <div className="spec-footer">
                                <div className="count">
                                  {s.conditions.length}{" "}
                                  {s.conditions.length === 1
                                    ? "condition"
                                    : "conditions"}
                                </div>
                                <div className="book-link">Book →</div>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                )}

                {/* -- Condition list -- (unchanged) -- */}
                {drillLevel === "cond" && activeSpec && (
                  <div className="panel">
                    <div className="hcc-level-label">
                      <span style={{ fontSize: 20 }}>
                        <HealthcareIcon name={activeSpec.icon} size={20} />
                      </span>
                      {activeSpec.name} - select your condition
                    </div>
                    {/* {!activeSpec.priceAvailable && (
                    <div className="hcc-price-alert">
                      {activeSpec.priceMessage}
                    </div>
                  )} */}
                    <div className="condgrid">
                      {drillConditions
                        .filter(
                          ([name]) => !q || name.toLowerCase().includes(q),
                        )
                        .map(([name, icon]) => (
                          <div
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.target !== e.currentTarget) return;
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                ((e) =>
                                  handleCardClick(e, () =>
                                    handleSelectCond(name, icon, activeSpec),
                                  ))(e);
                              }
                            }}
                            key={name}
                            className="condcard"
                            onClick={(e) =>
                              handleCardClick(e, () =>
                                handleSelectCond(name, icon, activeSpec),
                              )
                            }
                          >
                            <div className="condcard-ico">
                              <HealthcareIcon name={icon} size={23} />
                            </div>
                            <div className="condcard-name">{name}</div>
                            <div className="book-link">Book →</div>
                          </div>
                        ))}
                      <div
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.target !== e.currentTarget) return;
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            ((e) =>
                              handleCardClick(e, () =>
                                handleSelectCond(
                                  "General Consultation",
                                  "stethoscope",
                                  activeSpec,
                                ),
                              ))(e);
                          }
                        }}
                        className={`condcard condcard-other${!activeSpec.priceAvailable ? " condcard--disabled" : ""}`}
                        onClick={(e) =>
                          handleCardClick(e, () =>
                            handleSelectCond(
                              "General Consultation",
                              "stethoscope",
                              activeSpec,
                            ),
                          )
                        }
                      >
                        <div className="condcard-ico">
                          <HealthcareIcon name="stethoscope" size={23} />
                        </div>
                        <div className="condcard-body">
                          <div className="condcard-name">
                            Other / not listed
                          </div>
                          <div className="condcard-desc">{activeSpec.name}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* -- FLAT BROWSE: Specialties -- */}
            {browseTab === "spec" && (
              <div className="panel">
                <div className="grid">
                  {visibleFlatSpecialties.length ? (
                    visibleFlatSpecialties.map((s) => (
                      <div
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.target !== e.currentTarget) return;
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            ((e) =>
                              handleCardClick(e, () => handleFlatSpecClick(s)))(
                              e,
                            );
                          }
                        }}
                        key={(s.id || s.name) + s.catId}
                        className="spec"
                        onClick={(e) =>
                          handleCardClick(e, () => handleFlatSpecClick(s))
                        }
                      >
                        <div className="ic">
                          <HealthcareIcon name={s.icon} size={30} />
                        </div>
                        <h3>{s.name}</h3>
                        <div className="spec-footer">
                          <div className="count">
                            {s.conditions.length}{" "}
                            {s.conditions.length === 1
                              ? "condition"
                              : "conditions"}
                          </div>
                          <div className="book-link">Book →</div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="empty">
                      <div className="big">Search</div>No specialties found.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* -- FLAT BROWSE: Conditions -- (unchanged) -- */}
            {browseTab === "cond" && (
              <div className="panel">
                <div className="condgrid">
                  {visibleFlatConditions.length ? (
                    visibleFlatConditions.map((c, i) => (
                      <div
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.target !== e.currentTarget) return;
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            ((e) =>
                              handleCardClick(e, () => handleFlatCondClick(c)))(
                              e,
                            );
                          }
                        }}
                        key={i}
                        className={`condcard${!c.priceAvailable ? " condcard--disabled" : ""}`}
                        onClick={(e) =>
                          handleCardClick(e, () => handleFlatCondClick(c))
                        }
                      >
                        <div className="condcard-ico">
                          <HealthcareIcon name={c.icon} size={23} />
                        </div>
                        <div className="condcard-name">{c.name}</div>
                        {/* <div className="condcard-spec">{c.to}</div> */}
                        <div className="book-link">Book →</div>
                      </div>
                    ))
                  ) : (
                    <div className="empty">
                      <div className="big">Search</div>No conditions match.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          {/* /content-card */}
        </div>
      </section>

      <FAQ
        badge="FAQ"
        title="Frequently Asked Questions"
        description="Everything you need to know about booking online doctor appointments, qualifications, and preparing for your visit."
        // stats={[
        //   "Avg. response in 10 min",
        //   "HIPAA secure & private",
        //   "Available Globally",
        // ]}
        sections={APPOINTMENT_FAQS}
      />
    </>
  );
}
