"""Synthesize and frame-lock full BarangayForesight SFX via la-sfx-skill.

Reads data/cues.json (exported directly from src/engine.js) and builds:
  - sfx/*.wav + *.json (cached mix-ready 48kHz 24-bit stereo la-sfx assets)
  - data/lasfx_cues.json (frame-locked cue sheet for sfx.py lay)
  - data/sfx_track.wav (single 48kHz stereo SFX stem aligned to 0:00)

Never overwrites existing WAVs inside sfx/ (respects la-sfx Rule 2).
"""

from __future__ import annotations

import json
import shutil
import subprocess
import sys
from pathlib import Path

PROJ = Path(__file__).resolve().parent.parent
DATA_DIR = PROJ / "data"
SFX_DIR = PROJ / "sfx"
SFX_SCRIPT = Path(r"C:\Users\BeboyPC\.gemini\config\skills\la-sfx\scripts\sfx.py")
PYTHON = sys.executable

# Sound bank definitions: (logical_key, args_list)
# Worlds kept coherent: ui + realistic foley + subtle youtube impact accents.
# Pitched recipes tuned to C major / fifths (matching 120 BPM Cmaj7 music bed).
BANK: list[tuple[str, list[str]]] = [
    # UI clicks, toggles & tabs (with variations so repeated actions feel alive)
    ("click", ["mouse_click_single", "--variations", "3"]),
    ("tab_click", ["mouse_click_trackpad", "--variations", "3"]),
    ("toggle_off", ["toggle_switch_ui_tick"]),
    ("switch_latch", ["toggle_switch_metal_pair", "--variations", "2"]),
    ("slider_tick", ["tick", "pitch=720", "clack=0.72", "--variations", "6", "--vary", "0.14"]),
    ("marker_tick", ["menu_move_ui_tick"]),
    ("pop", ["pop", "pitch=520", "seconds=0.09", "--variations", "5", "--vary", "0.12"]),

    # Movement, swoops & transitions (hi <= 2000 prevents hissy highs per la-sfx SKILL.md)
    ("whoosh", ["whoosh", "seconds=0.40", "peak=0.55", "lo=160", "hi=1900", "body=0.85", "sharp=0.18", "--variations", "3", "--vary", "0.12"]),
    ("panel_in", ["swipe_slide_ui_up_in"]),
    ("swipe_up", ["swipe_slide_ui_right"]),
    ("paper_slide", ["swipe_slide_ui_glass"]),
    ("wipe_air", ["message_swoosh_short_air"]),
    ("signal_swoop", ["message_swoosh_tonal_swoop"]),
    ("swish_pop", ["swish_pop", "lead=0.18", "pitch=540", "swish=0.35"]),

    # Camera shutter & OCR scan
    ("camera_shutter", ["camera_click_slr_full"]),
    ("scan", ["scifi", "kind=scan", "seconds=0.8", "pitch=320", "metal=0.22"]),

    # Fast 4-snap redaction burst
    ("redact_snap", ["confirm_cancel_ui_cancel", "--variations", "4"]),

    # Seal lock / break & impacts (audible on phone speakers per la-sfx sound-design.md)
    ("lock_seal", ["lock_unlock_ui_pair"]),
    ("seal_break", ["dissonant_tom_tritone"]),
    ("alert", ["wrong_buzzer_ui_soft"]),
    ("impact_warn", ["ominous_boom_phone_mid"]),
    ("impact_stamp", ["ominous_boom_808_sat"]),
    ("drop", ["impact", "boom=0.85", "weight=0.75", "tail=1.8", "bright=0.12", "punch=0.12"]),

    # Brand reveals, risers, chat & success
    ("riser_hit", ["riser_hit", "lead=0.65", "gap=0.06", "root=C3", "weight=0.75", "tail=1.4", "bright=0.1", "punch=0.1"]),
    ("logo_sting", ["logo_sting", "lead=0.35", "root=C4", "chord=fifth", "seconds=1.8", "sub=0.55", "glitter=0.0"]),
    ("msg_in", ["text_received_messenger_pop_ding"]),
    ("success", ["success_ding_ui_soft"]),
    ("sparkle", ["subtle_shimmer_ping_cloud"]),
    ("chime", ["say_wow_magic_chime"]),
]

# Relative gain trims (dB) on top of la-sfx's mix-ready LUFS baseline
GAIN_DB: dict[str, float] = {
    "slider_tick": 5.5,      # crisp tactile ratchet over music
    "click": 4.0,
    "tab_click": 4.5,
    "toggle_off": 4.5,
    "switch_latch": 2.0,
    "marker_tick": 4.5,
    "pop": 1.5,
    "whoosh": 0.5,
    "panel_in": 2.5,
    "swipe_up": 1.5,
    "paper_slide": 2.0,
    "wipe_air": 1.5,
    "signal_swoop": 2.0,
    "swish_pop": 2.5,
    "camera_shutter": 2.0,
    "scan": -1.5,
    "redact_snap": 2.5,
    "lock_seal": 2.0,
    "seal_break": 1.5,
    "alert": 2.0,
    "impact_warn": -1.0,
    "impact_stamp": -1.5,
    "drop": -1.5,
    "riser_hit": -1.0,
    "logo_sting": 0.5,
    "msg_in": 2.0,
    "success": 2.0,
    "sparkle": 1.5,
    "chime": 2.0,
}


