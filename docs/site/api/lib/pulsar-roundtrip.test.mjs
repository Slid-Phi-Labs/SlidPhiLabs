import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { pulsarBin, pulsarDecode, pulsarEncode } from "./pulsar-host.mjs";

test("pulsar encode then decode returns the same bytes when the binary is present", async (t) => {
  if (!existsSync(pulsarBin())) {
    t.skip("pulsar binary absent: " + pulsarBin());
    return;
  }
  const raw = Buffer.from("pulsar round trip bytes");
  let blob;
  try {
    blob = await pulsarEncode(raw);
  } catch (err) {
    // Windows Application Control can refuse to spawn the unsigned local
    // binary (UNKNOWN/EPERM). That is an environment gate, not evidence
    // that the codec round-trip passed.
    if (["UNKNOWN", "EPERM", "EACCES"].includes(err?.code)) {
      t.skip(`pulsar binary blocked by OS policy (${err.code})`);
      return;
    }
    throw err;
  }
  assert.ok(blob && blob.length > 4);
  const back = await pulsarDecode(blob);
  assert.deepEqual(back, raw);
});
