// Fails (exit 1) if an import breaks the layer rules described in ARCHITECTURE.md.
//   app > pages > features > shared > domain   (imports may only point down)
//   a feature may not import another feature, except the cross-cutting "auth".
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const SRC = new URL("../src", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const RANK = { domain: 0, shared: 1, features: 2, pages: 3, app: 4 };
const SHARED_FEATURES = new Set(["auth"]);

const files = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : /\.(jsx?|mjs)$/.test(n) ? [p] : [];
  });

const problems = [];
for (const file of files(SRC)) {
  const rel = relative(SRC, file).split(sep);
  const layer = rel[0];
  if (!(layer in RANK)) continue; // main.jsx
  const source = readFileSync(file, "utf8");
  for (const [, spec] of source.matchAll(/from\s+["'](@\/[^"']+)["']/g)) {
    const [target, sub] = spec.slice(2).split("/");
    const where = rel.join("/");
    if (!(target in RANK)) problems.push(`${where}: unknown layer in "${spec}"`);
    else if (RANK[target] > RANK[layer]) problems.push(`${where}: ${layer} must not import ${target} ("${spec}")`);
    else if (layer === "features" && target === "features" && sub !== rel[1] && !SHARED_FEATURES.has(sub))
      problems.push(`${where}: feature "${rel[1]}" must not import feature "${sub}" ("${spec}")`);
  }
  if (layer === "domain" && /from\s+["'](react|react-dom|axios|socket\.io-client)/.test(source))
    problems.push(`${rel.join("/")}: domain must stay framework-free`);
}

if (problems.length) {
  console.error(`Architecture check failed (${problems.length}):\n  ` + problems.join("\n  "));
  process.exit(1);
}
console.log("Architecture check passed: all imports respect the layer rules.");
