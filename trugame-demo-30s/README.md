# TruGame 30-second demo (standalone)

> **Honesty (2026-12-07):** `demo_30s.py` is restored on the lab work branch
> and verified: `python demo_30s.py` renders 900 frames, exit 0 (mp4 encode
> needs ffmpeg on PATH; frames render without it). PR #135 to main is
> conflicted and superseded by this restore. **Product-or-archive** decision
> is still open - no invented SKU.


## Requirements
```bash
pip install matplotlib numpy
# ffmpeg on PATH for mp4 encode (optional - frames still render without it)
```

## Run
```bash
cd trugame-demo-30s
python3 demo_30s.py
```

Outputs:
- `demo_frames/frame_XXXXX.png` - rendered frames
- `trugame_demo_30s.mp4` - 30s video (if ffmpeg available)

Pre-built video is included: `trugame_demo_30s.mp4`
