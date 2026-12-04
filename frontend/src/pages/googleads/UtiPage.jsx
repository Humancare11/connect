// UTI Treatment Online — Google Ads landing page
// Route: /uti-treatment-online
// Styles: ./landing.css (shared by all 4 pages)
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useCategoryPriceInfo } from "../../hooks/useCategoryPriceInfo";
import PriceText from "../../components/PriceText";
import { priceTextState } from "../../utils/currencyDisplay";
import "./landing.css";

/* ---------- Page content (edit text and booking link here; the price comes from the database) ---------- */
const PAGE = {
  key: "uti",
  path: "/uti-treatment-online",
  title: (price) =>
    price
      ? `UTI Treatment Online – Virtual UTI Visit ${price} | Humancare Connect`
      : "UTI Treatment Online – Virtual UTI Visit | Humancare Connect",
  meta: (price) =>
    price
      ? `Get UTI treatment online from a board-certified doctor. Virtual UTI visit for women and men, ${price}, no insurance needed. Prescription sent to your pharmacy if appropriate.`
      : "Get UTI treatment online from a board-certified doctor. Virtual UTI visit for women and men, no insurance needed. Prescription sent to your pharmacy if appropriate.",
  h1Before: "UTI treatment ",
  h1Highlight: "online",
  h1After: ", from home",
  sub: "Burning or frequent urges? Talk to a UTI doctor online by secure video. If appropriate, your UTI prescription is sent to your pharmacy.",
  cta: (price) =>
    price
      ? `Book UTI Visit – ${price}`
      : "Book UTI Visit",
  sticky: "UTI visit · one-time fee",
  // TODO (developer): replace with this service's service-consultant link if one exists
  book: "https://humancareconnect.co/appointment-booking",
  cardTitle: "Your UTI visit includes",
  included: [
    "Board-certified physician",
    "Prescription sent to your pharmacy, if appropriate",
    "Doctor's note",
    "24-hour follow-up support",
    "HIPAA-secure session",
  ],
  introH: "Virtual UTI treatment with a real doctor",
  introP:
    (price) =>
      price
        ? `Humancare Connect offers UTI treatment online through a secure virtual UTI visit. A board-certified physician reviews your symptoms during a UTI online consultation and, if appropriate, sends your prescription to your pharmacy. It is telehealth UTI care for women and men, including male UTI treatment online. UTI treatment without insurance is simple: one ${price} fee, no subscription.`
        : "Humancare Connect offers UTI treatment online through a secure virtual UTI visit. A board-certified physician reviews your symptoms during a UTI online consultation and, if appropriate, sends your prescription to your pharmacy. It is telehealth UTI care for women and men, including male UTI treatment online. UTI treatment without insurance is simple: one fee, no subscription.",
  steps: [
    ["Choose UTI care", "Pick UTI treatment and a time that works for you."],
    ["Share your symptoms", "Tell us about your symptoms and health concerns."],
    ["Connect with a provider", "Join a secure video visit from your phone or computer."],
    ["Get your treatment plan", "Receive treatment guidance and prescriptions if needed."],
  ],
  listTitle: "Common UTI and bladder infection symptoms",
  items: [
    "Burning during urination",
    "Frequent urges to urinate",
    "Pelvic discomfort",
    "Cloudy urine",
    "Pressure",
    "Lower abdominal pain",
  ],
  note: "Women and men can book a virtual UTI visit.",
  emergency:
    "Seek in-person care if you have fever with back or side pain, nausea or vomiting, blood in your urine, or if you are pregnant. These can be signs of a more serious infection.",
  whyH: "Why patients choose us for UTI treatment online",
  whyP: "Fast, private UTI care from a real doctor, with a clear price.",
  why: [
    {
      icon: "doc",
      title: "Board-certified physicians",
      text: "Every visit is with a board-certified physician, not a chatbot or a form.",
    },
    {
      icon: "tag",
      title: "One fee, everything included",
      text: "No extra fee for doctor's notes, prescriptions or specialist referrals.",
    },
    {
      icon: "clock",
      title: "24-hour follow-up support",
      text: "Questions after your visit? Follow-up support is included.",
    },
    {
      icon: "users",
      title: "Women and men treated",
      text: "Bladder infection and UTI care for adults, including men.",
    },
    {
      icon: "home",
      title: "No insurance, no subscription",
      text: "Pay once per visit. No membership and no surprise bills.",
    },
    {
      icon: "shield",
      title: "LegitScript certified & HIPAA-secure",
      text: "An independently certified telehealth provider. Your visit stays private.",
    },
  ],
  priceName: "UTI visit",
  priceMeta: "One-time fee · Doctor's note, prescription & referrals included",
  faq: [
    {
      q: "How do I get UTI treatment online?",
      a: "Book a virtual UTI visit, share your symptoms, and join a secure video visit with a board-certified physician. If appropriate, your prescription is sent to your pharmacy.",
    },
    {
      q: "How much does UTI treatment cost without insurance?",
      a: (price) =>
        price
          ? `A UTI visit is ${price}, one-time. There is no subscription and no extra fee for a doctor's note, prescriptions or specialist referrals.`
          : "A UTI visit is a one-time fee. There is no subscription and no extra fee for a doctor's note, prescriptions or specialist referrals.",
    },
    {
      q: "Can I get a UTI prescription online?",
      a: "Yes, if your provider decides it is medically appropriate after your online consultation. The prescription is sent to the pharmacy you choose.",
    },
    {
      q: "Do you offer male UTI treatment online?",
      a: "Yes. Both women and men can book a telehealth UTI visit.",
    },
  ],
  finalH: "Start your UTI treatment online today",
};

