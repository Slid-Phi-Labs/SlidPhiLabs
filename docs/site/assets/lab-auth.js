/** One lab session for every Slid Phi product. Token rides in #spl= across origins. */
(function () {
  const AUTH = "https://www.slidphilabs.com/api/auth";
  const HOME = "https://www.slidphilabs.com";
  const KEY = "spl_lab_token";
  const AR = "spl_ar_key";

  function capture() {
    const u = new URL(location.href);
    let t = u.searchParams.get("spl") || "";
    if (location.hash.indexOf("spl=") === 1) t = decodeURIComponent(location.hash.slice(5).split("&")[0]);
    if (!t) return;
    localStorage.setItem(KEY, t);
    u.searchParams.delete("spl");
    const clean = u.pathname + (u.searchParams.toString() ? "?" + u.searchParams.toString() : "");
    history.replaceState({}, "", clean);
  }

  // P0-3 fix: the session token rides in #spl= only to our own sites.
  // Any other origin gets the link back with no token, so the session can
  // no longer leak to a third-party site.
  const LAB_ORIGINS = [
    "https://www.slidphilabs.com",
    "https://slidphilabs.com",
    "https://rider.slidphilabs.com",
    "https://teachaid.slidphilabs.com",
    "https://cuni.slidphilabs.com",
    "https://arn.slidphilabs.com",
    "https://l33t.slidphilabs.com",
  ];
  function isLabOrigin(u) {
    return u.origin === location.origin || LAB_ORIGINS.indexOf(u.origin) !== -1;
  }

  function withToken(href, token) {
    if (!href || !token) return href;
    try {
      const u = new URL(href, location.href);
      if (u.protocol !== "https:" && u.origin !== location.origin) return u.href;
      if (!isLabOrigin(u)) return u.href;
      u.hash = "spl=" + encodeURIComponent(token);
      return u.toString();
    } catch {
      return href;
    }
  }

  async function me() {
    const t = localStorage.getItem(KEY);
    if (!t) return null;
    try {
      const r = await fetch(AUTH, { headers: { Authorization: "Bearer " + t } });
      const j = await r.json();
      if (!j.ok) {
        localStorage.removeItem(KEY);
        return null;
      }
      return j.user;
    } catch {
      return null;
    }
  }

  async function send(action, fields) {
    const headers = { "Content-Type": "application/json" };
    const tok = localStorage.getItem(KEY);
    if (tok) headers.Authorization = "Bearer " + tok;
    const r = await fetch(AUTH, {
      method: "POST",
      headers,
      body: JSON.stringify({ action, ...fields }),
    });
    const j = await r.json().catch(() => ({}));
    if (j.token) localStorage.setItem(KEY, j.token);
    return j;
  }

  function b64url(buf) {
    const b = buf instanceof ArrayBuffer ? new Uint8Array(buf) : buf;
    let s = btoa(String.fromCharCode(...b));
    return s.replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  }
  function unb64(s) {
    const pad = s.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(pad);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out.buffer;
  }

  async function passkeyRegister() {
    const begin = await send("passkey_register_begin", {});
    if (!begin.ok) return begin;
    const opt = begin.publicKey;
    const challenge = opt.challenge;
    opt.challenge = unb64(opt.challenge);
    opt.user.id = unb64(opt.user.id);
    const cred = await navigator.credentials.create({ publicKey: opt });
    const att = cred.response;
    const publicKey = att.getPublicKey ? b64url(await att.getPublicKey()) : "";
    return send("passkey_register_finish", {
      challenge,
      credential: {
        id: cred.id,
        clientDataJSON: b64url(att.clientDataJSON),
        publicKey,
      },
    });
  }

  async function passkeyLogin(email) {
    const begin = await send("passkey_login_begin", { email: email || "" });
    if (!begin.ok) return begin;
    const opt = begin.publicKey;
    const challenge = opt.challenge;
    opt.challenge = unb64(opt.challenge);
    if (opt.allowCredentials) {
      opt.allowCredentials = opt.allowCredentials.map((c) => ({
        type: "public-key",
        id: unb64(c.id),
      }));
    }
    const cred = await navigator.credentials.get({ publicKey: opt });
    const asrt = cred.response;
    return send("passkey_login_finish", {
      challenge,
      credential: {
        id: cred.id,
        clientDataJSON: b64url(asrt.clientDataJSON),
        authenticatorData: b64url(asrt.authenticatorData),
        signature: b64url(asrt.signature),
      },
    });
  }

  // P0-3 fix: a ?next= value is honored only if it resolves to this page's
  // own origin or one of our own sites (LAB_ORIGINS) over http/https.
  // Anything else (other sites, protocol-relative URLs, javascript: or data:
  // URLs, unparseable values) falls back to HOME + "/account".
  function safeNext(raw) {
    const fallback = HOME + "/account";
    if (!raw) return fallback;
    try {
      const u = new URL(raw, location.href);
      if (u.protocol !== "http:" && u.protocol !== "https:") return fallback;
      if (!isLabOrigin(u)) return fallback;
      return u.href;
    } catch {
      return fallback;
    }
  }

  function goAfter(token) {
    const n = safeNext(new URLSearchParams(location.search).get("next"));
    location.href = withToken(n, token);
  }

  function paint(el, user) {
    if (!el) return;
    const next = encodeURIComponent(location.href.split("#")[0]);
    const tok = localStorage.getItem(KEY);
    if (user) {
      const acc = withToken(HOME + "/account", tok);
      el.innerHTML =
        '<a href="' +
        acc +
        '">' +
        String(user.name || user.email).replace(/[<>]/g, "") +
        '</a> | <button type="button" data-spl-logout style="background:none;border:0;color:inherit;cursor:pointer;font:inherit;padding:0">Log out</button>';
      el.querySelector("[data-spl-logout]")?.addEventListener("click", () => {
        localStorage.removeItem(KEY);
        localStorage.removeItem(AR);
        location.reload();
      });
    } else {
      el.innerHTML =
        '<a href="' +
        HOME +
        "/signup?next=" +
        next +
        '">Sign up</a> | <a href="' +
        HOME +
        "/login?next=" +
        next +
        '">Log in</a>';
    }
  }

  async function provisionRider(user) {
    if (!/rider\.slidphilabs\.com$/.test(location.hostname)) return;
    if (localStorage.getItem(AR)) return;
    try {
      const r = await fetch("/api/agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: user.name || user.email, type: "human", operator_id: user.id }),
      });
      const j = await r.json().catch(() => ({}));
      if (j.api_key) localStorage.setItem(AR, j.api_key);
      if (j.agent_id) localStorage.setItem("spl_ar_id", j.agent_id);
    } catch {
      /* register is best-effort */
    }
  }

  async function mount() {
    capture();
    const user = await me();
    document.querySelectorAll("[data-spl-auth]").forEach((el) => paint(el, user));
    if (user) await provisionRider(user);
    return user;
  }

  window.SPLAuth = {
    me,
    signup: (f) => send("signup", f),
    login: (f) => send("login", f),
    logout() {
      localStorage.removeItem(KEY);
      localStorage.removeItem(AR);
      location.reload();
    },
    token: () => localStorage.getItem(KEY),
    withToken,
    goAfter,
    passkeyRegister,
    passkeyLogin,
    mount,
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();
