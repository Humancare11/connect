const mongoose = require("mongoose");
const { bookingAdminFields } = require("../utils/bookingAdminFields");
const { bookingEntryFields } = require("../utils/bookingEntry");
const { bookingSourceFields, protectBookingSource } = require("../utils/bookingSource");
const { transcriptNoticeFields } = require("../utils/speech/transcriptNotice");

const appointmentSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      default: null,
    },
    category:   { type: String, default: "" },
    specialty:  { type: String, default: "" },
    condition:  { type: String, default: "" },
    consultationPrice: { type: Number, default: 0 },
    // Age (whole years, India calendar) and sex of the patient on the day of booking, copied from the profile once so the record
    // stays correct when the profile changes later. Empty for bookings made before this existed or without those details.
    patientAgeAtBooking: { type: Number, default: null },
    patientSexAtBooking: { type: String, default: "" },
    patientDetails: {
      firstName: { type: String, default: "" },
      lastName:  { type: String, default: "" },
      email:     { type: String, default: "" },
      phone:     { type: String, default: "" },
      dob:       { type: String, default: "" },
      gender:    { type: String, default: "" },
    },

    // Patient's local date/time selection (display purposes, preserved as-is)
    date: {
      type: String,
      required: true,
      validate: {
        validator: (v) => /^\d{4}-\d{2}-\d{2}$/.test(v),
        message: "date must be in YYYY-MM-DD format",
      },
    },
    time: {
      type: String,
      required: true,
    },

    // Canonical UTC instant of the appointment — used for sorting, conflict detection
    appointmentDateTimeUtc: { type: Date, default: null, index: true },

    // When the patient completed the booking (payment confirmed)
    bookedAt: { type: Date, required: true, default: Date.now },

    patientTimezone: { type: String, default: "" },
    doctorTimezone:  { type: String, default: "" },

    problem: { type: String, default: "" },

    // White label bookings: where the patient said they are during the visit (the doctor must be licensed there), and
    // whether they asked for "as soon as possible" (date/time then hold the earliest free slot).
    patientCountry: { type: String, default: "" },
    patientState: { type: String, default: "" },
    patientCity: { type: String, default: "" },
    asap: { type: Boolean, default: false },

    status: {
      type: String,
      enum: ["upcoming", "assigned", "pending", "confirmed", "complete", "requested", "completed", "cancelled"],
      default: "upcoming",
      index: true,
    },
    assignedBy: {
      id:         { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
      name:       { type: String, default: "" },
      email:      { type: String, default: "" },
      assignedAt: { type: Date, default: null },
    },
    originalDoctorId: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", default: null },
    ...bookingAdminFields(),
    // Appointment entries: the doctor fee / payout record typed in by an admin (see utils/bookingEntry.js).
    ...bookingEntryFields(),
    // Booking source: platform, app version and the page the booking started from (see utils/bookingSource.js).
    ...bookingSourceFields(),
    // "This call is being transcribed" notice: who saw it and when (see utils/speech/transcriptNotice.js). Hidden unless asked for.
    ...transcriptNoticeFields(),
    sessionStarted: { type: Boolean, default: false },
    // Admin reschedules (see utils/appointmentReschedule.js). The full trail is in AppointmentRescheduleHistory.
    rescheduleCount: { type: Number, default: 0 },
    lastRescheduledAt: { type: Date, default: null },
    // Set when an admin reopens a completed appointment; cleared again on completion.
    // Lets the doctor's list show a "Reopened by admin" note.
    reopenedByAdmin: {
      type: new mongoose.Schema(
        {
          id:   { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
          name: { type: String, default: "" },
          at:   { type: Date, default: null },
        },
        { _id: false }
      ),
      default: undefined,
    },
    medicalReports: [
      {
        key:  { type: String },
        url:  { type: String },
        name: { type: String },
        type: { type: String },
        size: { type: Number },
      },
    ],
    // Files the patient attached that the storage could not be asked about when the booking was created (it was down). Never shown to
    // anyone; jobs/pendingReportsJob.js verifies them later and moves the good ones into medicalReports (or drops them).
    reportsUnverified: {
      type: [{ _id: false, key: { type: String }, name: { type: String } }],
      default: [],
    },
    reportsUnverifiedAt: { type: Date, default: null },
    paymentIntentId:  { type: String, default: "" },
    paymentAmount:    { type: Number, default: 0 },
    // Currency of paymentAmount / consultationPrice. Bookings made before
    // multi-currency existed have none stored and read as "usd".
    paymentCurrency:  { type: String, enum: ["usd", "eur", "gbp", "inr"], default: "usd" },
    paymentStatus:    { type: String, enum: ["unpaid", "paid"], default: "unpaid", index: true },
    paymentGateway:   { type: String, enum: ["stripe", "paypal", "razorpay", ""], default: "" },
    // Set only for a Razorpay payment (paymentIntentId then holds the same razorpayPaymentId).
    razorpayOrderId:  { type: String, default: "" },
    razorpayPaymentId: { type: String, default: "" },
    doctorPayoutStatus: { type: String, enum: ["pending", "paid"], default: "pending" },
    doctorPayoutDate:   { type: Date },
    doctorPayoutRef:    { type: String, default: "" },
    doctorPayoutOverrideAmount: { type: Number, default: null },

    // White label: who pays. Absent (old and normal bookings) reads as the patient paying. A partner-covered booking has
    // type "partner", consultationPrice 0, no payment, and a linked PartnerCase (services/whiteLabel/bookingService.js).
    billing: {
      type: new mongoose.Schema(
        {
          type:        { type: String, enum: ["patient", "partner"], default: "patient" },
          partner:     { type: mongoose.Schema.Types.ObjectId, ref: "Partner", default: null },
          partnerCase: { type: mongoose.Schema.Types.ObjectId, ref: "PartnerCase", default: null },
        },
        { _id: false }
      ),
      default: undefined,
    },
    // White label: the two booking consents the patient ticked, and which wording they agreed to.
    consent: {
      type: new mongoose.Schema(
        {
          telehealth: { type: Boolean, default: false },
          adult:      { type: Boolean, default: false },
          version:    { type: String, default: "" },
          acceptedAt: { type: Date, default: null },
        },
        { _id: false }
      ),
      default: undefined,
    },
    // White label (Q7): how the consultation happens. Absent on normal bookings, which are video. "house-call" and
    // "in-clinic" are requests the admin confirms; `visit` holds where (address, or the chosen clinic's name/address).
    consultationType: { type: String, enum: ["video", "house-call", "in-clinic"], default: undefined },
    visit: {
      type: new mongoose.Schema(
        {
          address:       { type: String, default: "" },
          // Where the patient is (white label house call and clinic visit): full address and ZIP / PIN code. Absent on
          // older bookings; readers must treat a missing value as "not provided".
          patientAddress: { type: String, default: "", maxlength: 300 },
          zip:           { type: String, default: "", maxlength: 10 },
          clinicId:      { type: mongoose.Schema.Types.ObjectId, ref: "ClinicListing", default: null },
          clinicName:    { type: String, default: "" },
          clinicAddress: { type: String, default: "" },
          city:          { type: String, default: "" },
        },
        { _id: false }
      ),
      default: undefined,
    },
  },
  { timestamps: true }
);

