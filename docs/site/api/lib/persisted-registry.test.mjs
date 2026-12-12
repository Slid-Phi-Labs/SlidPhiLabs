import test from "node:test";
import assert from "node:assert/strict";
import { createPersistedRegistry } from "./persisted-registry.mjs";

function memFs() {
  const files = new Map();
  return {
    files,
    readFile: (p) => {
      if (!files.has(p)) {
        const e = new Error(`ENOENT: ${p}`);
        e.code = "ENOENT";
        throw e;
      }
      return files.get(p);
    },
    appendFile: (p, s) => files.set(p, (files.get(p) ?? "") + String(s)),
    writeFile: (p, s) => files.set(p, String(s)),
    rename: (a, b) => {
      files.set(b, files.get(a));
      files.delete(a);
    },
  };
}

const tool = (over = {}) => ({
  id: "spl_compress",
  version: "1.0.0",
  price_cents: 100,
  endpoint: "https://api.example.com/compress",
  schema: null,
  ...over,
});

test("register appends JSONL and get/list round-trip", () => {
  const fs = memFs();
  const r = createPersistedRegistry({ path: "reg.jsonl", fs });
  assert.equal(r.register(tool()).ok, true);
  assert.equal(r.register(tool({ version: "2.0.0", price_cents: 50 })).ok, true);
  assert.equal(r.get("spl_compress", "1.0.0").tool.price_cents, 100);
  assert.equal(r.get("spl_compress").tool.version, "2.0.0");
  assert.deepEqual(r.list().map((t) => t.version), ["1.0.0", "2.0.0"]);
  assert.equal(fs.files.get("reg.jsonl").split("\n").filter(Boolean).length, 2);
});

test("bad + duplicate + unknown fail closed", () => {
  const r = createPersistedRegistry({ path: "r.jsonl", fs: memFs() });
  assert.equal(r.register({ id: "x" }).ok, false);
  assert.equal(r.register(tool()).ok, true);
  assert.equal(r.register(tool()).reason, "duplicate_tool");
  assert.equal(r.get("nope").reason, "unknown_tool");
  assert.equal(r.get("spl_compress", "9.9.9").reason, "unknown_version");
});

test("load rebuilds index; corrupt entry fails closed", () => {
  const fs = memFs();
  const a = createPersistedRegistry({ path: "r.jsonl", fs });
  a.register(tool());
  const b = createPersistedRegistry({ path: "r.jsonl", fs });
  assert.equal(b.load().loaded, 1);
  assert.equal(b.get("spl_compress", "1.0.0").ok, true);
  fs.files.set("r.jsonl", "not json\n");
  const c = createPersistedRegistry({ path: "r.jsonl", fs });
  assert.equal(c.load().reason, "corrupt_entry");
});

test("unpinned get resolves top semver, not registration order", () => {
  const r = createPersistedRegistry({ path: "s.jsonl", fs: memFs() });
  r.register(tool({ version: "2.0.0" }));
  r.register(tool({ version: "1.10.0" }));
  r.register(tool({ version: "1.9.0" }));
  assert.equal(r.get("spl_compress").tool.version, "2.0.0");
});

function lockingFs() {
  const fs = memFs();
  const held = new Set();
  return {
    ...fs,
    files: fs.files,
    lock: (p) => {
      if (held.has(p)) {
        const e = new Error(`EEXIST: ${p}.lock`);
        e.code = "EEXIST";
        throw e;
      }
      held.add(p);
      fs.files.set(`${p}.lock`, "pid");
    },
    unlock: (p) => {
      held.delete(p);
      fs.files.delete(`${p}.lock`);
    },
    held,
  };
}

test("register and compact hold the lockfile around read-modify-write", () => {
  const fs = lockingFs();
  const r = createPersistedRegistry({ path: "r.jsonl", fs });
  assert.equal(r.register(tool()).ok, true);
  assert.equal(fs.files.has("r.jsonl.lock"), false);
  assert.equal(r.compact().ok, true);
  assert.equal(fs.files.has("r.jsonl.lock"), false);
});

test("held lock fails closed with lock_busy and writes nothing", () => {
  const fs = lockingFs();
  const r = createPersistedRegistry({ path: "r.jsonl", fs });
  fs.lock("r.jsonl");
  assert.equal(r.register(tool()).reason, "lock_busy");
  assert.equal(r.compact().reason, "lock_busy");
  assert.equal(r.size(), 0);
  fs.unlock("r.jsonl");
  assert.equal(r.register(tool()).ok, true);
});

test("reload rebuilds: external rewrite drops stale in-memory entries", () => {
  const fs = memFs();
  const r = createPersistedRegistry({ path: "r.jsonl", fs });
  r.register(tool());
  r.register(tool({ version: "2.0.0" }));
  // External compaction/rewrite keeps only 2.0.0 on disk.
  fs.files.set(
    "r.jsonl",
    JSON.stringify(tool({ version: "2.0.0", price_cents: 50 })) + "\n",
  );
  assert.equal(r.reload().loaded, 1);
  assert.equal(r.size(), 1);
  assert.equal(r.get("spl_compress", "1.0.0").reason, "unknown_version");
  assert.equal(r.get("spl_compress").tool.version, "2.0.0");
});

test("corrupt or missing reload never half-applies into the live index", () => {
  const fs = memFs();
  const r = createPersistedRegistry({ path: "r.jsonl", fs });
  r.register(tool());
  fs.files.set("r.jsonl", JSON.stringify(tool({ version: "2.0.0" })) + "\nnot json\n");
  assert.equal(r.reload().reason, "corrupt_entry");
  // Previous good state survives the failed reload untouched.
  assert.equal(r.size(), 1);
  assert.equal(r.get("spl_compress", "1.0.0").ok, true);
  // A missing file is an empty registry under rebuild semantics.
  fs.files.delete("r.jsonl");
  assert.equal(r.reload().loaded, 0);
  assert.equal(r.size(), 0);
});

test("hot path timed prove: register+get stay inside a generous budget", (t) => {
  const r = createPersistedRegistry({ path: "hot.jsonl", fs: memFs() });
  const started = performance.now();
  for (let i = 0; i < 200; i++) {
    assert.equal(r.register(tool({ version: `1.0.${i}` })).ok, true);
  }
  for (let i = 0; i < 200; i++) {
    assert.equal(r.get("spl_compress").ok, true);
  }
  const duration_ms = Math.round((performance.now() - started) * 1000) / 1000;
  t.diagnostic(`hot-path duration_ms=${duration_ms} ops=400`);
  assert.ok(duration_ms < 5000, `hot path too slow: ${duration_ms}ms`);
});

test("compact rewrites atomically via tmp+rename", () => {
  const seen = [];
  const fs = memFs();
  const origRename = fs.rename;
  fs.rename = (a, b) => {
    seen.push([a, b]);
    origRename(a, b);
  };
  const r = createPersistedRegistry({ path: "r.jsonl", fs });
  r.register(tool());
  assert.equal(r.compact().ok, true);
  assert.deepEqual(seen, [["r.jsonl.tmp", "r.jsonl"]]);
});
