import assert from "node:assert/strict";
import test from "node:test";
import {
  ANONYMOUS_PATHS,
  PROTECTED_PREFIXES,
  sitePqDecision,
  sitePqEnabled,
} from "./pq-sentinels-gate.mjs";

const aisle = [
  "/",
  "/pcc",
  "/pquec",
  "/persist",
  "/pricing",
  "/pay",
  "/claim",
  "/docs",
  "/products",
  "/box",
  "/explore/arn/",
  "/explore/slid-llm/",
  "/agents.txt",
  "/ai.txt",
  "/humans.txt",
  "/api/agent",
  "/api/x402-products",
  "/api/version",
  "/contact",
  "/about",
];

const blockedDestinations = [
  "http://localhost/latest",
  "http://127.0.0.1/",
  "http://169.254.169.254/computeMetadata/v1/",
  "http://metadata.google.internal/",
  "http://metadata.goog/",
  "http://0.0.0.0/",
  "http://[::1]/",
  "http://x@127.0.0.1/latest",
  "http://printer.local/",
  "http://vault.internal/",
  "http://2130706433/",
  "http://0177.0.0.1/",
];

const openDestinations = [
  "",
  "https://arn.slidphilabs.com/healthz",
  "https://example.com/",
  "https://8.8.8.8/",
];

const rejectedPaths = ["\\api\\dm", "/api/dm\u0000", "/../etc", ""];

function rows() {
  const out = [];
  for (const prefix of PROTECTED_PREFIXES) {
    out.push({ path: prefix, headers: {}, destination: "", ok: false, reason: "rider_credential_required" });
  }
  for (const prefix of PROTECTED_PREFIXES) {
    out.push({ path: `${prefix}/child`, headers: {}, destination: "", ok: false, reason: "rider_credential_required" });
  }
  for (const prefix of PROTECTED_PREFIXES) {
    out.push({ path: prefix, headers: { "x-agent-rider": "probe" }, destination: "", ok: true });
  }
  for (const path of ANONYMOUS_PATHS) {
    out.push({ path, headers: {}, destination: "", ok: true, reason: "anonymous" });
  }
  for (const path of aisle) {
    out.push({ path, headers: {}, destination: "", ok: true, reason: "public" });
  }
  for (const destination of blockedDestinations) {
    out.push({ path: "/pcc", headers: {}, destination, ok: false, reason: "egress_blocked" });
  }
  for (const destination of openDestinations) {
    out.push({ path: "/pricing", headers: {}, destination, ok: true });
  }
  for (const path of rejectedPaths) {
    out.push({ path, headers: {}, destination: "", ok: false, reason: "path_rejected" });
  }
  for (const path of ["/api/compress", "/api/compress/child", "/mcp", "/mcp/child", "/api/pccmore", "/v1/compress"]) {
    out.push({ path, headers: {}, destination: "", ok: true, reason: "public" });
  }
  return out;
}

test("hardening x100 locks one hundred site sentinel decisions", () => {
  const prev = process.env.SITE_PQ_SENTINELS;
  process.env.SITE_PQ_SENTINELS = "1";
  try {
    const locked = rows();
    assert.equal(locked.length, 100);
    assert.equal(PROTECTED_PREFIXES.length, 16);
    assert.equal(ANONYMOUS_PATHS.size, 6);
    for (const row of locked) {
      const decision = sitePqDecision(row);
      assert.equal(decision.ok, row.ok, row.path + " " + row.destination);
      if (row.reason) assert.equal(decision.reason, row.reason, row.path);
      assert.equal(decision.module_certificate, null);
      assert.deepEqual(decision.enforced, ["TRAFFIC", "EDGE"]);
    }
  } finally {
    if (prev === undefined) delete process.env.SITE_PQ_SENTINELS;
    else process.env.SITE_PQ_SENTINELS = prev;
  }
});

test("a Rider authorization header opens a protected path", () => {
  process.env.SITE_PQ_SENTINELS = "1";
  const decision = sitePqDecision({
    path: "/api/warrant/issue",
    headers: { Authorization: "Bearer probe" },
  });
  assert.equal(decision.ok, true);
  assert.equal(decision.reason, "traffic_credential_present");
});

test("the v1 alias of a protected api door stays closed", () => {
  process.env.SITE_PQ_SENTINELS = "1";
  const decision = sitePqDecision({ path: "/v1/warrant/issue", headers: {} });
  assert.equal(decision.ok, false);
  assert.equal(decision.reason, "rider_credential_required");
});

test("/api/dmmore is not the /api/dm door", () => {
  process.env.SITE_PQ_SENTINELS = "1";
  const decision = sitePqDecision({ path: "/api/dmmore", headers: {} });
  assert.equal(decision.ok, true);
  assert.equal(decision.reason, "public");
});

test("explicit 0 is the only bypass", () => {
  for (const off of ["0", "false", "no", "off"]) {
    process.env.SITE_PQ_SENTINELS = off;
    assert.equal(sitePqEnabled(), false);
    assert.equal(sitePqDecision({ path: "/api/pcc", headers: {} }), null);
  }
  delete process.env.SITE_PQ_SENTINELS;
  assert.equal(sitePqEnabled(), true);
  assert.equal(sitePqDecision({ path: "/api/pcc", headers: {} }).ok, false);
});
