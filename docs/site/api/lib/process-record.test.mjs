import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

test("the sentinel process record matches the measured flow", () => {
  const record = JSON.parse(fs.readFileSync(path.join(siteRoot, "sentinel", "process.json"), "utf8"));
  const page = fs.readFileSync(path.join(siteRoot, "sentinel", "index.html"), "utf8");
  assert.equal(record.fee, null);
  assert.equal(record.module_certificate, null);
  assert.equal(record.duplicate.length, 6);
  assert.match(record.credential_check, /does not verify a signature/);
  assert.ok(record.worked.some((row) => row.name.startsWith("smoke www") && row.result === "pass"));
  assert.ok(record.did_not.some((row) => row.name.includes("49019657881")));
  assert.ok(record.applied.some((line) => line.includes("/api/compress")));
  assert.match(page, /\/sentinel\/process\.json/);
  assert.match(page, /does not verify a signature/);
  assert.match(page, /49019657881/);
  assert.match(page, /49022026453/);
  assert.ok(record.worked.some((row) => row.name.includes("49022026453") && row.result === "success"));
});
