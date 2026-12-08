/**
 * AgentHQ coordination room - append-only chat per HQ slug.
 * Dual license: AGPL-3.0-or-later OR Slid Phi Labs Commercial. See /LICENSE.
 *
 * Store: AUTH_DIR/hq/<slug>.coord.jsonl (one JSON object per line).
 * Auth: caller supplies verified management token (hq.js checks Bearer).
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const MAX_TEXT = 4000;
const MAX_HISTORY = 200;
const FROM_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,31}$/;

export function coordPath(dir, slug) {
  return path.join(dir, `${slug}.coord.jsonl`);
}

export function normalizeFrom(raw, fallback = "human") {
  const s = String(raw || fallback).trim();
  if (!FROM_RE.test(s)) return null;
  return s;
}

export function normalizeRole(raw) {
  const r = String(raw || "human").toLowerCase();
  if (r === "agent" || r === "human" || r === "system") return r;
  return null;
}

export function buildMessage({ from, role, text, type }) {
  const body = String(text || "").trim();
  if (!body) return { ok: false, reason: "empty_text" };
  if (body.length > MAX_TEXT) return { ok: false, reason: "text_too_long" };
  const who = normalizeFrom(from, role === "agent" ? "agent" : "human");
  if (!who) return { ok: false, reason: "bad_from" };
  const seat = normalizeRole(role);
  if (!seat) return { ok: false, reason: "bad_role" };
  return {
    ok: true,
    message: {
      id: crypto.randomUUID(),
      ts: new Date().toISOString(),
      from: who,
      role: seat,
      type: type ? String(type).slice(0, 40) : "chat",
      text: body,
    },
  };
}

export function appendCoord(dir, slug, message) {
  fs.mkdirSync(dir, { recursive: true });
  const p = coordPath(dir, slug);
  fs.appendFileSync(p, JSON.stringify(message) + "\n", "utf-8");
  return message;
}

export function readCoordHistory(dir, slug, limit = MAX_HISTORY) {
  const p = coordPath(dir, slug);
  let raw = "";
  try {
    raw = fs.readFileSync(p, "utf-8");
  } catch {
    return [];
  }
  const rows = [];
  for (const line of raw.split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      rows.push(JSON.parse(line));
    } catch {
      /* skip corrupt */
    }
  }
  const n = Math.max(1, Math.min(Number(limit) || MAX_HISTORY, 500));
  return rows.slice(-n);
}

export function listCoordPeers(messages) {
  const map = new Map();
  for (const m of messages) {
    if (!m || !m.from) continue;
    const prev = map.get(m.from) || { id: m.from, role: m.role || "agent", last_ts: m.ts };
    prev.role = m.role || prev.role;
    if (String(m.ts || "") >= String(prev.last_ts || "")) prev.last_ts = m.ts;
    map.set(m.from, prev);
  }
  return [...map.values()].sort((a, b) => String(a.id).localeCompare(String(b.id)));
}
