# Security notes - lab-board/cuni (silent-rules)

Product: **`@slidphi/cuni-silent-rules`** (`lab-board/cuni`). Pure local library: scans source text for silent money/time/crypto float hazards. No network, no auth, no mutate API.

## Threats and mitigations

1. **False confidence** - treating a clean scan as proof the program is exact.  
   *Mitigation:* rules are heuristic pattern checks only; they do not replace `cuni check` / exactness. Documented in README.

2. **Bypass patterns** - `bigint`, `Decimal`, nullish->`[]`, or timezone-shifted dates that look "clean" to the scanner.  
   *Mitigation:* keep tests for known bypasses; expand corpus when a bypass is found; never claim complete coverage.

3. **Supply-chain** - compromised `node_modules` if this package is ever published.  
   *Mitigation:* package is `private: true`; lockfile present; no runtime deps beyond Node's test runner.

4. **Source exfil via logging wrappers** - callers logging full source next to scan results.  
   *Mitigation:* library itself logs nothing; callers should hash source (see cuni-parse SECURITY) if they emit receipts.

5. **Prove theater** - claiming EXEC green without `npm test`.  
   *Mitigation:* `npm test` (`node --test silent-rules.test.mjs`) is the local prove; record duration in PERF.md.

## Auth path

None. There is no HTTP surface and no credentials. If a future CLI/service wraps this package, that wrapper must fail closed without auth for any mutate path.

## Owner

Lab board / CuNi silent-rules. Support: corey@slidphilabs.com
