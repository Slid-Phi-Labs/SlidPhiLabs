// Phi Console homepage: the live ArN run demo and the product family tabs.
// Without JavaScript the page shows a finished run and every product family.
(function () {
  document.documentElement.classList.add("js");

  const run = document.querySelector("[data-run]");
  if (run) {
    const JOBS = [
      { tool: "Calls a record lookup", cost: 2 },
      { tool: "Calls a match check", cost: 5 },
      { tool: "Calls a CuNi money audit", cost: 25 },
    ];
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const $ = (s) => run.querySelector(s);
    const jobs = $("[data-run-jobs]"), limitBox = $("[data-run-limit]"), range = $("#run-limit");
    const out = $("[data-run-limit-out]"), list = $("[data-run-steps]"), go = $("[data-run-go]");
    const status = $("[data-run-status]"), dot = $("[data-run-dot]");
    const spentEl = $("[data-run-spent]"), leftEl = $("[data-run-left]");
    const state = { job: 0, limit: 10, cursor: 6, blockedAt: -1, running: false };
    let timer = 0;

    const steps = () => [
      { p: "ArN", t: "Signs the agent's name", c: 0 },
      { p: "Warrant", t: "Sets the spend limit to " + state.limit + " tokens", c: 0 },
      { p: "PSi", t: "Loads only the memory this job needs", c: 0 },
      { p: "Tollkeeper", t: JOBS[state.job].tool, c: JOBS[state.job].cost },
      { p: "CuNi", t: "Checks Python = Go = JavaScript", c: 5 },
      { p: "PqueC", t: "Seals the receipt post-quantum", c: 0 },
    ];

    function paint() {
      const s = steps();
      let spent = 0;
      list.innerHTML = "";
      s.forEach((step, i) => {
        const done = i < state.cursor, blocked = i === state.blockedAt;
        const active = state.running && i === state.cursor;
        if (done) spent += step.c;
        const li = document.createElement("li");
        li.dataset.state = blocked ? "blocked" : done ? "done" : active ? "active" : "pending";
        li.innerHTML = '<span class="d" aria-hidden="true"></span><span class="p"></span><span class="t"></span><span class="c"></span>';
        li.querySelector(".p").textContent = step.p;
        li.querySelector(".t").textContent = blocked ? "Blocked: this call would pass the limit" : step.t;
        li.querySelector(".c").textContent = step.c ? "−" + step.c : "0";
        list.appendChild(li);
      });
      const finished = state.cursor >= s.length && state.blockedAt < 0;
      spentEl.textContent = spent;
      leftEl.textContent = state.limit - spent;
      out.textContent = state.limit + " tokens";
      status.textContent = state.running ? "running…" : state.blockedAt >= 0 ? "stopped by Warrant" : finished ? "complete · sealed" : "ready";
      dot.style.background = state.blockedAt >= 0 ? "#ff8a7a" : state.running ? "#e9c46a" : finished ? "#7fd1a8" : "#6b7583";
      go.textContent = state.running ? "Running…" : (finished || state.blockedAt >= 0) ? "Run again" : "Run the job";
      go.disabled = state.running;
    }

    function tick() {
      const s = steps();
      if (state.cursor >= s.length) { state.running = false; return paint(); }
      const spent = s.slice(0, state.cursor).reduce((a, x) => a + x.c, 0);
      if (spent + s[state.cursor].c > state.limit) {
        state.blockedAt = state.cursor; state.running = false; return paint();
      }
      state.cursor += 1;
      paint();
      if (state.cursor < s.length) timer = setTimeout(tick, reduced ? 0 : 620);
      else { state.running = false; paint(); }
    }

    function reset() { clearTimeout(timer); state.cursor = -1; state.blockedAt = -1; state.running = false; paint(); }

    jobs.hidden = false; limitBox.hidden = false; go.hidden = false;
    jobs.addEventListener("click", (e) => {
      const b = e.target.closest("[data-job]");
      if (!b) return;
      state.job = Number(b.dataset.job);
      jobs.querySelectorAll("[data-job]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      reset();
    });
    range.addEventListener("input", () => { state.limit = Number(range.value); reset(); });
    go.addEventListener("click", () => {
      if (state.running) return;
      clearTimeout(timer);
      state.cursor = 0; state.blockedAt = -1; state.running = true;
      paint();
      timer = setTimeout(tick, reduced ? 0 : 380);
    });
    paint();
  }

  const tablist = document.querySelector("[data-tabs]");
  if (tablist) {
    const tabs = [...tablist.querySelectorAll("[role=tab]")];
    function select(tab, focus) {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      });
      if (focus) tab.focus();
    }
    tablist.hidden = false;
    tablist.addEventListener("click", (e) => { const t = e.target.closest("[role=tab]"); if (t) select(t); });
    tablist.addEventListener("keydown", (e) => {
      const i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      if (e.key === "ArrowRight") { e.preventDefault(); select(tabs[(i + 1) % tabs.length], true); }
      if (e.key === "ArrowLeft") { e.preventDefault(); select(tabs[(i - 1 + tabs.length) % tabs.length], true); }
    });
    select(tabs[0]);
  }
})();
