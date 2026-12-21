// One-off migration helper: propagate `await` to the now-async
// session helpers and the SDK factory in apps/web.
//
// Deliberately excluded: lib/server/session.ts and lib/server/aigarth.ts
// (already migrated by hand, and they hold the definitions).
const fs = require("node:fs");
const path = require("node:path");

const ROOT = "C:/Users/Wesley/AppData/Local/Temp/aigarth-upgrade/apps/web";
const SKIP = new Set(["lib/server/session.ts", "lib/server/aigarth.ts"]);

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".next" || entry.name === ".git") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

// Bare call only: not preceded by "await", not preceded by a dot,
// not a member access.
const BARE = (name) => `(?<![\\w.])(?<!await\\s)(?<!await)${name}\\(\\)`;

const changed = [];
for (const file of walk(ROOT)) {
  const rel = path.relative(ROOT, file).replace(/\\/g, "/");
  if (SKIP.has(rel)) continue;
  const before = fs.readFileSync(file, "utf8");
  let after = before;

  // getAigarth()! keeps the non-null assertion outside the await.
  after = after.replace(new RegExp(`${BARE("getAigarth")}!`, "g"), "(await getAigarth())!");
  after = after.replace(new RegExp(BARE("getAigarth"), "g"), "await getAigarth()");

  after = after.replace(new RegExp(BARE("getSession"), "g"), "await getSession()");
  after = after.replace(new RegExp(BARE("clearSession"), "g"), "await clearSession()");

  // setSession( is ambiguous: a React state setter shares the name in
  // wallet-vault-dialog.tsx. Match only the object-literal call.
  after = after.replace(/(?<!await\s)\bsetSession\(\{/g, "await setSession({");

  if (after !== before) {
    fs.writeFileSync(file, after, "utf8");
    changed.push(rel);
  }
}

console.log(changed.join("\n"));
console.log("files changed: " + changed.length);
