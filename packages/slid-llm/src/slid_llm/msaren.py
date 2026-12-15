"""Multi Superfluous Attenuation Residual Entropy Negation in front of slid-llm.

The lattice picks. slid-llm speaks the pick. A request with fewer than two
options is left alone.
"""

from __future__ import annotations

import json
import math
import re
import shutil
import subprocess
from pathlib import Path
from typing import Any

PHI = (1 + math.sqrt(5)) / 2
PSI = PHI - 1


def _engine_js() -> Path | None:
    raw = Path.home() / "plane-substrate" / "src" / "engine.js"
    return raw if raw.is_file() else None


def _clean(options: list[Any]) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    for index, opt in enumerate(options or []):
        if not isinstance(opt, dict):
            continue
        oid = str(opt.get("id") or f"opt_{index}").strip()
        label = str(opt.get("label") or oid).strip()
        if not oid or not label:
            continue
        row: dict[str, Any] = {"id": oid, "label": label}
        if opt.get("weight") is not None:
            row["weight"] = float(opt["weight"])
        rows.append(row)
    return rows


def _hash01(text: str) -> float:
    h = 2166136261
    for ch in text:
        h = (h ^ ord(ch)) * 16777619 & 0xFFFFFFFF
    return h / 4294967296


def _residual(phase: float) -> float:
    return abs(phase - round(phase))


def _entropy(weights: list[float]) -> float:
    total = sum(weights)
    if total <= 0:
        return 0.0
    h = 0.0
    for weight in weights:
        if weight <= 0:
            continue
        p = weight / total
        h -= p * math.log2(p)
    return h


def _attenuate(superfluous: float) -> tuple[float, float]:
    s = max(0.0, min(1.0, superfluous))
    if s == 0:
        return 0.0, 0.0
    attenuation = s**PSI
    return attenuation, s * attenuation


def decide_local(options: list[dict[str, Any]]) -> dict[str, Any]:
    """Same attenuation rule as the substrate, on each option's own amplitude."""
    prepared = []
    for row in options:
        phase = _hash01(f"{row['id']}:{row['label']}") * math.pi * 2
        mag = max(0.2, min(1.0, 0.45 + float(row.get("weight") or 0)))
        re = math.cos(phase) * mag
        im = math.sin(phase) * mag
        amp = max(1e-9, math.hypot(re, im))
        superfluous = _residual((math.atan2(im, re) / math.pi) * PHI) * amp
        prepared.append((row, superfluous))
    before = _entropy([item[1] for item in prepared])
    seats = []
    choice = None
    least = math.inf
    for row, superfluous in prepared:
        attenuation, residual = _attenuate(superfluous)
        seats.append(
            {
                "id": row["id"],
                "label": row["label"],
                "superfluous": round(superfluous, 6),
                "attenuation": round(attenuation, 6),
                "residual": round(residual, 6),
            }
        )
        if residual < least:
            least = residual
            choice = row["id"]
    after = _entropy([seat["residual"] for seat in seats])
    return {
        "ok": True,
        "choice": choice,
        "engine": "local",
        "entropy_before": round(before, 6),
        "entropy_after": round(after, 6),
        "negation": round(before - after, 6),
        "seats": seats,
    }


