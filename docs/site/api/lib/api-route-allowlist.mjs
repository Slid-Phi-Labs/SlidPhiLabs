/**
 * API route allowlist predicate (H9, security review Dec 12, 2026).
 * PROVEN (Dec 12, 2026, live-server probe): server.mjs's loader imported
 * ANY .js file under api/ by URL path, including test files — importing a
 * node:test file executed its tests inside the live server process (22
 * test-result lines in the server log from one round of /api/*.test
 * requests), mutating process.env mid-flight. A 404 was returned only
 * because test files export no handler; the import side effects had
 * already run.
 *
 * Only real route files may be loaded: a path under api/, outside lib/,
 * with no dot segments, no backslashes, and no .test suffix. This
 * predicate runs BEFORE any import, so excluded files are never loaded.
 * Keeping tests out of the image is the second half of the fix
 * (.dockerignore excludes *.test.*); the predicate is the enforcement
 * even if a test file is present in the tree.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 */
export function isAllowedApiRoute(rel) {
  if (typeof rel !== "string" || rel === "") return false;
  if (rel.includes("\u0000") || rel.includes("\\")) return false;
  const parts = rel.split("/");
  for (const part of parts) {
    if (part === "" || part === "." || part === "..") return false;
    if (part.startsWith(".")) return false;
  }
  if (parts.includes("lib")) return false;
  const base = parts[parts.length - 1];
  if (base.endsWith(".test") || base.endsWith(".test.js") || base.includes(".test.")) return false;
  return true;
}
