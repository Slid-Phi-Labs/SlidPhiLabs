# Conductor - private pilot offer (DRAFT - nothing is offered until Corey approves)

## What a pilot is
A time-boxed, evidence-first trial of Conductor as the supervision layer
for agent-written changes, on ONE non-sensitive repository the pilot
partner chooses. No production data, no secrets beyond test fixtures.

## Scope (in)
- Conductor run locally or on the partner's own Cloudflare account from the
  public repo (Apache-2.0); partner keeps all infrastructure control.
- Their existing generation agent(s) push work; Conductor reviews and
  routes each change to a human approve/reject decision.
- Up to 3 joint working sessions: setup/demo, mid-pilot teardown,
  close-out evidence review.
- CuNi emit verdicts on pilot changes where the emit service is configured;
  where it is not, the endpoint's honest 501 behavior is shown, not hidden.

## Scope (out)
- No hosting of partner code by Slid Phi Labs. No production repositories.
- No compliance attestation (none exists). No SLA. No custom feature
  commitments - gaps are logged as evidence, not promised.

## Timeline (proposed; Corey sets real dates)
Week 0: approval + repo selection + local demo reproduced by partner.
Weeks 1-2: supervised changes flow through Conductor; receipts/reviews logged.
Week 3: close-out - joint read of the evidence; go / no-go / extend decision.

## Success gates (all must be observed, none assumed)
1. Partner reproduces the demo unaided (`npm test` green on their machine).
2. At least 5 real agent changes complete intent -> review -> human decision
   in Conductor (count from task list, not recollection).
3. At least 1 change is blocked or rejected on review evidence (proves the
   gate bites) - or the absence is recorded honestly as "gate untested".
4. Partner names, in writing, whether supervision effort went up, down, or
   sideways vs their current process. Any answer is a valid result.

## Pricing
Not set. No number - pilot or otherwise - may be quoted until Corey sets
one from sourced cost inputs (Workers/Artifacts pricing pages, opened at
quote time). The pilot's value exchange is evidence + a written close-out.

## What Corey must approve before ANY send (checklist - no partial sends)
[ ] This one-pager's final text.  [ ] The named recipient list (real people).
[ ] Timeline dates.  [ ] Any price/fee language (default: none).
[ ] The exact outreach draft from 05-outreach-drafts.md.
[ ] Confirmation the demo reproduces on a clean machine that week.
Until every box is checked, this document stays internal.
