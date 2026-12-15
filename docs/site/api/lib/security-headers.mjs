/**
 * Shared security headers (H8, security review Dec 12, 2026).
 * Single source of truth for the header set server.mjs already applied
 * to static files; API handlers (e.g. x-oauth-callback.js) and the
 * server's API path apply the same set via applySecurityHeaders().
 *
 * CSP DEVIATION, recorded: the policy keeps 'unsafe-inline' for scripts
 * and styles and the googletagmanager allowance, exactly as the site
 * already shipped them — the site's pages use inline scripts/styles, so
 * tightening CSP here would break them. That tightening is a separate
 * (medium/low) item, not taken in H8. The headers still close the H8
 * gap: API responses previously carried no CSP at all.
 * L4 (Dec 12, 2026): the one tightening that IS provably safe was made —
 * `object-src 'none'` (no <object>/<embed>/<applet> anywhere in the
 * served HTML/JS) and `form-action 'self'` (no <form action=> anywhere;
 * every form is JS-driven fetch, which form-action does not govern).
 * 'unsafe-inline' remains a MEASURED ACCEPTED RISK: 266 <script> tags
 * across the site's HTML, including 48 bare inline blocks and 160
 * JSON-LD blocks, so removing it requires refactoring every page to
 * nonces/hashes with its own smoke suite. Do not remove it here.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 */
export const SECURITY_HEADERS = Object.freeze({
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(self), geolocation=()",
  "Content-Security-Policy":
    "default-src 'self'; img-src 'self' https: data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com; connect-src 'self' https://www.slidphilabs.com https://spl-cuni-studio.fly.dev https://agentrider.fly.dev https://l33tsaas.fly.dev https://teachaid.fly.dev https://tru-8guide-ke36mf81.livekit.cloud wss://tru-8guide-ke36mf81.livekit.cloud https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://spl-arn.fly.dev; frame-src 'self' https://spl-slid-llm-well.fly.dev https://llm-well.52-206-165-222.sslip.io; frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
});

/** Set each security header the response does not already carry. Works for Node res and Vercel-style res (both have setHeader). */
export function applySecurityHeaders(res) {
  if (!res || typeof res.setHeader !== "function") return res;
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    try {
      const existing =
        typeof res.getHeader === "function" ? res.getHeader(k) : undefined;
      if (existing === undefined) res.setHeader(k, v);
    } catch {
      /* best-effort: a header that cannot be set must not break the response */
    }
  }
  return res;
}

/** Escape a value for insertion into HTML text or an attribute. */
export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