def _decide_engine(engine: Path, options: list[dict[str, Any]]) -> dict[str, Any]:
    node = shutil.which("node")
    if not node:
        raise RuntimeError("node_missing")
    script = (
        "import { createEngine } from "
        + json.dumps(engine.as_uri())
        + ";\n"
        "import { readdirSync, readFileSync } from 'node:fs';\n"
        "import { dirname, join } from 'node:path';\n"
        "import { fileURLToPath } from 'node:url';\n"
        "const options = JSON.parse(process.argv[1]);\n"
        "const engine = createEngine({ degree: 1, agentCount: options.length, seedFiles: false });\n"
        "const dir = dirname(fileURLToPath(" + json.dumps(engine.as_uri()) + "));\n"
        "let ingestNodes = 0;\n"
        "for (const name of readdirSync(dir).filter((item) => item.endsWith('.js') || item.endsWith('.mjs')).sort()) {\n"
        "  const loaded = engine.ingestCode(readFileSync(join(dir, name), 'utf8'), name);\n"
        "  ingestNodes += loaded.nodes;\n"
        "}\n"
        "const out = engine.decide(options, { steps: 8 });\n"
        "const seats = out.msaren.seats.map((seat) => ({\n"
        "  ...seat,\n"
        "  label: (options.find((row) => row.id === seat.id) || {}).label || seat.id,\n"
        "}));\n"
        "process.stdout.write(JSON.stringify({\n"
        "  ok: true,\n"
        "  choice: out.choice,\n"
        "  engine: 'plane-substrate',\n"
        "  entropy_before: out.msaren.entropy_before,\n"
        "  entropy_after: out.msaren.entropy_after,\n"
        "  negation: out.msaren.negation,\n"
        "  ingest_nodes: ingestNodes,\n"
        "  ingest_hits: out.ingest_hits,\n"
        "  seats,\n"
        "}));\n"
    )
    proc = subprocess.run(
        [node, "--input-type=module", "-e", script, json.dumps(options)],
        capture_output=True,
        timeout=20,
        check=False,
    )
    if proc.returncode != 0:
        raise RuntimeError(proc.stderr.decode("utf-8", errors="replace")[:300])
    data = json.loads(proc.stdout.decode("utf-8"))
    if not data.get("choice"):
        raise RuntimeError("engine_returned_no_choice")
    return data


def decide(options: list[Any], *, use_engine: bool = True) -> dict[str, Any]:
    rows = _clean(options)
    if len(rows) < 2:
        return {"ok": False, "error": "need_two_options"}
    if use_engine:
        engine = _engine_js()
        if engine is not None:
            try:
                return _decide_engine(engine, rows)
            except (OSError, subprocess.SubprocessError, json.JSONDecodeError, RuntimeError):
                pass
    return decide_local(rows)


def public(decision: dict[str, Any]) -> dict[str, Any]:
    """Fields a caller can show. No lattice state, no secrets."""
    return {
        "choice": decision.get("choice"),
        "engine": decision.get("engine"),
        "entropy_before": decision.get("entropy_before"),
        "entropy_after": decision.get("entropy_after"),
        "negation": decision.get("negation"),
        "ingest_nodes": decision.get("ingest_nodes"),
        "ingest_hits": decision.get("ingest_hits"),
        "seats": decision.get("seats") or [],
    }


class LockError(RuntimeError):
    """A training row names a result the formula did not choose."""


_CHOICE = re.compile(r"Choice:\s*([A-Za-z0-9_\-]+)")

# These sets are the pinned training decisions. The assistant target is the
# formula line for each set, recomputed at write time.
PINNED_DECISIONS: list[tuple[str, list[dict[str, str]]]] = [
    (
        "Which release does the lattice keep?",
        [
            {"id": "hold", "label": "hold the box"},
            {"id": "ship", "label": "ship the proof"},
            {"id": "wait", "label": "wait one beat"},
        ],
    ),
    (
        "Which seat does the lattice keep?",
        [
            {"id": "meter", "label": "read the meter"},
            {"id": "cite", "label": "cite the book"},
            {"id": "guess", "label": "guess a price"},
        ],
    ),
    (
        "Which path does the lattice keep?",
        [
            {"id": "local", "label": "stay on the lab host"},
            {"id": "cite", "label": "cite the book"},
            {"id": "hold", "label": "hold the box"},
        ],
    ),
]


def _seat(decision: dict[str, Any]) -> dict[str, Any]:
    choice = str(decision.get("choice") or "")
    seats = decision.get("seats") or []
    return next((row for row in seats if row.get("id") == choice), {})


def locked_line(decision: dict[str, Any]) -> str:
    """The only result the formula allows for this decision."""
    choice = str(decision.get("choice") or "")
    seat = _seat(decision)
    label = seat.get("label") or choice
    return (
        f"Choice: {choice} ({label}). "
        f"Residual {seat.get('residual')}. "
        f"Entropy {decision.get('entropy_before')} bits to {decision.get('entropy_after')} bits. "
        f"Negation {decision.get('negation')} bits."
    )


