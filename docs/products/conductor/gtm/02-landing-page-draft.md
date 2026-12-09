# Conductor - landing page copy DRAFT (copy blocks only, no site edits)

LABELED DRAFT - DO NOT PUBLISH. No testimonials, logos, metrics, or pricing
appear below because none exist yet. Claims trace to
00-capability-grounding.md.

## Hero
**You speak. Agents do the git.**
Type an intent - "add a 0.5% fee to every order" - and agents work in forked
workspaces while you watch every task, branch, and diff in one panel.
Your interface is intent in, decision out: one tap approves a change into
main, or rejects it.
[CTA: Run the local demo] [CTA: Read the code (Apache-2.0)]

## How it works (3 blocks)
1. **Dispatch.** One sentence becomes a task on its own branch. No git
   commands for the human - ever.
2. **Review.** Every agent push runs an automated review - diffstat, secret
   scan, TODO scan, size flags - before a human sees it. A blocked review
   blocks the merge.
3. **Decide.** Approve merges to main; reject closes the task. That's the
   whole UI.

## The differentiator
**CuNi exactness.** Conductor can emit a change through CuNi and return a
verdict: EXACT - byte-identical output across seats - or REFUSE, with the
diff. Generation agents give you code; Conductor gives you a proof-shaped
verdict on whether it behaves the same everywhere.

## Built for supervision
- Per-route agent identity: agents act under scoped rider tokens, and
  mutating routes can be set to fail closed without one.
- A receipt for every platform action, listable in the panel.
- The committed-secret case is in the demo: the review catches it, the
  merge blocks, rejection takes one click.

## Run it yourself (proof block, verbatim commands)
`npm install` -> `npm test` -> `npm run dev` -> open localhost:8787 ->
`npm run seed` for demo tasks. Nothing on this page asks for trust; the
repo is the evidence.

## Honest status block (keep until each item flips)
Conductor is an open-source reference platform (v0.1.0, Apache-2.0) built on
Cloudflare Workers + Artifacts. Voice input is a stretch hook, not a
shipped feature. Production extras (KV task store, Artifacts binding,
Workers AI review) are wired as options in the repo - the local demo runs
fully on the in-memory store.

## Footer CTA
Pilots are private and evidence-first. [Read the pilot one-pager] - no
public signup, no pricing page, until pilot evidence exists.
