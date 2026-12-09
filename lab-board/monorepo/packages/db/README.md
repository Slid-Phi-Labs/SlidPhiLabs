# @slidphi/db

Schema-pointer package for the lab's Ed25519 agent identity ledger. The
canonical SQL lives with the identity work (`lab-board/identity/ledger.sql`);
this package ships a one-line pointer plus read-only helpers
(`readLedgerSchema`, `readLedgerPointer`, `ledgerTables`,
`assertLedgerSchema`) so tooling and tests can locate the schema and detect
drift before a human applies it. It never connects to a database and never
applies migrations.

## Install

Node with ESM support; no package dependencies, no database, and no
environment variables are needed to read or verify the schema. This package
is `private: true` - consume it inside the monorepo by relative import from
`src/index.mjs`. Applying the SQL to a real Postgres is a separate, human-run
step (see Recovery); credentials for that belong in the vault, never here.

## Usage

Schema entry: `ledger.sql` (points at `lab-board/identity/ledger.sql`,
the Postgres ledger for Ed25519 identities - not applied to a server).

```sql
-- agent identities, one row per agent
create table if not exists agent_identity (
  agent_id text primary key,
  ...
);
-- filed identity receipts, referencing the agent
create table if not exists identity_receipt (
  ...
  agent_id text not null references agent_identity(agent_id),
  ...
);
```

Run the suite: `npm test` (`node --test db.test.mjs`).

## Testing

`npm test` covers: the pointer naming the canonical schema file, both
ledger tables with their primary/foreign keys, tamper-flagging of a renamed
table, the package entry reading the same schema, and the drift guard
accepting the shipped schema while refusing a renamed table or a dropped
foreign key. No database is required.

## Schema glossary (accessible reference)

Plain-language map of the two tables, for readers who do not read SQL
fluently. This README is plain Markdown for screen readers and
keyboard-only terminal workflows, and `src/index.mjs` carries JSDoc
docstrings (`@param` / `@returns` / `@throws`) for editor hover help.
There is no CLI and therefore no `--help`; `npm test` names each behavior
it proves in words and does not rely on color alone.

- `agent_identity` - one row per agent: `agent_id` (primary key),
  `public_key`, `issued_at`, `expires_at`, and nullable `revoked_at`
  (set when an identity is retired; rows are revoked, not deleted).
- `identity_receipt` - filed receipts per agent: surrogate `id`,
  `agent_id` foreign key into `agent_identity`, the signed `body` and
  `signature`, and `filed_at`. Receipts are append-only evidence.

## Recovery

The DDL uses `create table if not exists`, so applying the schema is
idempotent: recovery from a partial or interrupted apply is simply to
re-run the same file - existing tables and rows are left untouched.
Before applying anywhere real, run `assertLedgerSchema()` (or the test
suite) to catch drift, and take a backup first (`pg_dump`); restore is
the matching `pg_restore` of that backup, never an ad-hoc table drop.
Identity-level recovery uses `revoked_at`: revoke the old row and issue a
fresh identity rather than deleting history, so filed receipts keep their
foreign-key target. This package itself persists nothing and needs no
restart or drain.

## License

Dual-licensed AGPL-3.0-or-later OR the Slid Phi Labs, Inc Commercial License. See the LICENSE files at the owning project root.

## Time to first success (<=15 min)

1. Open the product directory / surface for **lab-db**.
2. Follow Install (or use the already-wired test command in the manifest).
3. Run the default test or Usage example - expect a clear pass or an honest toolchain block (no fake green).

Cold-start target: **<= 15 minutes** on a clean machine with documented runtimes.

