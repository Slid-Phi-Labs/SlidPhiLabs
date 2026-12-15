import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const tmp = process.env.RUNNER_TEMP || tmpdir();
const profile = await mkdtemp(path.join(tmp, "lab-browser-"));
const endpoint = "http://127.0.0.1:19845";
const origin = "http://127.0.0.1:19846";
const chromeBin = process.env.CHROME_BIN || (process.platform === "win32" ? "msedge" : "google-chrome");
const site = spawn(process.execPath, [fileURLToPath(new URL("../server.mjs", import.meta.url))], {
  env: { ...process.env, HOST: "127.0.0.1", PORT: "19846", AUTH_DIR: profile }, stdio: "inherit"
});
const chrome = spawn(chromeBin, [
  "--headless", "--disable-gpu", "--no-first-run", "--remote-debugging-port=19845", "--user-data-dir=" + profile, "about:blank"
], { stdio: "ignore" });
let socket;
try {
  let target;
  for (let i = 0; i < 60 && !target; i++) {
    try {
      const targets = await (await fetch(endpoint + "/json")).json();
      if ((await fetch(origin)).ok) target = targets.find(t => t.type === "page");
    } catch { /* wait for the two local services */ }
    if (!target) await delay(200);
  }
  assert.ok(target, "Chrome and the local site started");
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  const pending = new Map();
  let sequence = 0;
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    const entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    if (message.error) entry.reject(new Error(message.error.message)); else entry.resolve(message.result);
  };
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++sequence;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }
  async function evaluate(expression) {
    const out = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    assert.ok(!out.exceptionDetails, out.exceptionDetails?.exception?.description);
    return out.result.value;
  }
  async function key(key, code) {
    const text = key === "Enter" ? "\r" : undefined;
    await send("Input.dispatchKeyEvent", { type:text ? "keyDown" : "rawKeyDown", key, code:key, text, windowsVirtualKeyCode:code });
    await send("Input.dispatchKeyEvent", { type:"keyUp", key, code:key, windowsVirtualKeyCode:code });
  }
  await send("Network.enable");
  await send("Network.setBlockedURLs", { urls:["https://*"] });
  async function preview(name, width, height) {
    const capture = await send("Page.captureScreenshot", { format: "jpeg", quality: 78 });
    await writeFile(path.join(tmp, "lab-homepage-" + name + ".jpg"), Buffer.from(capture.data, "base64"));
    if (process.env.LAB_REVIEW_PREVIEWS && width !== 320) {
      const y = await evaluate("scrollY");
      const small = await send("Page.captureScreenshot", {format:"jpeg", quality:50, clip:{x:0,y,width,height,scale:Math.min(1, 540 / width)}});
      console.log("LAB_PREVIEW_" + name + "=" + small.data);
    }
  }
  for (const [width, height] of [[1440, 900], [390, 844], [320, 700]]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await send("Page.navigate", { url:origin + "/?viewport=" + width });
    let ready = false;
    for (let i = 0; i < 80 && !ready; i++) {
      ready = await evaluate(`location.search === "?viewport=${width}" && document.readyState === "complete" && document.querySelector("#lab-mast img")?.naturalWidth > 0`);
      if (!ready) await delay(125);
    }
    assert.ok(ready, "homepage artwork loaded at " + width);
    assert.ok(await evaluate("document.documentElement.scrollWidth <= innerWidth"), "page fits " + width);
    await evaluate("document.fonts.ready.then(() => true)");
    await preview(width, width, height);
    if (width < 928) {
      assert.ok(await evaluate("document.querySelector('#lab-primary').hidden"));
      await evaluate("document.querySelector('#lab-mobile-toggle').click()");
    }
    await evaluate("document.querySelector('.lab-toggle').focus()");
    await key("Enter", 13);
    assert.ok(await evaluate("!document.querySelector('.lab-panel').hidden"), "Enter opens the dropdown at " + width + "px; " + await evaluate("JSON.stringify({focus:document.activeElement.outerHTML.slice(0,220),button:document.querySelector('.lab-toggle').outerHTML})"));
    await key("Tab", 9);
    assert.ok(await evaluate("!!document.activeElement.closest('.lab-panel')"));
    await key("Escape", 27);
    assert.ok(await evaluate("document.querySelector('.lab-panel').hidden && document.activeElement.matches('.lab-toggle')"));
    await evaluate("document.querySelector('.lab-toggle').click(); document.querySelector('main').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");
    assert.ok(await evaluate("document.querySelector('.lab-panel').hidden"));
    if (width < 928) await evaluate("document.querySelector('#lab-mobile-toggle').click()");
    await evaluate("document.querySelector('[data-lab-chat]').click()");
    assert.ok(await evaluate("document.querySelector('#lab-faq').open"));
    await key("Escape", 27);
    assert.ok(await evaluate("!!document.querySelector('#proof') && !!document.querySelector('#pricing') && !!document.querySelector('#cuni')"), "homepage proof, pricing and CuNi sections");
    assert.ok(await evaluate("getComputedStyle(document.getElementById('lab-watermark')).position === 'fixed' && getComputedStyle(document.getElementById('lab-frame')).pointerEvents === 'none'"));
    await evaluate("document.querySelector('#pricing').scrollIntoView();document.activeElement?.blur()");
    assert.ok(await evaluate("document.querySelector('#lab-watermark').getBoundingClientRect().top === 0"));
    assert.ok(await evaluate("!!document.querySelector('footer.spl-footer')"), "shared footer on the homepage");
    assert.ok(await evaluate("![...document.querySelectorAll('#lab-mast a, footer.spl-footer a')].some(a => /x402|tollkeeper/i.test(a.getAttribute('href')))"), "no x402 or Tollkeeper links in the shared header and footer");
    await preview(width + "-catalog", width, height);
    await send("Page.navigate", {url:origin + "/pcc/mosaic"});
    for (let i=0;i<60;i++) {
      if (await evaluate("location.pathname === '/pcc/mosaic' && document.readyState === 'complete' && !!document.querySelector('#lab-watermark') && !!document.querySelector('footer.spl-footer')")) break;
      await delay(100);
    }
    assert.ok(await evaluate("getComputedStyle(document.querySelector('main')).backgroundColor.startsWith('rgba(')"));
    assert.ok(await evaluate("document.documentElement.scrollWidth <= innerWidth"), "product page fits " + width);
    await preview(width + "-product", width, height);
    console.log("Verified lab artwork, menu, focus, FAQ, homepage sections and shared footer at " + width + "px.");
  }
} finally {
  socket?.close();
  chrome.kill();
  site.kill();
}
