/**
 * @slidphi/db - schema pointer for the Ed25519 agent identity ledger.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 *
 * The SQL lives at lab-board/identity/ledger.sql. This package does not
 * apply migrations to a server; it exports the path plus small read-only
 * helpers so tooling and tests can locate the schema and detect drift
 * before a human applies it. Applying the schema is idempotent by design
 * (`create table if not exists`), so recovery from a partial apply is a
 * safe re-run - see the Recovery section of the package README.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const pkgRoot = join(here, "..");

/** Relative pointer file shipped beside package.json. */
export const LEDGER_POINTER = join(pkgRoot, "ledger.sql");

/** Absolute path to the identity ledger schema (repo layout). */
export const LEDGER_SCHEMA = join(
  pkgRoot,
  "..",
  "..",
  "..",
  "identity",
  "ledger.sql",
);

/**
 * Read the ledger schema SQL exactly as shipped.
 * @returns {string} Schema text (both ledger tables, idempotent DDL).
 */
export function readLedgerSchema() {
  return readFileSync(LEDGER_SCHEMA, "utf8");
}

/**
 * Read the one-line pointer file that names the schema location.
 * @returns {string} Pointer file contents.
 */
export function readLedgerPointer() {
  return readFileSync(LEDGER_POINTER, "utf8");
}

/**
 * List the tables a ledger schema declares, in declaration order.
 * @param {string} [sql] Schema text; defaults to the shipped schema.
 * @returns {string[]} Table names from `create table if not exists` lines.
 */
export function ledgerTables(sql = readLedgerSchema()) {
  return [...String(sql).matchAll(/create table if not exists (\w+)/gi)].map(
    (m) => m[1],
  );
}

/**
 * Drift guard for recovery: verify a schema still declares both ledger
 * tables and the receipt-to-identity foreign key before anyone re-applies
 * it. Returns the table list on success so callers can log what was checked.
 * @param {string} [sql] Schema text; defaults to the shipped schema.
 * @returns {string[]} The verified table names.
 * @throws {Error} `ledger schema drift: ...` naming what is missing.
 */
export function assertLedgerSchema(sql = readLedgerSchema()) {
  const text = String(sql);
  const tables = ledgerTables(text);
  const expected = ["agent_identity", "identity_receipt"];
  const missing = expected.filter((t) => !tables.includes(t));
  if (missing.length > 0) {
    throw new Error(`ledger schema drift: missing table(s) ${missing.join(", ")}`);
  }
  if (!text.includes("references agent_identity(agent_id)")) {
    throw new Error("ledger schema drift: missing identity_receipt foreign key");
  }
  return tables;
}
