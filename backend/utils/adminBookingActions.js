// Admin actions on a booking from the unified Appointments list. They work on
// both collections: Appointment (doctor = a Doctor _id, lowercase statuses) and
// CategoryConsultation (doctor = an Enrollment _id, capitalized statuses).
//
// The API identifies a doctor by his or her Enrollment _id for both kinds (the
// `id` that GET /api/doctor/approved returns); it is mapped to the right
// reference per kind here.
//
// Rules shared by every action:
//   • Every status change is a conditional update that matches the status (and
//     doctor) that was read, so two admins acting at once cannot both win. The
//     loser gets 409.
//   • A testing booking (isTesting) sends no email and no push notification.
//     In-app socket events still go out so open screens stay in sync.
const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const CategoryConsultation = require("../models/CategoryConsultation");
const Doctor = require("../models/Doctor");
const Enrollment = require("../models/Enrollment");
const { LifecycleError, ACTIVE_DOCTOR_STATUSES, loadAppointmentAny, completeLoaded, reopenLoaded } = require("./appointmentLifecycle");
const { unifiedStatus } = require("./adminBookingList");
const { CANCEL_REASONS } = require("./bookingAdminFields");
// Called through the module objects (not destructured) so tests can replace them.
const notify = require("./bookingNotifications");
const push = require("./pushNotifications");
const Partner = require("../models/Partner");
const ClinicListing = require("../models/ClinicListing");
const { getConfig } = require("../services/whiteLabel/partnerConfig");
const { syncBooking } = require("../services/whiteLabel/bookingSync");

const ACTIVE_CATEGORY_STATUSES = ["Assigned", "Confirmed"];
const SLOT_TAKEN = "The selected doctor is already booked for this slot.";
const CHANGED = "This booking was just changed by someone else. Refresh and try again.";
const MAX_TESTING_IDS = 100;
const MAX_BULK_IDS = 100;
const TIME_PATTERN = /^\d{1,2}:\d{2}\s?(AM|PM)$/i;

// ── Loading ──────────────────────────────────────────────────────────────────

async function loadBooking(id) {
  if (!mongoose.isValidObjectId(id)) throw new LifecycleError(400, "Invalid booking id.");
  const appointment = await Appointment.findById(id).lean();
  if (appointment) return { kind: "appointment", doc: appointment };
  const consultation = await CategoryConsultation.findById(id).lean();
  if (consultation) return { kind: "category", doc: consultation };
  throw new LifecycleError(404, "Appointment not found.");
}

const modelOf = (kind) => (kind === "category" ? CategoryConsultation : Appointment);
const doctorFieldOf = (kind) => (kind === "category" ? "assignedDoctorId" : "doctorId");
const currentDoctorKey = ({ kind, doc }) => {
  const value = doc[doctorFieldOf(kind)];
  return value ? String(value) : "";
};
const statusOf = ({ kind, doc }) => unifiedStatus(kind, doc.status, Boolean(currentDoctorKey({ kind, doc })));
const isClosed = (loaded) => ["complete", "cancelled"].includes(statusOf(loaded));

const fullName = (enrollment) => `${enrollment?.firstName || ""} ${enrollment?.surname || ""}`.trim();

// True only if the booking points at a doctor that still exists. A reference to a deleted doctor or enrollment
// counts as "no doctor" (the list shows it as Not assigned), so the booking can be assigned a new one.
async function hasLiveDoctor(loaded) {
  const key = currentDoctorKey(loaded);
  if (!key) return false;
  const found = loaded.kind === "category" ? await Enrollment.exists({ _id: key }) : await Doctor.exists({ _id: key });
  return Boolean(found);
}

// ── Doctors ──────────────────────────────────────────────────────────────────

// An approved, enabled doctor, from his or her Enrollment _id.
async function resolveDoctor(enrollmentId) {
  if (!enrollmentId) throw new LifecycleError(400, "A doctorId is required.");
  if (!mongoose.isValidObjectId(enrollmentId)) throw new LifecycleError(400, "Invalid doctorId.");
  const enrollment = await Enrollment.findById(enrollmentId).lean();
  if (!enrollment) throw new LifecycleError(404, "Doctor not found.");
  if (enrollment.approvalStatus !== "approved") throw new LifecycleError(400, "This doctor is not approved.");
  const doctor = enrollment.doctorId ? await Doctor.findById(enrollment.doctorId).lean() : null;
  if (!doctor) throw new LifecycleError(404, "Doctor not found.");
  if (doctor.accountDisabled) throw new LifecycleError(400, "This doctor's account is disabled.");
  return { enrollment, doctor };
}

