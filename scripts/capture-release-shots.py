#!/usr/bin/env python3
"""Capture live product screenshots for Full Treatment releases."""
from __future__ import annotations

import argparse
import time
from pathlib import Path

DEFAULT_SHOTS = [
    ("arn-home", "https://spl-arn.fly.dev/"),
    ("arn-healthz", "https://spl-arn.fly.dev/healthz"),
    ("arn-llms", "https://spl-arn.fly.dev/llms.txt"),
    ("psi-persist", "https://www.slidphilabs.com/persist"),
    ("rider", "https://www.slidphilabs.com/rider"),
    ("cuni", "https://www.slidphilabs.com/cuni"),
    ("cuni-studio", "https://spl-cuni-studio.fly.dev/"),
    ("lab-home", "https://www.slidphilabs.com/"),
    ("agenthq", "https://www.slidphilabs.com/hq"),
    ("awlpay", "https://awlpay.fly.dev/"),
]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument(
        "--out",
        type=Path,
        default=Path.home() / "Documents" / "lab-full-treatment-assets" / "screenshots",
    )
    ap.add_argument("--width", type=int, default=1440)
    ap.add_argument("--height", type=int, default=900)
    args = ap.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)

    from playwright.sync_api import sync_playwright

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, channel="chrome")
        page = browser.new_page(viewport={"width": args.width, "height": args.height})
        for name, url in DEFAULT_SHOTS:
            try:
                page.goto(url, wait_until="domcontentloaded", timeout=60000)
                time.sleep(2)
                dest = args.out / f"{name}.png"
                page.screenshot(path=str(dest), full_page=True)
                print(f"OK {name} -> {dest}")
            except Exception as e:
                print(f"FAIL {name}: {e}")
        browser.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
