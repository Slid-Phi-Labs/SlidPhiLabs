# Okta partnership workup - Slid Phi Labs (2026-12-07)

**Status of Charlie Webb thread: NOT READ.** The Gmail link points at the
Workspace mailbox (`corey@slidphilabs.com`); every vaulted password is
rejected there over IMAP, and the personal Gmail (searched INBOX/Sent/All
Mail, From + full-text) contains no Charlie Webb / Okta thread. Everything
below is grounded in live Okta product research (Dec 2026) + verified lab
state - Charlie-specific terms are listed as open questions in the last
section. Do not quote this doc externally until those are answered.

## The one-line pitch

Okta now proves **who asked** (Agent SSO: an XAA-supporting agent becomes a
first-class Universal Directory identity with short-lived governed tokens).
Slid Phi proves **what was allowed, done, and spent after that connection**:
attenuating mandates that cannot widen across agent->subagent hops, hard spend
caps, and signed replayable receipts. Complement, never compete:
**Okta identity at connection; ArN authorization + evidence during execution.**

Why this is timely (verified Dec 2026):

- Agent SSO GA 2026-08-24, included in core Okta SSO at no extra cost;
  Cross App Access (Identity Assertion Authorization Grant) is inside MCP
  as Enterprise-Managed Authorization (2025-11-25). The token still carries
  a person - connection consent, not execution bounds. That gap is our wedge.
- XAA ecosystem is scaling by named cohorts (25+ resource apps/MCP servers
  announced 2026-11-30; AI gateways like Aembit/TrueFoundry positioning as
  the enforcement layer). Cohort inclusion is a dated, askable thing.
- Okta for AI Agents (discover/onboard/protect/govern) + ISPM Agent
  Discovery (EA) need exactly what we emit natively: agent inventory,
  posture, and per-action evidence.
- Auth0 for AI Agents (Token Vault, async CIBA approval, Auth for MCP)
  covers customer-identity-shaped agents; our approval + warrant model maps
  onto CIBA instead of fighting it.
- OIN listing is free but gated: Integrator Free Plan org, SaaS +
  multi-tenancy mandatory, test account, config doc, support contact.

## What to push for (in order)

1. **XAA ecosystem inclusion** in the next cohort - ArN named as an XAA
   resource/MCP integration, with the joint claim: "XAA identity in,
   attenuated mandate + receipts out."
2. **Design-partner status** for Okta for AI Agents / ISPM Agent Discovery
   EA, with our agent-inventory + receipt feed as the test workload.
3. **Named humans**: partner manager, XAA/MCP technical contact, OIN review
   contact, Auth0-for-AI-Agents contact. No generic partner inbox.
4. **Sandbox access**: Integrator Free Plan org (self-serve) plus Okta for
   AI Agents / ISPM EA features enabled on a partner org.
5. **A dated pilot** (below) with written success criteria and a named
   Okta-side evaluator - not an open-ended "explore synergies."
6. **OIN fast-track guidance** for the AI-agents category: which listing
   types Okta wants first from us (SSO app, SCIM, Workflows connector,
   API service), and current review queue times.
7. **Co-marketing ladder tied to milestones**: directory listing ->
   reference architecture -> joint blog/webinar -> Oktane session, each
   unlocked by a shipped integration, not by fee.
8. **Roadmap briefings** under NDA: MCP enterprise-auth evolution, agent
   lifecycle APIs, governance evidence APIs, non-human identity roadmap.
9. **GovCloud path clarity**: how partners attach to Okta for Government
   deals; our angle is audit evidence, not IdP replacement.

Red lines (hold regardless of enthusiasm): no exclusivity, no IP assignment
or core-engine source escrow, no restriction on other IdPs, no invented
customer/revenue claims in any joint material, mutual brand approval, and
no spend commitment without Corey's per-item go.

## Integration map (concrete builds, honest readiness)

| # | Okta surface | Slid Phi asset today | Build | Ready? |
|---|---|---|---|---|
| 1 | OIDC SSO (OIN Wizard listing) | ArN has OIDC start/callback (local-mock mode) + OAuth AS metadata endpoints live | Wire real Okta OIDC into ArN OS login; multi-tenant org mapping | Days; endpoints exist |
| 2 | SCIM provisioning (OIN) | ArN workspace/member model; mandate revoke paths | SCIM server: users/groups -> workspace members; deprovision -> seat + mandate cascade-revoke | New build, 1-2 wks |
| 3 | **XAA / MCP Enterprise-Managed Auth** | ArN MCP JSON-RPC fail-closed 403 unauth (verified today); OAuth protected-resource metadata | Accept identity assertion grant; map Okta subject -> sponsoring human on the Rider seat; keep Warrant caps below the human token | Headline build |
| 4 | Agent SSO / Universal Directory | Rider seats (ES256 JWKS live on brand host) | Register ArN agents as UD identities with owner/sponsor/model/risk/budget attributes; complete JWKS dual-publish (known open item) | Partial; dual-publish is the known gap |
| 5 | Identity Governance (OIG) | PERsiST signed receipts; MandateChain grants API | Evidence export for access certifications: mandates as entitlements, receipts as review proof | API shape exists; mapping work |
| 6 | ISPM Agent Discovery (EA) | ArN seat registry, ops surfaces, meter scoreboard | Inventory/posture feed: agents, tools, last activity, spend, posture flags | Feed build on existing surfaces |
| 7 | Workflows connector (OIN Manager) | ArN HTTP APIs (grants, tokens, receipts) | Connector actions: issue/verify/revoke warrant, budget check, receipt fetch | API-service listing path |
| 8 | Auth0 Auth for MCP + Token Vault | ArN approvals model; x402/Stripe rails | Option B for customer-identity deployments: Auth0 user auth + Token Vault under Warrant caps; CIBA step-up for high-value calls | Design + spike |
| 9 | Event hooks / System Log | Tollkeeper deny paths; fail-closed gates | Okta deprovision/risk events -> ArN kill switch with measured time-to-deny | Webhook receiver build |
| 10 | CuNi exactness (differentiator) | Same-stdout-or-refuse across runtimes; suite green vs real compiler | Policy/config equivalence checks across Okta orgs and enforcement points for regulated buyers | Packaging, not core build |

