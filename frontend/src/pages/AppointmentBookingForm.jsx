import { useState, useEffect, useRef, useMemo } from "react";
import {
  useLocation,
  useNavigate,
  useParams,
  Navigate,
  Link,
} from "react-router-dom";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";
import api from "../api";
import { withBookingSource } from "../utils/bookingSource";
import HealthcareIcon from "../components/HealthcareIcon";
import SEO from "../components/Seo";
import { useAuth } from "../context/AuthContext";
import { useSiteCurrency } from "../context/CurrencyContext";
import { usePrices, usePricingMeta } from "../context/PricingContext";
import PriceText from "../components/PriceText";
import { formatPrice, selectionPriceInfo, paypalProviderProps, paymentStepState, paymentStepKey, normalizeCurrency } from "../utils/currencyDisplay";
import { useServiceRecord } from "../hooks/useServicePrice";
import { paymentFields } from "../utils/booking";
import { loadRazorpayScript, buildRazorpayOptions } from "../utils/razorpayCheckout";
import { uploadFileDirectToS3 } from "../utils/directUpload";
import PatientDetailsStep from "../components/booking/PatientDetailsStep";
import { profileIsComplete, isProfileIncompleteError, WEB_CLIENT_CONFIG } from "../utils/patientProfile";
import { normalizeAppointmentTree, selectionFromUrl, selectionMatchesRoute } from "../utils/appointmentTree";
import ReportFileList from "../components/ReportFileList";
import "./Appointment.css";
import useModalA11y from "../hooks/useModalA11y";
import { track, bookingServiceType } from "../analytics/track";

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);
const PAYPAL_CLIENT_ID = import.meta.env.VITE_PAYPAL_CLIENT_ID || "";
// The server returns the public key id with every Razorpay order; this is only a fallback.
const RAZORPAY_KEY_ID = import.meta.env.VITE_RAZORPAY_KEY_ID || "";

// PayPal never takes rupees (those go through Razorpay), so for INR the PayPal SDK is not even loaded. Any other currency mounts a
// provider keyed by it, which loads the SDK for that currency.
function PayPalScope({ clientId, currency, children }) {
  if (String(currency || "").toUpperCase() === "INR") return children;
  const props = paypalProviderProps(clientId, currency);
  return (
    <PayPalScriptProvider key={props.key} options={props.options}>
      {children}
    </PayPalScriptProvider>
  );
}
const BOOKING_PENDING_KEY = "hcc_booking_pending";
const BOOKING_RESUME_KEY = "hcc_booking_resume_after_login";

