// Fingerprints of the old direct (guest link) call, for tests/directCallFreeze.test.js.
//
// Direct call v2 adds a NEW page next to the old one. The old one must not change at all while v2 is built:
//   - frontend/src/pages/DirectVideoCall.jsx and its CSS,
//   - its route in frontend/src/App.jsx (the lazy import and the <Route path="/direct-video-call/:roomId">),
//   - the direct room HTTP controller and router,
//   - every existing direct socket handler in backend/server.js (socket.on("...direct...") and the disconnect
//     handlers that clean up direct rooms), the server's top-level direct-room functions and state, and the
//     /api/direct-video-room mount line.
// Each piece is hashed separately (exact source text), so a failure names exactly what changed.
// NEW handlers, functions or files are allowed: only what exists today is frozen.
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const espree = require("espree");

const REPO = path.resolve(__dirname, "..", "..", "..");
const rel = (p) => path.join(REPO, p);
const sha = (text) => crypto.createHash("sha256").update(text).digest("hex");

const WHOLE_FILES = [
  "frontend/src/pages/DirectVideoCall.jsx",
  "frontend/src/pages/directvideocall.css",
  "backend/controllers/directVideoRoomController.js",
  "backend/routes/directVideoRoom.js",
];

const DIRECT_NAME = /direct|pinroom/i;
// Server state only the direct call uses: a function or disconnect handler that touches it is part of the direct call.
const DIRECT_STATE =
  /directRoomSockets|directPinRoomSlots|directLeaveTimers|directRoomRoles|directPresenceDown|directRoomWatchers|stopWatchingDirectRoom|directRoomName\(|logDirectRoom\(|getPinRoomEntry\(|getDirectRoomEntry\(/;

function parse(source, { jsx = false, sourceType = "script" } = {}) {
  return espree.parse(source, { ecmaVersion: "latest", sourceType, range: true, ecmaFeatures: { jsx } });
}

// Depth-first walk over every AST node.
function walk(node, visit) {
  if (!node || typeof node.type !== "string") return;
  visit(node);
  for (const key of Object.keys(node)) {
    if (key === "parent") continue;
    const child = node[key];
    if (Array.isArray(child)) child.forEach((c) => walk(c, visit));
    else if (child && typeof child.type === "string") walk(child, visit);
  }
}

const text = (source, node) => source.slice(node.range[0], node.range[1]);

function serverPieces() {
  const file = "backend/server.js";
  const source = fs.readFileSync(rel(file), "utf8");
  const ast = parse(source);
  const pieces = {};

  // Top-level direct-room functions, state and the router mount.
  for (const stmt of ast.body) {
    if (stmt.type === "FunctionDeclaration" && stmt.id && (DIRECT_NAME.test(stmt.id.name) || DIRECT_STATE.test(text(source, stmt)))) {
      pieces[`${file} function ${stmt.id.name}`] = sha(text(source, stmt));
    } else if (stmt.type === "VariableDeclaration") {
      for (const d of stmt.declarations) {
        if (d.id.type === "Identifier" && DIRECT_NAME.test(d.id.name)) pieces[`${file} const ${d.id.name}`] = sha(text(source, stmt));
      }
    } else if (stmt.type === "ExpressionStatement" && /\/api\/direct-video-room/.test(text(source, stmt))) {
      pieces[`${file} mount /api/direct-video-room`] = sha(text(source, stmt));
    }
  }

  // Direct-room helpers declared inside io.on("connection") (e.g. stopWatchingDirectRoom).
  walk(ast, (node) => {
    if (node.type !== "CallExpression" || node.callee.type !== "MemberExpression") return;
    if (node.callee.object.name !== "io" || node.callee.property.name !== "on" || node.arguments[0]?.value !== "connection") return;
    const handler = node.arguments[1];
    for (const stmt of handler?.body?.body || []) {
      if (stmt.type === "FunctionDeclaration" && stmt.id && (DIRECT_NAME.test(stmt.id.name) || DIRECT_STATE.test(text(source, stmt)))) {
        pieces[`${file} connection: function ${stmt.id.name}`] = sha(text(source, stmt));
      }
      if (stmt.type !== "VariableDeclaration") continue;
      for (const d of stmt.declarations) {
        if (d.id.type === "Identifier" && DIRECT_NAME.test(d.id.name)) pieces[`${file} connection: const ${d.id.name}`] = sha(text(source, stmt));
      }
    }
  });

  // socket.on("<event>", handler) anywhere in the file.
  const seen = new Map();
  walk(ast, (node) => {
    if (node.type !== "CallExpression") return;
    const callee = node.callee;
    if (callee.type !== "MemberExpression" || callee.object.type !== "Identifier" || callee.object.name !== "socket") return;
    if (callee.property.type !== "Identifier" || callee.property.name !== "on") return;
    const [first] = node.arguments;
    if (!first || first.type !== "Literal" || typeof first.value !== "string") return;
    const event = first.value;
    const body = text(source, node);
    const direct = DIRECT_NAME.test(event) || (event === "disconnect" && DIRECT_STATE.test(body));
    if (!direct) return;
    const n = (seen.get(event) || 0) + 1;
    seen.set(event, n);
    pieces[`${file} socket.on("${event}")${n > 1 || event === "disconnect" ? ` #${n}` : ""}`] = sha(body);
  });
  return pieces;
}

function appRoutePieces() {
  const file = "frontend/src/App.jsx";
  const source = fs.readFileSync(rel(file), "utf8");
  const ast = parse(source, { jsx: true, sourceType: "module" });
  const pieces = {};
  for (const stmt of ast.body) {
    if (stmt.type !== "VariableDeclaration") continue;
    for (const d of stmt.declarations) {
      if (d.id.type === "Identifier" && d.id.name === "DirectVideoCall") pieces[`${file} const DirectVideoCall (lazy import)`] = sha(text(source, stmt));
    }
  }
  walk(ast, (node) => {
    if (node.type !== "JSXElement" || node.openingElement.name.name !== "Route") return;
    const pathAttr = node.openingElement.attributes.find((a) => a.type === "JSXAttribute" && a.name.name === "path");
    if (pathAttr?.value?.type === "Literal" && pathAttr.value.value === "/direct-video-call/:roomId") {
      pieces[`${file} <Route path="/direct-video-call/:roomId">`] = sha(text(source, node));
    }
  });
  return pieces;
}

function currentFingerprints() {
  const pieces = {};
  for (const file of WHOLE_FILES) pieces[`${file} (whole file)`] = sha(fs.readFileSync(rel(file), "utf8"));
  Object.assign(pieces, appRoutePieces(), serverPieces());
  return pieces;
}

module.exports = { currentFingerprints, WHOLE_FILES };