## Ideas that better Okta's products (pitch these as contributions)

1. **Attenuation below the XAA token.** XAA answers "this user may connect
   this agent." It does not bound what the agent may do next, or what its
   subagents inherit. MandateChain gives non-widening delegation with
   budget decay (our recorded demo: 100¢ -> 40¢ -> 15¢) - propose it as the
   reference pattern for agent->subagent hops in the XAA ecosystem.
2. **Receipts, not logs, for governance.** Hash-chained, replayable,
   signed action receipts turn OIG access reviews from sampling logs into
   verifying proof - including spend and policy version per action.
3. **Spend as an identity attribute.** Per-agent budget caps enforced at
   the MCP/tool layer (hard deny at cap), metered in tokens pegged 1 =
   $0.01 - Identity meets FinOps for agents, which neither IdP nor
   gateways currently own end-to-end.
4. **Revocation propagation receipts.** Measure and prove time-to-deny
   from Okta deprovision -> gateway -> MCP server -> subagent. Nobody
   publishes this number; we can instrument it first.
5. **Exactness-or-refuse policy checks.** The same access rule evaluated
   in multiple runtimes must print the same decision or deployment is
   refused (CuNi) - a CI gate Okta partners could run before shipping
   policy changes.
6. **PQ-hybrid agent credentials.** Rider PQ Quad sentinels are live on
   ArN gates; long-lived audit trails are the harvest-now/decrypt-later
   surface. Offer the hybrid issue/verify pattern as an ecosystem draft,
   without NIST/FIPS claims we cannot make.

## Pilot proposal (propose this shape to Charlie)

- **Phase 0 (wks 1-2):** Integrator org; OIDC into ArN; SCIM spike;
  XAA assertion mapping design doc reviewed by Okta technical contact.
- **Phase 1 (wks 3-6):** four scripted scenarios on live ArN: (a) buy under
  cap passes, over cap denied with receipt; (b) Okta deprovision cascades
  to seat+mandate deny in under 60s, measured; (c) subagent widening
  attempt refused; (d) access-review evidence pack generated from receipts.
- **Phase 2 (wks 7-10):** OIN submissions (SSO first, then SCIM/Workflows),
  reference architecture draft, ISPM inventory feed.
- Success = scenario evidence + OIN verification pass, not slideware.
  Our stranger bench already scripts register->promo->ready->debit (9/9 on
  prod today); the pilot extends it with Okta in the loop.

## Our-side gaps Okta diligence will find (fix or pre-disclose)

- `@slidphi/sdk` unpublished (npm OTP pending - one owner sitting clears
  this plus two deprecations). SDK LICENSE says MIT from a concurrent prep;
  confirm that is the intended license before publishing.
- JWKS dual-publish incomplete; spl-agentrider signing-secret unify open.
- SCIM server and XAA assertion consumption are designs, not code yet.
- No SOC 2; security story today = public SECURITY docs, fail-closed
  evidence, test counts (site 960, ArN 175, TeachAid 419 - all re-run
  2026-12-07). Expect a security questionnaire; answer with evidence, not claims.
- Zero claimed customers/revenue. Keep that discipline in every Okta doc.

## Questions for Charlie (send verbatim once thread is in hand)

1. Which program is this exactly - Partner Connect tier, XAA ecosystem
   cohort, design partner, or OIN fast-track? What are its written criteria?
2. Who are the named partner-manager and XAA/MCP technical contacts?
3. Next XAA cohort date and what artifact gets us in (demo, spec
   conformance, customer reference)?
4. Can our partner org get Okta for AI Agents + ISPM Agent Discovery EA?
5. Security review requirements for listing/cohort: pen test, SOC 2,
   questionnaire depth, data-handling terms?
6. Commercial model: referral/co-sell compensation, marketplace fees,
   who owns the customer contract in a joint deal?
7. Any exclusivity, license, or IP terms hidden in the program agreement?
8. GovCloud: is there a partner path, and does evidence/audit tooling
   get evaluated differently there?
9. What proof would make Okta put engineering time against our pilot in
   Q1 - a named customer, a benchmark, or the scenario evidence above?

## Next 2 weeks (no-regret, before/without his reply)

- Get the thread (forward or Workspace app password into vault).
- Self-serve Integrator Free Plan org (free; not spend).
- Wire real OIDC into ArN login (replace local-mock), keep fail-closed.
- Publish @slidphi/sdk (owner OTP sitting; also clears 2 deprecations).
- Complete JWKS dual-publish; unify spl-agentrider secrets story.
- One-pager from this doc + 5-minute demo script on the stranger bench.
