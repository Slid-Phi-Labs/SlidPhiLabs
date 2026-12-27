# ArN Workspace - local UI prototype (demo, not deployed)

Kiro-inspired **workflow shape**, original ArN (Agent Rider Network) product:
no Kiro logos, names, or trade dress. Spec-workflow concepts are renamed:

| Workflow concept | ArN name |
|---|---|
| Spec | **Mandate** |
| Requirements | **Orders** |
| Design / plan | **Route** |
| Tasks | **Legs** |
| Hooks | **Sentries** |
| Steering | **Standing Orders** |

## Run it (exact commands, from the SlidPhiLabs repo root)

```powershell
node docs/site/arn-workspace/server.mjs
```

Then open **http://localhost:4173/** in a browser.
Stop with `Ctrl+C`. Port override: `$env:ARN_PORT = 4180` before the command.
Node >= 20, zero dependencies, binds `127.0.0.1` only. **Do not deploy this
prototype** - it is a local demo surface over in-memory owner state.

## Test / smoke

```powershell
node --test docs/site/arn-workspace/workspace.test.mjs
# with the server running:
Invoke-RestMethod http://localhost:4173/api/health
```

## Layout

- **Left rail** - Riders (AgentHQ registry records: risk tier, eval status,
  benchhaus score + provenance, budget), Sessions (one per run), Standing Orders.
- **Center** - Mandate canvas (Orders / Route / Legs / Sentries) and the
  live run timeline (queued / awaiting_approval / killed ...).
- **Bottom** - Event/terminal stream: every owner decision, approval
  refusal, kill, and leg toggle is appended here.
- **Right inspector** - Signed credential scopes (warrant actions,
  allow_hosts, caps), JWKS status, policy fixture, approvals (approve/reject
  wired to the real queue), budget meter, traces, receipts, canonical schemas.

## What is real vs demo fixture

Real (production owner modules, in-memory): rider registration
(`api/lib/hq-agents.mjs`), approvals with fail-closed expiry
(`api/lib/hq-approvals.mjs`), run lifecycle incl. `awaiting_approval`/`killed`
(`api/lib/async-runs.mjs`), kill checks (`api/lib/hq-kill.mjs`), and the
canonical schemas + shared fixtures read from `acn-protocol/schemas/`
(`fixtures/policy-decision.valid.json`, `fixtures/outcome-receipt.valid.json`).

Demo fixtures (labeled `demo-fixture` in state and UI): mandate text,
warrant/JWKS status (`fixture-only` - no live JWKS is fetched and no
credential is issued or verified), budget spend, and traces. Production
rider verification lives in Agent-Rider (`rider.slidphilabs.com`, see
`psi/reports/arn-producthunt-draft.md`: "Signed agent credentials any gate
verifies for free"); wiring this UI to it is a separate, ratified step.

State resets on server restart. Nothing is written to disk.
