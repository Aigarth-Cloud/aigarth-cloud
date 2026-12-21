// Escape apostrophes that react/no-unescaped-entities flags in JSX text.
//
// The rule reports an exact line and column for every occurrence, so the
// fix is mechanical: read the character at that position, confirm it is
// the apostrophe the rule is complaining about, and replace it with the
// HTML entity `&#39;`. React renders the entity as a plain apostrophe, so
// the rendered output does not change.
//
// The script refuses to touch anything it cannot verify, and it writes
// back with explicit UTF-8 so the copy keeps its encoding.
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const APPS = [
  "C:/Users/Wesley/AppData/Local/Temp/aigarth-upgrade/apps/web",
  "C:/Users/Wesley/AppData/Local/Temp/aigarth-upgrade/apps/dashboard",
];
const RULE = "react/no-unescaped-entities";

// Run the ESLint JS entry point directly. The .bin/eslint.cmd shim cannot
// be spawned from Node on Windows, and npx is not on Node's PATH here.
// ESLint is a root devDependency, so fall back to the workspace root.
function eslintBin(app) {
  const local = path.join(app, "node_modules", "eslint", "bin", "eslint.js");
  if (fs.existsSync(local)) return local;
  const root = path.join(
    path.dirname(app),
    "..",
    "node_modules",
    "eslint",
    "bin",
    "eslint.js"
  );
  return root;
}

function lintJson(app, target) {
  // ESLint exits non-zero when it reports errors, which is exactly the
  // case here, so the report is read from the error's stdout.
  try {
    const out = execFileSync(
      process.execPath,
      [eslintBin(app), "--no-color", "-f", "json", target],
      {
        cwd: app,
        encoding: "utf8",
        maxBuffer: 64 * 1024 * 1024,
        stdio: ["ignore", "pipe", "ignore"],
      }
    );
    return JSON.parse(out);
  } catch (err) {
    if (err.stdout) return JSON.parse(err.stdout);
    throw err;
  }
}

// Each replacement is longer than the character it replaces, so the
// columns ESLint reports move. Re-lint and repeat until it converges.
let grandTotal = 0;
const grandFiles = new Set();

for (const APP of APPS) {
  for (let pass = 1; pass <= 10; pass++) {
    const results = lintJson(APP, ".");
    let total = 0;
    let touchedFiles = 0;

    for (const file of results) {
      const messages = file.messages.filter((m) => m.ruleId === RULE);
      if (messages.length === 0) continue;

      const abs = file.filePath;
      const text = fs.readFileSync(abs, "utf8");
      const lines = text.split("\n");

      // Group by line, then apply right-to-left so earlier columns keep
      // their positions.
      const byLine = new Map();
      for (const m of messages) {
        if (!byLine.has(m.line)) byLine.set(m.line, []);
        byLine.get(m.line).push(m);
      }

      for (const [lineNo, msgs] of byLine) {
        const line = lines[lineNo - 1];
        if (line === undefined) throw new Error(`no line ${lineNo} in ${abs}`);
        for (const m of msgs.sort((a, b) => b.column - a.column)) {
          const ch = line[m.column - 1];
          // The rule reports the exact character. An apostrophe becomes
          // &#39; and a double quote becomes &quot;; React renders both
          // as the original character, so the output does not change.
          const entity = ch === "'" ? "&#39;" : ch === '"' ? "&quot;" : null;
          if (entity === null) {
            throw new Error(
              `unexpected char ${JSON.stringify(ch)} at ${abs}:${m.line}:${m.column} (expected an apostrophe or a double quote)`
            );
          }
          lines[lineNo - 1] = line.slice(0, m.column - 1) + entity + line.slice(m.column);
        }
      }

      fs.writeFileSync(abs, lines.join("\n"), "utf8");
      total += messages.length;
      touchedFiles++;
      grandFiles.add(abs);
    }

    grandTotal += total;
    console.log(`${path.basename(APP)} pass ${pass}: escaped ${total} characters across ${touchedFiles} files`);
    if (total === 0) break;
  }
}

console.log(`total: ${grandTotal} characters across ${grandFiles.size} files`);

// Confirm the rule is now clean in both apps.
for (const APP of APPS) {
  const after = lintJson(APP, ".");
  const remaining = after.reduce(
    (acc, f) => acc + f.messages.filter((m) => m.ruleId === RULE).length,
    0
  );
  const errors = after.reduce(
    (acc, f) => acc + f.messages.filter((m) => m.severity === 2).length,
    0
  );
  console.log(`${path.basename(APP)}: remaining ${RULE}: ${remaining}, remaining errors: ${errors}`);
}
