/** L8 (security review Dec 12, 2026): Terraform held a literal database
 * password and no encryption settings. The password is now a sensitive
 * variable with no default, and encryption at rest is enabled where the
 * config supports it. Terraform is not installed in this VM, so this
 * file is the parse/regression check that runs in place of
 * `terraform validate`: it asserts the security properties directly
 * from the .tf sources and checks brace balance. `terraform validate`
 * / `fmt` remain an owner step before the next apply.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const TF = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "infra", "terraform");
const read = (rel) => readFileSync(join(TF, rel), "utf8");
const tfFiles = ["main.tf", "modules/ecr/main.tf", "modules/ecs/main.tf", "modules/rds/main.tf", "modules/elasticache/main.tf"];

test("L8 no literal password anywhere in Terraform; db_password is a sensitive variable with no default", () => {
  for (const f of tfFiles) {
    const src = read(f);
    assert.ok(!/password\s*=\s*"/.test(src), `${f} must not assign a literal password`);
    assert.ok(!src.includes("replace-before-apply"), `${f} must not contain the old placeholder password`);
  }
  const rds = read("modules/rds/main.tf");
  assert.ok(rds.includes("password          = var.db_password"), "RDS must use the variable");
  assert.match(rds, /variable\s+"db_password"\s*\{[^}]*sensitive\s*=\s*true/s, "db_password must be sensitive");
  const block = /variable\s+"db_password"\s*\{([\s\S]*?)\}/.exec(rds)[1];
  assert.ok(!/\bdefault\b/.test(block), "db_password must have no default value");
});

test("L8 encryption at rest is enabled where the config supports it", () => {
  assert.ok(read("modules/rds/main.tf").includes("storage_encrypted   = true"), "RDS storage_encrypted");
  const ecr = read("modules/ecr/main.tf");
  assert.ok(ecr.includes("encryption_configuration"), "ECR encryption_configuration");
  assert.ok(ecr.includes('encryption_type = "AES256"'), "ECR AES256");
  assert.ok(read("modules/elasticache/main.tf").includes("at_rest_encryption_enabled = true"), "ElastiCache at-rest encryption");
});

test("L8 Terraform sources are brace-balanced (hand parse-check; terraform binary absent)", () => {
  for (const f of tfFiles) {
    const src = read(f);
    const open = (src.match(/{/g) || []).length;
    const close = (src.match(/}/g) || []).length;
    assert.equal(open, close, `${f} braces must balance`);
    assert.ok(src.trim().length > 0, `${f} must not be empty`);
  }
  void readdirSync;
});
