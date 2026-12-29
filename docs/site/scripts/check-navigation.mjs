// Headless-Chrome check for the truth-built site: every page fits desktop and
// mobile widths, the mobile menu opens and closes from the keyboard, and the
// guide dialog opens. Screenshots of every page go to $SHOTS_DIR (or the temp
// directory) as <page>-desktop.png / <page>-mobile.png.
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const tmp = process.env.RUNNER_TEMP || tmpdir();
const shots = process.env.SHOTS_DIR || tmp;
await mkdir(shots, { recursive: true });
const profile = await mkdtemp(path.join(tmp, "site-browser-"));
const endpoint = "http://127.0.0.1:19845";
const origin = "http://127.0.0.1:19846";
const chromeBin = process.env.CHROME_BIN || (process.platform === "win32" ? "msedge" : "google-chrome");
const truth = JSON.parse(await readFile(new URL("../content/truth.json", import.meta.url), "utf8"));
const site = spawn(process.execPath, [fileURLToPath(new URL("../server.mjs", import.meta.url))], {
  env: { ...process.env, HOST: "127.0.0.1", PORT: "19846", AUTH_DIR: profile }, stdio: "inherit"
});
const chrome = spawn(chromeBin, [
  "--headless", "--disable-gpu", "--no-first-run", "--no-sandbox", "--hide-scrollbars", "--remote-debugging-port=19845", "--user-data-dir=" + profile, "about:blank"
], { stdio: "ignore" });
let socket;
try {
  let target;
  for (let i = 0; i < 80 && !target; i++) {
    try {
      const targets = await (await fetch(endpoint + "/json")).json();
      if ((await fetch(origin)).ok) target = targets.find((t) => t.type === "page");
    } catch { /* wait for the two local services */ }
    if (!target) await delay(200);
  }
  assert.ok(target, "Chrome and the local site started");
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  const pending = new Map();
  let sequence = 0;
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    const entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    if (message.error) entry.reject(new Error(message.error.message)); else entry.resolve(message.result);
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
  async function evaluate(expression) {
    const out = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    assert.ok(!out.exceptionDetails, out.exceptionDetails?.exception?.description);
    return out.result.value;
  }
  async function key(name, code) {
    const text = name === "Enter" ? "\r" : undefined;
    await send("Input.dispatchKeyEvent", { type: text ? "keyDown" : "rawKeyDown", key: name, code: name, text, windowsVirtualKeyCode: code });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: name, code: name, windowsVirtualKeyCode: code });
  }
  async function open(url) {
    await send("Page.navigate", { url });
    for (let i = 0; i < 80; i++) {
      if (await evaluate("document.readyState === 'complete' && !!document.getElementById('sp-header')")) break;
      await delay(100);
    }
    await evaluate("document.fonts.ready.then(() => true)");
  }
  async function fullShot(file) {
    const h = await evaluate("Math.ceil(document.documentElement.scrollHeight)");
    const w = await evaluate("innerWidth");
    const capture = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: Math.min(h, 16000), scale: 1 } });
    await writeFile(path.join(shots, file), Buffer.from(capture.data, "base64"));
  }
  await send("Page.enable");
  await send("Network.enable");
  if (!process.env.ALLOW_NETWORK) await send("Network.setBlockedURLs", { urls: ["https://*"] });
  const views = [["desktop", 1440, 900, false], ["mobile", 390, 844, true], ["small", 320, 700, true]];
  for (const [name, width, height, mobile] of views) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
    for (const page of truth.pages) {
      await open(origin + page.path);
      assert.equal(await evaluate("document.querySelectorAll('#sp-header').length"), 1, page.path + " has one header");
      assert.ok(await evaluate("document.documentElement.scrollWidth <= innerWidth"), page.path + " fits " + width + "px");
      if (page.id === "home") {
        assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('.portal'), a => a.pathname)"), ["/math-research", "/pcc-data", "/agentic-ops"]);
        // Decorative infinite animations never resolve their finished promises.
        // Keep waiting for all finite entrance transitions before screenshots.
        await evaluate("Promise.all(document.getAnimations().filter(a => Number.isFinite(a.effect?.getComputedTiming().endTime)).map(a => a.finished)).then(() => true)");
      }
      if (name !== "small") await fullShot(page.id + "-" + name + ".png");
    }
    await open(origin + "/pcc-data");
    const navShown = "getComputedStyle(document.getElementById('sp-nav')).display !== 'none'";
    if (mobile) {
      assert.ok(!(await evaluate(navShown)), "menu starts closed at " + width);
      await evaluate("document.querySelector('.sp-menu-toggle').focus()");
      await key("Enter", 13);
      assert.ok(await evaluate(navShown), "Enter opens the menu at " + width);
      assert.equal(await evaluate("document.querySelector('.sp-menu-toggle').getAttribute('aria-expanded')"), "true");
      await key("Escape", 27);
      assert.ok(!(await evaluate(navShown)), "Escape closes the menu at " + width);
      assert.ok(await evaluate("document.activeElement.matches('.sp-menu-toggle')"), "focus returns to the toggle");
      await evaluate("document.querySelector('.sp-menu-toggle').click()");
    } else {
      assert.ok(await evaluate(navShown), "nav shows on desktop");
    }
    await evaluate("document.querySelector('#sp-nav [data-guide]').click()");
    assert.ok(await evaluate("document.getElementById('sp-guide').open"), "guide dialog opens at " + width);
    assert.ok(await evaluate("/llm\\.slidphilabs\\.com/.test(document.querySelector('#sp-guide iframe').src)"), "guide frame points at the open guide");
    await key("Escape", 27);
    assert.ok(!(await evaluate("document.getElementById('sp-guide').open")), "Escape closes the guide");
    for (const kept of ["/pay", "/explore/arn/", "/persist"]) {
      await open(origin + kept);
      assert.equal(await evaluate("document.querySelectorAll('#sp-header').length"), 1, kept + " has the site header");
    }
    console.log("Verified " + truth.pages.length + " pages, menu, guide and kept pages at " + width + "px.");
  }
} finally {
  socket?.close();
  chrome.kill();
  site.kill();
}
