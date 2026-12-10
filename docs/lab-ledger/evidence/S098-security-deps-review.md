# S098 - Security deps branches reviewed

Review **2026-12-07** (gh). Merges still need `ship_go`.

## Nov 2026 `security/deps-2026-11` cohort

| PR | State | Notes |
|----|-------|-------|
| L33tVerse #21 | **MERGED** | next bump; critical/high cleared |
| great-agentic-olympiad #13 | **MERGED** | wsoap critical/high |
| BlokVerse #27 | **OPEN** | still on `security/deps-2026-11` - merge when go |
| rozgar #1, qr-compressor #2, slidphi-mcp-services #3, nebius-nvidia-entry #10, HonorAnchor #7 | **N/A** | repos not under `Slid-Phi-Labs/` (or renamed/moved) - drop from org checklist |

## Core product deps (open - triage aligned with S093)

### SlidPhiLabs
Dependabot open: codeql 4.39.5 (#160/#161), docker login/buildx 3->4 (#156/#158), symfony/reprise (#157/#159), release-drafter (#113).

**Decision:** actions_patch/codeql -> merge-when-ship_go; docker majors -> skim then go.

### Agent-Rider
Open bumps include supabase-js patch (#122), stripe major (#121), anthropic major (#120), react multis (#104/#119), node 20->26 (#98), setup-node 7 (#101), trivy (#97), codeql pin moves (#99/#100/#103).

**Decision:** hold runtime majors (stripe/anthropic/react/node); queue supabase patch + actions after CI.

### Agent-Rider-Network
No open dependabot/security PRs observed.

### psi
codeql 3->4 (#7/#8), checkout 4->7 (#5) - actions majors; hold for skim + go. SECURITY.md gap PR #1 still open (docs).

## Leftover advisories (from prior audit memory)

- blokz: moderates without published fix (farcaster/solana stack).
- wsoap: minimatch ESM break if forced.

## Verdict

**Reviewed.** Merge backlog is inventoried; only L33tVerse #21 + olympiad #13 closed from the Nov security branch set. Remaining opens intentionally unmerged pending `ship_go`.