// The doctor a booking has right now: name, Doctor _id, and Enrollment _id.
async function currentDoctor(loaded) {
  const { kind, doc } = loaded;
  if (kind === "category") {
    const enrollment = await Enrollment.findById(doc.assignedDoctorId).lean();
    return {
      name: fullName(enrollment) || doc.assignedDoctorName || "",
      userId: enrollment?.doctorId ? String(enrollment.doctorId) : "",
      enrollmentId: String(doc.assignedDoctorId),
      key: String(doc.assignedDoctorId),
    };
  }
  const [doctor, enrollment] = await Promise.all([
    Doctor.findById(doc.doctorId).select("name").lean(),
    Enrollment.findOne({ doctorId: doc.doctorId }).select("_id").lean(),
  ]);
  return {
    name: doctor?.name || "",
    userId: String(doc.doctorId),
    enrollmentId: enrollment ? String(enrollment._id) : "",
    key: String(doc.doctorId),
  };
}

const displayName = (kind, { enrollment, doctor }) =>
  kind === "category" ? fullName(enrollment) || doctor.name : doctor.name || fullName(enrollment);

// Same rule as booking: the doctor must not hold another active booking at this
// date/time, in either collection (UTC instant and date+time strings).
async function assertSlotFree(loaded, { enrollment, doctor }, timeOverride) {
  const { kind, doc } = loaded;
  let time = doc.time;
  if (kind === "category") {
    const flexible = (doc.appointmentType || (doc.urgency === "flexible" ? "FLEXIBLE_TIME" : "NEXT_AVAILABLE")) === "FLEXIBLE_TIME";
    time = timeOverride || (flexible ? doc.slot : doc.assignedSlot);
    if (!doc.date || !time || time === "Next Available") return;
  }

  const clauses = [{ date: doc.date, time }];
  if (kind === "appointment" && doc.appointmentDateTimeUtc) clauses.unshift({ appointmentDateTimeUtc: doc.appointmentDateTimeUtc });

  const [appointmentConflict, categoryConflict] = await Promise.all([
    Appointment.exists({
      _id: { $ne: doc._id },
      doctorId: doctor._id,
      status: { $in: ACTIVE_DOCTOR_STATUSES },
      $or: clauses,
    }),
    CategoryConsultation.exists({
      _id: { $ne: doc._id },
      assignedDoctorId: enrollment._id,
      date: doc.date,
      status: { $in: ACTIVE_CATEGORY_STATUSES },
      $or: [{ slot: time }, { assignedSlot: time }],
    }),
  ]);
  if (appointmentConflict || categoryConflict) throw new LifecycleError(409, SLOT_TAKEN, "slot_taken");
}

// ── Writing ──────────────────────────────────────────────────────────────────

// Applies `$set` only if the booking still has the status and doctor that were
// read; otherwise someone else got there first.
async function conditionalUpdate(loaded, set) {
  const { kind, doc } = loaded;
  const updated = await modelOf(kind).findOneAndUpdate(
    { _id: doc._id, status: doc.status, [doctorFieldOf(kind)]: doc[doctorFieldOf(kind)] ?? null },
    { $set: set },
    { returnDocument: "after" }
  );
  if (!updated) throw new LifecycleError(409, CHANGED, "changed");
  return updated;
}

const assignedByFor = (actor) => ({
  id: actor?.id || null,
  name: actor?.name || "Admin",
  email: actor?.email || "",
  assignedAt: new Date(),
});

// Fields for putting `target` on the booking, as Assigned (or leaving a
// Pending booking Pending) with the call locked until the doctor confirms.
function doctorChangeFields(loaded, target, actor) {
  const { kind, doc } = loaded;
  const assignedBy = assignedByFor(actor);
  const name = displayName(kind, target);
  if (kind === "category") {
    return { assignedDoctorId: target.enrollment._id, assignedDoctorName: name, assignedAt: assignedBy.assignedAt, assignedBy };
  }
  return {
    doctorId: target.doctor._id,
    doctorTimezone: target.enrollment.timezone || doc.doctorTimezone || "",
    sessionStarted: false,
    assignedBy,
  };
}

