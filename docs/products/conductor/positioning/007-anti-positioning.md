# 007 - Anti-positioning: who should NOT buy (adopt)

Status: DRAFT. Saying no early is positioning. Each "no" is tied to code.

## Do not adopt Conductor if you...

1. **Want a better code generator or editor.** Conductor writes no code and
   has no editor; buy/keep a generation tool (cycle 005) and, if needed,
   govern it separately.
2. **Are one developer with one agent on one laptop.** The overhead of
   seats, caps, and receipts buys you nothing a local diff review doesn't.
3. **Want full autonomy with no human gate.** Conductor is built the other
   way: `approve()` refuses unreviewed/blocked/empty work. Removing the gate
   removes the product.
4. **Need a production multi-tenant SaaS today.** This is 0.1.0: in-memory
   store by default, optional KV/Artifacts wiring, one manual `wrangler
   login` for deploy (README). Pilot it; do not bet a fleet on it.
5. **Need instant revocation.** Documented lag: the public rider verify path
   checks signature/issuer/expiry only (K-05), so a revoked rider works
   until expiry - 15m default, up to 24h, 10-year for permanent seats
   (`arn.ts`, README). If that is unacceptable, that is a blocker, not a
   roadmap footnote - say so before any pilot.
6. **Will run it with auth off and call it governance.** Without
   `ARN_AUTH_REQUIRED=true`, mutations bind the anonymous local seat. The
   governance story is only true with seats enforced.
7. **Expect the LLM review to always run.** It is a hook: no AI binding ->
   heuristic review stands alone, openly (`review.ts`).
8. **Expect voice input.** Marked *stretch*; the text path is the product.
9. **Need CuNi proof for arbitrary existing codebases.** EXACT/REFUSE covers
   CuNi emissions judged by `judgeEmission()`; it does not retro-prove code
   written outside CuNi.

## The honest "yes, if" that remains

A small team already running multiple generators, willing to pilot 0.1.0
with seats enforced, that values a fail-closed merge gate and receipts over
raw generation speed.
