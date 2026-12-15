const mongoose = require("mongoose");
const { CLINIC_FIELDS } = require("../utils/clinicListing");

const fields = {};
for (const [name, rule] of Object.entries(CLINIC_FIELDS)) {
    fields[name] = { type: String, trim: true, maxlength: rule.max, required: rule.required, default: rule.required ? undefined : "" };
}
// Set on every new listing (lower-case, single-spaced clinic name). Older listings have none.
fields.clinicNameKey = { type: String, trim: true, maxlength: CLINIC_FIELDS.clinicNameKey.max };

const clinicListingSchema = new mongoose.Schema(
    {
        ...fields,
        serviceList: { type: [String], default: undefined },
        // Exact location pin placed by the doctor: both or neither (utils/clinicListing.js checks the pair).
        latitude: { type: Number, min: -90, max: 90 },
        longitude: { type: Number, min: -180, max: 180 },
        submittedByDoctorId: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", required: true, index: true },
        status: { type: String, enum: ["new", "contacted", "approved", "closed"], default: "new" },
        // Admin only: never shown to the doctor.
        internalNote: { type: String, trim: true, maxlength: 1000, default: "" },
        statusUpdatedAt: Date,
        statusUpdatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        doctorUpdatedAt: Date,
    },
    { timestamps: true },
);

// One listing per clinic per doctor. Only listings that carry the key are covered, so older
// duplicates already in the database never stop the index from being built.
clinicListingSchema.index(
    { submittedByDoctorId: 1, clinicNameKey: 1 },
    { unique: true, partialFilterExpression: { clinicNameKey: { $gt: "" } }, name: "one_listing_per_clinic_per_doctor" },
);
clinicListingSchema.index({ createdAt: -1 });

module.exports = mongoose.model("ClinicListing", clinicListingSchema);