const assignedStatus = (kind) => (kind === "category" ? "Assigned" : "assigned");

// ── Notifications (all skipped for testing bookings) ─────────────────────────

const quiet = (promise) => Promise.resolve(promise).catch(() => {});

function emitBookingUpdate(app, updated, kind, extra = {}) {
  const io = app.get("io");
  if (!io) return;
  const payload = {
    appointmentId: updated._id,
    status: unifiedStatus(kind, updated.status, true),
    ...extra,
  };
  io.to(`patient_${updated.patientId}`).emit("appointment-updated", payload);
  io.to(`appointment_${updated._id}`).emit("appointment-updated", payload);
  io.to("admin_room").emit("appointment-updated", payload);
}

// After a doctor was assigned or swapped. `previous` is the removed doctor
// (from currentDoctor) or null on a first assignment.
function afterDoctorChange(app, { kind, updated, target, previous }) {
  const testing = updated.isTesting === true;
  emitBookingUpdate(app, updated, kind);

  const targetUserId = String(target.doctor._id);
  const io = app.get("io");
  if (io) io.to(`doctor_${targetUserId}`).emit("appointment-updated", { appointmentId: updated._id, status: unifiedStatus(kind, updated.status, true) });
  if (previous?.userId) {
    app.get("evictDoctorFromAppointmentRoom")?.(updated._id, previous.userId);
    if (io) io.to(`doctor_${previous.userId}`).emit("appointment-updated", { appointmentId: updated._id, status: unifiedStatus(kind, updated.status, true) });
  }
  if (testing) return;

  if (io) {
    io.to(`doctor_${targetUserId}`).emit("new-appointment", {
      appointmentId: updated._id,
      patientId: updated.patientId,
      status: unifiedStatus(kind, updated.status, true),
      date: updated.date,
      time: kind === "category" ? updated.assignedSlot || updated.slot : updated.time,
    });
  }

  if (kind === "category") {
    quiet(notify.notifyConsultationDoctorChanged({
      consultation: updated,
      newEnrollment: target.enrollment,
      previousEnrollmentId: previous ? previous.enrollmentId : null,
    }));
  } else {
    quiet(notify.notifyAppointmentDoctorChanged({
      appointment: updated,
      newDoctor: target.doctor,
      previousDoctorId: previous ? previous.userId : null,
    }));
  }
  quiet(notify.notifyPatientDoctorChanged({
    booking: updated,
    isCategory: kind === "category",
    doctorName: displayName(kind, target),
    reassigned: Boolean(previous),
  }));
}

// A partner-covered (white label) appointment has no specialty until the admin picks one when assigning. Returns the
// fields to save ({} for every other booking), or throws 400 when the specialty is missing or not one the partner offers.
async function coveredSpecialtyFields(loaded, specialty) {
  const { kind, doc } = loaded;
  if (kind !== "appointment" || doc.billing?.type !== "partner") return {};
  const chosen = String(specialty || "").trim();
  if (!chosen) {
    if (doc.specialty) return {};
    throw new LifecycleError(400, "Choose the specialty for this covered booking before assigning a doctor.", "specialty_required");
  }
  const partner = await Partner.findById(doc.billing.partner).lean();
  const offered = partner ? getConfig(partner).specialties : [];
  if (!offered.includes(chosen)) throw new LifecycleError(400, "That specialty is not offered for this partner.", "specialty_invalid");
  return { specialty: chosen };
}