// ── Indexes ────────────────────────────────────────────────────────────────────

// Patient's appointment list (most recent first)
appointmentSchema.index({ patientId: 1, createdAt: -1 });

// Doctor's appointment list (most recent first)
appointmentSchema.index({ doctorId: 1, createdAt: -1 });

// Unified admin Appointments list: newest booking first
appointmentSchema.index({ bookedAt: -1 });

// Admin: all appointments sorted by booking time
appointmentSchema.index({ createdAt: -1 });

// Conflict detection: ensure one slot per doctor per day
appointmentSchema.index({ doctorId: 1, date: 1, time: 1, status: 1 });

// Time-range queries (e.g. "upcoming appointments in next 7 days")
appointmentSchema.index({ appointmentDateTimeUtc: 1, status: 1 });

// Doctor availability conflict check by canonical UTC instant (timezone-safe)
appointmentSchema.index({ doctorId: 1, appointmentDateTimeUtc: 1, status: 1 });

// White label: one partner's covered bookings, and its slot counts (partial: normal bookings are not indexed).
appointmentSchema.index(
  { "billing.partner": 1, date: 1, time: 1, status: 1 },
  { partialFilterExpression: { "billing.type": "partner" } }
);

// The booking source is written once, at creation (see utils/bookingSource.js).
protectBookingSource(appointmentSchema);

module.exports = mongoose.model("Appointment", appointmentSchema);
