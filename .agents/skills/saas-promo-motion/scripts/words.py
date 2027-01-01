"""Local word-level alignment: data/narration.wav + data/lines.json -> data/words.json.

Uses faster-whisper (small.en CPU int8) when available; falls back cleanly to
syllable/length proportional distribution inside each line's exact Kokoro window.
"""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path


def proportional_words(lines: list[dict]) -> list[dict]:
    words: list[dict] = []
    for ln in lines:
        tokens = [tok for tok in ln["text"].split() if tok.strip()]
        if not tokens:
            continue
        weights = [max(1, len(re.sub(r"[^a-zA-Z0-9]", "", tok))) + (1.5 if tok.endswith((",", ".", "?", "!")) else 0.0) for tok in tokens]
        total_w = sum(weights)
        cur = float(ln["start"])
        span = float(ln["end"]) - float(ln["start"])
        for tok, w in zip(tokens, weights):
            d = span * (w / total_w)
            words.append({"w": tok, "s": round(cur, 3), "e": round(cur + d, 3), "line": ln["id"]})
            cur += d
    return words


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("project")
    ap.add_argument("--no-whisper", action="store_true")
    args = ap.parse_args()

    proj = Path(args.project)
    data_dir = proj / "data"
    lines_meta = json.loads((data_dir / "lines.json").read_text(encoding="utf-8"))
    wav_path = data_dir / "narration.wav"

    words: list[dict] = []
    mode = "proportional"

    if not args.no_whisper and wav_path.exists():
        try:
            import subprocess
            import numpy as np
            from faster_whisper import WhisperModel

            raw = subprocess.run(
                ["ffmpeg", "-v", "error", "-i", str(wav_path), "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
                capture_output=True,
                check=True,
            ).stdout
            audio_16k = np.frombuffer(raw, dtype=np.float32)

            model = WhisperModel("small.en", device="cpu", compute_type="int8")
            segments, _ = model.transcribe(audio_16k, word_timestamps=True, vad_filter=False)
            for seg in segments:
                for w in seg.words or []:
                    token = w.word.strip()
                    if token:
                        words.append({"w": token, "s": round(float(w.start), 3), "e": round(float(w.end), 3)})
            if len(words) >= 5:
                mode = "faster-whisper"
            else:
                words = []
        except Exception as exc:
            print(f"Whisper alignment skipped ({exc}); using proportional timing.")
            words = []

    if not words:
        words = proportional_words(lines_meta["lines"])
        mode = "proportional"

    out = {"mode": mode, "duration": lines_meta["duration"], "words": words}
    (data_dir / "words.json").write_text(json.dumps(out, indent=2), encoding="utf-8")
    print(f"data/words.json: {len(words)} words ({mode})")


if __name__ == "__main__":
    main()
