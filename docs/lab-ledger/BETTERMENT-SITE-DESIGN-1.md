# BETTERMENT-SITE-DESIGN-1 - visible chrome + home interface

**Date:** 2026-12-02  
**Surface:** `docs/site` (chrome + home)  
**Why:** Prior x27 pass changed prices/honesty on a branch; live Fly still served `chrome.js?v=50`, so the site looked unchanged. This loop targets design/wording/placement and **deploys**.

## Pass 0 - weak links (live)

1. **Deploy gap:** Branch had token meter; production HTML pinned `chrome.js?v=50` -> zero visible change.
2. **Hero CTAs buried the desk:** Primary button was "Buy PSI Meter"; ArN OS was slide #2 only.
3. **No token unit in the header/hero:** Lab meter peg (1 token = $0.01) invisible at first glance.
4. **Mission CTA drift:** "Claim AgentHQ - $29.99/mo" competed with the desk story.
5. **Prices strip:** Rider seats first; token packs and ArN Team missing from the strip.
6. **Encoding junk:** PowerShell writes left `` / `` mojibake in kickers and arrows.

## Passes applied

1. Hero rewrite -> "One desk..." + gold **Buy 10k tokens ($79)** + **Open ArN OS** as primary.
2. Token pill under kicker: `Lab meter | 1 token = $0.01`.
3. Chrome header: high-contrast ink/gold **Lab tokens** chip + teal **Buy tokens** (v=54 cache bust).
4. Mission CTAs -> Open ArN + Buy tokens (+ signup/products).
5. Prices strip leads with token packs + ArN Team + PSI.
6. Mojibake cleanup on home; all HTML chrome pins -> `?v=54`.

## Verify

- Hard-refresh https://www.slidphilabs.com/ after Fly deploy.
- Header shows Lab tokens chip + Buy tokens.
- Hero primary is Open ArN OS; gold Buy 10k tokens visible without scroll.

## Gates

Ship/deploy authorized by operator ("looks no different... make things betterment").
