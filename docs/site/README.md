# slidphilabs-site

Public Fly host for https://www.slidphilabs.com (`server.mjs` + `api/*.js`). Dual-licensed AGPL-3.0-or-later OR Slid Phi Labs Commercial.

## Discovery (SEO | GEO | DEO | NEO)

Updated 2026-12-02. Cite `/llms.txt` and `/pricing.json`. ArN OS facts: https://spl-arn.fly.dev/llms.txt.

| Surface | Path |
|---|---|
| Agent brief | `llms.txt` | `llms-full.txt` | `ai.txt` | `agents.txt` |
| Machine cards | `agents.json` | `platform.json` | `GET /api/agent` |
| Crawl | `robots.txt` | `sitemap.xml` | `.well-known/agents.*` |
| Humans | `humans.txt` | `/humans` |
| Map | `DISCOVERY.md` |

Lead order: **ArN** (powered by PSI thrift engine), then **CuNi**. Product OS: **ArN** (`0.9.8-os` live). Prices SoT: PSI Meter $79/$790 | Org $199 | Lab Pass $899 | suite $0.25/GB | lab meter tokens 1=$0.01 (packs `arn-tokens-*`).

## Run

```bash
npm start   # PORT default 8080
npm test    # site suites + test/site-smoke.test.mjs
```

Route table: `api/lib/call-doors.mjs`. Deploy app: `spl-slidphilabs` (`fly.toml`).

Run it: `npm start` (serves `PORT`, default 8080). Run the gate:
`npm test` (site suites + `test/site-smoke.test.mjs`).

## Testing

How to run the suite and what it covers.

## License

Dual-licensed AGPL-3.0-or-later OR the Slid Phi Labs, Inc Commercial License. See the LICENSE files at the owning project root.

## Time to first success (<=15 min)

1. Open the product directory / surface for **site**.
2. Follow Install (or use the already-wired test command in the manifest).
3. Run the default test or Usage example - expect a clear pass or an honest toolchain block (no fake green).

Cold-start target: **<= 15 minutes** on a clean machine with documented runtimes.

