// The free try on /box. Talks to /api/box; every word shown comes from the page's copy block.
(() => {
  const btn = document.getElementById("sp-try-start");
  const out = document.getElementById("sp-try-status");
  const copyEl = document.getElementById("sp-try-copy");
  if (!btn || !out || !copyEl) return;
  const copy = JSON.parse(copyEl.textContent || "{}");
  function show(lines, ok) {
    out.hidden = false;
    out.className = "sp-try-status " + (ok ? "ok" : "err");
    out.textContent = "";
    lines.forEach((line, i) => {
      const p = document.createElement(i === 0 ? "strong" : "p");
      p.textContent = line;
      if (i === 0) { const wrap = document.createElement("p"); wrap.appendChild(p); out.appendChild(wrap); } else out.appendChild(p);
    });
  }
  function paint(d, startedNow) {
    if (!d) return;
    if (d.door === "gated" || d.box_open === false) { show([copy.closed], false); return; }
    const hours = d.hours_left == null ? null : Number(d.hours_left);
    const lines = [startedNow ? copy.started : copy.open];
    if (hours != null && Number.isFinite(hours)) lines.push(copy.left.replace("{hours}", hours.toFixed(1)));
    lines.push(copy.next);
    show(lines, true);
  }
  async function ping(start) {
    try {
      const r = await fetch("/api/box", { method: start ? "POST" : "GET", credentials: "same-origin" });
      const d = await r.json();
      if (start || d.door === "black-box" || d.door === "seat" || d.door === "gated") paint(d, start && d.ok);
    } catch {
      show([copy.error], false);
    }
  }
  btn.addEventListener("click", () => ping(true));
  ping(false);
})();
