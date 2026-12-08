#!/usr/bin/env node
/** Aggregate the lab's node package suites (rest-x47 pass 46).
 * Runs each package's own test command in its directory and reports a
 * single pass/fail. Python suites stay with pytest; this covers node.
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SUITES = [
  "packages/phi-rest",
  "packages/spl-pay-per-suite",
  "packages/spl-model-pay",
  "packages/residual-governance",
  "lab-board/monorepo/packages/db",
  "lab-board/monorepo/packages/sdk",
  "lab-board/monorepo/apps/rider-api",
  "lab-board/monorepo/apps/cuni-api",
];

let failed = 0;
for (const rel of SUITES) {
  const dir = join(root, rel);
  if (!existsSync(join(dir, "package.json"))) {
    console.log(`SKIP ${rel} (no package.json)`);
    continue;
  }
  console.log(`\n=== ${rel} ===`);
  // Windows: npm is a .cmd shim; spawnSync needs the shell to resolve it.
  const r = spawnSync("npm test", { cwd: dir, stdio: "inherit", shell: true });
  if (r.status !== 0) {
    failed += 1;
    console.log(`FAIL ${rel} (exit ${r.status})`);
  }
}
console.log(failed ? `\n${failed} suite(s) failed` : "\nall package suites green");
process.exit(failed ? 1 : 0);
