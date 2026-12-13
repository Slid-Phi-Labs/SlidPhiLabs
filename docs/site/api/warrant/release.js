import { releaseReservation } from "../lib/warrant.mjs";

function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Agent-Warrant");
}

function json(res, code, body) {
  res.statusCode = code;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

export default function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    return res.end();
  }
  if (req.method !== "POST") return json(res, 405, { error: "method_not_allowed" });
  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }
  body = body || {};
  // M6: the warrant token is required — the reservation id alone
  // must not refund a hold. Same extraction as reserve/revoke.
  const token = String(req.headers["x-agent-warrant"] || body.warrant || body.token || "").trim();
  const out = releaseReservation(body.reservation_id || body.reservation, { token });
  if (!out.ok) {
    const status = out.reason === "warrant_required" ? 401 : (out.reason === "warrant_mismatch" || out.reason === "revoked" || out.reason === "expired") ? 403 : 400;
    return json(res, status, { error: out.reason });
  }
  return json(res, 200, { ok: true, reservation: out.reservation, warrant: out.warrant });
}
