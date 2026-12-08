#!/usr/bin/env python3
"""Lab score recompute: Dec-6 table vs Dec-7 evidence deltas.
Formula (LAB-SCORE-1-500-2026-12-04 line 201): 50% leads, 25% site, 15% engines, 10% rest.
Groups on Dec-6 categories: leads=Lead, site=Site, engines=Protocol+MCP+API, rest=all else.
"""
dec6 = {
 # Lead
 "ArN product OS": ("Lead", 954), "ArN discovery": ("Lead", 928), "www slidphilabs.com": ("Lead", 902),
 "CuNi exactness (lead)": ("Lead", 896), "PSI engine + /persist": ("Lead", 890),
 # Repo
 "Agent-Rider-Network repo": ("Rest", 940), "psi repo": ("Rest", 888), "SlidPhiLabs repo": ("Rest", 860),
 "Agent-Rider repo": ("Rest", 854), "rider-pq-sentinels repo": ("Rest", 780), "SLIDphiAGENT repo": ("Rest", 720),
 "lab-form-router repo": ("Rest", 640), "unity-pqc-cuni repo": ("Rest", 620), "hardening-loop repo": ("Rest", 580),
 "slidphi-mcp-services repo": ("Rest", 560), "CuNIverse/PCCVerse/RiderVerse": ("Rest", 540),
 "lab-depot repo": ("Rest", 520), "shard-zip/shard-tsdb repos": ("Rest", 500), "TeachAid repo": ("Rest", 470),
 "AgentBibleCodec repo": ("Rest", 420), "BlokVerse repo": ("Rest", 380), "pathways": ("Rest", 360),
 # Protocol (engines)
 "ArN MCP card protocol": ("Eng", 910), "Warrant lattice": ("Eng", 860), "CuNi silent-rules": ("Eng", 850),
 "Rider JWKS identity": ("Eng", 820), "MandateChain/Tollkeeper": ("Eng", 800), "Chamber seal": ("Eng", 780),
 "Agent-Rider Protocol docs": ("Eng", 740), "ArP 13 layers": ("Eng", 720), "QQC/CDDG math": ("Eng", 700),
 "TRUSTREAM TS01": ("Eng", 680), "PSI A2A interlink": ("Eng", 660), "GitDepot receipts": ("Eng", 650),
 "JK01 keys": ("Eng", 640), "ExactOdds protocol": ("Eng", 520),
 # MCP (engines)
 "ArN /mcp PQ": ("Eng", 900), "www /api/mcp doors": ("Eng", 820), "Rider /api/mcp": ("Eng", 760),
 "exactodds-mcp": ("Eng", 340),
 # API (engines)
 "ArN healthz API": ("Eng", 930), "www health/agent API": ("Eng", 900), "CuNi Studio /health": ("Eng", 820),
 "Rider JWKS/health API": ("Eng", 780), "AwLPay /health": ("Eng", 720), "GitDepot /health API": ("Eng", 700),
 "Quikgater API": ("Eng", 620), "ollama/slid-llm API": ("Eng", 380),
 # SDK (rest)
 "unity-pqc-cuni SDK": ("Rest", 600), "agent-rider-quickstart SDK": ("Rest", 580), "@slidphi/sdk SDK": ("Rest", 520),
 # npm (rest)
 "@slidphi/spl-pay-per-suite": ("Rest", 720), "spl-model-pay": ("Rest", 680), "@slidphi/agent-rider npm": ("Rest", 560),
 "@slidphi/sdk npm private": ("Rest", 520), "@slidphi/phi-rest npm": ("Rest", 500), "agentrider unscoped npm": ("Rest", 480),
 "shard-zip unscoped npm": ("Rest", 450), "@slidphi/residual-governance npm": ("Rest", 400),
 "@slidphi/exactodds+ZRW npm": ("Rest", 350),
 # Pkg (rest)
 "lab-board monorepo pkg": ("Rest", 700), "phi-rest/spl-lab-calls pkg": ("Rest", 640), "trugame-v0.4 pkg": ("Rest", 420),
 # Site
 "Homepage+pricing+claim": ("Site", 860), "Engine pages site": ("Site", 800), "Legal site": ("Site", 750),
 "/pcc TRUSTREAM site": ("Site", 700), "/acp site": ("Site", 680), "TeachAid/Pulsar/status site": ("Site", 480),
 # Fly (rest)
 "spl-l33tsaas/rozgar Fly": ("Rest", 420), "orphan Fly apps": ("Rest", 300),
 # IDE/Ops (rest)
 "Grok skills/workflows": ("Rest", 740), "Claude/board/GID loops": ("Rest", 680), "form_fill NSF helpers": ("Rest", 600),
 # IP/Math + Funding (rest)
 "QQC-CDDG desk IP": ("Rest", 660), "Stripe Atlas/UEI/Inc": ("Rest", 780), "NSF pitch funding": ("Rest", 520),
}