// A partner-covered clinic visit has no clinic until the admin picks one when assigning the doctor: a listed clinic
// ({ clinicId }) or one typed by hand ({ clinicName, clinicAddress }). Returns the visit fields to save ({} for every
// other booking, or when nothing was sent and the booking already has a clinic), or throws 400.
const CLINIC_NAME_MAX = 150;
const CLINIC_ADDRESS_MAX = 300;
// The patient's own address and ZIP on a booking's `visit`, carried over whenever the clinic fields are written: the
// clinic update replaces the whole `visit` object, so anything not carried here would be lost.
const patientVisitFields = (doc) => ({
  ...(doc.visit?.address ? { address: doc.visit.address } : {}),
  ...(doc.visit?.patientAddress ? { patientAddress: doc.visit.patientAddress } : {}),
  ...(doc.visit?.zip ? { zip: doc.visit.zip } : {}),
});
const oneLine = (v, max) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max + 1);
async function coveredClinicFields(loaded, clinic, { required }) {
  const { kind, doc } = loaded;
  if (kind !== "appointment" || doc.billing?.type !== "partner" || doc.consultationType !== "in-clinic") return {};
  const given = clinic && typeof clinic === "object" ? clinic : {};
  const city = doc.visit?.city || doc.patientCity || "";
  if (given.clinicId) {
    if (!mongoose.isValidObjectId(String(given.clinicId))) throw new LifecycleError(400, "Choose a clinic from the list.", "clinic_invalid");
    const listed = await ClinicListing.findOne({ _id: given.clinicId, status: { $ne: "closed" } }).select("clinicName city address").lean();
    if (!listed) throw new LifecycleError(400, "That clinic is no longer listed. Choose another one.", "clinic_invalid");
    return { visit: { ...patientVisitFields(doc), clinicId: listed._id, clinicName: listed.clinicName || "", clinicAddress: listed.address || "", city: listed.city || city } };
  }
  const name = oneLine(given.clinicName, CLINIC_NAME_MAX);
  const address = oneLine(given.clinicAddress, CLINIC_ADDRESS_MAX);
  if (!name && !address) {
    if (!required || doc.visit?.clinicName) return {};
    throw new LifecycleError(400, "Choose the clinic for this clinic visit before assigning a doctor.", "clinic_required");
  }
  if (!name || !address) throw new LifecycleError(400, "Enter both the clinic name and its address.", "clinic_invalid");
  if (name.length > CLINIC_NAME_MAX) throw new LifecycleError(400, `Keep the clinic name to ${CLINIC_NAME_MAX} characters.`, "clinic_invalid");
  if (address.length > CLINIC_ADDRESS_MAX) throw new LifecycleError(400, `Keep the clinic address to ${CLINIC_ADDRESS_MAX} characters.`, "clinic_invalid");
  return { visit: { ...patientVisitFields(doc), clinicId: null, clinicName: name, clinicAddress: address, city } };
}

// The listed clinics an admin can pick for a covered clinic visit: the patient's city unless another is given.
async function clinicsForBooking(id, city) {
  const loaded = await loadBooking(id);
  const { kind, doc } = loaded;
  if (kind !== "appointment" || doc.billing?.type !== "partner" || doc.consultationType !== "in-clinic") {
    throw new LifecycleError(400, "Only a covered clinic visit has a clinic.", "not_clinic_visit");
  }
  const where = String(city || "").trim() || doc.visit?.city || doc.patientCity || "";
  // Loaded here, not at the top: the booking service is the white label module and this file is shared admin code.
  const { clinicsIn } = require("../services/whiteLabel/bookingService");
  return { city: where.slice(0, 100), items: await clinicsIn(where) };
}

// ── Actions ──────────────────────────────────────────────────────────────────

// Doctor-less Upcoming (or Pending with no doctor) -> Assigned.
async function assignDoctor(app, id, { doctorId, appointmentTime, specialty, clinic } = {}, actor) {
  const loaded = await loadBooking(id);
  const { kind, doc } = loaded;

  // Any open booking with no doctor can be given one, whatever its status (old data has Assigned, Confirmed
  // and Pending bookings with no doctor). Complete and Cancelled ones are closed.
  if (await hasLiveDoctor(loaded)) {
    throw new LifecycleError(409, "This booking already has a doctor. Use Alternate doctor to change it.");
  }
  if (isClosed(loaded)) {
    throw new LifecycleError(409, `A ${statusOf(loaded)} booking can't be assigned a doctor.`);
  }

  const covered = await coveredSpecialtyFields(loaded, specialty);
  const clinicFields = await coveredClinicFields(loaded, clinic, { required: true });
  const target = await resolveDoctor(doctorId);

  // Next Available category bookings have no time until the admin gives one.
  const needsTime = kind === "category" && (doc.appointmentType || "NEXT_AVAILABLE") === "NEXT_AVAILABLE";
  const time = needsTime ? String(appointmentTime || "").trim() : "";
  if (needsTime && !time) throw new LifecycleError(400, "An appointment time is required for a Next Available booking.");
  if (needsTime && !TIME_PATTERN.test(time)) throw new LifecycleError(400, 'The appointment time must look like "05:30 PM".');

  await assertSlotFree(loaded, target, time);

  const updated = await conditionalUpdate(loaded, {
    ...doctorChangeFields(loaded, target, actor),
    status: assignedStatus(kind),
    ...(needsTime ? { assignedSlot: time } : {}),
    ...covered,
    ...clinicFields,
  });
  afterDoctorChange(app, { kind, updated, target, previous: null });
  if (kind === "appointment") void syncBooking(updated, "assigned", { ...actor, role: "admin" });
  return { kind, id: String(updated._id), paid: updated.paymentStatus === "paid" };
}

