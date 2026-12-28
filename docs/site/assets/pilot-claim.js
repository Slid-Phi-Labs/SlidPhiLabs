/** Claim ArN pilot trial tokens from the lab site (CORS * on spl-arn). */
(function () {
  const ARN = "https://arn.slidphilabs.com";
  const DEFAULT_CODE = "SPL-ArN-pilot2026";
  const TOKENS = 2000;

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function formatTokens(n) {
    const t = Math.max(0, Math.round(Number(n) || 0));
    const dollars = (t / 100).toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
    });
    return t.toLocaleString("en-US") + " tokens (" + dollars + ")";
  }

  function setMsg(el, text, kind) {
    if (!el) return;
    el.textContent = text || "";
    el.classList.remove("ok", "err");
    if (kind) el.classList.add(kind);
  }

  function paintLocalBalance(balance) {
    try {
      if (typeof balance === "number") {
        localStorage.setItem("spl_meter_tokens", String(balance));
      }
    } catch { /* ignore */ }
    document.querySelectorAll("[data-spl-token-count]").forEach((el) => {
      if (typeof balance === "number") el.textContent = formatTokens(balance);
    });
    if (typeof window.splPaintTokenMeter === "function") {
      try { window.splPaintTokenMeter(); } catch { /* ignore */ }
    }
  }

  async function api(path, opts) {
    const r = await fetch(ARN + path, Object.assign({ cache: "no-store" }, opts || {}));
    let body = null;
    try { body = await r.json(); } catch { body = null; }
    if (!r.ok) {
      const err = new Error((body && (body.error || body.message)) || ("http_" + r.status));
      err.status = r.status;
      err.body = body;
      err.error = body && body.error;
      throw err;
    }
    return body;
  }

  async function redeemWithToken(token, code) {
    return api("/api/tokens/redeem", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify({ promo_code: code }),
    });
  }

  async function registerWithPromo(email, password, code) {
    return api("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        password,
        display_name: String(email || "").split("@")[0] || "Operator",
        promo_code: code,
      }),
    });
  }

  async function login(email, password) {
    return api("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
  }

  async function claimPilot(opts) {
    const code = String((opts && opts.code) || DEFAULT_CODE).trim() || DEFAULT_CODE;
    const email = String((opts && opts.email) || "").trim().toLowerCase();
    const password = String((opts && opts.password) || "");
    let token = null;
    try { token = localStorage.getItem("arn_token"); } catch { token = null; }

    if (token) {
      const out = await redeemWithToken(token, code);
      paintLocalBalance(out.balance);
      return { path: "redeem", ...out };
    }

    if (!email || password.length < 8) {
      const err = new Error("account_required");
      err.error = "account_required";
      throw err;
    }

    try {
      const reg = await registerWithPromo(email, password, code);
      if (reg.token) {
        try { localStorage.setItem("arn_token", reg.token); } catch { /* ignore */ }
      }
      const bal =
        (reg.tokens && reg.tokens.balance) ||
        (reg.promo && reg.promo.balance) ||
        null;
      if (typeof bal === "number") paintLocalBalance(bal);
      return {
        path: "register",
        credited: (reg.promo && reg.promo.credited) || TOKENS,
        balance: bal,
        code,
        workspace_id: reg.workspace_id,
        open: ARN + "/",
      };
    } catch (e) {
      if (e.error !== "email_taken" && String(e.message || "") !== "email_taken") throw e;
      const logged = await login(email, password);
      if (logged.token) {
        try { localStorage.setItem("arn_token", logged.token); } catch { /* ignore */ }
      }
      const out = await redeemWithToken(logged.token, code);
      paintLocalBalance(out.balance);
      return { path: "login_redeem", ...out, open: ARN + "/" };
    }
  }

  function human(err) {
    const code = (err && (err.error || err.message)) || "";
    const map = {
      account_required: "Enter email + password (min 8) to open an ArN account, or log in on ArN first.",
      email_taken: "That email is already on ArN - enter the same password to claim.",
      promo_already_redeemed: "This account already claimed the $20 pilot trial.",
      promo_unknown: "Unknown code - use SPL-ArN-pilot2026.",
      promo_code_required: "Enter the pilot code.",
      bad_credentials: "Email and password required (password min 8 characters).",
      invalid_login: "Wrong email or password for that ArN account.",
      auth_required: "Sign in to ArN (or register below) to claim.",
    };
    if (map[code]) return map[code];
    return String(code || "Claim failed - try again.");
  }

  function mount(host) {
    if (!host || host.dataset.pilotClaimMounted) return;
    host.dataset.pilotClaimMounted = "1";

    const params = new URLSearchParams(location.search);
    const prefill = params.get("code") || params.get("promo") || DEFAULT_CODE;

    host.innerHTML = `
      <div class="spl-pilot-claim">
        <p class="spl-kicker">Pilot trial</p>
        <h2 style="margin:.2rem 0 .55rem">Claim $20 of lab meter tokens</h2>
        <p class="lede" style="margin:0 0 .85rem">Working code <code>${DEFAULT_CODE}</code> credits <strong>2,000 tokens</strong> once per account. That is the base rate. Paid packs from $20 to $60 credit more tokens per dollar. Same ledger as <a href="${ARN}/">Agent Rider Network</a>.</p>
        <form class="pay-form spl-pilot-form" id="pilotClaimForm">
          <label for="pilotCode">Trial code</label>
          <input id="pilotCode" name="code" type="text" value="" autocomplete="off" spellcheck="false" required/>
          <label for="pilotEmail">Email <span class="mute">(ArN account)</span></label>
          <input id="pilotEmail" name="email" type="email" placeholder="you@company.com" autocomplete="username" required/>
          <label for="pilotPassword">Password</label>
          <input id="pilotPassword" name="password" type="password" placeholder="min 8 characters" minlength="8" autocomplete="new-password" required/>
          <p class="pay-note">New here? We create your ArN account and credit the trial. Already registered? Same email + password redeems on that account.</p>
          <div class="row" style="gap:.55rem;flex-wrap:wrap;margin-top:12px">
            <button type="submit" class="btn btn-primary" id="pilotClaimBtn">Claim $20 tokens</button>
            <a class="btn" href="${ARN}/">Open ArN desk</a>
          </div>
        </form>
        <div class="pay-msg" id="pilotClaimMsg" hidden></div>
      </div>`;

    // P0-2 fix: never interpolate the untrusted ?code=/?promo= value into
    // innerHTML (attribute breakout -> script execution). The template above
    // now contains only constants; the prefill is assigned as an input
    // .value property, which cannot break out of markup.
    const prefillInput = host.querySelector("#pilotCode");
    if (prefillInput) prefillInput.value = prefill;

    const form = $("#pilotClaimForm", host);
    const msg = $("#pilotClaimMsg", host);
    const btn = $("#pilotClaimBtn", host);

    // If already signed into ArN in this browser, password can stay optional.
    let hasArn = false;
    try { hasArn = !!localStorage.getItem("arn_token"); } catch { hasArn = false; }
    if (hasArn) {
      const email = $("#pilotEmail", host);
      const pw = $("#pilotPassword", host);
      if (email) { email.required = false; email.placeholder = "Optional - session already on this browser"; }
      if (pw) { pw.required = false; pw.placeholder = "Optional - session already on this browser"; }
      setMsg(msg, "ArN session found in this browser - click Claim to redeem on that account.", "ok");
      msg.hidden = false;
    }

    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      btn.disabled = true;
      msg.hidden = false;
      setMsg(msg, "Claiming...");
      try {
        const out = await claimPilot({
          code: $("#pilotCode", host).value,
          email: $("#pilotEmail", host).value,
          password: $("#pilotPassword", host).value,
        });
        const credited = Number(out.credited || TOKENS);
        const bal = typeof out.balance === "number" ? formatTokens(out.balance) : "updated";
        setMsg(
          msg,
          `Credited +${credited.toLocaleString()} tokens ($20). Balance now ${bal}. Desk: ${ARN}/`,
          "ok"
        );
      } catch (e) {
        setMsg(msg, human(e), "err");
      } finally {
        btn.disabled = false;
      }
    });
  }

  function boot() {
    document.querySelectorAll("[data-spl-pilot-claim]").forEach(mount);
  }

  window.splClaimPilot = claimPilot;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
