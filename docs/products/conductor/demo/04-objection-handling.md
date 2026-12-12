# 04 - Objection-handling card

Each card: the 15-second answer, the demo click that proves it, and what **not**
to claim. No competitor pricing, benchmarks, or customer claims are asserted -
no external source was opened for this pack, so none may be quoted from it.
If a prospect asks for a sourced market comparison, that is a follow-up
deliverable, not an improvised number.

---

## 1. "Why not Copilot / Devin / [coding agent]?"

**Say (15 s):** "Use them - Conductor is not another coding agent competing to
write the code. It is the layer where any agent's work lands: isolated
workspace, automatic review, a human approve-or-reject gate that fails closed,
and a receipt for every decision. Agents generate; Conductor governs whether
generation becomes `main`."

**Prove it (click):** Payments task -> **Approve** -> 409 alert (blocked in code,
`tasks.ts`), then **Reject**. Then Platform tab receipts (`task:reject`).

**Grounding:** Task lifecycle `open -> in_review -> merged|rejected`
(`src/tasks.ts`); heuristic review on every push (`src/review.ts`); seat-bound
receipts on intent/approve/reject (`src/index.ts`, `platform.test.mjs`).

**Do NOT say:** that Conductor replaces, outperforms, or is cheaper than any
named tool; that a specific named agent is integrated today. Current demo
pushes are simulated (`/api/demo/push`); production push handling exists as
`POST /api/tasks/:id/push` + Artifacts queue consumer in `src/index.ts`, but a
named-vendor integration is **REQUIRES-BUILD** until demonstrated with that vendor.

**If pushed - "so I still pay for agents?"** Say: "Yes. Bring your own agents.
What you stop paying in is unreviewed merges and un-auditable decisions."
(Qualitative workflow claim only; attach no dollar figure.)

---

## 2. "Is this just a dashboard?"

**Say (15 s):** "A dashboard shows you state. This enforces transitions. Try to
merge an unreviewed or blocked task and the server refuses - the button cannot
talk it into merging. The panel is just the thinnest possible window onto
fail-closed state machinery and an exactness verdict."

**Prove it (click, in order):**
1. README task (`open`, never pushed) has **no** Approve button at all (`app.js` renders actions only for `in_review`) - and the API still 409s if called directly.
2. Payments task Approve -> 409 alert, status unchanged, `main` untouched.
3. Fee task Approve -> `merged` + mergeCommit; Platform tab gains a `task:approve` EXACT receipt.

**Grounding:** `approve()` refuses non-`in_review`, unreviewed, blocked, and
empty-diff tasks with 409 (`src/tasks.ts`); tests: "approve refuses open /
blocking / rejected tasks" (`tasks.test.mjs`, in the 52-test green run).

**Do NOT say:** "real-time" (panel polls every 3 s, `app.js`); "AI review"
without qualification - default review is deterministic heuristic; the LLM
summary is an unbound hook (`llmSummary=null`, **REQUIRES-BUILD** binding).

---

## 3. "Who owns liability when an agent merges something bad?"

**Say (15 s):** "The human who approved it - and Conductor's job is to make that
answerable instead of vague. Nothing merges without a named seat's approve
action, blocked findings cannot be approved at all, and every intent, approve,
and reject leaves a receipt with actor, action, and outcome. Liability follows
the recorded decision, and the record exists."

**Prove it (click):** Platform tab -> Platform receipts: `task:intent`,
`task:approve`, `task:reject` with actor `local-operator` in this local demo.
Evidence tab -> only `evidence:` verify receipts are surfaced there (filtered,
`src/index.ts`).

**Grounding:** Every mutating route resolves an ArN seat (`resolveSeat`) and
records a receipt (`receiptForAction`); `ARN_AUTH_REQUIRED=true/1` fail-closes
anonymous mutation with 401 while reads stay open (`platform.test.mjs`).
`GET /api/receipts`, `GET /api/evidence/packs` are the read paths today.

**Honest limits (state if asked, do not bury):**
- Local demo actor is the anonymous `local-operator` seat; named human identity requires rider tokens + `ARN_AUTH_REQUIRED` in a real deployment.
- Receipts in the local demo live in memory (`PlatformLog`/`MemoryStore`) - durable, tamper-evident retention for a customer deployment is **REQUIRES-BUILD** (KV/Artifacts bindings are commented out in `wrangler.toml`).
- One-click evidence **export** is **REQUIRES-BUILD** (JSON read APIs exist; no bundle/download).
- This card is a product-accountability answer, **not legal advice**; contract liability is for the parties' agreement.

**Do NOT say:** "audit-proof", "compliant", any certification, or that receipts
are cryptographically chained - `receiptForAction` uses the local
`judgeEmission` EXACT-by-construction path for platform actions (`src/index.ts`);
do not oversell it as an external attestation.

---

## 4. Bonus deflections (one line each, all code-true)

| Asked | Answer |
|---|---|
| "Does it work with my repo?" | "The demo seeds `demo-shop` in MemoryStore. A customer repo path needs the Artifacts binding wired - **REQUIRES-BUILD** for your repo until we run it together." |
| "What stops runaway agent spend?" | "At the CuNi emit API, fan-out over the seat cap (default 4) is refused with HTTP 402 and a REFUSE receipt - tested, API-only today, panel control **REQUIRES-BUILD**." |
| "Can I talk to it by voice?" | "Not yet. The Voice button is a labeled stretch hook that opens an explanatory alert. Text intent is the real input today." |
| "How many languages, really?" | "In what I just showed: Python and JavaScript, byte-identical. I will only claim seats I can run in front of you." |