// Replace the doctor ("Alternate doctor") or restore the original ("Go back").
async function swapDoctor(app, id, { doctorId, revert = false, clinic } = {}, actor) {
  const loaded = await loadBooking(id);
  const { kind, doc } = loaded;
  const current = currentDoctorKey(loaded);

  if (!current) throw new LifecycleError(409, "This booking has no doctor yet. Assign a doctor first.");
  const status = statusOf(loaded);
  if (isClosed(loaded)) {
    throw new LifecycleError(409, `A ${status} booking can't change doctor.`);
  }

  let target;
  if (revert) {
    if (!doc.originalDoctorId) throw new LifecycleError(409, "This booking has no original doctor to go back to.");
    const enrollment = kind === "category"
      ? await Enrollment.findById(doc.originalDoctorId).select("_id").lean()
      : await Enrollment.findOne({ doctorId: doc.originalDoctorId }).select("_id").lean();
    try {
      target = await resolveDoctor(enrollment?._id ? String(enrollment._id) : "");
    } catch (error) {
      if (error instanceof LifecycleError) throw new LifecycleError(409, "The original doctor is no longer available.");
      throw error;
    }
  } else {
    target = await resolveDoctor(doctorId);
  }

  const targetKey = kind === "category" ? String(target.enrollment._id) : String(target.doctor._id);
  if (targetKey === current) throw new LifecycleError(400, "That doctor is already assigned to this booking.");

  await assertSlotFree(loaded, target);
  const previous = await currentDoctor(loaded);

  const set = {
    ...doctorChangeFields(loaded, target, actor),
    ...(revert ? {} : await coveredClinicFields(loaded, clinic, { required: false })),
    // However it stood (Pending, Assigned or Confirmed), the new doctor hasn't confirmed
    // yet: it ends in Assigned, and the doctor or an admin confirms from there.
    status: assignedStatus(kind),
  };
  if (revert) {
    set.originalDoctorId = null;
    set.originalDoctorName = "";
  } else if (!doc.originalDoctorId) {
    // Only the first change records the original; later alternates keep it.
    set.originalDoctorId = kind === "category" ? previous.enrollmentId : previous.userId;
    set.originalDoctorName = previous.name;
  }

  const updated = await conditionalUpdate(loaded, set);
  afterDoctorChange(app, { kind, updated, target, previous });
  if (kind === "appointment") void syncBooking(updated, "assigned", { ...actor, role: "admin" });
  return { kind, id: String(updated._id), paid: updated.paymentStatus === "paid" };
}

const alternateDoctor = (app, id, body, actor) => swapDoctor(app, id, { doctorId: body?.doctorId, clinic: body?.clinic }, actor);
const revertDoctor = (app, id, actor) => swapDoctor(app, id, { revert: true }, actor);

// Complete -> Confirmed again (admins and super admins). Uses the shared reopen: it checks the doctor is free at that
// time, lets the doctor and patient back into the call room, records who and when, pushes the patient and tells the
// doctor, and sends nothing for a testing booking. 409 if the booking is no longer Complete.
async function reactivateBooking(app, id, actor) {
  const full = await loadAppointmentAny(id);
  if (!full) throw new LifecycleError(404, "Appointment not found.");
  const complete = ["complete", "completed"].includes(String(full.doc.status || "").toLowerCase());
  if (!complete) {
    throw new LifecycleError(409, `Only completed bookings can be reactivated. This one is ${unifiedStatus(full.isCategory ? "category" : "appointment", full.doc.status, true)}.`, "changed");
  }
  const { appointment } = await reopenLoaded(app, full, actor);
  return { kind: full.isCategory ? "category" : "appointment", id: String(appointment._id), paid: appointment.paymentStatus === "paid" };
}

