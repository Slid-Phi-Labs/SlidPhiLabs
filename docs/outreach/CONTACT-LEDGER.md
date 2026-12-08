# Contact ledger

**File:** `CONTACT-LEDGER.csv`
**Purpose:** Detailed accounting of who we contacted, when, on which channel - so we do not overload the same desk.

## Columns

| Column | Meaning |
|--------|---------|
| `contact_key` | Stable id: lowercased email, or `linkedin:<slug>`, or `x:<handle>` |
| `company` | Org name |
| `person` | Named contact if known |
| `email` | Address when channel is email |
| `channel` | `email` | `linkedin_inmail` | `x_dm` | `form` | ... |
| `from_addr` | Usually `corey@slidphilabs.com` |
| `pack` | Wave / pack id (e.g. `sandbox-partnership-75`) |
| `subject_or_hook` | Subject or short hook |
| `sent_on` | YYYY-MM-DD |
| `message_id` | Gmail / thread id when known |
| `status` | `sent` | `bounced` | `wrong_inbox_reply` | `forwarded_ack` | ... |
| `notes` | Bounce text, pass-along, etc. |

## Cool-downs (default)

- Same `contact_key` + same channel: **30 days** before another outbound
- Same company (any channel): **14 days** - flag and prefer a different owner or wait
- Corey can override for an active reply thread or an explicit follow-up go

## When to write

Same session as the send or the reply classification. Pack CSVs stay the wave detail; the ledger is the cross-pack history.

Seeded 2026-12-08 from sandbox-75, AI VC-50 (sent/bounced), ArN acquisition (WorkOS/Stytch/Braintrust), Go.ai courtesy, Meta LinkedIn (Santosh + Mindy).

See also: `EMAIL-VERIFY-GATE.md`.
