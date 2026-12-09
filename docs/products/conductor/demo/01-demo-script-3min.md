# 01 - 3-minute live demo script

**Pacing:** 330 spoken words ~= 2:32 at ~130 wpm; clicks + 3 s poll waits fill 3:00. Verbatim lines are marked SAY.
**Pre-state (do not do on camera):** checklist `03` complete; `npm run dev` at
`http://localhost:8787`; `npm run seed` finished; panel on **Control panel** tab;
3 seeded tasks visible. Never re-seed mid-demo (asset write reloads the Worker
and wipes in-memory tasks - `seed-demo.mjs` lines 33-43).
**Honesty frame (keep):** pushes are *simulated* via the demo route; review,
approve/reject gating, merge, receipts, and the CuNi artifact are real code paths.

---

### Shot 1 - 0:00-0:20 - The problem (20s)
- **Screen:** Control panel, intent box empty, task feed with seeded tasks.
- **Clicks:** none. Presenter to camera, then gesture to panel.
- **Expected on screen:** Header "Conductor - You speak. Agents do the git."
- > SAY: "Agents now write code faster than humans can review it branch by branch. The bottleneck is supervising them safely. Conductor is that layer: you state an intent, an agent works in isolation, and nothing merges without review and your decision. Live:"

### Shot 2 - 0:20-0:50 - Speak an intent (30s)
- **Clicks:** (1) Click the intent textarea. (2) Type exactly:
  `Add a 0.5% fee to every order total` (3) Confirm repo select = `demo-shop`.
  (4) Click **Dispatch agents ->**.
- **Expected on screen:** New task card at top of "Agents at work": badge `open`,
  branch `agent/t-...`, meta "waiting for agent push". Detail pane shows the quoted intent.
- **API behind it:** `POST /api/intent` -> 201, `seat: local-operator`, EXACT `task:intent` receipt.
- > SAY: "One sentence. No branch commands, no remotes, no tickets to wire up. That created an isolated workspace on its own agent branch. Notice the status: open, waiting for an agent push. In this local demo the pushes are simulated, and I will say so plainly. The review, gating, and merge you are about to see are the real code."

### Shot 3 - 0:50-1:30 - Clean review -> one-tap merge (40s)
- **Clicks:** (1) Click the seeded task *"Add a 0.5% fee to every order total"*
  with badge `in review`. (2) Scroll detail: Review (heuristic) -> Diff vs main
  (`src/orders.py`). (3) Click **Approve & merge -> main**.
- **Expected on screen:** Before click: summary "1 file(s) changed...", diff shows
  `FEE_RATE = 0.0050`. After click (<=3 s poll): badge flips to `merged`;
  detail shows "Merged as `<commit>`."
- > SAY: "This agent already pushed. Before I ever saw it, an automatic review ran: what changed, how large, any warnings. This one is clean: one file, the fee constant and the total. My whole job is one decision. Approve and merge. Done. Merged to main, with a commit reference. That is the entire human interface: intent in, decision out, everything in between is supervised machinery."

### Shot 4 - 1:30-2:05 - The review refuses a secret (35s)
- **Clicks:** (1) Click seeded task *"Wire up the payments client"* (`in review`).
  (2) Point at findings: **block - `src/payments.py`: possible secret committed - do not merge until removed**.
  (3) Click **Approve & merge -> main** anyway. (4) Read the alert, dismiss it.
  (5) Click **Reject**.
- **Expected on screen:** Step 3 shows browser alert `approve failed: task ... has 1 blocking review finding(s)...` (HTTP 409; status stays `in review`).
  Step 5: badge flips to `rejected`; main never received `src/payments.py`.
- > SAY: "Now the important one. This agent committed what looks like a live API key. The review blocked it before merge. Watch: even if I try to approve it anyway, the system refuses. Fail-closed is not a policy document here, it is code. So I reject it in one click, and main stays clean. That refusal is the product."

### Shot 5 - 2:05-2:35 - CuNi EXACT proof (30s)
- **Clicks:** (1) Click tab **CuNi exactness**. (2) Scroll: CuNi source ->
  Verdict -> Emitted Python / Emitted JavaScript.
- **Expected on screen:** Verdict `status: EXACT`, `seats: py, js`, identical stdout:
  `0.5` / `0.0499` / `12.5`. Source is `examples/fee.cuni` (0.5% fee, `dec` fixed-point).
- > SAY: "Same fee, one level deeper. This program was written once in CuNi, emitted to Python and JavaScript, executed on both, and compared byte for byte. Verdict: EXACT. Identical output on both seats, or CuNi refuses to emit at all. I am showing you two seats proven here, not a slide about hundreds. Exact money math, no floating-point drift."

### Shot 6 - 2:35-2:52 - Receipts: who decided what (17s)
- **Clicks:** (1) Click tab **Platform**. (2) Scroll to **Platform receipts**.
- **Expected on screen:** Receipt cards newest-first including `task:approve` and
  `task:reject`, actor `local-operator`, status `EXACT`. (Evidence *download* is
  REQUIRES-BUILD - do not hunt for an Export button; there is none.)
- > SAY: "And every decision left a receipt: who acted, what action, what outcome. Approve, reject, intent: all recorded. If you must answer an auditor, you start here, not with chat history."

### Shot 7 - 2:52-3:00 - Close (8s)
- **Screen:** Stay on receipts; presenter to camera.
- > SAY: "Conductor: you speak, agents do the git, nothing merges unreviewed, and every decision leaves evidence. Try it locally. Thank you."

---

## Presenter guardrails

- Do **NOT** click ** Voice** - it only opens a "stretch goal" alert (`app.js`).
- Do **NOT** say "the agent is working live" for seeded pushes - say "simulated push, real review/gating" (Shot 2 line covers it).
- Do **NOT** quote "144 languages" from the old 5-min `DEMO.md` - this cut proves py+js.
- Do **NOT** promise an evidence export file, LLM review, or spend-cap button - all REQUIRES-BUILD (see README truth table). Spend-cap 402 is demoable only via terminal/API (spec `05` §4); keep it out of the 3-min panel flow unless the audience asks - then use the checklist fallback line verbatim.
- If any shot's expected screen does not appear within one 3 s poll cycle, switch to `03-demo-checklist.md` for that failure's exact fallback line. Do not improvise a success claim.