// Cancels any open booking. The reason is recorded and nothing is refunded:
// `paid` tells the admin the money still has to be refunded by hand. The doctor's
// slot is free again straight away, because the slot check only counts
// Assigned / Pending / Confirmed bookings.
async function cancelBooking(app, id, { reason } = {}, actor) {
  if (!CANCEL_REASONS.includes(reason)) {
    throw new LifecycleError(400, `A cancel reason is required. Choose one of: ${CANCEL_REASONS.join(", ")}.`);
  }
  const loaded = await loadBooking(id);
  const { kind } = loaded;
  if (isClosed(loaded)) {
    throw new LifecycleError(409, `A ${statusOf(loaded)} booking can't be cancelled.`);
  }
  const doctor = currentDoctorKey(loaded) ? await currentDoctor(loaded) : null;

  const updated = await conditionalUpdate(loaded, {
    status: kind === "category" ? "Cancelled" : "cancelled",
    cancelReason: reason,
    cancelledBy: { id: actor?.id || null, name: actor?.name || "Admin", email: actor?.email || "" },
    cancelledAt: new Date(),
  });

  emitBookingUpdate(app, updated, kind);
  if (kind === "appointment") void syncBooking(updated, "cancelled", { ...actor, role: "admin" });
  const io = app.get("io");
  if (io && doctor?.userId) {
    io.to(`doctor_${doctor.userId}`).emit("appointment-updated", { appointmentId: updated._id, status: "cancelled" });
  }
  app.get("evictAllFromAppointmentRoom")?.(updated._id, { reason: "cancelled" });

  if (updated.isTesting !== true) {
    push.sendPushToUser(updated.patientId, {
      title: "Appointment cancelled",
      body: "Your appointment has been cancelled.",
      data: { type: "appointment", appointmentId: String(updated._id) },
    });
    if (doctor) quiet(notify.notifyDoctorBookingCancelled({ booking: updated, isCategory: kind === "category" }));
  }
  return { kind, id: String(updated._id), paid: updated.paymentStatus === "paid" };
}

// Marks an Assigned or Confirmed booking Complete without waiting for the
// consultation to close. Uses the shared completion (conditional update, call
// room closed, socket update, patient push unless testing).
async function autoCompleteBooking(app, id) {
  const loaded = await loadBooking(id);
  const status = statusOf(loaded);
  if (!["assigned", "confirmed"].includes(status)) {
    throw new LifecycleError(409, `Only assigned or confirmed bookings can be auto completed. This one is ${status}.`);
  }
  const full = await loadAppointmentAny(id);
  const { appointment, alreadyComplete } = await completeLoaded(app, full);
  if (alreadyComplete) throw new LifecycleError(409, CHANGED, "changed");
  return { kind: loaded.kind, id: String(appointment._id), paid: appointment.paymentStatus === "paid" };
}

// Mark or unmark up to 100 bookings as testing, whatever their status. Sends
// nothing. Answers per id: "ok" or "not_found".
async function setTesting(ids, value, actor) {
  if (!Array.isArray(ids) || ids.length === 0) throw new LifecycleError(400, "ids must be a non-empty list.");
  if (ids.length > MAX_TESTING_IDS) throw new LifecycleError(400, `Up to ${MAX_TESTING_IDS} bookings at a time.`);
  if (typeof value !== "boolean") throw new LifecycleError(400, "value must be true or false.");

  const unique = [...new Set(ids.map(String))];
  const valid = unique.filter((id) => mongoose.isValidObjectId(id));
  const [appointments, categories] = await Promise.all([
    Appointment.find({ _id: { $in: valid } }).select("_id").lean(),
    CategoryConsultation.find({ _id: { $in: valid } }).select("_id").lean(),
  ]);
  const kindById = new Map([
    ...appointments.map((d) => [String(d._id), "appointment"]),
    ...categories.map((d) => [String(d._id), "category"]),
  ]);

  const set = value
    ? { isTesting: true, testingMarkedBy: { id: actor?.id || null, name: actor?.name || "Admin", email: actor?.email || "" }, testingMarkedAt: new Date() }
    : { isTesting: false, testingMarkedBy: { id: null, name: "", email: "" }, testingMarkedAt: null };
  await Promise.all([
    appointments.length ? Appointment.updateMany({ _id: { $in: appointments.map((d) => d._id) } }, { $set: set }) : null,
    categories.length ? CategoryConsultation.updateMany({ _id: { $in: categories.map((d) => d._id) } }, { $set: set }) : null,
  ]);

  const results = unique.map((id) => ({ id, status: kindById.has(id) ? "ok" : "not_found", ...(kindById.has(id) ? { kind: kindById.get(id) } : {}) }));
  return { results, updated: kindById.size };
}

