// Proves that a commit only MOVED code:   node scripts/check-move-only.mjs [commit]      (from e2e/, default HEAD)
// Every changed frontend source file is read before and after the commit; import statements are left out (a move has to change
// them); a leading "export " on a declaration is ignored (a moved declaration has to be exported). What is left, line by line,
// must be the same lines before and after, counted per distinct line, in any order and in any file. So a line that was edited,
// added or lost - anywhere - fails the check. Blank lines and indentation are not compared.
// Allowed extra lines in the new files, nothing else: the "// Moved unchanged ..." header comment, and a copy of
// `const logger = createLogger("...");` when moved code uses the page's logger.
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const require = createRequire(path.join(root, "frontend", "package.json"));
const { parse } = require("@babel/parser");

const commit = process.argv[2] || "HEAD";
const git = (...args) => execFileSync("git", ["-C", root, ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const show = (rev, file) => {
  try {
    return git("show", `${rev}:${file}`);
  } catch {
    return null; // the file does not exist in that revision
  }
};

const ALLOWED_ADDED = [/^\/\/ Moved unchanged\b/, /^const logger = createLogger\(["'][\w-]+["']\);$/];

// the code lines of one file: no import statements, no blank lines, no leading "export " on declarations
function codeLines(source) {
  const ast = parse(source, { sourceType: "module", plugins: ["jsx"], errorRecovery: false });
  const chars = source.split("");
  for (const node of ast.program.body) {
    if (node.type !== "ImportDeclaration") continue;
    for (let i = node.start; i < node.end; i += 1) if (chars[i] !== "\n") chars[i] = " ";
  }
  return chars
    .join("")
    .split("\n")
    .map((line) => line.trim().replace(/^export (?=(const|let|function|async function|class)\b)/, ""))
    .filter(Boolean);
}

const files = git("diff", "--name-only", "--no-renames", `${commit}^`, commit)
  .split("\n")
  .filter((f) => /^frontend\/src\/.*\.(js|jsx|mjs)$/.test(f));
if (!files.length) {
  console.error(`${commit}: no frontend/src source file changed`);
  process.exit(1);
}

const balance = new Map(); // line -> (count after) - (count before)
const bump = (line, by) => balance.set(line, (balance.get(line) || 0) + by);
for (const file of files) {
  const before = show(`${commit}^`, file);
  const after = show(commit, file);
  if (before !== null) for (const line of codeLines(before)) bump(line, -1);
  if (after !== null) for (const line of codeLines(after)) bump(line, 1);
}

const problems = [];
for (const [line, diff] of balance) {
  if (diff === 0) continue;
  if (diff > 0 && ALLOWED_ADDED.some((re) => re.test(line))) continue;
  problems.push(`${diff > 0 ? "ADDED  " : "REMOVED"} x${Math.abs(diff)}  ${line}`);
}

console.log(`${commit}: ${files.length} file(s) compared: ${files.join(", ")}`);
if (problems.length) {
  console.error("NOT a pure move; these lines differ before/after:");
  for (const p of problems.slice(0, 60)) console.error(`  ${p}`);
  if (problems.length > 60) console.error(`  ... and ${problems.length - 60} more`);
  process.exit(1);
}
console.log("pure move: every code line is the same before and after (imports and 'export' aside)");
