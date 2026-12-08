# S093 - Dependabot triage weekly clear

As of **2026-12-07**. Twin: `S093-dependabot-triage.json` (100 open PRs inventoried via `gh search`).

## Counts

- **Open Dependabot PRs:** 100 (search page cap)
- **Buckets:** actions_major 36 | actions_patch 14 | runtime_major 20 | runtime_minor_patch 30
- **Hottest repos:** BlokVerse 24 | L33tVerse 14 | Agent-Rider 12 | SlidPhiLabs 7 | conductor 6 | warrant-swarm 6 | RiderVerse 6 | PCCVerse 6

## Policy (this week)

| Bucket | Decision |
|--------|----------|
| actions_patch | Queue merge when `ship_go` (push) |
| actions_major | Changelog skim, then `ship_go` |
| runtime_minor_patch | Queue after CI green + `ship_go` |
| runtime_major | **Hold** - no auto-merge |

Merges to `main` are treated as **push** -> blocked without `ship_go`.

## Clear meaning

Weekly triage **cleared** = inventory + decisions recorded. Execution of merges is a separate ship batch (pair with S098 security-deps review).

## Next ship batch candidates (when go)

1. SlidPhiLabs codeql-action 4.39.3 -> 4.39.5 (#160/#161) and docker action majors after skim  
2. Agent-Rider supabase-js patch (#122)  
3. Skip Stripe/Anthropic/React majors until owner review  