# Cue types that only steer the music bed (mix.py reads them), never laid as SFX
MUSIC_ONLY = {"drop"}


def find_existing_takes(prefix: str) -> list[Path]:
    return sorted(SFX_DIR.glob(f"{prefix}_v*.wav"))


def ensure_bank() -> dict[str, list[Path]]:
    SFX_DIR.mkdir(parents=True, exist_ok=True)
    resolved: dict[str, list[Path]] = {}
    for key, args in BANK:
        base_name = args[0]
        # Store each logical key in its own subfolder so prefixes never collide
        sub = SFX_DIR / key
        sub.mkdir(parents=True, exist_ok=True)
        existing = sorted(sub.glob(f"{base_name}_v*.wav"))
        if not existing:
            cmd = [PYTHON, str(SFX_SCRIPT), "make", *args, "--out", str(sub)]
            r = subprocess.run(cmd, capture_output=True, text=True)
            if r.returncode != 0:
                print(f"[FAIL] {key}: {r.stdout}\n{r.stderr}", file=sys.stderr)
                raise SystemExit(r.returncode)
            existing = sorted(sub.glob(f"{base_name}_v*.wav"))
            print(f"[MADE] {key}: {len(existing)} take(s)")
        else:
            print(f"[KEEP] {key}: {len(existing)} cached take(s)")
        resolved[key] = existing
    return resolved


def run_checks(bank: dict[str, list[Path]]) -> None:
    wavs = [str(w) for takes in bank.values() for w in takes]
    r = subprocess.run([PYTHON, str(SFX_SCRIPT), "check", *wavs], capture_output=True, text=True)
    bad = [ln for ln in r.stdout.splitlines() if any(f in ln for f in ("CLIP", "DC ", "PHASE", "CUT_TAIL", "CUT_HEAD"))]
    if bad:
        print("Check warnings (review):")
        for ln in bad:
            print(" ", ln)
    else:
        print(f"Check clean: {len(wavs)} WAVs passed with zero critical flags.")


def main() -> None:
    cues_meta = json.loads((DATA_DIR / "cues.json").read_text(encoding="utf-8"))
    dur = float(cues_meta["duration"])
    raw_cues = cues_meta.get("cues", [])

    bank = ensure_bank()
    run_checks(bank)

    # Map every exported cue into la-sfx lay format, rotating variations
    rot: dict[str, int] = {}
    lay_cues: list[dict] = []
    for c in raw_cues:
        ctype = c["type"]
        if ctype in MUSIC_ONLY:
            continue
        if ctype not in bank:
            print(f"[SKIP] unknown cue type: {ctype}")
            continue
        takes = bank[ctype]
        idx = rot.get(ctype, 0)
        rot[ctype] = idx + 1
        wav = takes[idx % len(takes)]
        t = float(c["t"])
        # Snap to exact 30fps frame (floor to earlier frame per la-sfx timing.md!)
        frame = max(0, int(t * 30.0))
        gain = GAIN_DB.get(ctype, 0.0)
        # Subtle pitch-like gain arc on the 15 slider ratchet ticks so the speed-ramp breathes
        if ctype == "slider_tick":
            step = int(c.get("step", 1))
            gain = GAIN_DB["slider_tick"] + (0.0 if step in (1, 15) else -0.8)
        entry = {
            "file": wav.resolve().as_posix(),
            "frame": frame,
            "gain": round(gain, 2),
            "note": f"{ctype}" + (f" step={c['step']}" if "step" in c else ""),
        }
        lay_cues.append(entry)

    sheet = {
        "fps": 30,
        "seconds": round(dur, 4),
        "cues": lay_cues,
    }
    sheet_path = DATA_DIR / "lasfx_cues.json"
    sheet_path.write_text(json.dumps(sheet, indent=2), encoding="utf-8")

    # sfx.py lay writes versioned files (never overwrites) into an output folder
    lay_dir = DATA_DIR / "sfx_lay"
    lay_dir.mkdir(parents=True, exist_ok=True)
    r = subprocess.run(
        [PYTHON, str(SFX_SCRIPT), "lay", str(sheet_path), "--out", str(lay_dir), "--name", "sfx_track"],
        cwd=str(PROJ),
        capture_output=True,
        text=True,
    )
    print(r.stdout)
    if r.returncode != 0:
        print(r.stderr, file=sys.stderr)
        raise SystemExit(r.returncode)
    latest = sorted(lay_dir.glob("sfx_track_v*.wav"))[-1]
    out_stem = DATA_DIR / "sfx_track.wav"
    if out_stem.is_file():
        out_stem.unlink()
    shutil.copyfile(latest, out_stem)
    print(f"Built {out_stem} (from {latest.name}) with {len(lay_cues)} frame-locked cues.")


if __name__ == "__main__":
    main()
