# TruGame 30-second demo (standalone)

> **Honesty (2026-12-01):** On main, demo_30s.py and 	rugame_demo_30s.mp4 are **missing**
> (only frames / __pycache__ may remain). Working restore lives on open PR
> https://github.com/Slid-Phi-Labs/SlidPhiLabs/pull/135 (muse/trugame-demo-30s).
> **Product-or-archive** decision is still open — no invented SKU.


## Requirements
```bash
pip install matplotlib numpy
# ffmpeg on PATH for mp4 encode (optional — frames still render without it)
```

## Run
```bash
cd trugame-demo-30s
python3 demo_30s.py
```

Outputs:
- `demo_frames/frame_XXXXX.png` — rendered frames
- `trugame_demo_30s.mp4` — 30s video (if ffmpeg available)

Pre-built video is included: `trugame_demo_30s.mp4`
