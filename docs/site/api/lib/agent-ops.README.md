# Agent-ops - 10 Governor-shared MVP products

Local, deterministic, offline modules in `docs/site/api/lib/`, one file per
product plus the `agent-ops.mjs` barrel. Shared contract (house style):
`(input={}, adapters={}) => {ok:true,...} | {ok:false,reason}`, never throws
on bad input, version const, no disk/network outside injected adapters,
results carry `{tool, version, provenance:{label,source}, input_digest,
output_digest}` so OutcomeLedger can record any module uniformly. No new
public `api/*.js` routes (context-compress/benchhaus meter prohibition);
hosted exposure, if ever, is the integration owner's sequential
`dispatchAgentic` `spl_agentops_*` registration - not done here.

## Run

```sh
cd docs/site/api/lib
node agent-ops.mjs list                 # 10 products + status
node agent-ops.mjs sample cache-lint    # deterministic shipped fixture, executed
node agent-ops.mjs drift-radar '{"before":{"x":1},"after":{"x":9},"thresholds":{"x":2}}'
node --test cache-lint.test.mjs loop-breaker.test.mjs outcome-ledger.test.mjs \
  route-bench.test.mjs failure-foundry.test.mjs agent-passport.test.mjs \
  replay-vault.test.mjs fold-api.test.mjs drift-radar.test.mjs \
  outcome-escrow.test.mjs agent-ops.test.mjs   # 23 pass
```

Library: `import { runAgentOp, runAgentOpSample, listAgentOps } from "./agent-ops.mjs"`,
or each module directly (stateful ones via their `create*` factories).

## Status

| Product | Module | Callable API | Fixture | Status |
|---|---|---|---|---|
| CacheLint | cache-lint.mjs | `lintContext({text\|chunks})` | `SAMPLE_CACHE_LINT` | mvp_local |
| LoopBreaker | loop-breaker.mjs | `detectLoops({trace,threshold})` | `SAMPLE_TRACE_LOOPING/PROGRESS` | mvp_local |
| OutcomeLedger | outcome-ledger.mjs (prior builder) | `createOutcomeLedger().append/list/get` | test input | mvp_local |
| RouteBench | route-bench.mjs | `runRouteBench({cases},{routes})` | `SAMPLE_ROUTE_CASES` PUBLIC-STATIC | mvp_local |
| Failure Foundry | failure-foundry.mjs | `generateFailurePack({seedCases})` | `SAMPLE_SEED_CASES` x 5 mutators | mvp_local |
| Agent Passport | agent-passport.mjs (prior builder) | `buildPassport/verifyPassportDigest` | test card+warrant | mvp_local |
| ReplayVault | replay-vault.mjs | `createReplayVault().put/get/replay` | `sampleTrace()+SAMPLE_STAGES` | mvp_local |
| FoldAPI | fold-api.mjs | `foldContext({text,query,budget})` | `SAMPLE_FOLD` | mvp_local |
| DriftRadar | drift-radar.mjs | `diffSnapshots/evaluateDrift` | `SAMPLE_SNAPSHOTS` | mvp_local |
| Outcome Escrow | outcome-escrow.mjs (prior builder) | `createOutcomeEscrow().hold/release/refund/slash` | test hold+receipt | mvp_local |

Reuse, not reinvention: context-compress (chunk/dedup/fold/verify),
benchhaus `wilson/isTie`, fixture-seeds pack manifests, network-health
`stableStringify/digestFixture`, warrant/card owners via projection only.

## Unresolved live integrations (not fabricated)

- CacheLint: no provider prompt-cache telemetry; psi-side `cache_lint.py` twin is WS1's.
- LoopBreaker: detection only; run-executor abort/`killed` wiring is WS6's.
- OutcomeLedger: dispatch does not yet append a receipt on every run (integration owner's last edit).
- RouteBench: no live model/peer calls; PUBLIC-STATIC fixtures are memorizable - comparability, not capability. psi `route_decide` consuming these scores is WS1/WS4-sequenced.
- Failure Foundry: packs are local; no hosted runner consumes them yet.
- Agent Passport: projection only - Ed25519 card verify (Agent-Rider TS) and warrant verify stay at their owners; no new crypto/token format.
- ReplayVault: default store is in-memory and **unsealed** (labeled); chamber-seal two-key sealing, depot-store publish, and async/non-pure stage replay are not wired. (`sealEnvelope` needs caller keys; sealing is opt-in future work, not faked.)
- FoldAPI: no `spl_agentops_fold` dispatch registration yet (by design above); no token-budget charge in the facade - metering belongs to the dispatch layer.
- DriftRadar: no scheduled price/score snapshot pollers; alert delivery (cooldown store is in-memory per call unless injected) not wired.
- Outcome Escrow: emits unsigned settlement instructions only; Tollkeeper/warrant reserve-settle rail (external owner) executes them. Unattested outcomes stay held.
- Shared: `finding.json` / receipt schema files are the Phase-0 schema owner's; modules emit the agreed shapes but do not yet validate against the frozen JSON Schemas.
