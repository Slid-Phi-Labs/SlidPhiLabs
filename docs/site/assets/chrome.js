/** One header, footer, one logo - every page. */
(function () {
  const NAV = [
    ["/pquec", "PqueC"], ["/pcc", "PCC: Mosaic"],
    ["https://spl-arn.fly.dev/", "Agent Rider Network"], ["/persist", "PSi"],
    ["/explore/slid-llm/", "Slid-llm/FAQ chatbox"],
  ];
  const MORE = [
    ["/products", "All products"],
    ["/docs", "Docs"],
    ["/wiki", "Wiki"],
    ["/agents", "Agents"],
    ["https://spl-arn.fly.dev/", "Agent Rider Network"],
    ["/hq", "AgentHQ"],
    ["/rider", "Agent-Rider"],
    ["/warrant", "Warrant"],
    ["/atlas", "ATLAS"],
    ["/loops", "Measured Loops"],
    ["/tollkeeper", "Tollkeeper"],
    ["/persist", "PSi"],
    ["/chamber", "Chamber"],
    ["/cuni", "CuNi"],
    ["/pcc", "PCC: Mosaic"],
    ["/trustream", "TRUSTREAM"],
    ["/awlpay", "AwLPay"],
    ["/quikgater", "Quikgater"],
    ["/lab-pass", "Lab Pass"],
    ["/silesia", "Silesia"],
    ["/mcp-service", "MCP"],
    ["/about", "About"],
    ["/press", "Press"],
  ];
  const LOGO = "/assets/brand/sp-logo-120.png";
  const LOGO_2X = "/assets/brand/sp-logo-240.png";


  function path() {
    let p = location.pathname;
    if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
    return p || "/";
  }

  function header() {
    const here = path();
    const links = NAV.map(([href, label]) => {
      const cur = href === here || (href !== "/" && here.startsWith(href));
      return `<a href="${href}"${cur ? ' aria-current="page"' : ""}>${label}</a>`;
    }).join("");
    const more = MORE.map(([href, label]) => {
      const cur = href === here || (href !== "/" && here.startsWith(href));
      return `<a href="${href}"${cur ? ' aria-current="page"' : ""}>${label}</a>`;
    }).join("");
    return `<a class="spl-skip" href="#main">Skip to content</a>
    <div class="spl-top">
    <header class="spl-header" role="banner">
      <div class="bar">
        <a class="spl-brand" href="/" aria-label="Slid Phi Labs home">
          <img src="${LOGO}" srcset="${LOGO} 1x, ${LOGO_2X} 2x" width="62" height="54" alt="Slid Phi Labs"/>
          <span>Slid Phi Labs</span>
        </a>
        <button class="spl-nav-toggle" type="button" aria-expanded="false" aria-controls="spl-nav" aria-label="Menu"></button>
        <nav class="spl-nav" id="spl-nav" aria-label="Primary">${links}<details class="spl-drop"><summary>Products A-Z</summary><div class="spl-drop-menu">${more}</div></details><span data-spl-auth></span><a class="spl-token-meter" id="splTokenMeter" href="/pricing#token-ladder" title="Token ladder: $20 buys 2,100, up to $60 buys 7,500"><span class="spl-token-count" data-spl-token-count>Lab tokens</span></a><a class="spl-claim-cta" href="/claim" title="Pilot trial SPL-ArN-pilot2026 - $20 tokens once">Claim $20</a><a class="spl-buy-cta" href="/pricing#token-ladder">Buy tokens</a></nav>
      </div>
    </header>`;
  }

  function formatTokens(n) {
    const t = Math.max(0, Math.round(Number(n) || 0));
    const dollars = (t / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
    return t.toLocaleString("en-US") + " tokens (" + dollars + ")";
  }

  async function paintTokenMeter() {
    const el = document.querySelector("[data-spl-token-count]");
    if (!el) return;
    // Expose for claim widget refresh after redeem.
    let bal = null;
    try {
      const cached = localStorage.getItem("spl_meter_tokens");
      if (cached != null && cached !== "" && Number.isFinite(Number(cached))) bal = Number(cached);
    } catch { /* ignore */ }
    // Prefer live ArN balance when the desk session is present (CORS * on spl-arn).
    try {
      const arnTok = localStorage.getItem("arn_token");
      if (arnTok) {
        const r = await fetch("https://spl-arn.fly.dev/api/tokens/balance", {
          headers: { Authorization: "Bearer " + arnTok },
          cache: "no-store",
        });
        if (r.ok) {
          const j = await r.json();
          if (j && (j.meter_unlimited || j.unlimited)) {
            el.textContent = "inf tokens";
            el.closest(".spl-token-meter")?.setAttribute("data-unlimited", "1");
            return;
          }
          if (typeof j.balance === "number") bal = j.balance;
        }
      }
    } catch { /* ArN unreachable - keep cache / placeholder */ }
    if (bal == null) {
      el.textContent = "Lab tokens | Buy";
      return;
    }
    try { localStorage.setItem("spl_meter_tokens", String(bal)); } catch { /* ignore */ }
    el.textContent = formatTokens(bal);
  }

  function footer() {
    return `<footer class="spl-footer" role="contentinfo">
    <div class="inner">
      <div class="spl-foot-brand">
        <img src="${LOGO}" srcset="${LOGO} 1x, ${LOGO_2X} 2x" width="74" height="64" alt="Slid Phi Labs"/>
        <p>We are Agentic Ops.</p>
      </div>
      <div>
        <h4>Agents</h4>
        <a href="https://spl-arn.fly.dev/">Agent Rider Network</a>
        <a href="/hq">AgentHQ</a>
        <a href="/rider">Agent-Rider</a>
        <a href="/warrant">Warrant</a>
        <a href="/tollkeeper">Tollkeeper</a>
        <a href="/persist">PSi</a>
        <a href="/chamber">Chamber</a>
        <a href="/awlpay">AwLPay</a>
      </div>
      <div>
        <h4>Exact</h4>
        <a href="/cuni">CuNi</a>
        <a href="/pcc">PCC: Mosaic</a>
        <a href="/trustream">TRUSTREAM</a>
        <a href="/bench">Bench</a>
        <a href="/pulsar">pulsar (OSS demo)</a>
      </div>
      <div>
        <h4>Buy</h4>
        <a href="/claim">Claim $20 tokens</a>
        <a href="/hq">AgentHQ</a>
        <a href="/pay">Checkout</a>
        <a href="/pricing">Pricing</a>
        <a href="/lab-pass">Lab Pass</a>
        <a href="/box">Try 24 hours</a>
      </div>
      <div>
        <h4>For agents</h4>
        <a href="/agents">Start here</a>
        <a href="/api/agent">/api/agent</a>
        <a href="/llms.txt">llms.txt</a>
        <a href="/mcp">/mcp</a>
        <a href="/x402">x402</a>
      </div>
      <div>
        <h4>Company</h4>
        <a href="/about">About</a>
        <a href="/press">Press</a>
        <a href="/contact">Contact</a>
        <a href="/consulting">Consulting</a>
        <a href="/status">Status</a>
        <a href="/terms">Terms</a>
        <a href="/privacy">Privacy</a>
        <a href="/dpa">DPA</a>
        <a href="/refund-policy">Refunds</a>
      </div>
    </div>
    <p class="legal">(c) ${new Date().getFullYear()} Slid Phi Labs, Inc. | Cherry Hill, New Jersey | <a href="mailto:corey@slidphilabs.com" style="display:inline;min-height:0;font-size:inherit">corey@slidphilabs.com</a></p>
  </footer>`;
  }

  function inject() {
    if (document.body.hasAttribute("data-agentic-landing") || document.body.classList.contains("spl-chrome")) return;
    const shared = document.getElementById("lab-mast");
    if (!shared) document.body.insertAdjacentHTML("afterbegin", header());
    if (!document.querySelector("footer.spl-footer")) {
      document.body.insertAdjacentHTML("beforeend", footer());
    }
    if (shared) {
      document.querySelector("footer.spl-footer")?.insertAdjacentHTML("afterbegin",
        '<nav class="lab-account" aria-label="Lab account"><a href="/products">Product catalog</a><a href="/pricing">Pricing</a><span data-spl-auth></span><a class="spl-token-meter" href="/pricing#token-ladder"><span data-spl-token-count>Lab tokens</span></a><a href="/claim">Claim tokens</a></nav>');
    }
    document.body.classList.add("spl-chrome");
    const BOOK = {
      "/rider": "/wiki/agent-rider",
      "/cuni": "/wiki/cuni",
      "/warrant": "/wiki/warrant",
      "/tollkeeper": "/wiki/tollkeeper",
      "/chamber": "/wiki/chamber",
      "/aos-ring": "/wiki/aos-ring",
      "/x402": "/wiki/x402",
      "/awlpay": "/wiki/awlpay",
      "/pcc": "/wiki/pcc",
      "/trustream": "/wiki/trustream",
      "/silesia": "/wiki/tnssrc",
      "/pulsar": "/wiki/pulsar",
      "/exactodds": "/wiki/exactodds",
      "/quikgater": "/wiki/quikgater",
      "/specialist": "/wiki/tru8",
      "/lab-pass": "/wiki/lab-pass",
      "/npm": "/wiki/packages",
    };
    const book = BOOK[path()];
    const main = document.querySelector("main");
    if (book && main && !main.querySelector(".spl-booklet")) {
      const note = document.createElement("p");
      note.className = "spl-note spl-booklet";
      note.innerHTML = `<a href="${book}">Read the full booklet in SlidWiki</a>`;
      main.appendChild(note);
    }
    if (!document.querySelector('script[src*="lab-auth.js"]')) {
      const s = document.createElement("script");
      s.src = "/assets/lab-auth.js?v=3";
      document.body.appendChild(s);
    }
    const btn = document.querySelector(".spl-nav-toggle");
    if (btn) {
      btn.addEventListener("click", () => {
        const open = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", open ? "false" : "true");
        document.querySelector(".spl-header")?.classList.toggle("open", !open);
      });
    }
    window.splPaintTokenMeter = paintTokenMeter;
    paintTokenMeter();
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") paintTokenMeter();
    });
  }

  function loadGa4() {
    var id = "G-R1T6T582B6";
    if (window.__splGa4) return;
    window.__splGa4 = id;
    window.dataLayer = window.dataLayer || [];
    function gtag(){ dataLayer.push(arguments); }
    window.gtag = gtag;
    gtag("js", new Date());
    gtag("config", id);
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
    (document.head || document.documentElement).appendChild(s);
  }
  loadGa4();

  function night() {
    if (document.getElementById("spl-night")) return;
    const s = document.createElement("style");
    s.id = "spl-night";
    s.textContent = [
      "html, body.spl-chrome { background:#12110f !important; color:#ffffff !important; }",
      "body.spl-chrome h1, body.spl-chrome h2, body.spl-chrome h3, body.spl-chrome h4 { color:#f5c85a !important; }",
      "body.spl-chrome p, body.spl-chrome li, body.spl-chrome td, body.spl-chrome th, body.spl-chrome label, body.spl-chrome dd, body.spl-chrome span, body.spl-chrome div { color:#ffffff; }",
      "body.spl-chrome a { color:#f5c85a !important; }",
      "body.spl-chrome a.spl-btn-dark, body.spl-chrome button, body.spl-chrome .spl-btn { background:#f5c85a !important; color:#12110f !important; border-color:#f5c85a !important; }",
      "body.spl-chrome a.spl-btn-line { background:transparent !important; color:#ffffff !important; border-color:#f5c85a !important; }",
      "body.spl-chrome article, body.spl-chrome .card, body.spl-chrome .spl-card, body.spl-chrome .panel { background:rgba(28,26,23,0.72) !important; }",
      "body.spl-chrome input, body.spl-chrome textarea, body.spl-chrome select { background:#1c1a17 !important; color:#ffffff !important; border-color:#f5c85a !important; }",
      "body.spl-chrome pre, body.spl-chrome code { background:#1c1a17 !important; color:#ffffff !important; }",
    ].join("");
    document.head.appendChild(s);
  }

  night();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", inject);
  else inject();
})();
