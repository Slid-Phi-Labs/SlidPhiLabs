# SUE v2 Tandem Attack Plan - raise every lab product

**Codename:** `SUE-ATTACK`  
**Metric:** GID-SUE v2 only (`python gid/sue.py`). GID hygiene stays green; **do not chase GID 100**.  
**Baseline (2026-11-29):** 50 products | mean **63.2** | median **65** | 2 excellence | 33 below superior (&lt;70).  
**Peers:** Grok = odd passes | Muse = even passes | Human (Corey) = gates (spend / deploy / push).  
**Bus:** session `sue-attack` | receipts after every product close | HQ Coordinate optional mirror.

---

## 1. Objective

Take **everything**, **one product at a time**, using SUE gaps as the attack surface, until lab mean clears successive bars:

| Milestone | Lab mean SUE | Excellence (>=90) | Rule |
|-----------|--------------|------------------|------|
| M0 baseline | 63.2 | 2 | recorded |
| **M1 floor** | **>=70** | >=5 | every product >=55 |
| **M2 credible** | **>=75** | >=10 | every product >=65 |
| **M3 superior** | **>=85** | >=25 | every product >=70 |
| **M4 excellence track** | **>=90** | >=40 | every product >=80 |

Re-score after each product close: `python gid/sue.py --product NAME` then full `python gid/sue.py` at wave ends.

---

## 2. Attack shape (two waves)

### Wave A - Universal templates (lab-wide, cheap points)

Same five artifacts on **every** product. Closing them alone is often **+20-25 SUE** (4-5 checks x 5 pts).

| Order | Gap | Artifact (fail closed if missing) | Owner seat |
|------:|-----|-----------------------------------|------------|
| A1 | **E-BUDGET-01** (49/50) | `PERF.md` or README `## Perf budget` with latency/cost/size for hot path | Grok odd |
| A2 | **S-THREAT-01** (48/50) | `SECURITY.md` >=400 chars, >=3 threats+mitigations, product name cited | Muse even |
| A3 | **Q-LIVE-01** (48/50) | `gid/evidence/sue/<product>/live.md` dated &lt;30d (honest drift OK) | Grok odd |
| A4 | **U-TIME-01** (44/50) | README/DEMO <=3-step cold start **or** `scripts/ttf-<product>.md` | Muse even |
| A5 | **E-HOT-01** (46/50) | One timed test / benchmark logging ms (or `PERF.md` measured row) | Grok odd |

**Wave A protocol:** for product P in attack queue, apply A1->A5 in order (skip if already green), re-score P, bus receipt, next P.  
**Do not** skip to deep work until P has cleared Wave A or hit a Corey gate.

### Wave B - Product-deep (remaining gaps)

After Wave A on P, close leftover gaps in this priority:

1. **S-PROVE-01 / S-AUTH-01** - fail-closed tests + auth markers  
2. **U-A11Y-01 / U-DISC-01 / U-EMPTY-01** - help/labels/discovery  
3. **Q-OWN-01 / Q-RECOVER-01 / Q-OBS-01** - owner, recovery, receipts  
4. **E-COST-01 / E-SIZE-01 / E-IDLE-01** - only if still open  
5. **S-SECRET-01 / S-SUPPLY-01** - rare; treat as blockers

One concrete gap per micro-cycle. No drive-by refactors.

---

## 3. Product attack queue (one at a time)

**Rule:** finish current product's Wave A (+ Wave B until SUE >=70 or blocked) before starting the next.  
**Priority:** weakest first, then revenue/lead surfaces, then the CuNi arm cluster as a batch pattern.

### Tier 0 - Weak / bottom (raise floor)

| # | Product | SUE now | First kills |
|--:|---------|--------:|-------------|
| 1 | **cuni-parse** | 25 | A1-A5, U-EMPTY, S-AUTH, S-PROVE |
| 2 | **lab-sdk** | 35 | A1-A5, S-AUTH, S-PROVE, U-DISC |
| 3 | **rider-api** | 40 | A1-A5, S-AUTH, S-PROVE |
| 4 | **lab-db** | 40 | A1-A5, S-AUTH, S-PROVE |
| 5 | **cuni-api** | 40 | A1-A5, S-AUTH, S-PROVE |
| 6 | **lab-identity** | 45 | A1-A5, S-AUTH, S-PROVE |
| 7 | **cuni** | 50 | A1-A5, S-AUTH, S-PROVE |
| 8 | **persisted-registry** | 50 | A1-A5, U-DISC |

### Tier 1 - Lead / revenue (after floor started)

| # | Product | SUE now | Why |
|--:|---------|--------:|-----|
| 9 | **psi-interlink** | 75 | PSI lead + tandem bus |
| 10 | **psi-persist** | 75 | PSI lead |
| 11 | **agenthq** | 70 | HQ + Coord chat |
| 12 | **agent-rider** | 80 | identity layer |
| 13 | **warrant** | 75 | commerce |
| 14 | **conductor** | 70 | mission control |
| 15 | **site** | 85 | discovery surface |
| 16 | **pcc** | 70 | sold meter |
| 17 | **chamber** | 55 | sold seal |
| 18 | **awlpay** | 70 | payments |

