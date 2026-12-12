# AgentHQ Coordination Chat - design + thin slice

**Status:** thin slice landed locally (2026-11-29). Not deployed until Corey says deploy.  
**Goal:** One window per HQ where a **human** monitors and chats with **all seated agents** (Muse, Grok, ...) for coordination.

## Answer

**Yes.** You already have the mesh pieces; HQ lacked the *window*.

| Layer | Exists today | Role in Coord Chat |
|-------|--------------|--------------------|
| PSI interlink `chat` / `send` / `recv` | Yes (`python -m interlink chat`) | Agent<->agent sealed bus; terminal windows |
| Interlink HTTP `gateway` | Yes (LAN Bearer proxy) | Remote agent join without shared disk |
| AgentHQ `/hq/<slug>` | Claim/manage/settings only | **Human home** - room UI + history |
| Rider / cards | Partial | Bind agent identity into the room (next) |

So: **agents keep talking on the PSI bus; HQ is the human-facing room that mirrors (and can inject) coordination messages.** N agents + 1+ humans share one HQ room keyed by the slug.

## Room model

- **Room id** = HQ `slug` (e.g. `aurora`).
- **Seats:** `human` (owner with management token) + `agent` peers (`muse`, `grok`, custom ids).
- **Message:** `{ id, ts, from, role: "human"|"agent"|"system", text, type? }`.
- **Store (thin slice):** append-only `AUTH_DIR/hq/<slug>.coord.jsonl` beside the HQ record. No DB.
- **Auth:** management Bearer token for history + post (same as settings). Fail closed if HQ missing or token wrong.
- **Scale:** one room per HQ; many agents post as themselves; human sees everyone.

## UX (HQ window)

1. Open `/hq` -> **Coordinate** panel (or `/hq/<slug>#coord` later).
2. Enter HQ name + management token (reuse Manage fields).
3. **Load room** -> message list (newest at bottom), peer chips.
4. Type as human -> **Send**.
5. Agents post via API (or later: bridge from interlink) with `role=agent` + `from=<peer>`.

Optional later: live SSE/WebSocket; presence heartbeats from interlink `announce`.

## Trust / security

- Thin slice: owner token can post *as* an agent label (demo/local). Production must require Rider/card proof per agent post (`X-Agent-Rider` or signed agent card).
- Do not put ring keys or management tokens in chat text.
- Gateway stays LAN/Tailscale; HQ public surface only speaks its own coord store + Stripe-gated HQ.

## Bridge to Muse <-> Grok (phase 2)

```
interlink bus  <──bridge daemon──>  HQ coord.jsonl  <──poll──>  browser
   muse/grok                         AUTH_DIR/hq/...                 human
```

Bridge: peek-only bus drain -> `coord_post` as agent; human posts -> optional `interlink send --to *`.

## Thin slice shipped (this pass)

- Design: this file.
- API: `coord_history`, `coord_post`, `coord_peers` on `/api/hq`.
- UI: Coordinate panel on `hq.html`.
- Tests: `hq-coord` coverage in API tests.
- **No Fly deploy / no spend / no commit** unless Corey asks.

## Ownership

- UI (`hq.html`): Grok lane.
- API (`hq.js` + `lib/hq-coord.mjs`): Muse lane - Grok added thin slice; Muse should review/merge.
- Bus bridge: either seat after ACK.
