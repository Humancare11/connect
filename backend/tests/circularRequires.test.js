// No circular requires between backend files. Phase 4 moves files from utils to services; a cycle (for example a
// service that requires a model that requires the same service) can leave one side with a half-loaded, empty
// module. The backend has none today, so this keeps it that way.
//
// It reads every require("./...") / require("../...") with a literal path, including lazy ones inside functions,
// because a lazy require can still close a loop at run time. Package requires are ignored, and tests/ is skipped
// (tests stub and reload modules on purpose).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const BACKEND = path.join(__dirname, "..");
const SKIP_DIRS = new Set(["node_modules", "tests", "coverage", "uploads", ".git"]);
const REQUIRE = /require\(\s*["'](\.{1,2}\/[^"']*)["']\s*\)/g;

function jsFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return SKIP_DIRS.has(entry.name) ? [] : jsFiles(full);
    return entry.name.endsWith(".js") ? [full] : [];
  });
}

function resolveLocal(from, spec) {
  const base = path.resolve(path.dirname(from), spec);
  return [base, `${base}.js`, path.join(base, "index.js")].find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
}

function requireGraph(root) {
  const graph = new Map();
  for (const file of jsFiles(root)) {
    const deps = new Set();
    for (const match of fs.readFileSync(file, "utf8").matchAll(REQUIRE)) {
      const target = resolveLocal(file, match[1]);
      if (target && target.endsWith(".js")) deps.add(target);
    }
    graph.set(file, deps);
  }
  return graph;
}

// Returns every cycle found, each as a list of files (relative to root) ending where it started.
function findCycles(graph, root) {
  const state = new Map(); // file -> "active" | "done"
  const stack = [];
  const cycles = [];
  const visit = (file) => {
    state.set(file, "active");
    stack.push(file);
    for (const dep of graph.get(file) || []) {
      if (!graph.has(dep)) continue;
      if (state.get(dep) === "active") cycles.push([...stack.slice(stack.indexOf(dep)), dep]);
      else if (!state.has(dep)) visit(dep);
    }
    stack.pop();
    state.set(file, "done");
  };
  for (const file of graph.keys()) if (!state.has(file)) visit(file);
  return cycles.map((cycle) => cycle.map((f) => path.relative(root, f).split(path.sep).join("/")));
}

test("no circular requires in the backend", () => {
  const graph = requireGraph(BACKEND);
  assert.ok(graph.size > 300, "the scan should see the backend source files");
  const cycles = findCycles(graph, BACKEND);
  assert.deepEqual(cycles, [], `circular requires: ${cycles.map((c) => c.join(" -> ")).join("; ")}`);
});

test("the check finds a cycle, including a lazy require", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "require-cycle-"));
  try {
    fs.mkdirSync(path.join(root, "utils"));
    fs.mkdirSync(path.join(root, "services"));
    fs.writeFileSync(path.join(root, "utils", "a.js"), 'const b = require("../services/b");\nmodule.exports = { b };\n');
    fs.writeFileSync(path.join(root, "services", "b.js"), 'module.exports = () => require("../utils/a");\n');
    fs.writeFileSync(path.join(root, "services", "c.js"), 'module.exports = require("./b");\n');
    const cycles = findCycles(requireGraph(root), root);
    assert.equal(cycles.length, 1);
    assert.equal(cycles[0][0], cycles[0][cycles[0].length - 1], "a cycle ends where it starts");
    assert.deepEqual([...new Set(cycles[0])].sort(), ["services/b.js", "utils/a.js"]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
