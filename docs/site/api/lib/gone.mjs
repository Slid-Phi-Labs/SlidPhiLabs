/**
 * Hosted compression is discontinued. Slid Phi Labs ships PCC as a local codec.
 * Routes that used to run it answer 410 Gone with this plain message.
 */
export const GONE_MESSAGE = "Hosted compression is discontinued; Slid Phi Labs ships PCC as a local codec.";

export function goneBody(path) {
  return {
    ok: false,
    error: "gone",
    plain: GONE_MESSAGE,
    path,
    more: "https://www.slidphilabs.com/pcc",
  };
}

export function goneHandler(path) {
  return async function handler(req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    if (req.method === "OPTIONS") {
      res.statusCode = 204;
      return res.end();
    }
    res.statusCode = 410;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    return res.end(JSON.stringify(goneBody(path)));
  };
}
