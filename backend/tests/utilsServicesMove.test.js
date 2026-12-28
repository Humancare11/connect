// Phase 4 (utils -> services): when a file moves from backend/utils to backend/services, a one-line re-export stays
// at the old path so every existing require keeps working:
//
//   module.exports = require("../services/<feature>/<file>");
//
// This guard finds those files by scanning backend/utils (no hand-written list, so PRs never edit it) and checks
// each one: the target exists inside backend/services, the old and new paths give the very same module object (one
// copy, so in-memory state is shared and tests that patch exports still reach the real code), and the file holds
// only that one line. It passes when there are no re-export files.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const BACKEND = path.join(__dirname, "..");
const UTILS = path.join(BACKEND, "utils");
const SERVICES = path.join(BACKEND, "services");

// Any file that re-exports a whole module (module.exports = require("./...") or a { ...require() } copy) is treated
// as a move stub, so a copy that would break "one object" is caught too.
const REEXPORT = /module\.exports\s*=\s*(\{\s*\.\.\.\s*)?require\(\s*["']\.[^"']+["']\s*\)/;
const EXACT_LINE = /^module\.exports = require\("(\.\.\/[^"]+)"\);$/;

function jsFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return jsFiles(full);
    return entry.name.endsWith(".js") ? [full] : [];
  });
}

function findReexports(dir) {
  return jsFiles(dir)
    .map((file) => ({ file, text: fs.readFileSync(file, "utf8") }))
    .filter(({ text }) => REEXPORT.test(text));
}

// Problems with one stub, as text (empty when the stub is fine). Does not load anything.
function stubProblems({ file, text }, servicesDir) {
  const problems = [];
  const lines = text.replace(/\r\n/g, "\n").replace(/\n$/, "").split("\n");
  const match = lines.length === 1 ? EXACT_LINE.exec(lines[0]) : null;
  if (!match) {
    problems.push("must hold only one line: module.exports = require(\"../services/...\");");
    return problems;
  }
  const target = path.resolve(path.dirname(file), match[1]);
  const resolved = [target, `${target}.js`].find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
  if (!resolved) problems.push(`target ${match[1]} does not exist`);
  else if (!resolved.startsWith(servicesDir + path.sep)) problems.push(`target ${match[1]} is not inside services/`);
  return problems;
}

test("every re-export file in utils has one line, points into services, and gives the same module", () => {
  const stubs = findReexports(UTILS);
  for (const stub of stubs) {
    const rel = path.relative(BACKEND, stub.file).split(path.sep).join("/");
    assert.deepEqual(stubProblems(stub, SERVICES), [], rel);
    const target = EXACT_LINE.exec(stub.text.trim())[1];
    assert.equal(require(stub.file), require(path.resolve(path.dirname(stub.file), target)), `${rel}: one copy only`);
  }
});

test("the scan passes with no re-export files and catches bad ones", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "utils-move-"));
  try {
    const utils = path.join(root, "utils");
    const services = path.join(root, "services");
    fs.mkdirSync(path.join(services, "audit"), { recursive: true });
    fs.mkdirSync(utils);
    fs.writeFileSync(path.join(services, "audit", "a.js"), "module.exports = { a: 1 };\n");
    fs.writeFileSync(path.join(utils, "plain.js"), "module.exports = { plain: true };\n");
    assert.deepEqual(findReexports(utils), [], "no re-export files: nothing to check");

    fs.writeFileSync(path.join(utils, "good.js"), 'module.exports = require("../services/audit/a");\n');
    fs.writeFileSync(path.join(utils, "extra.js"), 'module.exports = require("../services/audit/a");\nconst x = 1;\n');
    fs.writeFileSync(path.join(utils, "missing.js"), 'module.exports = require("../services/audit/nope");\n');
    fs.writeFileSync(path.join(utils, "spread.js"), 'module.exports = { ...require("../services/audit/a") };\n');
    const byName = Object.fromEntries(findReexports(utils).map((s) => [path.basename(s.file), stubProblems(s, services)]));
    assert.deepEqual(Object.keys(byName).sort(), ["extra.js", "good.js", "missing.js", "spread.js"]);
    assert.deepEqual(byName["good.js"], []);
    assert.equal(byName["extra.js"].length, 1);
    assert.match(byName["missing.js"][0], /does not exist/);
    assert.equal(byName["spread.js"].length, 1, "a { ...require() } copy is a second object, so it fails");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
