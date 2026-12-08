const mongoose = require("mongoose");
const { CLINIC_FIELDS } = require("../utils/clinicListing");

const fields = {};
for (const [name, rule] of Object.entries(CLINIC_FIELDS)) {
    fields[name] = { type: String, trim: true, maxlength: rule.max, required: rule.required, default: rule.required ? undefined : "" };
}

const clinicListingSchema = new mongoose.Schema(
    {
        ...fields,
        submittedByDoctorId: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", required: true, index: true },
        status: { type: String, enum: ["new", "contacted", "closed"], default: "new" },
    },
    { timestamps: true },
);

module.exports = mongoose.model("ClinicListing", clinicListingSchema);
