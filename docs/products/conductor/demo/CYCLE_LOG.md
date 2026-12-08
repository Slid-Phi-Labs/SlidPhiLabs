# CYCLE_LOG - Demo That Sells, cycles 021-030

| id | artifact | evidence | result |
|---|---|---|---|
| 021 | Grounding pass over `DEMO.md` + panel/tests | Opened DEMO.md, package.json, platform.test.mjs, seed-demo.mjs, review.ts | PASS - 5-min beats mapped to code |
| 022 | Verified backend gate | `npm test` in conductor -> 52 pass / 0 fail, 424 ms | PASS |
| 023 | Truth table (`README.md`) | index.ts/tasks.ts/cuni.ts/app.js/index.html opened; export/voice/LLM gaps confirmed in source | PASS - 6 REQUIRES-BUILD/not-live items fenced |
| 024 | `01-demo-script-3min.md` | Real tab/button labels + 409 alert from app.js/tasks.ts; EXACT stdout from cuni-example.json on disk | PASS |
| 025 | `02-demo-script-60s.md` | Cut from 01; omissions list states 402/export exclusions | PASS |
| 026 | `03-demo-checklist.md` | Env vars from index.ts Env + wrangler.toml; seed order from seed-demo.mjs:33-43 | PASS - 12 fallback lines F0-F11 |
| 027 | `04-objection-handling.md` | approve-refuses tests (tasks.test.mjs) + receipt tests (platform.test.mjs); no external market source opened -> none quoted | PASS |
| 028 | `05-demo-data-spec.md` secsec0-3 | Seed bodies transcribed from seed-demo.mjs (key redacted); hashes from public/demo/cuni-example.json | PASS |
| 029 | `05-demo-data-spec.md` secsec4-6 | 402/cap matrix from platform.test.mjs cycle 031; evidence filtering from index.ts | PASS |
| 030 | Consistency gate over demo pack | Word-count + label/REQUIRES-BUILD scan (see verification note in parent evidence); fence check: writes only under docs/products/conductor/demo/ | PASS |
