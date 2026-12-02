// Fails only on NEW lint problems in frontend/:   npm run lint:baseline            (from e2e/)
//                                                 npm run lint:baseline -- --update (rewrite the baseline after fixing old ones)
// A problem is identified by file, rule and message (not line number, so moving code does not count as new).
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const frontend = path.resolve(here, "..", "..", "frontend");
const baselineFile = path.resolve(here, "..", "lint-baseline.json");

const run = spawnSync(process.execPath, [path.join("node_modules", "eslint", "bin", "eslint.js"), ".", "--ignore-pattern", "dist-ssr", "-f", "json"], { cwd: frontend, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
if (run.status !== 0 && run.status !== 1) {
  console.error(run.stderr || "eslint did not run (npm ci in frontend/ first)");
  process.exit(2);
}

const found = {};
for (const file of JSON.parse(run.stdout)) {
  const name = path.relative(frontend, file.filePath).replace(/\\/g, "/");
  for (const m of file.messages) {
    const key = `${m.severity === 2 ? "error" : "warning"} | ${name} | ${m.ruleId} | ${m.message.split("\n")[0]}`;
    found[key] = (found[key] || 0) + 1;
  }
}
const total = (set) => Object.values(set).reduce((a, b) => a + b, 0);

if (process.argv.includes("--update")) {
  const sorted = Object.fromEntries(Object.entries(found).sort(([a], [b]) => (a < b ? -1 : 1)));
  fs.writeFileSync(baselineFile, `${JSON.stringify(sorted, null, 1)}\n`);
  console.log(`baseline written: ${total(found)} problems`);
  process.exit(0);
}

const baseline = JSON.parse(fs.readFileSync(baselineFile, "utf8"));

// --follow-moves: for a commit that only MOVES code. The same problems may now sit in another file; that is fine as long as no
// kind of problem (severity, rule, message) has become more frequent in total. The baseline is then rewritten to the new places.
if (process.argv.includes("--follow-moves")) {
  const kinds = (set) => {
    const out = {};
    for (const [key, count] of Object.entries(set)) {
      const kind = key.split(" | ").filter((_, i) => i !== 1).join(" | ");
      out[kind] = (out[kind] || 0) + count;
    }
    return out;
  };
  const was = kinds(baseline);
  const now = kinds(found);
  const more = Object.entries(now).filter(([kind, count]) => count > (was[kind] || 0));
  if (more.length) {
    console.log("NEW kinds of lint problems (not only moved):");
    for (const [kind, count] of more) console.log(`  ${count - (was[kind] || 0)} x ${kind}`);
    process.exit(1);
  }
  const sorted = Object.fromEntries(Object.entries(found).sort(([a], [b]) => (a < b ? -1 : 1)));
  fs.writeFileSync(baselineFile, `${JSON.stringify(sorted, null, 1)}
`);
  console.log(`lint: ${total(found)} problems, baseline ${total(baseline)}; no kind got more frequent, baseline follows the moved code`);
  process.exit(0);
}

const added = Object.entries(found).filter(([key, count]) => count > (baseline[key] || 0));
console.log(`lint: ${total(found)} problems, baseline ${total(baseline)}`);
if (!added.length) {
  console.log("no new lint problems");
  process.exit(0);
}
console.log("NEW lint problems:");
for (const [key, count] of added) console.log(`  ${count - (baseline[key] || 0)} x ${key}`);
process.exit(1);