// Deletes a category consultation for good (super admin only, from the booking's View page). Regular
// appointments have never been deletable: they are cancelled instead. Nothing is refunded and nobody is
// notified; anyone still in the call room is removed.
async function deleteBooking(app, id) {
  const loaded = await loadBooking(id);
  if (loaded.kind !== "category") {
    throw new LifecycleError(400, "Only category consultations can be deleted. Cancel a regular appointment instead.");
  }
  const result = await CategoryConsultation.deleteOne({ _id: loaded.doc._id });
  if (!result.deletedCount) throw new LifecycleError(404, "Appointment not found.");
  app.get("evictAllFromAppointmentRoom")?.(loaded.doc._id, { reason: "cancelled" });
  return { kind: "category", id: String(loaded.doc._id), paid: loaded.doc.paymentStatus === "paid" };
}

const BULK_ACTIONS = ["auto-complete", "cancel", "mark-testing", "unmark-testing"];

// Runs one action over up to 100 bookings and answers per id. Each booking goes
// through the same code as the single endpoint, so the rules, 409s, call-room
// closing, socket updates and the testing "send nothing" rule are identical.
// A booking that can't be changed is reported, never fatal to the others:
//   ok         done
//   not_found  no such booking
//   conflict   the booking's state doesn't allow it (Complete/Cancelled, wrong
//              status, or another admin changed it first)
//   error      unexpected failure (logged)
// There is deliberately no bulk confirm: confirming stays a doctor action.
async function bulkAction(app, { action, ids, reason } = {}, actor) {
  if (!BULK_ACTIONS.includes(action)) {
    throw new LifecycleError(400, `Invalid action. Allowed values: ${BULK_ACTIONS.join(", ")}.`);
  }
  if (!Array.isArray(ids) || ids.length === 0) throw new LifecycleError(400, "ids must be a non-empty list.");
  if (ids.length > MAX_BULK_IDS) throw new LifecycleError(400, `Up to ${MAX_BULK_IDS} bookings at a time.`);
  if (action === "cancel" && !CANCEL_REASONS.includes(reason)) {
    throw new LifecycleError(400, `A cancel reason is required. Choose one of: ${CANCEL_REASONS.join(", ")}.`);
  }

  const unique = [...new Set(ids.map(String))];

  if (action === "mark-testing" || action === "unmark-testing") {
    const { results } = await setTesting(unique, action === "mark-testing", actor);
    return summarize(action, results);
  }

  const run = action === "cancel"
    ? (id) => cancelBooking(app, id, { reason }, actor)
    : (id) => autoCompleteBooking(app, id);

  const results = [];
  for (const id of unique) {
    try {
      const done = await run(id);
      results.push({ id, status: "ok", kind: done.kind, ...(action === "cancel" ? { paid: done.paid } : {}) });
    } catch (error) {
      if (!(error instanceof LifecycleError)) {
        console.error(`bulk ${action} failed for ${id}:`, error);
        results.push({ id, status: "error", message: "Something went wrong with this booking." });
      } else if (error.statusCode === 404 || (error.statusCode === 400 && !mongoose.isValidObjectId(id))) {
        results.push({ id, status: "not_found" });
      } else {
        results.push({ id, status: "conflict", message: error.message });
      }
    }
  }
  return summarize(action, results);
}

function summarize(action, results) {
  const summary = { ok: 0, not_found: 0, conflict: 0, error: 0 };
  for (const r of results) summary[r.status] += 1;
  return { action, summary, results, paidCount: results.filter((r) => r.paid === true).length };
}

module.exports = {
  assignDoctor,
  alternateDoctor,
  revertDoctor,
  reactivateBooking,
  cancelBooking,
  deleteBooking,
  autoCompleteBooking,
  setTesting,
  bulkAction,
  clinicsForBooking,
};