const COMMON_FAQ = [
  {
    q: "Do I need insurance?",
    a: "No. Visits are a one-time fee with no insurance and no subscription required.",
  },
  {
    q: "Is my visit private?",
    a: "Yes. Visits take place over a HIPAA-secure session, and Humancare Connect is LegitScript certified.",
  },
];

/* ---------- Icons ---------- */
const svgProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

const ICONS = {
  doc: (
    <svg {...svgProps}>
      <path d="M8 2v4M16 2v4" />
      <rect x="3" y="4" width="18" height="18" rx="3" />
      <path d="M12 10v6M9 13h6" />
    </svg>
  ),
  tag: (
    <svg {...svgProps}>
      <path d="M20.6 13.4L13.4 20.6a2 2 0 01-2.8 0L3 13V3h10l7.6 7.6a2 2 0 010 2.8z" />
      <circle cx="7.5" cy="7.5" r="1.5" />
    </svg>
  ),
  shield: (
    <svg {...svgProps}>
      <path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  ),
  home: (
    <svg {...svgProps}>
      <path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z" />
    </svg>
  ),
  clock: (
    <svg {...svgProps}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  ),
  pill: (
    <svg {...svgProps}>
      <rect x="2.5" y="8" width="19" height="8" rx="4" transform="rotate(-45 12 12)" />
      <path d="M8.5 8.5l7 7" />
    </svg>
  ),
  users: (
    <svg {...svgProps}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0113 0" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M16 14.5a5 5 0 015.5 5" />
    </svg>
  ),
  note: (
    <svg {...svgProps}>
      <path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z" />
      <path d="M14 3v6h6M8 13h8M8 17h5" />
    </svg>
  ),
  lock: (
    <svg {...svgProps}>
      <rect x="3" y="11" width="18" height="10" rx="2" />
      <path d="M7 11V7a5 5 0 0110 0v4" />
    </svg>
  ),
  arrow: (
    <svg {...svgProps} strokeWidth={2.4}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  ),
  check: (
    <svg {...svgProps} strokeWidth={3}>
      <path d="M20 6L9 17l-5-5" />
    </svg>
  ),
  checkSm: (
    <svg {...svgProps} strokeWidth={2.2}>
      <path d="M20 6L9 17l-5-5" />
    </svg>
  ),
  warn: (
    <svg {...svgProps} strokeWidth={2.2}>
      <path d="M12 9v4M12 17h.01" />
      <path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" />
    </svg>
  ),
};

/* Every booking link has className "js-book" so one GTM "Click - Just Links"
   trigger (Click URL matches appointment-booking|service-consultant) catches all of them. */
function BookButton({ href, cta, children, className = "", pulse = false, arrow = false, service }) {
  return (
    <a
      className={`hc-btn hc-btn-primary js-book ${pulse ? "hc-btn-pulse" : ""} ${className}`}
      href={href}
      data-cta={cta}
      data-service={service}
    >
      <span>{children}</span>
      {arrow && ICONS.arrow}
    </a>
  );
}