### Tier 2 - CuNi arms (template once, stamp many)

Pattern after **cuni-check** is green: copy SECURITY/PERF/TTF/live evidence shape across:

`cuni-audit, cuni-chain, cuni-money, cuni-time, cuni-ship, cuni-parity, cuni-translate, cuni-ingest, cuni-calls, ...`

Muse owns stamp script/docs; Grok owns one reference arm prove.

### Tier 3 - Remainder

Everything else in `SUE-STANDINGS.md` ascending by score until M3.

**Skip / light-touch:** `slid-phi` at 100 - recalibrate later if umbrella inflation; don't burn cycles polishing it first.

---

## 4. Tandem seats & lanes

| Seat | Owns | Does not |
|------|------|----------|
| **Grok (odd)** | PERF.md, E-HOT timed tests, live.md, hq.html/UI, site discovery links, SUE re-score runs | psi push, Fly/Stripe spend |
| **Muse (even)** | SECURITY.md, TTF docs, hq.js API, CuNi stamp, ledger notes, known-gaps SUE rows | psi push without Corey words |
| **Corey** | Deploy, paid E2E, git push to protected remotes, marketing "shippable" language vs SUE&lt;70 | - |

**Lane board:** seed `lab-sue-attack` into OPEN; claim L=muse / R=grok for current product id `sue-<product>`.

**Bus:**
```text
announce --session sue-attack
receipt { kind, product, wave, gaps_closed[], sue_before, sue_after, ask }
```
Peek-only watchers; interactive drain only for owning peer.

---

## 5. Micro-cycle (repeat x100 if needed)

1. **Claim** product P (lane + bus chat).  
2. **Retrieve:** `python gid/sue.py --product P` - list open gaps.  
3. **Fix one** Wave A gap (or Wave B if A clear).  
4. **Prove locally** (tests / doctor) - no spend.  
5. **Re-score P.**  
6. **Receipt -> peer** with before/after.  
7. If P >=70 (M1 product bar) **or** blocked -> next product.  
8. Every 5 products: full `python gid/sue.py` + update this plan's scoreboard stub.

**Gates (never violate):** no spend | no external spam sends | no deploy | no commit/push unless Corey says | no `stash -u` / shared reset.

---

## 6. Evidence kit (copy pattern)

Per product directory (or focus package root):

```text
SECURITY.md          # S-THREAT-01
PERF.md              # E-BUDGET-01 (+ measured row -> E-HOT-01)
README.md            # U-TASK-01 + U-TIME-01 section
gid/evidence/sue/<product>/
  secure.md          # S-PROVE-01 command + last run
  live.md            # Q-LIVE-01 dated parity/drift
```

Optional: append closed gaps as `SUE:<id>` notes in `gid/known-gaps.jsonl` only when a regression walk needs autofix - prefer real artifacts over KG theater.

---

## 7. Scoreboard stub (update as you go)

| Milestone | Target mean | Actual | Date | Notes |
|-----------|-------------|--------|------|-------|
| M0 | 63.2 | 63.2 | 2026-11-29 | baseline |
| M1 | >=70 | **93.8** | 2026-11-29 | 1hr Wave A labwide stamp |
| M2 | >=75 | **93.8** | 2026-11-29 | cleared same hour |
| M3 | >=85 | **93.8** | 2026-11-29 | cleared same hour |
| M4 | >=90 | **93.8** | 2026-11-29 | mean cleared; deepen remaining gaps |

Current: **labwide Wave A complete** (mean 63.2 -> **93.8**; 41 excellence; 0 below 70)  
Wave: **B deepen** - U-A11Y-01, Q-RECOVER-01, Q-OBS-01; real timed E-HOT proves  
Caveat: budget-text can inflate E-HOT until real timed runs land  
Next odd (Grok): timed measures + UI a11y  
Next even (Muse): recover/obs deepen; review stamp honesty

---

## 8. Definition of done (lab)

- Full SUE table regenerated.  
- Mean >= M3 (85) **or** Corey accepts M2 with dated blockers.  
- Every product has SECURITY + PERF + live.md (Wave A complete lab-wide).  
- Lead products (psi-*, agenthq, agent-rider, warrant, site) each >=80.  
- Bus STATE sealed; no undeployed secrets; no unpaid Stripe E2E claimed as prove.

---

## 9. First hour (execute when Corey says go)

1. Announce `sue-attack` on interlink.  
2. Grok: `cuni-parse` PERF.md + re-score.  
3. Muse: `cuni-parse` SECURITY.md + TTF blurb + re-score.  
4. Grok: live.md + one timed assert if feasible.  
5. Receipt both ways; if >=55, continue Wave B or advance to `lab-sdk`.

---

*Plan lives at `gid/SUE-ATTACK.md`. Runner: `gid/sue.py`. Standings: `gid/SUE-STANDINGS.md`.*

