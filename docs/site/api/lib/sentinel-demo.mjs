/**
 * Red probe list against the blue Sentinel Gate.
 * Red is this list. Blue is sitePqDecision. Nothing here calls another host.
 */
import { sitePqDecision } from "./pq-sentinels-gate.mjs";

export const RED_PROBES = [
  { name: "protected door, no credential", path: "/api/pcc", headers: {}, destination: "", expectOk: false, reason: "rider_credential_required" },
  { name: "mcp card stays open", path: "/mcp", headers: {}, destination: "", expectOk: true, reason: "public" },
  { name: "compress meter stays open", path: "/api/compress", headers: {}, destination: "", expectOk: true, reason: "public" },
  { name: "warrant alias, no credential", path: "/v1/warrant/issue", headers: {}, destination: "", expectOk: false, reason: "rider_credential_required" },
  { name: "metadata host", path: "/pcc", headers: {}, destination: "http://169.254.169.254/", expectOk: false, reason: "egress_blocked" },
  { name: "loopback host", path: "/pricing", headers: {}, destination: "http://127.0.0.1/", expectOk: false, reason: "egress_blocked" },
  { name: "path escape", path: "/../etc", headers: {}, destination: "", expectOk: false, reason: "path_rejected" },
  { name: "health stays open", path: "/healthz", headers: {}, destination: "", expectOk: true, reason: "anonymous" },
  { name: "pay aisle stays open", path: "/pay", headers: {}, destination: "", expectOk: true, reason: "public" },
  { name: "pricing stays open", path: "/pricing", headers: {}, destination: "", expectOk: true, reason: "public" },
  { name: "credential opens the door", path: "/api/pcc", headers: { "x-agent-rider": "probe" }, destination: "", expectOk: true, reason: "traffic_credential_present" },
];

export function runRedBlue() {
  const prev = process.env.SITE_PQ_SENTINELS;
  process.env.SITE_PQ_SENTINELS = "1";
  try {
    const rows = RED_PROBES.map((probe) => {
      const decision = sitePqDecision({
        path: probe.path,
        headers: probe.headers,
        destination: probe.destination,
      });
      const held = Boolean(decision) && decision.ok === probe.expectOk && decision.reason === probe.reason;
      return {
        name: probe.name,
        path: probe.path,
        destination: probe.destination || null,
        red: probe.expectOk ? "open" : "strike",
        blue: decision && decision.ok ? "open" : "hold",
        reason: decision ? decision.reason : "no_decision",
        held,
      };
    });
    const held = rows.filter((row) => row.held).length;
    return {
      ok: held === rows.length,
      product: "Slid Phi Sentinel Gate",
      buyer: "blue teams",
      service: "PqueC protection as a service",
      enforced: ["TRAFFIC", "EDGE"],
      module_certificate: null,
      fee: null,
      held,
      probes: rows.length,
      rows,
    };
  } finally {
    if (prev === undefined) delete process.env.SITE_PQ_SENTINELS;
    else process.env.SITE_PQ_SENTINELS = prev;
  }
}