// Fields written as (price) => text get the DB price once it is known, and their no-price wording while it loads or if it fails.
function withPrice(page, price) {
  const fill = (v) => (typeof v === "function" ? v(price) : v);
  return {
    ...page,
    title: fill(page.title),
    meta: fill(page.meta),
    cta: fill(page.cta),
    introP: fill(page.introP),
    faq: page.faq.map((f) => ({ ...f, a: fill(f.a) })),
  };
}

export default function UtiPage() {
  // The price comes only from the database: the same hook and identifier as this service's SEO page.
  const priceInfo = useCategoryPriceInfo("men");
  const priceState = priceTextState(priceInfo);
  const price = priceState.kind === "price" ? priceState.text : null;
  const s = useMemo(() => withPrice(PAGE, price), [price]);
  // Price spots: skeleton while loading, the DB price when known, nothing when there is no price.
  const priceSlot = priceState.kind === "unavailable" ? null : <PriceText info={priceInfo} />;
  const heroBtnRef = useRef(null);
  const [showSticky, setShowSticky] = useState(false);
  const faq = [...s.faq, ...COMMON_FAQ];

  // Page title + meta description
  useEffect(() => {
    document.title = s.title;
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "description");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", s.meta);
  }, [s]);

  // No price on this page (the request failed or the database has none): log it, the page and booking still work.
  useEffect(() => {
    if (priceState.kind === "unavailable") {
      console.warn(`[googleads:${PAGE.key}] price unavailable (request failed or no price in DB)`);
    }
  }, [priceState.kind]);

  // Mobile sticky CTA appears once the hero button scrolls out of view
  useEffect(() => {
    const el = heroBtnRef.current;
    if (!el || !("IntersectionObserver" in window)) return undefined;
    const io = new IntersectionObserver(([entry]) => setShowSticky(!entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="hc-lp">
      <main>
        {/* Hero */}
        <section className="hc-hero">
          <div className="hc-wrap">
            <div className="hc-hero-grid">
              <div className="hc-hero-left">
                <h1>
                  {s.h1Before}
                  <em>{s.h1Highlight}</em>
                  {s.h1After}
                </h1>
                <p className="hc-sub">{s.sub}</p>

                {/* Mobile only: price + booking (desktop uses the card on the right) */}
                <div className="hc-mobile-buy">
                  <div className="hc-price-line">
                    <span className="hc-price-big">{priceSlot}</span>
                    <span className="hc-price-note">
                      one-time fee · no insurance needed · no subscription
                    </span>
                  </div>
                  <span ref={heroBtnRef} className="hc-btn-anchor">
                    <BookButton href={s.book} cta="hero" service={s.key} pulse arrow className="hc-btn-lg">
                      {s.cta}
                    </BookButton>
                  </span>
                </div>

                <ul className="hc-badges">
                  <li>
                    <span className="hc-bi">{ICONS.doc}</span>Board-certified physicians
                  </li>
                  <li>
                    <span className="hc-bi">{ICONS.lock}</span>HIPAA-secure video
                  </li>
                  <li>
                    <span className="hc-bi">{ICONS.home}</span>No waiting room
                  </li>
                  <li>
                    <span className="hc-bi">{ICONS.shield}</span>LegitScript certified
                  </li>
                </ul>
              </div>

              <div className="hc-card-wrap">
                <span className="hc-float-badge hc-fb1">{ICONS.checkSm}No insurance needed</span>
                <span className="hc-float-badge hc-fb2">{ICONS.checkSm}No subscription</span>
                <aside className="hc-card" aria-label="Visit summary">
                  <h3>{s.cardTitle}</h3>
                  <p className="hc-card-sub">Everything below is included in one fee.</p>
                  <ul className="hc-inc">
                    {s.included.map((t) => (
                      <li key={t}>
                        {ICONS.check}
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="hc-card-buy">
                    <div className="hc-card-price">
                      <div>
                        <small>One-time consultation fee</small>
                        <b>{priceSlot}</b>
                      </div>
                      <div className="hc-card-price-right">
                        <small>No extra fee for</small>
                        <small className="hc-strong">notes · prescriptions · referrals</small>
                      </div>
                    </div>
                    <BookButton
                      href={s.book}
                      cta="card"
                      service={s.key}
                      pulse
                      arrow
                      className="hc-btn-lg hc-btn-full"
                    >
                      {s.cta}
                    </BookButton>
                    <p className="hc-card-foot">Secure, HIPAA-compliant booking</p>
                  </div>
                </aside>
              </div>
            </div>
          </div>
        </section>

        {/* Intro (keyword-rich) */}
        <section className="hc-intro-sec">
          <div className="hc-wrap">
            <div className="hc-intro-card">
              <div className="hc-intro">
                <h2>{s.introH}</h2>
                <p>{s.introP}</p>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="hc-sec hc-bg-soft" id="how">
          <div className="hc-wrap">
            <div className="hc-sec-head hc-center">
              <p className="hc-kicker">How it works</p>
              <h2>Care in four simple steps</h2>
              <p>No waiting room. Join from your phone, tablet or computer.</p>
            </div>
            <div className="hc-steps">
              {s.steps.map(([title, text], i) => (
                <div className="hc-step" key={title}>
                  <div className="hc-n">{i + 1}</div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Symptoms + safety */}
        <section className="hc-sec hc-dark">
          <div className="hc-wrap">
            <div className="hc-split">
              <div className="hc-panel">
                <h3>{s.listTitle}</h3>
                <ul className="hc-symlist">
                  {s.items.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <p className="hc-info">{s.note}</p>
              </div>
              <div>
                <div className="hc-alert">
                  <h3>{ICONS.warn}When to get in-person or emergency care</h3>
                  <p>{s.emergency}</p>
                  <p className="hc-alert-strong">
                    If you think you are having a medical emergency, call 911.
                  </p>
                </div>
                <p className="hc-info hc-info-dark">
                  Prescriptions and notes are issued only when the provider decides they are medically
                  appropriate.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Why + price */}
        <section className="hc-sec hc-bg-soft" id="why">
          <div className="hc-wrap">
            <div className="hc-sec-head hc-center">
              <p className="hc-kicker">Why Humancare Connect</p>
              <h2>{s.whyH}</h2>
              <p>{s.whyP}</p>
            </div>
            <div className="hc-why">
              {s.why.map((w) => (
                <div className="hc-why-item" key={w.title}>
                  <div className="hc-ic">{ICONS[w.icon]}</div>
                  <h3>{w.title}</h3>
                  <p>{w.text}</p>
                </div>
              ))}
            </div>
            <div className="hc-single">
              <div>
                <div className="hc-lbl">Your visit</div>
                <h3>{s.priceName}</h3>
                <div className="hc-amt">{priceSlot}</div>
                <div className="hc-meta">{s.priceMeta} · No insurance · No subscription</div>
              </div>
              <BookButton href={s.book} cta="price" service={s.key} pulse className="hc-btn-lg">
                {s.cta}
              </BookButton>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="hc-sec">
          <div className="hc-wrap">
            <div className="hc-sec-head">
              <p className="hc-kicker">Questions</p>
              <h2>Frequently asked questions</h2>
            </div>
            <div className="hc-faq">
              {faq.map((f, i) => (
                <details key={f.q} open={i === 0}>
                  <summary>{f.q}</summary>
                  <div className="hc-ans">{f.a}</div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <div className="hc-wrap">
          <div className="hc-final">
            <h2>{s.finalH}</h2>
            <p>Book in a few minutes and talk to a board-certified physician from home.</p>
            <BookButton href={s.book} cta="final" service={s.key} pulse className="hc-btn-lg">
              {s.cta}
            </BookButton>
            <p className="hc-mini">
              One-time fee · No insurance needed · HIPAA-secure · LegitScript certified
            </p>
          </div>
        </div>
      </main>

      {/* Sticky mobile CTA */}
      <div className={`hc-sticky ${showSticky ? "hc-show" : ""}`}>
        <div className="hc-sp">
          <b>{priceSlot}</b>
          <small>{s.sticky}</small>
        </div>
        <BookButton href={s.book} cta="sticky" service={s.key}>
          Book Now
        </BookButton>
      </div>
    </div>
  );
}
