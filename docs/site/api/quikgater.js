/** A worker is live only when a missing URL is 400, an unpaid URL is 402, and the render box answers. */
export function quikgaterLive({ missing, unpaid, health }) {
  return missing?.status === 400 && unpaid?.status === 402 && health?.ok === true;
}

/** GET /api/quikgater - live status of the fetch worker + render box. */
const WORKER = "https://quikgater-worker.ceedotrock.workers.dev";
const RENDER = "https://quikgater-browser-worker.fly.dev";

export async function ping(url, init) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), 4000);
  try {
    const r = await fetch(url, { ...init, signal: ac.signal, redirect: "manual" });
    return { ok: r.status < 500, status: r.status };
  } catch (e) {
    // L3: fetch error text (host/path detail) stays server-side; the
    // public status page reports only reachability.
    console.error("[quikgater] ping failed:", url, String((e && e.message) || e));
    return { ok: false, error: "unreachable" };
  } finally {
    clearTimeout(t);
  }
}

export async function handleQuikgater(req, res, pingFn = ping) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    return res.end();
  }
  if (req.method !== "GET") {
    res.statusCode = 405;
    return res.end(JSON.stringify({ ok: false, error: "GET only" }));
  }
  const [missing, unpaid, health] = await Promise.all([
    pingFn(WORKER + "/"),
    pingFn(WORKER + "/?url=" + encodeURIComponent("https://example.com")),
    pingFn(RENDER + "/health"),
  ]);
  const live = quikgaterLive({ missing, unpaid, health });
  res.statusCode = 200;
  res.end(
    JSON.stringify({
      ok: true,
      product: "quikgater",
      live,
      worker: WORKER,
      render: RENDER,
      checks: {
        missing_url: missing,
        unpaid_example: unpaid,
        render_health: health,
      },
      expect: "missing URL -> 400 | URL without payment -> 402",
      page: "https://www.slidphilabs.com/quikgater",
    }),
  );
}

export default function handler(req, res) {
  return handleQuikgater(req, res);
}
