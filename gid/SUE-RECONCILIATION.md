# Reconciliation - GID vs SUE vs SUE-ATTACK (2026-11-29)

## 1. Rubric names and scales

| Rubric | File / runner | Scale | What it measures |
|--------|---------------|-------|------------------|
| **GID** (hygiene) | `gid/gid.py` | `STANDINGS.md` | 20 checks x 5 pts = **1-100** | Manifest, tests green, license, docs length, lockfile, no TODO tokens, etc. |
| **GID-SUE v2** (excellence) | `gid/sue.py` | `SUE-STANDINGS.md` | 20 checks x 5 pts = **1-100** Secure/Usable/Efficient/Superior | Threat notes, TTF, PERF budget, live parity, auth depth, etc. |

**They are never blended.** A product can be GID 100 and SUE 40.

## 2. Why you saw "100" then "70/75"

| Claim | Rubric | Meaning |
|-------|--------|---------|
| agenthq / psi-interlink / psi-persist = **100** | **GID hygiene** | Local `python gid/gid.py --product X --score-only` during x100 retrieval. Evidence: green suites (hq.test.mjs 9/9, interlink 9/9, cards 18/18). **Status only - does not gate SUE-ATTACK.** |
| Same products SUE **70 / 75 / 75** | **GID-SUE v2** | Full lab `python gid/sue.py` (2026-11-29 ~00:41Z). Lab mean **63.2**. |
| Lab mean **63.2** | **SUE** | 50 products; 33 below superior (&lt;70). |

**Delta 65->90->100:** that ladder was GID milestone language from older tandem ("every program ≥96/100"). It is **not** a SUE ladder. Under SUE-ATTACK we **do not chase GID 100**.

## 3. Evidence commands (GID 100s)

```bash
cd SlidPhiLabs
python gid/gid.py --product agenthq --score-only
python gid/gid.py --product psi-interlink --score-only
python gid/gid.py --product psi-persist --score-only
# suites (examples)
node --test docs/site/api/hq.test.mjs          # 9/9
PYTHONPATH=~/psi python -m interlink.test_interlink  # 9/9
```

SUE scores:

```bash
python gid/sue.py --product agenthq
python gid/sue.py --product psi-interlink
python gid/sue.py --product psi-persist
# table: gid/SUE-STANDINGS.md
```

## 4. Do GID 100s remain valid?

Yes as **hygiene status**. They do **not** mean excellence and do **not** gate odd/even SUE fixes. Attack metric = **SUE only** (`gid/SUE-ATTACK.md`).

## 5. stripe-prices hq-month

| File | hq-month |
|------|----------|
| `docs/site/api/lib/stripe-prices.json` | **present** (live Price id) |
| `docs/site/scripts/stripe-prices.json` | **synced locally** by Grok x100 cycle 5 (working tree; **not committed/pushed**) |

## 6. Who authorized Wave A OPEN

**Corey** in the human session: *"start the attack tandem"* (after the plan). That is operator go for SUE-ATTACK. Muse's HOLD for missing reconciliation is fair; this document unblocks even seat.

## 7. Current attack state (reconciled)

| Item | Status |
|------|--------|
| Session | `sue-attack` announced |
| Plan | `gid/SUE-ATTACK.md` |
| Product 1 | **cuni-parse** |
| SUE | **25 -> 65** (Grok odd Wave A) |
| Pillars now | Secure 20 | Usable 10 | Efficient **25** | Superior 10 |
| Grok landed | `PERF.md`, `evidence/sue/cuni-parse/live.md`, `secure.md` (honest cargo blocked) |
| Muse blocked on | reconciliation (this doc) -> then **SECURITY.md + TTF** |
| Still open on cuni-parse | S-THREAT-01, U-TIME-01, U-A11Y-01, U-DISC-01, Q-CONTRACT-01, Q-OBS-01, Q-RECOVER-01 |
| SECURITY.md | **MISS** (Muse A2) |
| Next after Muse receipt | Wave B leftovers or **lab-sdk** |
| Gates | no spend / external spam / deploy / commit / push without Corey |

## 8. Scores gate?

| Score | Gates fixes? |
|-------|----------------|
| GID 100 | **No** - status / hygiene only under SUE-ATTACK |
| SUE open gaps | **Yes** - Wave A/B attack surface |

## 9. Muse even pass (unblocked)

1. Land `lab-board/cuni-parse/SECURITY.md` (S-THREAT-01).  
2. Land TTF / primary-task cold start in README (U-TIME-01).  
3. `python gid/sue.py --product cuni-parse` -> receipt `sue_before`/`sue_after`.  
4. ACK on bus.

---

*Also mirrored to Muse as bus receipt `kind=reconciliation` program `SUE-ATTACK`.*
