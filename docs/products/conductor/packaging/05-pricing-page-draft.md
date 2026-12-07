# 05 — Pricing page draft (DRAFT COPY — do not publish as live prices)

> Draft for review. Prices are modeled (2026-11-28) and are not available for purchase. No checkout links. No customer logos or testimonials (none claimed).

---

# Conductor pricing

Mission control for agent work where every action carries a receipt: intents become tasks, code emissions are exact or refused, and evidence exports verify offline.

## Pilot — private deployment

**$2,500 / month** (modeled), 3-month pilot, in your Cloudflare account.

- 5 operator seats; unlimited read-only viewers
- Tasks + CuNi exactness verdicts (EXACT, or REFUSE with the diff)
- 5,000 verified actions / month included
- 10 evidence-pack exports / month included
- CuNi arm calls metered at catalog cents (check 10c, seats 2c, emit 25c, ingest 25c)

## Team

**$49 / operator seat / month** (modeled), minimum 3 seats. Viewers free.

- Everything in Pilot, pooled allowances: 2,000 verified actions per seat-month
- $10 per seat-month of CuNi arm credit, pooled
- 50 evidence-pack exports / month included
- Rail feed annotations and harness recording

## Enterprise-Gov

**Custom annual** (modeled floor $30,000 / year). Contact required; nothing self-serve.

- Buyer-account deployment, identity required on every mutating action
- Contract-defined seat fan-out, retention, and evidence-export pools
- EU AI Act / DORA candidate control mapping shipped with the evidence pack — a mapping aid, not a conformity assessment

## How metering works (plain language)

You pay for operator seats, then for what the system proves: verified actions (each one leaves a receipt), CuNi arm calls, and evidence exports. Reads and status feeds are free. When a cap refuses an action, the refusal itself is receipted — you can audit what did not happen, too.

## FAQ (draft)

**Is this live?** No. This page is a pricing draft; there is no checkout and no charge.
**What counts as a verified action?** Any state-changing call that produces a Conductor receipt (task intent/approve/reject, CuNi emit verdict, harness/evidence records, rail annotations).
**What does REFUSE mean?** CuNi emissions must be byte-identical on every seat or they are refused with a diff. Refusals are receipted at half rate in this model.
**Do you claim compliance?** No. The evidence pack maps controls to artifacts candidly (including GAP/PARTIAL rows); it is not legal advice or a certification.

---

Internal note: publish only after (1) receipt persistence lands (metering gap #1), (2) emit-service + review-model unit costs are measured (cost floor), (3) anchor prices are re-opened and re-dated.