function readPendingBooking() {
  const raw = sessionStorage.getItem(BOOKING_PENDING_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function savePendingBooking(payload) {
  sessionStorage.setItem(BOOKING_PENDING_KEY, JSON.stringify(payload));
}

function getClientTimezone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

function toAppointmentUtc(date, time) {
  if (!date || !time) return "";
  const match = String(time)
    .trim()
    .match(/^(\d{1,2}):(\d{2})(?:\s*([AP]M))?$/i);
  if (!match) return "";
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3]?.toUpperCase();
  if (meridiem === "PM" && hours !== 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;
  const localDate = new Date(`${date}T00:00:00`);
  if (Number.isNaN(localDate.getTime())) return "";
  localDate.setHours(hours, minutes, 0, 0);
  return localDate.toISOString();
}

const ELEMENTS_APPEARANCE = {
  theme: "stripe",
  variables: {
    colorPrimary: "#1a3a5c",
    colorBackground: "#ffffff",
    colorText: "#111827",
    colorDanger: "#dc2626",
    fontFamily: "'Inter'",
    borderRadius: "8px",
    fontSizeBase: "14px",
    spacingUnit: "4px",
  },
  rules: {
    ".Input": {
      border: "1px solid #d1d5db",
      boxShadow: "none",
      backgroundColor: "#f9fafb",
    },
    ".Input:focus": {
      border: "1px solid #1a3a5c",
      boxShadow: "0 0 0 3px rgba(26,58,92,.1)",
      backgroundColor: "#fff",
    },
    ".Label": { color: "#374151", fontWeight: "600", fontSize: "13px" },
    ".Tab": { border: "1px solid #d1d5db", borderRadius: "8px" },
    ".Tab:hover": { border: "1px solid #1a3a5c" },
    ".Tab--selected": {
      border: "1px solid #1a3a5c",
      backgroundColor: "#eef4fb",
    },
  },
};

// const ALL_TIME_SLOTS = [
//   "12:00 AM",
//   "12:30 AM",
//   "1:00 AM",
//   "1:30 AM",
//   "2:00 AM",
//   "2:30 AM",
//   "3:00 AM",
//   "3:30 AM",
//   "4:00 AM",
//   "4:30 AM",
//   "5:00 AM",
//   "5:30 AM",
//   "6:00 AM",
//   "6:30 AM",
//   "7:00 AM",
//   "7:30 AM",
//   "8:00 AM",
//   "8:30 AM",
//   "9:00 AM",
//   "9:30 AM",
//   "10:00 AM",
//   "10:30 AM",
//   "11:00 AM",
//   "11:30 AM",
//   "12:00 PM",
//   "12:30 PM",
//   "1:00 PM",
//   "1:30 PM",
//   "2:00 PM",
//   "2:30 PM",
//   "3:00 PM",
//   "3:30 PM",
//   "4:00 PM",
//   "4:30 PM",
//   "5:00 PM",
//   "5:30 PM",
//   "6:00 PM",
//   "6:30 PM",
//   "7:00 PM",
//   "7:30 PM",
//   "8:00 PM",
//   "8:30 PM",
//   "9:00 PM",
//   "9:30 PM",
//   "10:00 PM",
//   "10:30 PM",
//   "11:00 PM",
//   "11:30 PM",
// ];
const ALL_TIME_SLOTS = [];

for (let hour = 0; hour < 24; hour++) {
  for (let minute = 0; minute < 60; minute += 30) {
    const date = new Date();
    date.setHours(hour, minute, 0, 0);

    ALL_TIME_SLOTS.push(
      date.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
    );
  }
}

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
  const [year, month, day] = dateStr.split("-");
  if (!year || !month || !day) return dateStr;
  return `${month}/${day}/${year}`;
}

// ─── Stripe form (inside <Elements>) ─────────────────────────────────────────
function StripeForm({
  clientSecret,
  amount,
  currency,
  selection,
  formData,
  uploadedReports,
  onSuccess,
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");
  const [ready, setReady] = useState(false);

  const handlePay = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setPaying(true);
    setPayError("");

    savePendingBooking({ selection, formData, uploadedReports });
    track("payment_start", { payment_provider: "stripe", service_type: bookingServiceType(selection) });

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}${window.location.pathname}`,
      },
      redirect: "if_required",
    });

    if (error) {
      track("payment_failed", { payment_provider: "stripe", reason_code: error.code || error.type });
      sessionStorage.removeItem(BOOKING_PENDING_KEY);
      setPayError(error.message);
      setPaying(false);
    } else if (paymentIntent?.status === "succeeded") {
      sessionStorage.removeItem(BOOKING_PENDING_KEY);
      onSuccess(paymentIntent.id);
    }
  };

  return (
    <form onSubmit={handlePay} className="ap-pay-form">
      <div className="ap-pay-element-wrap">
        <PaymentElement
          onReady={() => setReady(true)}
          options={{ layout: "tabs", paymentMethodOrder: ["card"] }}
        />
      </div>

      {/* Test mode notice */}
      {/* <div
        style={{
          fontSize: "12px",
          padding: "10px 12px",
          background: "#eef4fb",
          border: "1px solid #c8d9ec",
          borderRadius: "8px",
          color: "#1a3a5c",
        }}
      >
        <strong>Test Mode:</strong> Use card{" "}
        <code
          style={{
            background: "#fff",
            padding: "2px 5px",
            borderRadius: "4px",
            fontSize: "11px",
          }}
        >
          4242 4242 4242 4242
        </code>{" "}
        with any future date and any CVC.
      </div> */}

      {!ready && (
        <div className="ap-pay-element-loading">
          <span className="ap-spinner" /> Loading payment options…
        </div>
      )}

      {payError && <p role="alert" className="ap-error">{payError}</p>}

      <div className="ap-pay-security">
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="11" width="18" height="11" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
        Payments are secured and encrypted by Stripe
      </div>

      <button
        className="ap-submit"
        type="submit"
        disabled={!stripe || !ready || paying}
      >
        {paying ? (
          <>
            <span className="ap-spinner ap-spinner--white" /> Processing…
          </>
        ) : (
          `Pay ${formatPrice(amount, currency)} ->`
        )}
      </button>
    </form>
  );
}

// The payment step for a price (priceInfo from selectionPriceInfo). It always follows the CURRENT server-decided currency and price:
//   - until the currency and the price are known there are no payment buttons (a skeleton, never the Stripe / PayPal buttons of a
//     currency that is about to change);
//   - the step is keyed by currency + amount, so when either changes (the currency finished loading, or was re-checked after login)
//     everything it remembered - the chosen method, a Stripe intent, a PayPal order, the amount the server confirmed - is dropped and
//     the right gateway for the new currency is shown.
export function PaymentStep({ priceInfo, onBack, ...rest }) {
  const state = paymentStepState(priceInfo);
  if (state !== "ready") {
    return (
      <div className="ap-pay-root">
        <button className="ap-pay-back" type="button" onClick={onBack}>
          Back
        </button>
        {state === "loading" ? (
          <p className="ap-pay-loading" role="status" aria-busy="true">Loading your price...</p>
        ) : (
          <p className="ap-error" role="alert">The price is not available right now. Please go back and try again in a moment.</p>
        )}
      </div>
    );
  }
  return <PaymentStage key={paymentStepKey(priceInfo)} amount={priceInfo.amount} currency={priceInfo.currency} onBack={onBack} {...rest} />;
}

// ─── Payment stage ────────────────────────────────────────────────────────────
export function PaymentStage({
  amount,
  currency = "USD",
  selection,
  formData,
  uploadedReports,
  onBack,
  onComplete,
  onProfileIncomplete,
}) {
  const [method, setMethod] = useState(null);
  const [clientSecret, setClientSecret] = useState("");
  const [stripeCreating, setStripeCreating] = useState(false);
  const [stripeError, setStripeError] = useState("");
  const [paypalLoading, setPaypalLoading] = useState(false);
  const [paypalError, setPaypalError] = useState("");
  const { user: checkoutUser } = useAuth();
  // Rupees (India) are paid through Razorpay only: Stripe and PayPal are not offered for them.
  const isInr = String(currency || "").toUpperCase() === "INR";
  const [razorpayBusy, setRazorpayBusy] = useState(false);
  const [razorpayError, setRazorpayError] = useState("");
  // What the server will really charge, once it has created the intent / order. The server decides the amount and the
  // currency; this only shows them. Until then the price shown is the same one worked out from the visitor currency.
  const [charge, setCharge] = useState(null);
  const { recheck } = useSiteCurrency();
  const chargeRef = useRef(null);
  const updateCharge = (value) => {
    chargeRef.current = value;
    setCharge(value);
  };
  const shownAmount = charge ? charge.amount : amount;
  const shownCurrency = charge ? charge.currency : currency;
  const chargeOf = (data) =>
    Number.isFinite(Number(data?.amountCents)) && data?.currency
      ? { amount: Number(data.amountCents) / 100, currency: String(data.currency).toUpperCase() }
      : null;

  // Right before anything is created at a gateway the visitor's location is asked again (no throttle): the IP may have changed since
  // the page loaded. If the currency changed, the page follows it at once (this step is keyed by currency, so it starts over with the
  // right gateway and price) and nothing is created for the old one. A failed re-check changes nothing.
  const currencyChangedBeforeCharge = async () => (await recheck({ force: true })).changed;
  // The server decides the charge. If what it created is in another currency than the one on screen, it is discarded and the page is
  // brought up to date instead of charging in a currency the visitor was not shown.
  // The attached files are checked BEFORE a payment is created: after the payment a file can no longer refuse the booking (the server
  // drops it instead), so a file that cannot be attached has to be caught while nothing has been charged. Throws with the server's
  // message (it names the files) when one cannot be attached.
  const checkReportsBeforeCharge = async () => {
    if (!uploadedReports?.length) return;
    await api.post("/api/upload/check-reports", { medicalReports: uploadedReports });
  };
  const chargeMatchesScreen = async (data) => {
    const made = chargeOf(data);
    if (!made || made.currency === normalizeCurrency(currency)) return true;
    await recheck({ force: true });
    return false;
  };
  const CHANGED_MSG = "Your location changed, so the price was updated. Please check it and choose a payment method again.";

  // The backend now resolves the charge amount itself from HealthcareCategory
  // / ServicePrice — it no longer trusts a client-supplied amount. We just
  // need to tell it *what* is being booked so it can look up the right price.
  //
  // For categories, selection.pricingSlug (e.g. "general"; the catId of the
  // category-confirm flow) is the stable reference — it's sent ahead of the display name so that a category
  // getting renamed between now (payment intent creation) and the booking
  // being confirmed can't break the price lookup on the backend.
  const isServiceBooking = Boolean(selection?.isServiceBooking);
  const priceType = isServiceBooking ? "service" : "category";
  const priceRef = isServiceBooking
    ? selection?.serviceName || selection?.catId || ""
    : selection?.pricingSlug || selection?.catId || selection?.categoryName || selection?.catLabel || "";

  const selectStripe = async () => {
    setStripeError("");
    if (clientSecret) {
      setMethod("stripe");
      return;
    }
    setStripeCreating(true);
    try {
      await checkReportsBeforeCharge();
      if (await currencyChangedBeforeCharge()) return;
      const res = await api.post("/api/payments/create-intent-by-amount", {
        priceType,
        priceRef,
      }, WEB_CLIENT_CONFIG);
      if (!(await chargeMatchesScreen(res.data))) {
        setStripeError(CHANGED_MSG);
        return;
      }
      setClientSecret(res.data.clientSecret);
      updateCharge(chargeOf(res.data));
      setMethod("stripe");
    } catch (err) {
      // The server refuses to start a payment until the profile has a date of birth and gender: show the details step.
      if (isProfileIncompleteError(err)) {
        onProfileIncomplete?.();
        return;
      }
      setStripeError(
        err.response?.data?.msg ||
          "Failed to initialize payment. Please try again.",
      );
    } finally {
      setStripeCreating(false);
    }
  };

  // PayPal's button only shows the message of what is thrown: the "complete your details" refusal switches to that step first.
  const profileGate = (err) => {
    if (isProfileIncompleteError(err)) {
      onProfileIncomplete?.();
      throw new Error("Please complete your details to continue.");
    }
    throw err;
  };

  const createPaypalOrder = async () => {
    try {
      await checkReportsBeforeCharge();
    } catch (err) {
      throw new Error(err.response?.data?.msg || "Your files could not be checked. Please try again.");
    }
    if (await currencyChangedBeforeCharge()) throw new Error(CHANGED_MSG);
    track("payment_start", { payment_provider: "paypal", service_type: bookingServiceType(selection) });
    const res = await api.post("/api/paypal/create-order-by-amount", {
      priceType,
      priceRef,
    }, WEB_CLIENT_CONFIG).catch(profileGate);
    if (!(await chargeMatchesScreen(res.data))) throw new Error(CHANGED_MSG);
    updateCharge(chargeOf(res.data));
    return res.data.orderId;
  };

  const onPaypalApprove = async (data) => {
    setPaypalLoading(true);
    setPaypalError("");
    try {
      const res = await api.post("/api/paypal/capture-order", {
        orderId: data.orderID,
      });
      if (res.data.status === "COMPLETED") {
        track("payment_success", { payment_provider: "paypal", value: chargeRef.current?.amount, currency: chargeRef.current?.currency });
        onComplete(res.data.orderId, "paypal", chargeRef.current);
      }
    } catch (err) {
      track("payment_failed", { payment_provider: "paypal", reason_code: "capture_failed" });
      setPaypalError(
        err.response?.data?.msg || "PayPal payment failed. Please try again.",
      );
    } finally {
      setPaypalLoading(false);
    }
  };

  // Razorpay Checkout: the server creates the order (amount and currency are its decision); the window collects the payment; the
  // three values it returns go to the booking request, where the server verifies them before anything is booked.
  const payWithRazorpay = async () => {
    setRazorpayError("");
    setRazorpayBusy(true);
    try {
      if (!(await loadRazorpayScript())) {
        throw new Error("Could not load the Razorpay payment window. Check your connection and try again.");
      }
      await checkReportsBeforeCharge();
      if (await currencyChangedBeforeCharge()) {
        setRazorpayBusy(false);
        return;
      }
      track("payment_start", { payment_provider: "razorpay", service_type: bookingServiceType(selection) });
      const res = await api.post("/api/razorpay/create-order", { priceType, priceRef }, WEB_CLIENT_CONFIG);
      if (!(await chargeMatchesScreen(res.data))) throw new Error(CHANGED_MSG);
      updateCharge(chargeOf(res.data));
      const checkout = new window.Razorpay(
        buildRazorpayOptions({
          keyId: res.data.keyId || RAZORPAY_KEY_ID,
          order: res.data,
          user: checkoutUser,
          description: `${selection?.catLabel || "Consultation"} booking fee`,
          onSuccess: (response) => {
            setRazorpayBusy(false);
            track("payment_success", { payment_provider: "razorpay", value: chargeRef.current?.amount, currency: chargeRef.current?.currency });
            onComplete(response, "razorpay", chargeRef.current);
          },
          onDismiss: () => {
            setRazorpayBusy(false);
            track("payment_failed", { payment_provider: "razorpay", reason_code: "cancelled" });
            setRazorpayError("Payment was cancelled. You have not been charged. You can try again.");
          },
        }),
      );
      checkout.on("payment.failed", (failure) => {
        track("payment_failed", { payment_provider: "razorpay", reason_code: failure?.error?.code || failure?.error?.reason });
        setRazorpayError(failure?.error?.description || "Payment failed. Please try again.");
      });
      checkout.open();
    } catch (err) {
      setRazorpayBusy(false);
      if (isProfileIncompleteError(err)) {
        onProfileIncomplete?.();
        return;
      }
      setRazorpayError(err.response?.data?.msg || err.message || "Failed to start the payment. Please try again.");
    }
  };

  // The PayPal script is loaded for one currency; a different currency mounts a new provider (key) that loads it again.
  return (
    <PayPalScope clientId={PAYPAL_CLIENT_ID} currency={currency}>
      <div className="ap-pay-root">
        <button className="ap-pay-back" type="button" onClick={onBack}>
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
          Back to details
        </button>

        {/* Appointment summary */}
        <div className="ap-pay-summary">
          <div className="ap-pay-summary-title">Appointment Summary</div>
          <div className="ap-pay-summary-row">
            <span>Category</span>
            <strong>{selection.catLabel}</strong>
          </div>
          {selection.specName && (
            <div className="ap-pay-summary-row">
              <span>Specialty</span>
              <strong>{selection.specName}</strong>
            </div>
          )}
          {selection.condName && (
            <div className="ap-pay-summary-row">
              <span>Condition</span>
              <strong>
                <HealthcareIcon name={selection.condIco} size={16} />{" "}
                {selection.condName}
              </strong>
            </div>
          )}
          <div className="ap-pay-summary-row">
            <span>Date</span>
            <strong>{formatDisplayDate(formData.date)}</strong>
          </div>
          <div className="ap-pay-summary-row">
            <span>Time</span>
            <strong>{formData.time}</strong>
          </div>
          <div className="ap-pay-summary-row ap-pay-summary-row--fee">
            <span>Consultation Fee</span>
            <strong className="ap-pay-fee-amount">{formatPrice(shownAmount, shownCurrency)}</strong>
          </div>
        </div>

        {/* Payment method selector */}
        <div>
          <div className="ap-pay-method-label">Choose Payment Method</div>
          <div className="ap-pay-methods">
            {isInr ? (
              <button
                type="button"
                className={`ap-pay-method-btn ap-pay-method-btn--active${razorpayBusy ? " ap-pay-method-btn--loading" : ""}`}
                onClick={payWithRazorpay}
                disabled={razorpayBusy}
              >
                {razorpayBusy ? <span className="ap-spinner" /> : <span className="ap-pay-method-icon">💳</span>}
                <span>Pay {formatPrice(shownAmount, shownCurrency)} with Razorpay</span>
                <span className="ap-pay-method-sub">UPI · Cards · Netbanking · Wallets</span>
              </button>
            ) : (
              <>
            <button
              type="button"
              className={`ap-pay-method-btn${method === "stripe" ? " ap-pay-method-btn--active" : ""}${stripeCreating ? " ap-pay-method-btn--loading" : ""}`}
              onClick={selectStripe}
              disabled={stripeCreating}
            >
              {stripeCreating ? (
                <span className="ap-spinner" />
              ) : (
                <span className="ap-pay-method-icon">💳</span>
              )}
              <span>Credit / Debit Card</span>
              <span className="ap-pay-method-sub">Stripe · Secure</span>
            </button>

            <button
              type="button"
              className={`ap-pay-method-btn${method === "paypal" ? " ap-pay-method-btn--active" : ""}`}
              onClick={() => {
                setMethod("paypal");
                setPaypalError("");
              }}
              disabled={!PAYPAL_CLIENT_ID}
            >
              <span className="ap-pay-method-icon">
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none">
                  <path
                    d="M19.5 7.5c.28 1.63-.1 3.14-1.1 4.3C17.4 13 15.88 13.75 14 13.75H12.3l-.9 5.25H8.5L10.5 7.5h9z"
                    fill="#009cde"
                  />
                  <path
                    d="M21.5 5.5c.28 1.63-.1 3.14-1.1 4.3C19.4 11 17.88 11.75 16 11.75H14.3l-.9 5.25H10.5L12.5 5.5h9z"
                    fill="#012169"
                    opacity=".6"
                  />
                </svg>
              </span>
              <span>PayPal</span>
              <span className="ap-pay-method-sub">Fast &amp; Secure</span>
            </button>
              </>
            )}
          </div>
          {isInr && razorpayError && (
            <p role="alert" className="ap-error" style={{ marginTop: 10 }}>
              {razorpayError}
            </p>
          )}
          {stripeError && (
            <p role="alert" className="ap-error" style={{ marginTop: 10 }}>
              {stripeError}
            </p>
          )}
          {!isInr && !PAYPAL_CLIENT_ID && (
            <p style={{ fontSize: 12, color: "#9ca3af", marginTop: 6 }}>
              PayPal not configured
            </p>
          )}
        </div>

        {/* Stripe form */}
        {method === "stripe" && clientSecret && (
          <Elements
            stripe={stripePromise}
            options={{
              clientSecret,
              appearance: ELEMENTS_APPEARANCE,
              fonts: [
                {
                  cssSrc:
                    "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap",
                },
              ],
            }}
          >
            <StripeForm
              clientSecret={clientSecret}
              amount={shownAmount}
              currency={shownCurrency}
              selection={selection}
              formData={formData}
              uploadedReports={uploadedReports}
              onSuccess={(piId) => {
                track("payment_success", { payment_provider: "stripe", value: chargeRef.current?.amount, currency: chargeRef.current?.currency });
                onComplete(piId, "stripe", chargeRef.current);
              }}
            />
          </Elements>
        )}

        {/* PayPal buttons */}
        {method === "paypal" && (
          <div className="ap-paypal-wrap">
            {paypalLoading ? (
              <div className="ap-paypal-loading">
                <span className="ap-spinner ap-spinner--lg" />
                <p>Confirming your payment…</p>
              </div>
            ) : (
              <PayPalButtons
                style={{
                  layout: "vertical",
                  color: "blue",
                  shape: "rect",
                  label: "pay",
                  height: 46,
                }}
                createOrder={createPaypalOrder}
                onApprove={onPaypalApprove}
                onError={(err) => {
                  track("payment_failed", { payment_provider: "paypal", reason_code: "paypal_error" });
                  setPaypalError(err.message || "PayPal encountered an error.");
                }}
              />
            )}
            {paypalError && (
              <p role="alert" className="ap-error" style={{ marginTop: 10 }}>
                {paypalError}
              </p>
            )}
          </div>
        )}
      </div>
    </PayPalScope>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function AppointmentBookingForm() {
  const location = useLocation();
  const { state, pathname } = location;
  const {
    category: categorySlug,
    specialty: specialtySlug,
    condition: conditionSlug,
  } = useParams();
  const { user, loading: authLoading } = useAuth();
  const { currency: siteCurrency, loading: currencyLoading } = useSiteCurrency();
  const prices = usePrices();
  const { loading: pricesLoading } = usePricingMeta();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  // What the patient was really charged (the server's amount and currency), for the confirmation screen.
  const [paidCharge, setPaidCharge] = useState(null);
  // Set by the server when some attached files could not be attached to the (created, paid) booking.
  const [reportsWarning, setReportsWarning] = useState("");

  // The selection the URL names. One left in the router state or in the sessionStorage by an earlier booking (another category, or a
  // price from before a deploy) is ignored when it is not this page's: the page is then rebuilt from the URL, with today's prices.
  const route = { categorySlug, specialtySlug, conditionSlug };
  const usableSelection = (candidate) => (candidate && selectionMatchesRoute(candidate, route) ? candidate : null);
  const [selection, setSelection] = useState(() => usableSelection(state?.selection) || usableSelection(readPendingBooking()?.selection));

  // Shared/refreshed link with no state and no sessionStorage: reconstruct
  // the selection straight from the category/specialty/condition URL
  // segments by resolving them against the live appointment tree, so the
  // form URL is fully shareable/refresh-safe without bouncing back to the
  // picker.
  const [resolvingSelection, setResolvingSelection] = useState(() => {
    if (usableSelection(state?.selection) || usableSelection(readPendingBooking()?.selection)) return false;
    return !!(categorySlug && specialtySlug && conditionSlug);
  });
  useEffect(() => {
    if (!resolvingSelection) return;
    let cancelled = false;

    (async () => {
      try {
        const res = await api.get("/api/appointment-tree");
        if (cancelled) return;
        const tree = normalizeAppointmentTree(res.data);
        // cat.price is already the effective price - the backend merges in the CategoryPricing admin override (see
        // resolveEffectiveCategoryPrice server-side) before returning it via /api/appointment-tree. The visitor's own currency price
        // is found through selection.pricingSlug in the public price table (see selectionPriceInfo).
        const resolved = selectionFromUrl(tree, { categorySlug, specialtySlug, conditionSlug });
        if (resolved) setSelection(resolved);
        // else: leave selection unset — the guard below redirects to
        // /appointment-booking once resolvingSelection flips to false.
      } catch {
        // Fetch failed — same fallthrough as an unresolved slug above.
      } finally {
        if (!cancelled) setResolvingSelection(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // Resolve once, from the URL the page was entered with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [stage, setStage] = useState("form");
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [stage]);
  const [form, setForm] = useState(() => {
    const formData = readPendingBooking()?.formData;
    return {
      notes: formData?.notes || "",
      date: formData?.date || "",
      time: formData?.time || "",
      files: [],
    };
  });
  const [errors, setErrors] = useState({});
  const [proceedErr, setProceedErr] = useState("");
  const [proceeding, setProceeding] = useState(false);
  const [uploadedReports, setUploadedReports] = useState([]);
  const [confirmErr, setConfirmErr] = useState("");
  const [dragOver, setDragOver] = useState(false);

  // ── Consent modal state ──────────────────────────────────────────────────────
  const [showConsentModal, setShowConsentModal] = useState(false);
  const consentModalRef = useRef(null);
  useModalA11y(consentModalRef, showConsentModal, () => setShowConsentModal(false));
  const [consents, setConsents] = useState({
    agree: false,
    age: false,
  });
  const allConsentsChecked = Object.values(consents).every(Boolean);
  const toggleConsent = (key) =>
    setConsents((prev) => ({ ...prev, [key]: !prev[key] }));

  const today = new Date().toISOString().split("T")[0];
  // selection.cost is the effective USD price (the backend merges the CategoryPricing admin override into
  // /api/appointment-tree's category price). A visitor priced in EUR / GBP sees the category's price in that currency, the
  // currency being the server's decision (CurrencyProvider). This is for display only: the server prices the payment itself.
  // A service booking is priced from the service's own record (its EUR / GBP / INR price), a category booking from the price table.
  const service = useServiceRecord(selection?.isServiceBooking ? selection.catId : "");
  const priceInfo = selectionPriceInfo({
    selection,
    prices,
    currency: siteCurrency,
    currencyLoading,
    pricesLoading,
    serviceRecord: service.record,
    serviceLoading: service.loading,
  });
  const hasAppointmentPrice =
    !priceInfo.loading && Number.isFinite(Number(priceInfo.amount)) && Number(priceInfo.amount) > 0;
  const pricingIssue = !selection?.catId
    ? "Please reselect your appointment category so the current database price can be loaded."
    : priceInfo.loading
      ? ""
      : !hasAppointmentPrice
        ? "No valid database price is configured for this category."
        : "";

  const availableSlots = useMemo(
    () => ALL_TIME_SLOTS.filter((t) => !isSlotPassed(form.date, t)),
    [form.date],
  );

  const continueToPayment = async ({
    formData = form,
    reports = uploadedReports,
  } = {}) => {
    setProceeding(true);
    setProceedErr("");
    try {
      const uploaded = reports?.length ? reports : [];
      if (!uploaded.length && formData.files?.length) {
        for (const file of formData.files) {
          uploaded.push(await uploadFileDirectToS3(file));
        }
      }
      setUploadedReports(uploaded);
      setForm((prev) => ({
        ...prev,
        notes: formData.notes || "",
        date: formData.date || "",
        time: formData.time || "",
        files: formData.files || [],
      }));
      // Payment starts only once the profile has a date of birth and gender; otherwise ask for them first (once, ever).
      track("booking_step", { step_name: profileIsComplete(user) ? "payment" : "details", service_type: bookingServiceType(selection) });
      setStage(profileIsComplete(user) ? "payment" : "details");
    } catch (err) {
      setProceedErr(
        err?.response?.data?.msg ||
          "Failed to upload reports. Please try again.",
      );
    } finally {
      setProceeding(false);
    }
  };

  // Handle Stripe 3DS redirect return
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const piId = params.get("payment_intent");
    const redirectStatus = params.get("redirect_status");
    if (!piId) return;

    window.history.replaceState({}, "", window.location.pathname);

    const pending = readPendingBooking();
    sessionStorage.removeItem(BOOKING_PENDING_KEY);

    if (redirectStatus === "succeeded" && pending) {
      track("payment_success", { payment_provider: "stripe" });
      setSelection(pending.selection);
      createAppointment(
        piId,
        "stripe",
        pending.formData,
        pending.uploadedReports || [],
      );
    } else {
      track("payment_failed", { payment_provider: "stripe", reason_code: redirectStatus || "redirect_not_completed" });
      if (pending?.selection) setSelection(pending.selection);
      setProceedErr("Payment was not completed. Please try again.");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (authLoading || !user) return;
    if (sessionStorage.getItem(BOOKING_RESUME_KEY) !== "1") return;

    const pending = readPendingBooking();
    sessionStorage.removeItem(BOOKING_RESUME_KEY);
    if (!pending?.selection || !pending?.formData || !usableSelection(pending.selection)) return;

    setSelection(pending.selection);
    setForm({
      notes: pending.formData.notes || "",
      date: pending.formData.date || "",
      time: pending.formData.time || "",
      files: [],
    });
    setUploadedReports(pending.uploadedReports || []);
    continueToPayment({
      formData: {
        notes: pending.formData.notes || "",
        date: pending.formData.date || "",
        time: pending.formData.time || "",
        files: [],
      },
      reports: pending.uploadedReports || [],
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user]);

  const validate = () => {
    const e = {};
    if (!form.date) e.date = "Please select a date.";
    if (!form.time) e.time = "Please choose a time slot.";
    if (!form.notes.trim()) {
      e.notes = "Please describe your problem.";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleDateChange = (val) => {
    setForm((f) => ({ ...f, date: val, time: "" }));
    setErrors((e) => {
      const n = { ...e };
      delete n.date;
      delete n.time;
      return n;
    });
  };

  const selectTime = (t) => {
    setForm((f) => ({ ...f, time: t }));
    setErrors((e) => {
      const n = { ...e };
      delete n.time;
      return n;
    });
  };

  const addFiles = (fileList) => {
    const incoming = Array.from(fileList).filter(
      (f) => f.size <= 10 * 1024 * 1024,
    );
    setForm((prev) => ({
      ...prev,
      files: [
        ...prev.files,
        ...incoming.filter((f) => !prev.files.find((x) => x.name === f.name)),
      ],
    }));
  };

  const removeFile = (i) =>
    setForm((prev) => ({
      ...prev,
      files: prev.files.filter((_, idx) => idx !== i),
    }));

  // ── Opens consent modal (validates date/time first) ──────────────────────────
  // const handleProceedClick = () => {
  //   if (!validate()) return;
  //   setShowConsentModal(true);
  // };
  const handleProceedClick = () => {
    if (!validate()) return;
    if (pricingIssue) {
      setProceedErr(pricingIssue);
      return;
    }
    track("booking_start", { service_type: bookingServiceType(selection) });
    setConsents({ agree: false, age: false }); // reset
    setShowConsentModal(true);
  };

  // ── Called after user confirms consent in modal ──────────────────────────────
  const handleConsentConfirm = () => {
    setShowConsentModal(false);
    handleProceedToPayment();
  };

  const handleProceedToPayment = async () => {
    if (!user) {
      savePendingBooking({
        selection,
        formData: {
          notes: form.notes,
          date: form.date,
          time: form.time,
        },
        uploadedReports: [],
      });
      sessionStorage.setItem(BOOKING_RESUME_KEY, "1");
      navigate("/login", {
        state: {
          from: pathname,
          resumeBooking: true,
        },
        replace: true,
      });
      return;
    }
    continueToPayment();
  };

  const createAppointment = async (paymentRef, gateway, formData, reports) => {
    track("booking_step", { step_name: "confirming", service_type: bookingServiceType(selection) });
    setStage("confirming");
    setConfirmErr("");
    try {
      const body = {
        category: selection.catLabel,
        specialty: selection.specName,
        condition: selection.condName,
        consultationPrice: Number(selection.cost),
        date: formData.date,
        time: formData.time,
        appointmentDateTimeUtc: toAppointmentUtc(formData.date, formData.time),
        patientTimezone: getClientTimezone(),
        problem: formData.notes,
        medicalReports: reports,
      };
      Object.assign(body, paymentFields(gateway, paymentRef));
      const created = await api.post("/api/appointments", withBookingSource(body));
      setReportsWarning(created.data?.warning || "");
      sessionStorage.removeItem(BOOKING_PENDING_KEY);
      sessionStorage.removeItem(BOOKING_RESUME_KEY);
      track("booking_complete", { payment_provider: gateway, service_type: bookingServiceType(selection) });
      setStage("success");
    } catch (err) {
      setConfirmErr(
        err?.response?.data?.msg ||
          "Appointment creation failed after payment. Please contact support.",
      );
      setStage("payment");
    }
  };

  const handlePaymentComplete = (paymentRef, gateway, charge = null) => {
    setPaidCharge(charge);
    createAppointment(paymentRef, gateway, form, uploadedReports);
  };

  // ─── Guards ────────────────────────────────────────────────────────────────
  if (authLoading) {
    return (
      <div className="ap-page">
        <div className="ap-card">
          <div className="ap-confirming">
            <span className="ap-spinner ap-spinner--lg" />
            <p>Loading…</p>
          </div>
        </div>
      </div>
    );
  }

  if (resolvingSelection) {
    return (
      <div className="ap-page">
        <div className="ap-card">
          <div className="ap-confirming">
            <span className="ap-spinner ap-spinner--lg" />
            <p>Loading your appointment details…</p>
          </div>
        </div>
      </div>
    );
  }

  if (!selection) return <Navigate to="/appointment-booking" replace />;

  if (!user && stage !== "form") {
    return <Navigate to="/login" state={{ from: pathname }} replace />;
  }

  const stageIndex = stage === "form" || stage === "details" ? 0 : stage === "payment" ? 1 : 2;

  const siteOrigin = "https://humancareconnect.co";
  const canonicalUrl = `${siteOrigin}/appointment-booking/${categorySlug}/${specialtySlug}/${conditionSlug}`;
  const seoTitle = `Book ${selection.condName} Appointment | ${selection.specName} | Humancare Connect`;
  const seoDescription = `Book an online ${selection.condName} appointment with a licensed ${selection.specName} provider under ${selection.catLabel} through Humancare Connect's secure virtual healthcare services.`;
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Appointment Booking",
        item: `${siteOrigin}/appointment-booking`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: selection.catLabel,
        item: `${siteOrigin}/appointment-booking/${categorySlug}`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: selection.specName,
        item: `${siteOrigin}/appointment-booking/${categorySlug}/${specialtySlug}`,
      },
      {
        "@type": "ListItem",
        position: 4,
        name: selection.condName,
        item: canonicalUrl,
      },
    ],
  };

  return (
    <div className="ap-page">
      <SEO
        title={seoTitle}
        description={seoDescription}
        schemaData={breadcrumbSchema}
      />
      {/* Page-level heading */}
      {stage === "form" && (
        <div className="ap-page-title">
          <h1>Book Appointment</h1>
          <p>Select your preferred date and time, then proceed to payment.</p>
        </div>
      )}

      <div className="ap-card">
        {/* ── Hero: selection badge ── */}
        <div className="ap-hero">
          <div className="ap-hero-avatar">
            <HealthcareIcon name={selection.specIco} size={30} />
          </div>
          <div className="ap-hero-body">
            <span className="ap-hero-eyebrow">{selection.catLabel}</span>
            <h2 className="ap-hero-name">{selection.specName}</h2>
            <span className="ap-hero-spec">
              <HealthcareIcon name={selection.condIco} size={16} />{" "}
              {selection.condName}
            </span>
          </div>
          {(hasAppointmentPrice || priceInfo.loading) && stage === "form" && (
            <div className="ap-hero-fee">
              <span className="ap-hero-fee-label">Fee</span>
              <span className="ap-hero-fee-amount">
                <PriceText info={priceInfo} />
              </span>
            </div>
          )}
        </div>

        {/* ── Progress bar ── */}
        {stage !== "success" && (
          <div className="ap-progress">
            {["Details", "Payment", "Confirmed"].map((label, i) => (
              <div
                key={label}
                className={`ap-progress-step ${i < stageIndex ? "ap-progress-step--done" : ""} ${i === stageIndex ? "ap-progress-step--active" : ""}`}
              >
                <div className="ap-progress-dot">
                  {i < stageIndex ? "✓" : i + 1}
                </div>
                <span>{label}</span>
                {i < 2 && (
                  <div
                    className={`ap-progress-line ${i < stageIndex ? "ap-progress-line--done" : ""}`}
                  />
                )}
              </div>
            ))}
          </div>
        )}

        {/* ══════════════════════════════════════
            Stage: form
        ══════════════════════════════════════ */}
        {stage === "form" && (
          <div className="ap-form">
            {/* ── Step 1: Date ── */}
            <div className="ap-step">
              <div className="ap-step-header">
                <span className="ap-step-num">1</span>
                <div>
                  <div className="ap-step-title">
                    Appointment Date <span style={{ color: "#e11d48" }}>*</span>
                  </div>
                  {form.date && (
                    <div className="ap-step-meta">
                      {formatDisplayDate(form.date)}
                    </div>
                  )}
                </div>
              </div>
              <input aria-invalid={errors.date ? "true" : undefined} aria-describedby={errors.date ? "ap-date-error" : undefined}
                className={`ap-date-input${errors.date ? " ap-date-input--err" : ""}`}
                type="date"
                lang="en-US"
                value={form.date}
                min={today}
                onChange={(e) => handleDateChange(e.target.value)}
                placeholder="MM/DD/YYYY"
              />
              {errors.date && <p className="ap-error" id="ap-date-error" role="alert">{errors.date}</p>}
            </div>

            {/* ── Step 2: Time slots ── */}
            {form.date ? (
              <div className="ap-step">
                <div className="ap-step-header">
                  <span className="ap-step-num">2</span>
                  <div>
                    <div className="ap-step-title">
                      Preferred Time Slot{" "}
                      <span style={{ color: "#e11d48" }}>*</span>
                    </div>
                    <div className="ap-step-meta">
                      {availableSlots.length} of {ALL_TIME_SLOTS.length} slots
                      available
                    </div>
                  </div>
                </div>

                <div className="ap-slots-grid">
                  {ALL_TIME_SLOTS.map((slot) => {
                    const passed = isSlotPassed(form.date, slot);
                    const selected = form.time === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        className={`ap-slot ap-slot--${passed ? "past" : "available"} ${selected ? "ap-slot--selected" : ""}`}
                        onClick={() => !passed && selectTime(slot)}
                        disabled={passed}
                      >
                        {slot}
                        {passed && <span className="ap-slot-tag">Passed</span>}
                      </button>
                    );
                  })}
                </div>

                <div className="ap-slots-legend">
                  <span className="ap-legend-item ap-legend--avail">
                    Available
                  </span>
                  <span className="ap-legend-item ap-legend--sel">
                    Selected
                  </span>
                  <span className="ap-legend-item ap-legend--na">
                    Unavailable
                  </span>
                </div>
                {errors.time && <p className="ap-error" id="ap-time-error" role="alert">{errors.time}</p>}
              </div>
            ) : (
              <div className="ap-step ap-step--locked">
                <div className="ap-step-header">
                  <span className="ap-step-num ap-step-num--inactive">2</span>
                  <div>
                    <div className="ap-step-title" style={{ color: "#9ca3af" }}>
                      Preferred Time Slot
                    </div>
                    <div className="ap-step-meta" style={{ color: "#f59e0b" }}>
                      ⚠ Select a date above to see available slots
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── Divider ── */}
            <div className="ap-divider" />

            {/* ── Step 3: Problem description ── */}
            {/* <div className="ap-step">
              <div className="ap-step-header">
                <span className="ap-step-num">3</span>
                <div className="ap-step-title">Describe Your Problem</div>
              </div>
              <textarea aria-invalid={errors.notes ? "true" : undefined} aria-describedby={errors.notes ? "ap-notes-error" : undefined}
                className="ap-textarea"
                rows={4}
                placeholder="Briefly describe your symptoms or reason for visit…"
                value={form.notes}
                onChange={(e) =>
                  setForm((f) => ({ ...f, notes: e.target.value }))
                }
              />
            </div> */}
            <div className="ap-step">
              <div className="ap-step-header">
                <span className="ap-step-num">3</span>

                <div className="ap-step-title">
                  Describe Your Problem{" "}
                  <span style={{ color: "#e11d48" }}>*</span>
                </div>
                {/* <div className="ap-step-title">Describe Your Problem</div> */}

                {/* <span style={{ color: "#e11d48" }}>*</span> */}
              </div>

              <textarea aria-invalid={errors.notes ? "true" : undefined} aria-describedby={errors.notes ? "ap-notes-error" : undefined}
                className="ap-textarea"
                rows={4}
                placeholder="Briefly describe your symptoms or reason for visit…"
                value={form.notes}
                required
                maxLength={1000}
                onChange={(e) => {
                  setForm((f) => ({ ...f, notes: e.target.value }));

                  if (errors.notes) {
                    setErrors((prev) => ({
                      ...prev,
                      notes: "",
                    }));
                  }
                }}
              />

              <div className="ap-char-count">
                {form.notes.length}/1000 characters
              </div>
              {errors.notes && <p className="ap-error" id="ap-notes-error" role="alert">{errors.notes}</p>}
            </div>

            {/* ── Step 4: Medical reports ── */}
            <div className="ap-step">
              <div className="ap-step-header">
                <span className="ap-step-num">4</span>
                <div>
                  <div className="ap-step-title">Medical Reports</div>
                  <div className="ap-step-meta">
                    Optional — PDF, Images, Word, Excel · max 10 MB each
                  </div>
                </div>
              </div>

              <div role="button" tabIndex={0} onKeyDown={(e) => { if (e.target !== e.currentTarget) return; if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (() => fileInputRef.current?.click())(e); } }}
                className={`ap-upload-zone ${dragOver ? "ap-upload-zone--over" : ""}`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  if (e.dataTransfer.files?.length)
                    addFiles(e.dataTransfer.files);
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.webp"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    if (e.target.files?.length) addFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
                <span className="ap-upload-icon">📂</span>
                <p className="ap-upload-text">
                  Drag &amp; drop or{" "}
                  <span className="ap-upload-link">browse files</span>
                </p>
                <p className="ap-upload-sub">Max 10 MB per file</p>
              </div>

              <ReportFileList files={form.files} onRemove={removeFile} />
            </div>

            {(pricingIssue || proceedErr) && (
              <p role="alert" className="ap-error">{proceedErr || pricingIssue}</p>
            )}

            {/* ── CTA — now opens consent modal ── */}
            <button
              className="ap-submit"
              type="button"
              disabled={proceeding || !!pricingIssue || priceInfo.loading}
              onClick={handleProceedClick}
            >
              {proceeding ? (
                <>
                  <span className="ap-spinner ap-spinner--white" /> Preparing…
                </>
              ) : (
                `Proceed to Payment${hasAppointmentPrice ? ` - ${formatPrice(priceInfo.amount, priceInfo.currency)}` : ""} ->`
              )}
            </button>

            {/* {!user && (
              <p className="ap-submit-helper">
                Already have an account? <Link to="/login">Sign in</Link>
              </p>
            )} */}
          </div>
        )}

        {/* ══════════════════════════════════════
            Stage: confirming
        ══════════════════════════════════════ */}
        {stage === "confirming" && (
          <div className="ap-confirming">
            <span className="ap-spinner ap-spinner--lg" />
            <p>Creating your appointment…</p>
          </div>
        )}

        {/* ══════════════════════════════════════
            Stage: details (only when the profile has no date of birth / gender)
        ══════════════════════════════════════ */}
        {stage === "details" && (
          <PatientDetailsStep
            onSaved={() => {
              track("booking_step", { step_name: "payment", service_type: bookingServiceType(selection) });
              setStage("payment");
            }}
            onBack={() => {
              setStage("form");
              setConfirmErr("");
            }}
          />
        )}

        {/* ══════════════════════════════════════
            Stage: payment
        ══════════════════════════════════════ */}
        {stage === "payment" && (
          <PaymentStep
            priceInfo={priceInfo}
            selection={selection}
            formData={form}
            uploadedReports={uploadedReports}
            onBack={() => {
              setStage("form");
              setConfirmErr("");
            }}
            onComplete={handlePaymentComplete}
            onProfileIncomplete={() => {
              track("booking_step", { step_name: "details", service_type: bookingServiceType(selection) });
              setStage("details");
            }}
          />
        )}

        {confirmErr && stage !== "form" && (
          <p role="alert" className="ap-error" style={{ margin: "0 28px 20px" }}>
            {confirmErr}
          </p>
        )}

        {/* ══════════════════════════════════════
            Stage: success
        ══════════════════════════════════════ */}
        {stage === "success" && (
          <div className="ap-success">
            <div className="ap-success-icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h3 className="ap-success-title">Appointment Requested!</h3>
            <p className="ap-success-sub">
              Payment confirmed. Our team will review and assign a doctor
              shortly. You'll receive an email once a doctor is assigned.
            </p>
            {reportsWarning && (
              <p role="alert" className="ap-error" data-testid="reports-warning">
                {reportsWarning}
              </p>
            )}
            <div className="ap-success-details">
              <div className="ap-success-row">
                <span className="ap-success-key">Specialty</span>
                <span className="ap-success-val">{selection.specName}</span>
              </div>
              <div className="ap-success-row">
                <span className="ap-success-key">Condition</span>
                <span className="ap-success-val">{selection.condName}</span>
              </div>
              <div className="ap-success-row">
                <span className="ap-success-key">Date</span>
                <span className="ap-success-val">
                  {formatDisplayDate(form.date)}
                </span>
              </div>
              <div className="ap-success-row">
                <span className="ap-success-key">Time</span>
                <span className="ap-success-val">{form.time}</span>
              </div>
              <div className="ap-success-row">
                <span className="ap-success-key">Amount Paid</span>
                <span className="ap-success-val ap-success-val--green">
                  {paidCharge
                    ? formatPrice(paidCharge.amount, paidCharge.currency)
                    : formatPrice(priceInfo.amount, priceInfo.currency)}
                </span>
              </div>
              <div className="ap-success-row">
                <span className="ap-success-key">Status</span>
                <span className="ap-badge ap-badge--pending">
                  Awaiting Doctor Assignment
                </span>
              </div>
            </div>
            <Link
              to="/user/appointments"
              className="ap-submit"
              style={{
                display: "block",
                textAlign: "center",
                textDecoration: "none",
              }}
            >
              View My Appointments
            </Link>
            <button
              type="button"
              className="ap-btn-outline"
              style={{ marginTop: 10 }}
              onClick={() =>
                navigate("/appointment-booking", { state: { tab: "spec" } })
              }
            >
              Book Another Appointment
            </button>
          </div>
        )}

        {/* ══════════════════════════════════════
            Consent Modal
        ══════════════════════════════════════ */}
        {showConsentModal && (
          <div
            className="ap-modal-overlay"
            onClick={() => setShowConsentModal(false)}
          >
            <div
              className="ap-modal"
              ref={consentModalRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="ap-consent-title"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal header */}
              <div className="ap-modal-header">
                <div className="ap-modal-title" id="ap-consent-title">Patient Informed Consent</div>
                <button
                  type="button"
                  className="ap-modal-close"
                  onClick={() => setShowConsentModal(false)}
                  aria-label="Close"
                >
                  ×
                </button>
              </div>

              {/* Modal body */}
              <div className="ap-modal-body">
                <div className="ap-consent-scroll">
                  <p className="ap-consent-text">
                    <strong>Patient Informed Consent:</strong> By booking this
                    appointment, you consent to receive telehealth services from
                    licensed physicians through Humancare Connect. You
                    understand that (1) telehealth is not a substitute for
                    in-person care in all situations; (2) physicians on this
                    platform are independent contractors; (3) in a medical
                    emergency, call 911 immediately. You have read and agree to
                    our Telehealth Informed Consent policy.
                  </p>
                </div>
                <div className="ap-consent-checks" style={{ marginTop: 12 }}>
                  {[
                    {
                      key: "agree",
                      label: "I agree to the ",
                      parts: [
                        {
                          text: "Telehealth Informed Consent",
                          href: "/telehealth-informed-consent",
                        },
                        { text: ", " },
                        { text: "Terms of Service", href: "/terms-of-service" },
                        { text: ", " },
                        { text: "Privacy Policy", href: "/privacy-policy" },
                        { text: ", and " },
                        {
                          text: "HIPAA Notice of Privacy Practices",
                          href: "/hipaa-notice-of-privacy-practices",
                        },
                      ],
                    },
                    {
                      key: "age",
                      label: "I confirm I am 18 years of age or older",
                    },
                  ].map(({ key, label, parts }) => (
                    <label
                      key={key}
                      htmlFor={`consent-${key}`}
                      className="ap-consent-row"
                    >
                      <input
                        type="checkbox"
                        id={`consent-${key}`}
                        name={`consent-${key}`}
                        className="ap-consent-checkbox"
                        checked={consents[key]}
                        onChange={() => toggleConsent(key)}
                      />

                      <span className="ap-consent-label">
                        {label}
                        {parts?.map((part, idx) =>
                          part.href ? (
                            <a
                              key={idx}
                              href={part.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ap-consent-link"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {part.text}
                            </a>
                          ) : (
                            <span key={idx}>{part.text}</span>
                          ),
                        )}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Modal footer */}
              <div className="ap-modal-footer">
                <button
                  type="button"
                  className="ap-btn-outline"
                  onClick={() => setShowConsentModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="ap-submit"
                  style={{ marginTop: 0, flex: 1 }}
                  disabled={!allConsentsChecked || proceeding}
                  onClick={handleConsentConfirm}
                >
                  {proceeding ? (
                    <>
                      <span className="ap-spinner ap-spinner--white" />{" "}
                      Preparing…
                    </>
                  ) : (
                    "Confirm & Continue →"
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
