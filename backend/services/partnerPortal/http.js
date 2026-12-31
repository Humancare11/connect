// The routes that both sides have: list, open, add, act and files. The two routers (routes/partnerPortal.js and
// routes/adminPartnerPortal.js) only add who is asking, so a rule cannot be right on one side and missing on the other.
const { randomBytes } = require("node:crypto");
const { uploadLimiter } = require("../../middleware/rateLimiters");
const { createS3PresignedGetUrl } = require("../../utils/s3PresignedUrl");
const uploadStorage = require("../../utils/uploadStorage");
const { notifyAdminPartnerCaseCreated, notifyAdminPartnerCaseActivity } = require("../../utils/adminNotifications");
const { emailAdminsPartnerCase } = require("../../utils/partnerCaseEmail");
const { portalEnabled } = require("./switches");
const { FlowError } = require("./flow");
const cases = require("./cases");
const bills = require("./bills");
const { tell } = require("./alerts");

// Every portal route except /config answers only while the dashboard is switched on.
const onlyWhenOn = (req, res, next) => (portalEnabled() ? next() : res.status(404).json({ code: "portal_off", msg: "Not found." }));

// The error text can hold patient details, so only its type and place are logged.
const handle = (name, run) => async (req, res) => {
  try {
    await run(req, res);
  } catch (err) {
    if (err instanceof FlowError) return res.status(err.status).json({ code: err.code, msg: err.message });
    if (err?.name === "ValidationError") return res.status(400).json({ code: "invalid", msg: "Please check what you typed." });
    console.error(`[partner-portal] ${name} failed:`, err?.name, err?.code || "", String(err?.stack || "").split("\n").find((l) => l.includes("    at ")) || "");
    res.status(500).json({ msg: "Server error." });
  }
};

function addCaseRoutes(router, whoOf) {
  router.use(onlyWhenOn);
  router.use((req, res, next) => { res.set("Cache-Control", "no-store"); next(); });

  // POST, so that a patient's name never appears in an address or an access log.
  router.post("/cases/search", handle("search", async (req, res) => {
    const { tab, q, skip, limit } = req.body || {};
    const whole = (v, min, max, usual) => (Number.isInteger(v) ? Math.min(max, Math.max(min, v)) : usual);
    res.json(await cases.listCases(whoOf(req), { tab: String(tab || ""), q: typeof q === "string" ? q : "", skip: whole(skip, 0, 1e6, 0), limit: whole(limit, 1, 1000, 30) }, req.app));
  }));

  router.post("/cases", handle("create", async (req, res) => {
    const who = whoOf(req), { doc, view, created } = await cases.createCase(who, req.body);
    res.status(created ? 201 : 200).json(view);
    if (created && who.side === "partner") {
      void notifyAdminPartnerCaseCreated({ partnerCase: doc, partnerId: who.partnerId });
      void emailAdminsPartnerCase({ partnerCase: doc });
      tell(req.app, doc, ["new"]);
    }
  }));

  router.get("/cases/:id", handle("open", async (req, res) => res.json(await cases.getCase(whoOf(req), req.params.id, req.app))));

  router.post("/cases/:id/act", handle("act", async (req, res) => {
    const who = whoOf(req), action = String(req.body?.action || "");
    const { doc, view, news } = action === "bill" ? await bills.sendBill(who, req.params.id, req.body?.data)
      : action === "paid" ? await bills.markCasePaid(who, req.params.id)
        : ["room", "roomClosed", "roomLonger"].includes(action) ? await cases.roomAct(who, req.params.id, action, req.body?.data)
          : await cases.act(who, req.params.id, action, req.body?.data);
    res.json(view);
    tell(req.app, doc, news);
    // The same in-app alerts as the old pages. Never throw, and one alert per case or message.
    if (who.side === "partner" && action === "cancel") void notifyAdminPartnerCaseActivity({ partnerCase: doc, partnerId: who.partnerId, action: "cancelled" });
    if (who.side === "partner" && action === "message") void notifyAdminPartnerCaseActivity({ partnerCase: doc, partnerId: who.partnerId, action: "message", messageId: doc.messages.at(-1)?._id });
  }));

  // The link with the PIN. POST, because it writes down who opened it.
  router.post("/cases/:id/pins", handle("pins", async (req, res) => res.json(await cases.pinsFor(whoOf(req), req.params.id))));

  router.get("/cases/:id/files/:file", handle("file", async (req, res) => {
    const { key, name } = await cases.fileOf(whoOf(req), req.params.id, req.params.file);
    const signed = await createS3PresignedGetUrl(key, { expiresIn: 300 });
    res.json({ url: signed.url, name, expiresAt: signed.expiresAt });
  }));

  router.get("/bills", handle("bills", async (req, res) => res.json(await bills.listBills(whoOf(req)))));

  // One file, checked by its content, saved in the caller's own private folder. It is on a case only after an action.
  router.post("/files", uploadLimiter, takeFile, handle("upload", async (req, res) => {
    const { validateUploadedFile, generateStoredFilename } = require("../../routes/upload").fileChecks;
    const who = whoOf(req), file = req.file;
    try {
      file.mimetype = await validateUploadedFile(file);
    } catch (err) {
      throw new FlowError(400, "file", err.message);
    }
    // The name goes into the storage key only cleaned, and the random part makes it impossible to guess.
    file.filename = `${randomBytes(12).toString("hex")}-${generateStoredFilename(file.originalname)}`;
    // Multer reads the name as latin1, and S3 takes only plain letters in its own copy of it.
    const name = Buffer.from(file.originalname, "latin1").toString("utf8");
    file.originalname = file.originalname.replace(/[^\x20-\x7E]/g, "_");
    const { key } = await uploadStorage.storeUploadInS3(file, { userId: who.id, role: req.user.role, folderKey: `partner-cases/${who.side === "team" ? "team" : who.partnerId}` });
    res.status(201).json({ key, name, type: file.mimetype, size: String(file.size) });
  }));
}

// The upload rules of the existing /api/upload: 10 MB, and the same list of file types.
function takeFile(req, res, next) {
  require("../../routes/upload").fileChecks.upload.single("file")(req, res, (err) => {
    if (err) return res.status(400).json({ code: "file", msg: err.code === "LIMIT_FILE_SIZE" ? "This file is too big. The limit is 10 MB." : err.message });
    if (!req.file) return res.status(400).json({ code: "file", msg: "Choose a file first." });
    next();
  });
}

module.exports = { addCaseRoutes, handle, onlyWhenOn };
