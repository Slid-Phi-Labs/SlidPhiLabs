import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

const input = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }) + "\n";

test("MCP tool list carries no compression or per-GB quote tools", () => {
  const r = spawnSync(process.execPath, [new URL("../src/mcp-server.mjs", import.meta.url).pathname], {
    input,
    encoding: "utf8",
    timeout: 3000,
  });
  const line = r.stdout.split("\n").find((l) => l.trim());
  const tools = JSON.parse(line).result.tools;
  const names = tools.map((t) => t.name);
  for (const gone of ["spl_compress", "spl_decompress", "spl_zip", "spl_unzip", "spl_quote", "compress", "decompress", "zip", "unzip", "quote"]) {
    assert.ok(!names.includes(gone), gone);
  }
  for (const keep of ["cuni_bank", "spl_pps_info", "spl_pps_x402_catalog", "spl_pps_x402_buy"]) {
    assert.ok(names.includes(keep), keep);
  }
  const text = JSON.stringify(tools).toLowerCase();
  assert.ok(!text.includes("hosted compression"));
  assert.ok(!text.includes("per gb"));
});
