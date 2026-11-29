# Conductor GTM — capability grounding (the only claims GTM may make)

Status: INTERNAL DRAFT. Every customer-facing claim in this folder must
trace to a row below. Anything not listed here is NOT claimable.

## Shipped in repo (opened: conductor/README.md, DEMO.md, PLATFORM_PLAN.md, package.json)

| Claimable capability | Evidence opened |
|---|---|
| Human intent in (`POST /api/intent`), task + forked workspace created; human never runs git | README API table; DEMO shot 1 |
| Mission-control panel: live task feed (3s poll), diff viewer, one-tap approve/reject | README Architecture; public/ (app.js, index.html, styles.css) |
| Automated review per push: heuristic pass (diffstat, secret scan, TODO scan, size flags) + optional Workers AI LLM hook; approve requires clean review (fail-closed) | README; `src/review.ts` named in README; worker test "approve requires a clean review" |
| Approve merges branch to main; reject closes task | README API table; worker test "full demo arc" |
| CuNi exactness verdict: EXACT (byte-identical stdout across seats) or REFUSE with diff; `POST /api/cuni/emit`, seat cap `CUNI_MAX_SEATS` default 4, over-cap 402 + REFUSE receipt | README; DEMO shot 4 (compiler-generated example, `examples/fee.cuni`) |
| Agent identity: `X-Agent-Rider` token verified via Agent-Rider endpoint, per-route scopes; `ARN_AUTH_REQUIRED=true` fail-closes mutating routes to 401 | PLATFORM_PLAN Identity; README Environment |
| CuNi receipt per platform action, listed at `GET /api/receipts` | PLATFORM_PLAN Receipts |
| Surface registry (tasks, lab-store, evidence, CuNi arms, hire-rail, CuNi emit) in one panel | PLATFORM_PLAN registry table |
| Storage: ArtifactsStore (Cloudflare Artifacts) in production, MemoryStore locally with same semantics | README Architecture |
| Local run: `npm install`, `npm test`, `npm run dev` (localhost:8787), `npm run seed` | README Run locally; DEMO Setup |
| License Apache-2.0 | README License; package.json |

## Verified this track (2026-11-28, read-only)

- `node --test tests/logic.test.mjs tests/tasks.test.mjs tests/worker.test.mjs
  tests/platform.test.mjs` in `C:\Users\ptasz\conductor` against the
  EXISTING `dist/` build: **52 pass, 0 fail** (tests import `../dist/*.js`).
- NOT verified here: a fresh `tsc` build (would write `dist/` in the x100
  conductor track's fence — out of scope for this GTM track), a live deploy,
  Wrangler run, or Artifacts binding (README Deploy says a manual
  `wrangler login` is still needed; psi goals.md lists "Conductor demo fully
  reproducible on user machine (needs user-side wrangler run)" as open).

## NOT claimable (do not put in any draft)

- Any customer, logo, testimonial, revenue, or deployment claim: none exist.
- Any benchmark, speedup, accuracy, or market-size number: none measured.
- Voice input as a feature: README marks it "stretch" (hook point only).
- "144 languages" as independently verified here: it is the repo's own
  CuNi claim (README/DEMO); GTM copy may attribute it as "CuNi targets 144
  languages per project docs" but must not present it as audited.
- FedRAMP / gov compliance status of any kind: none claimed in repo.
  Regulated-segment copy may only cite in-repo mechanisms (fail-closed
  review gate, secret scan, per-route rider scopes, receipts).
- Rider revocation immediacy: README/PLATFORM_PLAN disclose revocation lag
  (verify endpoint checks signature/issuer/expiry only). GTM must not claim
  instant revocation.
