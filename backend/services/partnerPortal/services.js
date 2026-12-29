// The six services of the partner dashboard. `kind` decides how the visit is set up.
// The three with `portalOnly` exist only in the new dashboard: the old form and white label never offer them.
const SERVICES = {
  teleconsultation: { kind: "video", name: "Video visit" },
  "house-call": { kind: "house", name: "House call" },
  "in-clinic": { kind: "clinic", name: "Clinic visit" },
  "second-opinion": { kind: "video", name: "Second opinion", portalOnly: true },
  "fit-to-fly": { kind: "video", name: "Fit to fly check", portalOnly: true },
  prescription: { kind: "video", name: "Prescription", portalOnly: true },
};
const PORTAL_ONLY_SERVICES = Object.keys(SERVICES).filter((id) => SERVICES[id].portalOnly);

const isService = (id) => typeof id === "string" && Object.hasOwn(SERVICES, id);
const kindOf = (id) => SERVICES[id]?.kind || "video";
const serviceName = (id) => SERVICES[id]?.name || String(id || "");

module.exports = { SERVICES, PORTAL_ONLY_SERVICES, isService, kindOf, serviceName };
