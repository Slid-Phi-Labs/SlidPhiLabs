#!/usr/bin/env python3
"""TRACK 4 - inference side-channel mitigations for lab-store/server.py.

Pure-stdlib guards + a deterministic measurement harness. This module does NOT
modify server.py; it is a drop-in layer the serving code can adopt. Assumes the
current serving is plain: no padding, no batching, no timing guards (verified
by reading lab-store/server.py - variable-length bodies, direct subprocess
dispatch, immediate send).

Guards:
  1. pad_body       - response-size padding to a block multiple.
  2. gate_to_quantum - fixed-window timing gate (pad elapsed time to quantum).
  3. add_jitter      - bounded uniform timing noise.
  4. constant_time_equal - compare_digest wrapper for hash/token checks.
  5. MicroBatcher    - batching knob: hold requests up to batch_size or
                       batch_window_s, dispatch as one group.
"""

from __future__ import annotations

import hashlib
import hmac
import math
import random
import statistics
import time
from dataclasses import dataclass, field


# ---------------------------------------------------------------- padding
def pad_body(payload: bytes, block: int = 512) -> tuple[bytes, int]:
    """Pad payload up to a multiple of block. Returns (padded, pad_len)."""
    if block <= 0:
        raise ValueError("block must be positive")
    pad_len = (-len(payload)) % block
    return payload + b"\x00" * pad_len, pad_len


def pad_len_for(size: int, block: int = 512) -> int:
    if block <= 0:
        raise ValueError("block must be positive")
    return (-size) % block


# ------------------------------------------------------- timing gate/noise
def gate_delay(elapsed_s: float, quantum_s: float) -> float:
    """Extra seconds needed to round elapsed time up to a quantum multiple."""
    if quantum_s <= 0:
        raise ValueError("quantum_s must be positive")
    if elapsed_s < 0:
        raise ValueError("elapsed_s must be >= 0")
    remainder = elapsed_s % quantum_s
    if remainder == 0:
        return 0.0
    return quantum_s - remainder


def gate_to_quantum(elapsed_s: float, quantum_s: float,
                    sleep=time.sleep) -> float:
    """Sleep until elapsed time hits the next quantum boundary. Returns slept."""
    delay = gate_delay(elapsed_s, quantum_s)
    if delay > 0:
        sleep(delay)
    return delay


def add_jitter(cap_s: float, rng: random.Random | None = None,
               sleep=time.sleep) -> float:
    """Sleep a uniform [0, cap_s) delay. Returns slept. Cap 0 disables."""
    if cap_s < 0:
        raise ValueError("cap_s must be >= 0")
    if cap_s == 0:
        return 0.0
    r = rng or random.Random()
    delay = r.random() * cap_s
    sleep(delay)
    return delay


# ---------------------------------------------------------- constant-time
def constant_time_equal(a: str, b: str) -> bool:
    return hmac.compare_digest(a, b)


def hash_equal_hex(data: bytes, hex_digest: str) -> bool:
    got = hashlib.sha256(data).hexdigest()
    return constant_time_equal(got, hex_digest.strip().lower())


# -------------------------------------------------------------- batching
@dataclass
class MicroBatcher:
    """Collect items until batch_size or window closes, then flush as a group.

    Knobs: batch_size (count trigger), batch_window_s (time trigger),
    pad_to_full (pad short final groups with None so downstream work is
    size-constant - costs wasted compute, buys shape hiding).
    """

    batch_size: int = 8
    batch_window_s: float = 0.050
    pad_to_full: bool = True
    _buf: list = field(default_factory=list, init=False, repr=False)
    _opened: float = field(default=0.0, init=False, repr=False)

    def __post_init__(self) -> None:
        if self.batch_size < 1:
            raise ValueError("batch_size must be >= 1")
        if self.batch_window_s < 0:
            raise ValueError("batch_window_s must be >= 0")

    def submit(self, item) -> list | None:
        """Add an item; returns a full group when ready, else None."""
        now = time.monotonic()
        if not self._buf:
            self._opened = now
        self._buf.append(item)
        if len(self._buf) >= self.batch_size:
            return self.flush()
        return None

    def due(self) -> bool:
        return bool(self._buf) and (
            time.monotonic() - self._opened) >= self.batch_window_s

    def flush(self) -> list:
        group = self._buf
        self._buf = []
        if self.pad_to_full and len(group) < self.batch_size:
            group = group + [None] * (self.batch_size - len(group))
        return group


# ---------------------------------------------------- measurement harness
def simulate_plain(sizes: list[int], k: float = 0.0002,
                   base: float = 0.001) -> list[float]:
    """Leaky model: latency grows linearly with input size (what plain
    serving does - bigger source => longer cuni run, visible in TTFB)."""
    return [base + k * s for s in sizes]


def simulate_guarded(sizes: list[int], k: float = 0.0002,
                     base: float = 0.001, quantum_s: float = 0.050) -> list[float]:
    """Guarded model: same work, but completion is gated to the next quantum
    boundary, so all sizes in the same bucket report identical latency."""
    return [math.ceil((base + k * s) / quantum_s) * quantum_s for s in sizes]


def slope_per_byte(sizes: list[int], lat: list[float]) -> float:
    n = len(sizes)
    mx, my = statistics.fmean(sizes), statistics.fmean(lat)
    denom = sum((x - mx) ** 2 for x in sizes)
    if denom == 0:
        return 0.0
    return sum((x - mx) * (y - my) for x, y in zip(sizes, lat)) / denom


def measure(sizes: list[int], quantum_s: float = 0.050) -> dict:
    """Before/after timing-variance report over a spread of input sizes."""
    before = simulate_plain(sizes)
    after = simulate_guarded(sizes, quantum_s=quantum_s)
    spread = lambda xs: max(xs) - min(xs)
    return {
        "sizes": list(sizes),
        "before_s": before,
        "after_s": after,
        "before_spread_s": spread(before),
        "after_spread_s": spread(after),
        "before_slope_s_per_byte": slope_per_byte(sizes, before),
        "after_slope_s_per_byte": slope_per_byte(sizes, after),
        "before_stdev_s": statistics.pstdev(before),
        "after_stdev_s": statistics.pstdev(after),
        "quantum_s": quantum_s,
    }


if __name__ == "__main__":
    import json

    sizes = [100, 500, 1000, 5000, 20000]
    print(json.dumps(measure(sizes), indent=2))
