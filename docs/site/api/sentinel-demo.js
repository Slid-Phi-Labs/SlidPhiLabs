import { runRedBlue } from "./lib/sentinel-demo.mjs";

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

export default function handler(req, res) {
  if (req.method !== "GET") return json(res, 405, { ok: false, error: "get_only" });
  const report = runRedBlue();
  return json(res, report.ok ? 200 : 500, report);
}
