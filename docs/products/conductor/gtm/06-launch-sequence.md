# Conductor - launch sequence and approval gates (DRAFT)

Rule: a phase opens only when its gate evidence exists. No phase is
skipped because a date arrived.

## Phase 0 - Demo reproducibility (blocks everything)
Gate G0 (Corey verifies personally):
- Clean-machine run: `npm install && npm test && npm run dev` + `npm run seed`
  reproduces DEMO.md end-to-end. (psi goals.md still lists the user-side
  wrangler run as open - G0 is not met until that closes.)
- README/DEMO match observed behavior (test count, env defaults).
This GTM track's partial evidence: 52/52 node tests green against the
shipped `dist/` build (2026-11-28). That is necessary, not sufficient.

## Phase 1 - Private pilot (first 10 profiles, 01-*.md)
Gate G1 (Corey approves in writing): pilot one-pager final text, recipient
list of real people, exact outreach draft, timeline, price language
(default none). Only then may any draft in 05-*.md be sent - by Corey.
Exit evidence: per-pilot task counts, block/reject records, partner's
written supervision-effort verdict (04-*.md success gates).

## Phase 2 - Evidence-backed case notes
Gate G2: at least one pilot closes with all success gates observed AND the
partner consents in writing to be described (named or anonymized - their
choice). Case notes contain only observed counts and quoted-with-permission
statements. No consent -> no case note, however good the numbers look.
Landing-page draft (02-*.md) may add a proof block only from these notes.

## Phase 3 - Public listing / launch post
Gate G3 (Corey approves final copy + venue):
- G0 re-verified the same week; landing copy re-checked against
  00-capability-grounding.md line by line.
- Pricing, if any appears, is set by Corey from opened pricing sources at
  that time - modeled, never silently charged.
- Every external claim in listing copy carries an opened source
  (03-*.md sources section is the template).

## Standing prohibitions (all phases)
No invented customers/logos/testimonials/numbers | no external send by an
agent | no commits/deploys from GTM work | product-code gaps found during
pilots are filed as proposals to the conductor track, never patched here.
