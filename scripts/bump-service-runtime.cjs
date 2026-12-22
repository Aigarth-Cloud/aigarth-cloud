// Bump the service runtime stack to the patched releases.
//
//   fastify        4.29.1 -> 5.12.10   (fastify 4 has no patched release
//                                     for any of its 5 high advisories)
//   @fastify/jwt   8      -> 10.2.9    (fast-jwt 4.0.5 -> 6.3.8, clears
//                                     3 critical + 3 high advisories)
//   @fastify/cookie 9    -> 11.1.6
//   @fastify/cors  9      -> 11.4.3
//   @fastify/helmet 11   -> 13.2.1
//   @fastify/multipart 8 -> 10.1.10
//   drizzle-orm    0.42   -> 0.45.4    (SQL injection via identifiers)
//   pino           9      -> 10        (fastify 5 accepts pino 9.14+ or 10)
//   zod            3.23   -> 4.6.7     (every 3.x is inside the unbounded
//                                     issues advisory; patched in >=4.6.6)
//   drizzle-kit    0.30   -> 0.31.11   (drops the esbuild-register chain
//                                     that pins esbuild 0.18)
//   express        4.21   -> 5.3.0     (body-parser 2.x, qs 6.16+,
//                                     proxy-addr 2.0.8+)
//
// The @fastify/* v9/v11/v13/v10 releases all use fastify-plugin 6, which
// is the fastify 5 line. The majors move together.
const fs = require("node:fs");
const path = require("node:path");

const ROOT = "C:/Users/Wesley/AppData/Local/Temp/aigarth-upgrade";

const VERSIONS = {
  fastify: "^5.12.10",
  "@fastify/jwt": "^10.2.9",
  "@fastify/cookie": "^11.1.6",
  "@fastify/cors": "^11.4.3",
  "@fastify/helmet": "^13.2.1",
  "@fastify/multipart": "^10.1.10",
  "drizzle-orm": "^0.45.4",
  pino: "^10.4.0",
  zod: "^4.6.7",
  "drizzle-kit": "^0.31.11",
  express: "^5.3.0",
};

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".next" || entry.name === ".git") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.name === "package.json") out.push(full);
  }
  return out;
}

const changed = [];
for (const file of walk(ROOT)) {
  const raw = fs.readFileSync(file, "utf8");
  const pkg = JSON.parse(raw);
  let touched = false;

  for (const section of ["dependencies", "devDependencies", "peerDependencies"]) {
    const deps = pkg[section];
    if (!deps) continue;
    for (const [name, range] of Object.entries(VERSIONS)) {
      if (!(name in deps)) continue;
      if (deps[name] === range) continue;
      deps[name] = range;
      touched = true;
    }
  }

  if (!touched) continue;

  // Preserve the original indentation and trailing newline.
  const indent = raw.match(/^\{\n(\s+)"/)?.[1] ?? "  ";
  fs.writeFileSync(file, JSON.stringify(pkg, null, indent) + "\n", "utf8");
  changed.push(path.relative(ROOT, file).replace(/\\/g, "/"));
}

console.log(changed.join("\n"));
console.log("package.json files updated: " + changed.length);
