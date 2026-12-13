// Gate for every signed-in white label endpoint. Runs after verifyUserToken (which has already checked the access
// token, its Session and that the account is not disabled). It then requires that the user belongs to a partner whose
// white label is open right now, and puts { user, partner, config } on req.whiteLabel.
//
// Every white label query must filter by req.whiteLabel.partner._id and req.user.id. A normal Humancare patient (no
// partner) is refused here, so these endpoints can never be used to read a normal patient's data.
const User = require("../models/User");
const Partner = require("../models/Partner");
const { WhiteLabelError } = require("../services/whiteLabel/errors");
const { getConfig, assertPartnerOpen } = require("../services/whiteLabel/partnerConfig");

async function whiteLabelOnly(req, res, next) {
  try {
    // Only an access token issued by a white label session (signed `wl` claim, sessionService.js) is accepted here.
    if (req.user?.wl !== true) return res.status(403).json({ code: "not_white_label", msg: "This account cannot use this service." });
    const user = await User.findById(req.user.id);
    if (!user || user.role !== "user" || !user.partner || !user.externalId || user.accountDisabled) {
      return res.status(403).json({ code: "not_white_label", msg: "This account cannot use this service." });
    }
    const partner = await Partner.findById(user.partner);
    const config = getConfig(partner);
    assertPartnerOpen(partner, config);
    req.whiteLabel = { user, partner, config };
    return next();
  } catch (err) {
    if (err instanceof WhiteLabelError) return res.status(err.status).json({ code: err.code, msg: err.message });
    console.error("[whiteLabel] auth gate failed:", err.name);
    return res.status(500).json({ msg: "Something went wrong. Please try again." });
  }
}

module.exports = { whiteLabelOnly };
