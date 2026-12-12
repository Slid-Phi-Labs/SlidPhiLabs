# Email verify gate (before any blast)

**Rule (Corey 2026-12-08):** Accuracy over volume. Wrong inbox / "we'll pass it along" noise is worse than a shorter list. Do not guess `hello@`, `support@`, `team@`, or `partnerships@`.

## What went wrong (sandbox 75)

- Filled ~45 rows with "common public inbox" guesses without opening that company's contact/startups page.
- Result: hard bounces + auto-replies that the address is wrong or unmonitored, or "we'll forward to the right channel."

## Required before status can be `ready_to_send`

Every row needs **all** of:

1. **Source URL** - company page that literally shows the address (Contact, Startups, Partners, Press kit, or Privacy *only if* that page lists a partnerships/startups inbox - not a generic DPO as the primary ask).
2. **Inbox class** - one of:
   - `startups@` / startup program contact
   - `partnerships@` / partner / ISV / alliances
   - `enterprise@` / sales for partner eval (when startups page says email them)
   - Named BD / partnerships person with published work email
3. **Verified date** - YYYY-MM-DD the page was opened this session.
4. **MX or page check** - address appears on-page (screenshot or quote in `notes`); optional MX lookup. Guessed patterns = `no_email` or leave pending.

## Disallowed as primary send targets

- Guessed `hello@` / `hi@` / `team@` / `info@` without that exact string on the live page
- Generic `support@` for partnership asks (ticket queues / unmonitored)
- `privacy@` / `dpo@` / `security@` unless the ask is literally privacy/security
- Form-only programs with no published email -> `status=form_only`, apply manually; do not invent an inbox
- Re-using bounced addresses until a new verified inbox is found

## CSV columns (add if missing)

`email_source_url`, `inbox_class`, `verified_on`, `verify_notes`, `status`

Allowed `status` before send: `pending` -> `verified` -> `ready_to_send` -> (`sent` | `bounced` | `wrong_inbox_reply` | `forwarded_ack` | `form_only` | `no_email`)

## Contact ledger (anti-overload)

**SoT:** `CONTACT-LEDGER.csv` (+ notes in `CONTACT-LEDGER.md`).

Before adding anyone to a send wave:

1. Look up `contact_key` (email lowercased, or `linkedin:<slug>`, or `x:<handle>`).
2. If last touch was **within 30 days** on the same channel -> **skip** (default cool-down) unless Corey names an exception (reply, warm thread, or exact "follow up now").
3. If same **company** was hit in the last 14 days on any channel -> flag; prefer a different owner or wait.
4. After every send / bounce / wrong-inbox / pass-along reply -> **append a ledger row the same session** (who, when, channel, pack, subject, message_id, status).

Do not invent reply history. Status values on ledger rows mirror the verify gate (`sent`, `bounced`, `wrong_inbox_reply`, `forwarded_ack`, ...).

## Blast procedure

1. Build list with company + ask only.
2. Cross-check `CONTACT-LEDGER.csv` (cool-downs above); drop or defer overlaps.
3. Verify each email (gate above). Cap the wave to **verified count**, even if the ask was "50-75."
4. Show Corey a short table: company | email | source URL | inbox_class | verified_on | last_touch.
5. Send only after Corey says send.
6. Append every attempt to `CONTACT-LEDGER.csv` immediately.
7. Within 30-60 min: scan mailer-daemon; mark `bounced`; log wrong-inbox / pass-along replies as `wrong_inbox_reply` / `forwarded_ack` on both pack CSV and ledger.
8. No re-blast without go; replace failures with newly verified rows only.

## Prefer when email is weak

- Official startup / partner **form** (owner paste or headed fill) over a guessed mailbox
- Named person on LinkedIn InMail with confirmed composer header
- Skip the company rather than send to the wrong desk