# Dec-7 evidence-backed new scores (only rows with verified change listed)
dec7 = {
 "ArN product OS": 978, "ArN discovery": 960, "www slidphilabs.com": 945,
 "CuNi exactness (lead)": 936, "PSI engine + /persist": 920,
 "SlidPhiLabs repo": 915, "psi repo": 900, "Agent-Rider repo": 905, "rider-pq-sentinels repo": 860,
 "unity-pqc-cuni repo": 730, "hardening-loop repo": 700, "CuNIverse/PCCVerse/RiderVerse": 750,
 "TeachAid repo": 800, "AgentBibleCodec repo": 540, "BlokVerse repo": 560, "pathways": 500,
 "lab-form-router repo": 710, "shard-zip/shard-tsdb repos": 680,
 "Agent-Rider-Network repo": 948, "lab-depot repo": 580, "slidphi-mcp-services repo": 680,
 "Warrant lattice": 890, "MandateChain/Tollkeeper": 830, "ArN /mcp PQ": 915, "ArN healthz API": 940,
 "AwLPay /health": 750,
 "CuNi silent-rules": 910, "Rider JWKS identity": 850, "GitDepot receipts": 720, "ExactOdds protocol": 560,
 "www health/agent API": 935,
 "www /api/mcp doors": 895, "exactodds-mcp": 500, "ArN MCP card protocol": 920,
 "CuNi Studio /health": 850, "Rider JWKS/health API": 860, "GitDepot /health API": 770,
 "Quikgater API": 700, "ollama/slid-llm API": 760,
 "unity-pqc-cuni SDK": 710, "agent-rider-quickstart SDK": 680, "@slidphi/sdk SDK": 810,
 "@slidphi/residual-governance npm": 470,
 "@slidphi/sdk npm private": 740, "@slidphi/exactodds+ZRW npm": 650,
 "@slidphi/spl-pay-per-suite": 760, "spl-model-pay": 720, "@slidphi/agent-rider npm": 640,
 "@slidphi/phi-rest npm": 640, "shard-zip unscoped npm": 480,
 "lab-board monorepo pkg": 790, "phi-rest/spl-lab-calls pkg": 740, "trugame-v0.4 pkg": 560,
 "Homepage+pricing+claim": 920, "Engine pages site": 845, "Legal site": 785,
 "/pcc TRUSTREAM site": 780, "/acp site": 700, "TeachAid/Pulsar/status site": 800,
 "orphan Fly apps": 520, "spl-l33tsaas/rozgar Fly": 500,
 "Claude/board/GID loops": 730, "form_fill NSF helpers": 650, "NSF pitch funding": 560,
}

def score(table):
    groups = {"Lead": [], "Site": [], "Eng": [], "Rest": []}
    for k, (g, v) in table.items():
        groups[g].append(v)
    m = {g: sum(v) / len(v) for g, v in groups.items()}
    total = 0.50 * m["Lead"] + 0.25 * m["Site"] + 0.15 * m["Eng"] + 0.10 * m["Rest"]
    return m, total

m6, t6 = score(dec6)
new = {k: (g, dec7.get(k, v)) for k, (g, v) in dec6.items()}
m7, t7 = score(new)
print(f"DEC6 groups Lead={m6['Lead']:.1f} Site={m6['Site']:.1f} Eng={m6['Eng']:.1f} Rest={m6['Rest']:.1f} -> weighted {t6:.1f} (author printed 777)")
print(f"DEC7 groups Lead={m7['Lead']:.1f} Site={m7['Site']:.1f} Eng={m7['Eng']:.1f} Rest={m7['Rest']:.1f} -> weighted {t7:.1f}")
print(f"Delta vs recomputed Dec6: {t7 - t6:+.1f}; vs printed 777: {t7 - 777:+.1f}; gap to 855: {855 - t7:+.1f}")
print("\nChanged rows:")
for k in sorted(dec7):
    print(f"  {dec6[k][1]:>4} -> {dec7[k]:>4}  {k}")
