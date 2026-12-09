# 02 - 60-second cut

**Pacing:** 108 spoken words ~= 0:50 at ~130 wpm; clicks fill 1:00. Same pre-state as `01`
(dev + seed done, Control panel open). One take, four shots. Cut, do not rush:
if time is short, drop Shot 4's scroll, never drop the "simulated push" honesty line.

### Shot A - 0:00-0:17 - Intent (17s)
- **Clicks:** Click seeded *"Add a 0.5% fee to every order total"* (`in review`). Show diff of `src/orders.py`.
- > SAY: "This is Conductor. A human stated one intent: add a half-percent fee to every order. An agent worked on its own branch. In this local demo the push is simulated; the review and gating are real."

### Shot B - 0:17-0:30 - Approve (13s)
- **Clicks:** Click **Approve & merge -> main**.
- **Expected:** Badge flips to `merged`, "Merged as `<commit>`."
- > SAY: "The review already ran: one file, clean. My job is one decision. Approve. Merged to main. Intent in, decision out."

### Shot C - 0:30-0:45 - Refuse the secret (15s)
- **Clicks:** Click *"Wire up the payments client"*. Point at **block - possible secret committed**. Click **Reject**.
- **Expected:** Badge flips to `rejected`. (Optional if rehearsed: click Approve first to show the 409 alert, then Reject - only if the 60 s budget still holds.)
- > SAY: "This agent committed an API key. The review blocked it, approval itself is refused in code, and rejecting takes one click. Main stays clean."

### Shot D - 0:45-1:00 - EXACT close (15s)
- **Clicks:** Click tab **CuNi exactness**. Frame the Verdict block.
- **Expected:** `status: EXACT`, `seats: py, js`, stdout `0.5 / 0.0499 / 12.5`.
- > SAY: "And the fee itself is proven exact: one CuNi program, Python and JavaScript, byte-identical output or it refuses. Conductor: you speak, agents do the git, nothing merges unreviewed."

## What the 60 s cut deliberately omits (do not squeeze in as claims)

- Live intent dispatch typing (use the seeded `in review` task instead).
- Platform receipts tab, spend-cap 402, evidence export - 402 is API-only and
  export is REQUIRES-BUILD; name them only in Q&A using `04`/`05`.
- Voice, LLM review, multi-language counts beyond py+js.
