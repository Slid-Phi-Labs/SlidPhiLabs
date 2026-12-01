/**
 * HQ kill 0.1.0 — single kill/revoke check helper (WS6 control tower).
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 *
 * Scopes: HQ settings.killAll, agent status killed|revoked, run status
 * killed. Fail-closed: unreadable/corrupt kill state counts as killed.
 * Pure: checkKill(state) -> { killed, scope, reason }; never throws.
 */
export const HQ_KILL_VERSION = "0.1.0";

/**
 * @param {object} state { settings?, agent?, run?, unreadable? }
 *   unreadable:true (or a non-object state) means kill state could not be
 *   read -> killed. Missing optional scopes are simply not killed.
 */
export function checkKill(state) {
  try {
    if (!state || typeof state !== "object" || Array.isArray(state)) {
      return { killed: true, scope: "unreadable", reason: "kill_state_unreadable" };
    }
    if (state.unreadable === true) {
      return { killed: true, scope: "unreadable", reason: "kill_state_unreadable" };
    }
    const settings = state.settings;
    if (settings !== undefined) {
      if (!settings || typeof settings !== "object" || Array.isArray(settings)) {
        return { killed: true, scope: "hq", reason: "kill_state_unreadable" };
      }
      if (settings.killAll === true) return { killed: true, scope: "hq", reason: "kill_all" };
    }
    const agent = state.agent;
    if (agent !== undefined && agent !== null) {
      const st = String(agent.status || "");
      if (st === "killed") return { killed: true, scope: "agent", reason: "agent_killed" };
      if (st === "revoked") return { killed: true, scope: "agent", reason: "agent_revoked" };
    }
    const run = state.run;
    if (run !== undefined && run !== null) {
      if (String(run.status || "") === "killed") {
        return { killed: true, scope: "run", reason: "run_killed" };
      }
    }
    return { killed: false, scope: null, reason: null };
  } catch {
    return { killed: true, scope: "unreadable", reason: "kill_state_unreadable" };
  }
}

export function isKilled(state) {
  return checkKill(state).killed;
}
