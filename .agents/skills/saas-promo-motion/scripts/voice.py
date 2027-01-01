"""Local $0 narration for saas-promo-motion: Kokoro-82M ONNX -> data/narration.wav + data/lines.json.

Usage:
  python voice.py <project_dir>
  python voice.py --list
"""

from __future__ import annotations

import argparse
import json
import os
import re
import urllib.request
from pathlib import Path

import numpy as np
from scipy.io import wavfile

HOME = Path(os.environ.get("FACELESS_HOME", Path.home() / ".faceless-shorts"))
KDIR = HOME / "kokoro"
FILES = {
    "kokoro-v1.0.onnx": "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx",
    "voices-v1.0.bin": "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin",
}
GOOD = {
    "am_michael": "US male, steady SaaS narrator (default)",
    "am_puck": "US male, lively and bright",
    "am_fenrir": "US male, deeper tone",
    "af_heart": "US female, warm and crisp",
    "af_bella": "US female, bright promo read",
    "bm_george": "UK male, documentary",
    "bf_emma": "UK female, calm",
}
SR = 24000


def ensure_models() -> None:
    KDIR.mkdir(parents=True, exist_ok=True)
    for name, url in FILES.items():
        p = KDIR / name
        if p.exists() and p.stat().st_size > 1_000_000:
            continue
        print(f"Downloading {name} (once)...", flush=True)
        tmp = p.with_suffix(".part")
        urllib.request.urlretrieve(url, tmp)
        tmp.rename(p)


def trim(x: np.ndarray, thr: float = 0.008) -> np.ndarray:
    idx = np.where(np.abs(x) > thr)[0]
    if not len(idx):
        return x
    a = max(0, idx[0] - int(0.015 * SR))
    b = min(len(x), idx[-1] + int(0.035 * SR))
    return x[a:b]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("project", nargs="?")
    ap.add_argument("--list", action="store_true")
    ap.add_argument("--voice")
    ap.add_argument("--speed", type=float)
    args = ap.parse_args()

    if args.list:
        for k, v in GOOD.items():
            print(f"{k:12s} {v}")
        return

    ensure_models()
    if not args.project:
        ap.error("project directory missing")

    from kokoro_onnx import Kokoro

    proj = Path(args.project)
    script = json.loads((proj / "script.json").read_text(encoding="utf-8"))
    voice = args.voice or script.get("voice", "am_michael")
    speed = float(args.speed or script.get("speed", 1.04))
    lead = float(script.get("lead", 0.35))
    outro = float(script.get("outro", 2.2))
    default_gap = float(script.get("gap", 0.32))
    bpm = float(script.get("bpm", 0.0))
    beat_snap = float(script.get("beatSnap", 0.5))
    grid_s = (60.0 / bpm) * beat_snap if bpm > 0 else 0.0

    def snap_up(val: float) -> float:
        if grid_s <= 0:
            return val
        import math
        return math.ceil((val - 1e-6) / grid_s) * grid_s

    kokoro = Kokoro(str(KDIR / "kokoro-v1.0.onnx"), str(KDIR / "voices-v1.0.bin"))
    lang = "en-gb" if voice.startswith("b") else "en-us"

    def say(text: str) -> np.ndarray:
        audio, _ = kokoro.create(text, voice=voice, speed=speed, lang=lang)
        return trim(np.asarray(audio, dtype=np.float64))

    lead_snapped = snap_up(lead)
    chunks: list[np.ndarray] = [np.zeros(int(round(lead_snapped * SR)), dtype=np.float64)]
    t = len(chunks[0]) / SR
    lines_out: list[dict] = []

    raw_lines = script["lines"]
    for i, item in enumerate(raw_lines):
        text = item["text"].strip()
        spoken = item.get("speak", text).strip()
        wav = say(spoken)
        dur = len(wav) / SR
        gap = float(item.get("gap", default_gap))
        start_s = round(t, 4)
        end_s = round(t + dur, 4)
        lines_out.append(
            {
                "id": item.get("id", f"s{i+1}"),
                "text": text,
                "caps": item.get("caps", text),
                "start": start_s,
                "end": end_s,
                "dur": round(dur, 4),
                "gap": round(gap, 4),
            }
        )
        chunks.append(wav)
        t += dur
        if i < len(raw_lines) - 1:
            target_next = snap_up(t + gap)
            actual_gap = max(gap, target_next - t)
            pad_samples = int(round(actual_gap * SR))
            chunks.append(np.zeros(pad_samples, dtype=np.float64))
            t += pad_samples / SR
        else:
            outro_n = int(round(outro * SR))
            chunks.append(np.zeros(outro_n, dtype=np.float64))
            t += outro_n / SR

    full = np.concatenate(chunks)
    peak = float(np.abs(full).max()) or 1.0
    full = full / peak * 0.92

    data_dir = proj / "data"
    data_dir.mkdir(parents=True, exist_ok=True)
    wavfile.write(data_dir / "narration.wav", SR, (full * 32767).astype(np.int16))

    meta = {
        "voice": voice,
        "speed": speed,
        "bpm": bpm,
        "beatSnap": beat_snap,
        "sampleRate": SR,
        "duration": round(len(full) / SR, 4),
        "lines": lines_out,
    }
    (data_dir / "lines.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    print(f"data/narration.wav: {meta['duration']:.2f} s | {len(lines_out)} lines | voice={voice} speed={speed}")
    for ln in lines_out:
        print(f"  {ln['id']:4s} {ln['start']:6.2f} -> {ln['end']:6.2f} ({ln['dur']:.2f}s)  {ln['text']}")


if __name__ == "__main__":
    main()
