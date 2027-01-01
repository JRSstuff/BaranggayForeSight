"""Lay frame-locked la-sfx-skill foley over True Aura (Super Slowed) -> data/mix.wav."""

from __future__ import annotations

import json
import shutil
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.io import wavfile

PROJ = Path(__file__).resolve().parent.parent
DATA = PROJ / "data"
SFX_BANK_ROOT = PROJ.parent / "promo-16x9" / "sfx"
SFX_SCRIPT = Path(r"C:\Users\BeboyPC\.gemini\config\skills\la-sfx\scripts\sfx.py")
SR = 48000

GAIN_DB = {
    "slider_tick": 5.0,
    "click": 4.0,
    "tab_click": 4.5,
    "pop": 1.5,
    "panel_in": 2.0,
    "swipe_up": 1.5,
    "paper_slide": 2.0,
    "wipe_air": 2.0,
    "camera_shutter": 2.5,
    "scan": -1.5,
    "redact_snap": 2.5,
    "lock_seal": 1.5,
    "seal_break": 1.5,
    "alert": 2.0,
    "logo_sting": -1.0,
    "msg_in": 2.0,
    "success": 2.0,
    "sparkle": 2.0,
    "chime": 2.0,
}


def db(v: float) -> float:
    return 10.0 ** (v / 20.0)


def load_wav_f64(p: Path) -> np.ndarray:
    out = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(p), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"],
        capture_output=True,
        check=True,
    ).stdout
    return np.frombuffer(out, dtype=np.float32).reshape(-1, 2).astype(np.float64)


def main() -> None:
    cues_meta = json.loads((DATA / "cues.json").read_text(encoding="utf-8"))
    dur = float(cues_meta["duration"])
    raw_cues = cues_meta.get("cues", [])

    rot: dict[str, int] = {}
    lay_cues: list[dict] = []
    for c in raw_cues:
        ctype = c["type"]
        sub = SFX_BANK_ROOT / ctype
        takes = sorted(sub.glob("*_v*.wav"))
        if not takes:
            continue
        idx = rot.get(ctype, 0)
        rot[ctype] = idx + 1
        wav = takes[idx % len(takes)]
        frame = max(0, int(float(c["t"]) * 30.0))
        lay_cues.append({
            "file": wav.resolve().as_posix(),
            "frame": frame,
            "gain": round(GAIN_DB.get(ctype, 0.0), 2),
            "note": ctype,
        })

    sheet = {"fps": 30, "seconds": round(dur, 4), "cues": lay_cues}
    sheet_path = DATA / "lasfx_cues.json"
    sheet_path.write_text(json.dumps(sheet, indent=2), encoding="utf-8")

    lay_dir = DATA / "sfx_lay"
    lay_dir.mkdir(parents=True, exist_ok=True)
    r = subprocess.run(
        [sys.executable, str(SFX_SCRIPT), "lay", str(sheet_path), "--out", str(lay_dir), "--name", "sfx_track"],
        cwd=str(PROJ),
        capture_output=True,
        text=True,
    )
    if r.returncode != 0:
        print(r.stdout, r.stderr, file=sys.stderr)
        raise SystemExit(r.returncode)
    latest = sorted(lay_dir.glob("sfx_track_v*.wav"))[-1]
    sfx_stem = DATA / "sfx_track.wav"
    if sfx_stem.is_file():
        sfx_stem.unlink()
    shutil.copyfile(latest, sfx_stem)

    # Mix True Aura (lead hero!) + crisp tactile la-sfx foley
    mus = load_wav_f64(DATA / "music_clip.wav")
    sfx = load_wav_f64(sfx_stem)
    n = max(len(mus), int(np.ceil(dur * SR)))
    mix = np.zeros((n, 2), dtype=np.float64)
    mix[: len(mus)] += mus * db(-2.0)
    m_sfx = min(n, len(sfx))
    mix[:m_sfx] += sfx[:m_sfx] * db(-2.5)

    # Transparent soft-clip limiter to -1.0 dBFS
    mix = np.tanh(mix * 1.08) / 1.08
    mix *= db(-1.0) / (np.abs(mix).max() + 1e-9)
    wavfile.write(DATA / "mix.wav", SR, (mix * 32767).astype(np.int16))
    print(f"data/mix.wav: {dur:.2f}s | True Aura + {len(lay_cues)} frame-locked la-sfx cues")


if __name__ == "__main__":
    main()
