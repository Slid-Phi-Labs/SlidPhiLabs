# Security notes — lab-identity

Product: **lab-identity** (`lab-board/identity/ed25519.mjs`) — Ed25519
agent identity issuer + verifier. Deepened 2026-11-29 (Muse even pass);
replaces the generic Wave A stamp with product-specific notes.

## Trust model (read this first)

Tokens are **self-issued**: `issueIdentity` generates a fresh keypair on
every call and embeds the public key inside the token. Verification
therefore proves only that the body was signed by the embedded key and is
unexpired. It does **not** prove a trusted issuer minted the token, that
the claimed `agent_id` belongs to the presenter, that the identity is
unrevoked, or that the bearer is authorized to do anything. Authorization
gates (Rider/Warrant/ledger checks) belong to callers.

## Threats and mitigations

1. **Impersonation by self-minting** — anyone can mint a token claiming any
   `agent_id` and it will verify against its own embedded key.
   *Mitigation:* never authorize on `verifyIdentity(...).ok` alone; pin or
   look up expected public keys / ledger rows (`agent_identity`) upstream
   and check expiry and `revoked_at` there.

2. **Bearer replay** — a captured token can be replayed until `exp`
   (default 900s); there is no nonce, audience, or revocation check in the
   verifier. *Mitigation:* keep TTLs short, treat tokens like passwords in
   transit and logs, and bind acceptance to a caller-side session or
   ledger status check where replay matters.

3. **Private-key exposure** — the signing key exists only inside the
   issuing call and is never returned, stored, or logged by this module.
   *Mitigation:* callers must not add logging around issuance that captures
   key material or full tokens; tests use throwaway identities only.

4. **Hostile malformed input** — tokens are untrusted input.
   *Mitigation:* verification is fail-closed and never throws: shape is
   checked before crypto, signatures verify before claims are parsed, and
   claims must carry a non-empty `agent_id`, `alg: "Ed25519"`, and a finite
   numeric `exp`, or the result is `malformed`.

5. **Clock skew** — expiry compares against the host system clock.
   *Mitigation:* run verifiers on time-synced hosts; treat borderline
   expiries as re-issue-and-retry, never by widening acceptance windows in
   ad-hoc caller code.

6. **Supply-chain drift** — the module uses Node built-ins only
   (`node:crypto`). *Mitigation:* keep the dependency list empty; review
   any future dependency or toolchain change with the lockfile update in
   the same change.

## Recovery

Expired, tampered, or malformed tokens are discarded and re-issued; there
is no repair path and no persisted state to roll back in this package.
Ledger-level recovery (revoke via `revoked_at`, restore from backup) lives
with the `@slidphi/db` schema package, not here.

## Owner

SUE-ATTACK tandem (muse even / grok odd). Support: lab board.
