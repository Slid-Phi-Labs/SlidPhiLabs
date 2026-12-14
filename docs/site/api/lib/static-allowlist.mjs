/**
 * M10 (security review Dec 12, 2026): allowlist-based static serving.
 *
 * The site server used to serve ANY file under the site root except a
 * short deny-list, so source (lib/, scripts/, test/), package.json, and
 * — on a local `fly deploy` from a machine with a data/ directory —
 * data/auth-secret.txt and data/lab-users.json were public. This
 * predicate is the single decision point: a resolved static path is
 * served only if every rule below passes.
 *
 * Rules (checked in order; the basename deny wins even for rewrite
 * targets, so a secret file can never be served on any deploy path):
 *  1. No traversal (`..`, backslashes) and no empty path.
 *  2. Basename deny: package.json, package-lock.json, auth-secret.txt,
 *     lab-users.json, server.mjs, Dockerfile, fly.toml, plus .env*,
 *     *.secret, *.pem, *.key — regardless of location or rewrite.
 *  3. No dot-segment (`.git`, `.vercel`, `.env`, ...) except the
 *     first segment `.well-known` (standard public metadata dir) and
 *     `mcp/.well-known` (path-scoped metadata for the /mcp endpoint;
 *     Glama reads its ownership claim from /mcp/.well-known/glama.json).
 *  4. Denied first segments: api, scripts, test, bin, data, lib,
 *     node_modules, .git, voice-agent, .vercel. The segment `lab` is
 *     denied too, EXCEPT when the path arrived via an explicit
 *     REWRITES entry (intentional publication, e.g. /codex.json ->
 *     /lab/DIVINE_CODEX.json); `viaRewrite` bypasses only `lab`.
 *  5. Extension allowlist: the MIME set the server already serves
 *     (html/js/mjs/css/json/txt/xml/yaml/svg/png/jpg/webp/avif/gif/
 *     mp4/webm/ico/webmanifest/map/woff2/md) plus .bin, .py, .i32le
 *     and .pptx, which are public content present in the tree
 *     (zeros10k.bin, public proof scripts, suite samples, pitch deck).
 *     Extensionless files are served only by basename allowlist:
 *     mcp-registry-auth, mcp-server, NOTICE.
 *
 * Pure function: no fs access, no env. `relPath` is the path relative
 * to the site root, forward slashes, leading slash optional.
 */

/** Extensions the server may serve (lowercase, with leading dot). */
export const ALLOWED_STATIC_EXTENSIONS = new Set([
  ".html", ".js", ".mjs", ".css", ".json", ".txt", ".xml", ".yaml", ".yml",
  ".svg", ".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".mp4",
  ".webm", ".ico", ".webmanifest", ".map", ".woff2", ".md",
  ".bin", ".py", ".i32le", ".pptx",
]);

/** First path segments that are never public (except `lab` via rewrite). */
export const DENIED_STATIC_SEGMENTS = new Set([
  "api", "scripts", "test", "bin", "data", "lib", "node_modules",
  ".git", "voice-agent", ".vercel", "lab",
]);

/** Basenames that are never served, anywhere, even via a rewrite. */
export const DENIED_STATIC_BASENAMES = new Set([
  "package.json", "package-lock.json", "auth-secret.txt", "lab-users.json",
  "server.mjs", "dockerfile", "fly.toml",
]);

/** The only extensionless basenames that may be served. */
export const ALLOWED_EXTENSIONLESS_BASENAMES = new Set([
  "mcp-registry-auth", "mcp-server", "notice",
]);

function deny(reason) { return { ok: false, reason }; }

export function checkPublicStaticPath(relPath, { viaRewrite = false } = {}) {
  const rel = String(relPath ?? "").replace(/^\/+/, "");
  if (!rel) return deny("empty_path");
  if (rel.includes("\\")) return deny("backslash");
  const segments = rel.split("/");
  if (segments.some((s) => s === "" || s === "." || s === "..")) return deny("traversal_or_empty_segment");
  const basename = segments[segments.length - 1];
  const lower = basename.toLowerCase();
  // 2. Basename deny — absolute, beats rewrites.
  if (DENIED_STATIC_BASENAMES.has(lower)) return deny("denied_basename");
  if (lower.startsWith(".env") || lower.endsWith(".secret") || lower.endsWith(".pem") || lower.endsWith(".key")) {
    return deny("secret_basename");
  }
  // 3. Dot-segments, except a leading .well-known or mcp/.well-known.
  const wellKnownAt = (i) =>
    segments[i] === ".well-known" && (i === 0 || (i === 1 && segments[0] === "mcp"));
  for (let i = 0; i < segments.length; i++) {
    if (segments[i].startsWith(".") && !wellKnownAt(i)) {
      return deny("dot_segment");
    }
  }
  // 4. Denied first segments; a rewrite bypasses only `lab`.
  const first = segments[0].toLowerCase();
  if (DENIED_STATIC_SEGMENTS.has(first) && !(viaRewrite && first === "lab")) {
    return deny("denied_segment");
  }
  // 5. Extension allowlist (extensionless only by basename allowlist).
  const dot = basename.lastIndexOf(".");
  if (dot <= 0) {
    return ALLOWED_EXTENSIONLESS_BASENAMES.has(lower)
      ? { ok: true, reason: "extensionless_allowlisted" }
      : deny("extensionless_not_allowlisted");
  }
  const ext = basename.slice(dot).toLowerCase();
  return ALLOWED_STATIC_EXTENSIONS.has(ext) ? { ok: true, reason: "ok" } : deny("extension_not_allowlisted");
}

/** Boolean form used by the server. */
export function isPublicStaticPath(relPath, opts) {
  return checkPublicStaticPath(relPath, opts).ok;
}

/** Basename-only check used as defense-in-depth inside sendFile. */
export function isDeniedStaticBasename(filePath) {
  const basename = String(filePath ?? "").split(/[\\/]/).pop() || "";
  const lower = basename.toLowerCase();
  return DENIED_STATIC_BASENAMES.has(lower)
    || lower.startsWith(".env")
    || lower.endsWith(".secret")
    || lower.endsWith(".pem")
    || lower.endsWith(".key");
}