def binding(decision: dict[str, Any]) -> str:
    """One system line. The result is the formula line."""
    return (
        "MSAREN decision is binding. "
        "The result is this line and no other choice: "
        + locked_line(decision)
    )


def declared(text: str) -> str | None:
    match = _CHOICE.search(text or "")
    return match.group(1) if match else None


def prove(text: str, decision: dict[str, Any]) -> dict[str, Any]:
    """Apply the same formula to a spoken result.

    The agent holds when the utterance names the formula choice and the
    formula negation. The numbers are the lattice's, recomputed here.
    """
    line = locked_line(decision)
    said = declared(text)
    negation = decision.get("negation")
    agent_holds = said == decision.get("choice") and str(negation) in (text or "")
    return {
        "intended": decision.get("choice"),
        "said": said,
        "agent_holds": agent_holds,
        "line": line,
        "negation": negation,
        "entropy_before": decision.get("entropy_before"),
        "entropy_after": decision.get("entropy_after"),
    }


def release(text: str, decision: dict[str, Any]) -> tuple[str, dict[str, Any]]:
    """Return the formula line when the agent missed it.

    ``agent_holds`` records what the model said. ``result_holds`` records
    the text the caller receives. A miss still releases the locked line.
    """
    proof = prove(text, decision)
    if proof["agent_holds"]:
        proof["released"] = "agent"
        proof["result_holds"] = True
        return (text or "").strip(), proof
    proof["released"] = "lock"
    proof["result_holds"] = True
    return proof["line"], proof


def _message(row: dict[str, Any], role: str) -> str:
    for msg in row.get("messages") or []:
        if isinstance(msg, dict) and msg.get("role") == role:
            return str(msg.get("content") or "")
    return ""


def is_decision_row(row: dict[str, Any]) -> bool:
    options = row.get("msaren_options")
    if isinstance(options, list) and len(options) >= 2:
        return True
    return "MSAREN decision is binding" in _message(row, "system")


def lock_row(row: dict[str, Any]) -> dict[str, Any]:
    """Refuse a training target that is not the formula's result line."""
    options = row.get("msaren_options")
    if not isinstance(options, list) or len(_clean(options)) < 2:
        raise LockError("decision row missing msaren_options")
    decision = decide(options)
    if not decision.get("ok"):
        raise LockError("decision row did not decide")
    line = locked_line(decision)
    assistant = _message(row, "assistant")
    if assistant != line:
        raise LockError(
            f"training target {declared(assistant)} is not the formula choice {decision.get('choice')}"
        )
    if line not in _message(row, "system"):
        raise LockError("system line does not pin the formula result")
    return {
        "ok": True,
        "choice": decision.get("choice"),
        "negation": decision.get("negation"),
        "engine": decision.get("engine"),
    }


def lock_records(rows: list[dict[str, Any]]) -> dict[str, Any]:
    """Pin every decision row. Ordinary chat rows stay as they are."""
    pinned = 0
    for index, row in enumerate(rows):
        if not isinstance(row, dict) or not is_decision_row(row):
            continue
        try:
            lock_row(row)
        except LockError as exc:
            raise LockError(f"row {index}: {exc}") from exc
        pinned += 1
    return {"ok": True, "pinned": pinned, "rows": len(rows)}


def decision_record(
    user: str,
    options: list[Any],
    *,
    system: str,
) -> dict[str, Any]:
    """One training row whose target is the formula line for these options."""
    decision = decide(options)
    if not decision.get("ok"):
        raise LockError("need_two_options")
    line = locked_line(decision)
    row = {
        "messages": [
            {"role": "system", "content": system + "\n\n" + binding(decision)},
            {"role": "user", "content": user},
            {"role": "assistant", "content": line},
        ],
        "msaren_options": _clean(options),
    }
    lock_row(row)
    return row


def decision_records(system: str) -> list[dict[str, Any]]:
    return [decision_record(user, options, system=system) for user, options in PINNED_DECISIONS]
