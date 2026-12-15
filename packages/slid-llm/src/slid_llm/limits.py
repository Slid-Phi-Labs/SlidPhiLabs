"""Abuse limits for the open product guide.

Everything here is in memory and per process. That is on purpose: the guide
runs as a single small server, and a restart only gives visitors a fresh
allowance. Two kinds of limit:

* Per visitor (by IP address): messages per minute and messages per day.
* Whole site, per UTC day: how many model calls and roughly how many model
  tokens we are willing to pay for. When that runs out the guide keeps
  answering from the lab's pages, it just stops calling the model.
"""

from __future__ import annotations

import threading
import time
from collections import OrderedDict, deque
from dataclasses import dataclass
from typing import Callable

DEFAULT_PER_IP_MINUTE = 6
DEFAULT_PER_IP_DAY = 80
DEFAULT_MODEL_REQUESTS_PER_DAY = 1500
DEFAULT_MODEL_TOKENS_PER_DAY = 900_000
MAX_TRACKED_IPS = 20_000


@dataclass(frozen=True)
class Verdict:
    ok: bool
    reason: str = ""
    retry_after: int = 0


class Limits:
    def __init__(
        self,
        *,
        per_ip_minute: int = DEFAULT_PER_IP_MINUTE,
        per_ip_day: int = DEFAULT_PER_IP_DAY,
        model_requests_per_day: int = DEFAULT_MODEL_REQUESTS_PER_DAY,
        model_tokens_per_day: int = DEFAULT_MODEL_TOKENS_PER_DAY,
        clock: Callable[[], float] = time.time,
    ) -> None:
        self.per_ip_minute = per_ip_minute
        self.per_ip_day = per_ip_day
        self.model_requests_per_day = model_requests_per_day
        self.model_tokens_per_day = model_tokens_per_day
        self._clock = clock
        self._lock = threading.Lock()
        self._recent: OrderedDict[str, deque[float]] = OrderedDict()
        self._day_counts: dict[str, int] = {}
        self._day = self._today()
        self._model_requests = 0
        self._model_tokens = 0

    def _today(self) -> int:
        return int(self._clock() // 86400)

    def _roll(self) -> None:
        today = self._today()
        if today != self._day:
            self._day = today
            self._day_counts = {}
            self._model_requests = 0
            self._model_tokens = 0

    def check_visitor(self, ip: str) -> Verdict:
        """Count one chat message from this visitor, or say why not."""
        now = self._clock()
        with self._lock:
            self._roll()
            if self._day_counts.get(ip, 0) >= self.per_ip_day:
                seconds = int(86400 - (now % 86400))
                return Verdict(False, "daily", seconds)
            stamps = self._recent.get(ip)
            if stamps is None:
                stamps = deque()
                self._recent[ip] = stamps
                while len(self._recent) > MAX_TRACKED_IPS:
                    self._recent.popitem(last=False)
            else:
                self._recent.move_to_end(ip)
            while stamps and now - stamps[0] >= 60:
                stamps.popleft()
            if len(stamps) >= self.per_ip_minute:
                return Verdict(False, "minute", max(1, int(60 - (now - stamps[0])) + 1))
            stamps.append(now)
            self._day_counts[ip] = self._day_counts.get(ip, 0) + 1
            if len(self._day_counts) > MAX_TRACKED_IPS:
                self._day_counts.pop(next(iter(self._day_counts)))
            return Verdict(True)

    def reserve_model_call(self, estimated_tokens: int) -> bool:
        """Reserve one model call against today's budget. False means: use pages only."""
        with self._lock:
            self._roll()
            if self._model_requests >= self.model_requests_per_day:
                return False
            if self._model_tokens + estimated_tokens > self.model_tokens_per_day:
                return False
            self._model_requests += 1
            self._model_tokens += estimated_tokens
            return True

    def settle_model_call(self, reserved: int, actual: int) -> None:
        """Replace the reserved estimate with what the call really used."""
        with self._lock:
            self._roll()
            self._model_tokens = max(0, self._model_tokens - reserved + actual)

    def refund_model_call(self, reserved: int) -> None:
        """A call that never reached the model should not eat the budget."""
        with self._lock:
            self._roll()
            self._model_requests = max(0, self._model_requests - 1)
            self._model_tokens = max(0, self._model_tokens - reserved)

    def usage(self) -> dict[str, int]:
        with self._lock:
            self._roll()
            return {
                "model_requests_today": self._model_requests,
                "model_requests_cap": self.model_requests_per_day,
                "model_tokens_today": self._model_tokens,
                "model_tokens_cap": self.model_tokens_per_day,
                "visitors_today": len(self._day_counts),
                "per_ip_minute": self.per_ip_minute,
                "per_ip_day": self.per_ip_day,
            }
