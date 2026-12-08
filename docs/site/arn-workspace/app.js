/* ArN Workspace demo UI - talks only to the local /api/* on this host. */
"use strict";
let S = null;
let selectedRider = "";
let selectedRun = "";
const $ = (id) => document.getElementById(id);
const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

async function api(path, body) {
  const opts = body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {};
  const r = await fetch(path, opts);
  return { status: r.status, data: await r.json() };
}

function render() {
  if (!S) return;
  $("health").textContent = S.ownerChecks.every((c) => c.ok)
    ? "owners: hq-agents | hq-approvals | async-runs OK"
    : "DEGRADED: an owner call failed - see event stream";

  $("riders").innerHTML = S.riders.map((a) =>
    `<li data-rider="${esc(a.agent_id)}" class="${a.agent_id === selectedRider ? "sel" : ""}">
       <b>${esc(a.agent_id)}</b> <span class="badge">${esc(a.risk_tier)}</span> <span class="badge">${esc(a.status)}</span><br>
       <span class="mono">eval ${esc(a.eval_status)} | score ${a.benchhaus_score} (${esc(a.score_provenance)}) | $${(a.budget_cents / 100).toFixed(2)}</span></li>`).join("");
  document.querySelectorAll("[data-rider]").forEach((el) => el.addEventListener("click", () => { selectedRider = el.dataset.rider; render(); }));

  $("sessions").innerHTML = S.sessions.map((s) =>
    `<li data-run="${esc(s.run_id)}" class="${s.run_id === selectedRun ? "sel" : ""}">
       <b class="mono">${esc(s.session_id)}</b><br><span class="badge st-${esc(s.status)}">${esc(s.status)}</span>
       <span class="mono">${esc(s.agent_id)} | ${esc(s.tool)}</span></li>`).join("");
  document.querySelectorAll("[data-run]").forEach((el) => el.addEventListener("click", () => { selectedRun = el.dataset.run; render(); }));

  const m = S.mandate;
  $("standing").innerHTML = m.standingOrders.map((t) => `<li>${esc(t)}</li>`).join("");
  $("mandate-title").textContent = "Mandate: " + m.title;
  $("mandate-id").textContent = m.id + " | " + m.label;
  const done = m.legs.filter((l) => l.done).length;
  $("leg-progress").textContent = `Legs ${done}/${m.legs.length} done`;
  $("orders").innerHTML = m.orders.map((o) => `<li><b>${esc(o.id)}</b> ${esc(o.text)} <span class="badge">${esc(o.state)}</span></li>`).join("");
  $("route").innerHTML = m.route.map((t) => `<li>${esc(t)}</li>`).join("");
  $("legs").innerHTML = m.legs.map((l) =>
    `<li><button data-leg="${esc(l.id)}" aria-pressed="${l.done}">${l.done ? " reopen" : "mark done"}</button>
       <span class="${l.done ? "done" : ""}"><b>${esc(l.id)}</b> ${esc(l.text)}</span></li>`).join("");
  document.querySelectorAll("[data-leg]").forEach((el) => el.addEventListener("click", async () => {
    const r = await api("/api/leg", { leg_id: el.dataset.leg });
    if (r.data.state) { S = r.data.state; render(); }
  }));
  $("sentries").innerHTML = m.sentries.map((s) =>
    `<li><b>${esc(s.id)}</b> on <span class="mono">${esc(s.on)}</span> -> ${esc(s.then)} <span class="badge">${s.enabled ? "on" : "off"}</span></li>`).join("");

  $("timeline").innerHTML = S.runs.map((r) =>
    `<li class="${r.run_id === selectedRun ? "sel" : ""}"><b class="mono">${esc(r.run_id)}</b>
       <span class="badge st-${esc(r.status)}">${esc(r.status)}</span> ${esc(r.spec.tool || "")} | task ${esc(r.spec.task_id || "")} | ${esc(r.submitted_at)}
       ${["queued", "running", "awaiting_approval"].includes(r.status) ? `<button class="act" data-kill="${esc(r.run_id)}">Kill run</button>` : ""}</li>`).join("");
  document.querySelectorAll("[data-kill]").forEach((el) => el.addEventListener("click", async () => {
    const r = await api("/api/kill", { run_id: el.dataset.kill });
    if (r.data.state) { S = r.data.state; render(); }
  }));

  const i = S.inspector;
  const rider = S.riders.find((a) => a.agent_id === selectedRider) || S.riders[0];
  $("credential").innerHTML = `<div class="kv"><b>${esc(i.credential.warrant_id)}</b> (${esc(i.label)})<br>
    rider: ${esc(rider ? rider.agent_id : "-")} | level ${esc(i.credential.level)} | jti <span class="mono">${esc(i.credential.rider_jti)}</span><br>
    actions: ${i.credential.actions.map(esc).join(", ")}<br>allow_hosts: ${i.credential.allow_hosts.map(esc).join(", ")}<br>
    caps: max_usd ${i.credential.max_usd} | max_calls ${i.credential.max_calls}<br>${esc(i.credential.exp_label)}</div>`;
  $("jwks").innerHTML = `<div class="kv"><span class="badge">${esc(i.jwks.status)}</span> kid <span class="mono">${esc(i.jwks.kid)}</span> | ${esc(i.jwks.alg)}<br>${esc(i.jwks.detail)}</div>`;
  const pol = S.fixtures.policyDecision;
  $("policy").innerHTML = pol
    ? `<div class="kv">fixture <b>${esc(pol.policy_id)} v${pol.policy_version}</b> -> <span class="badge">${esc(pol.decision)}</span> (${esc(pol.reason_code)}, label ${esc(pol.label)})<br>
       subject: <span class="mono">${esc(pol.subject.tool)}/${esc(pol.subject.action)}</span> - shared fixture from acn-protocol/schemas/fixtures</div>`
    : `<div class="kv err">policy fixture unreadable (degraded)</div>`;

  $("approvals").innerHTML = S.approvals.map((a) => {
    const expired = a.expires_at && Date.parse(a.expires_at) <= Date.now();
    const pending = a.decision === "pending";
    return `<div class="kv"><b class="mono">${esc(a.id)}</b> run ${esc(a.run_id)} | ${esc(a.verdict)}<br>
      decision: <span class="badge">${esc(a.decision)}</span>${expired ? ' <span class="badge">expired</span>' : ""} expires ${esc(a.expires_at)}<br>
      ${pending ? `<button class="act" data-decide="approved:${esc(a.id)}">Approve</button><button class="act" data-decide="rejected:${esc(a.id)}">Reject</button>` : `by ${esc(a.decided_by)} at ${esc(a.decided_at)}`}</div><hr>`;
  }).join("") || "<div class='kv'>none</div>";
  document.querySelectorAll("[data-decide]").forEach((el) => el.addEventListener("click", async () => {
    const [decision, id] = el.dataset.decide.split(":");
    const r = await api("/api/decide", { id, decision });
    if (r.data.state) { S = r.data.state; render(); }
    if (!r.data.ok) $("health").textContent = `Last decision refused (${r.data.reason || "error"}) - fail-closed, see event stream`;
  }));

  const pct = Math.min(100, Math.round((i.budget.spent_cents / i.budget.cap_cents) * 100));
  $("budget").innerHTML = `<div class="kv">spent $${(i.budget.spent_cents / 100).toFixed(2)} of $${(i.budget.cap_cents / 100).toFixed(2)} (${pct}%, ${esc(i.label)})<br>
    calls ${i.budget.calls_used}/${i.budget.calls_cap}<div class="meter"><i style="width:${pct}%"></i></div></div>`;
  $("traces").innerHTML = `<ol class="notes">${i.traces.map((t) => `<li>${esc(t.stage)} | <span class="mono">${esc(t.tool)}</span> | ${esc(t.verdict)}</li>`).join("")}</ol>`;
  const rec = S.fixtures.outcomeReceipt;
  $("receipts").innerHTML = rec
    ? `<div class="kv">fixture <b class="mono">${esc(rec.id)}</b> verdict <span class="badge">${esc(rec.verdict)}</span> ok=${rec.ok}<br>
       <span class="mono small">in ${esc(rec.input_digest.slice(0, 16))}... out ${esc(rec.output_digest.slice(0, 16))}...</span><br>
       run receipts: ${S.runs.reduce((n, r) => n + (r.receipts || []).length, 0)} filed in this demo session</div>`
    : `<div class="kv err">receipt fixture unreadable (degraded)</div>`;
  $("schemas").textContent = S.schemas.join(" | ") || "(none found - degraded)";
  $("events").innerHTML = S.events.map((e) => `<li>[${esc(e.at)}] ${esc(e.kind)}: ${esc(e.text)}</li>`).join("");
}

(async () => {
  try {
    const r = await api("/api/state");
    if (!r.data.ok) throw new Error(r.data.reason || "state failed");
    S = r.data.state;
    selectedRider = S.riders[0] ? S.riders[0].agent_id : "";
    selectedRun = S.runs[0] ? S.runs[0].run_id : "";
    render();
  } catch (err) {
    $("health").innerHTML = `<span class="err">Failed to load /api/state: ${esc(err.message)} - is the local server running?</span>`;
  }
})();
