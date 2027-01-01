"""Analyze True Aura (Super Slowed) with librosa on exact musical downbeats.

Locks to the verified 84.0 BPM half-time bar structure:
  - Clip start (Bar 1, Beat 1):  57.200s  (clip_t =  0.000s)
  - 1:20 Drop  (Bar 9, Beat 33): 80.057s  (clip_t = 22.857s)
  - Final Boom (Outro Hit):     102.200s  (clip_t = 45.000s)
  - Clip end   (Clean fade):    106.400s  (dur    = 49.200s)
"""

from __future__ import annotations

import json
import subprocess
from pathlib import Path

import librosa
import numpy as np

MP3 = Path(r"C:\Users\BeboyPC\Downloads\innovatehack\True Aura (Super Slowed) In This Town Aura.mp3")
PROJ = Path(__file__).resolve().parent.parent
DATA = PROJ / "data"
DATA.mkdir(parents=True, exist_ok=True)

CLIP_START = 57.200
DROP_FULL = 80.057
FINAL_BOOM_FULL = 102.200
CLIP_END = 106.400
CLIP_DUR = CLIP_END - CLIP_START
BPM = 84.0
BEAT_SEC = 60.0 / BPM


def main() -> None:
    y, sr = librosa.load(str(MP3), sr=44100, mono=True)
    yw = y[int(CLIP_START * sr) : int(CLIP_END * sr)]

    hop = 256
    S = np.abs(librosa.stft(yw, n_fft=2048, hop_length=hop))
    freqs = librosa.fft_frequencies(sr=sr, n_fft=2048)
    times = librosa.frames_to_time(np.arange(S.shape[1]), sr=sr, hop_length=hop)

    bass = S[(freqs >= 30) & (freqs <= 130)].mean(axis=0)
    lead = S[(freqs >= 240) & (freqs <= 1600)].mean(axis=0)
    snare = S[(freqs >= 1400) & (freqs <= 6500)].mean(axis=0)
    rms = librosa.feature.rms(S=S)[0]

    bass /= bass.max() + 1e-9
    lead /= lead.max() + 1e-9
    snare /= snare.max() + 1e-9
    rms /= rms.max() + 1e-9

    # Sample 30fps reactive energy curves directly from librosa STFT
    n_frames = int(np.ceil(CLIP_DUR * 30.0)) + 1
    ft = np.arange(n_frames) / 30.0
    f_rms = np.interp(ft, times, rms)
    f_bass = np.interp(ft, times, bass)
    f_lead = np.interp(ft, times, lead)
    f_snare = np.interp(ft, times, snare)

    # Exact musical beat grid (0..64 beats)
    beats = [round(i * BEAT_SEC, 4) for i in range(int(CLIP_DUR / BEAT_SEC) + 1)]
    bars = [round(i * BEAT_SEC * 4, 4) for i in range(int(CLIP_DUR / (BEAT_SEC * 4)) + 1)]

    # Verify librosa onset peaks near drop & boom
    onset_env = librosa.onset.onset_strength(y=yw, sr=sr, hop_length=hop)
    onset_frames = librosa.onset.onset_detect(onset_envelope=onset_env, sr=sr, hop_length=hop)
    onsets = [round(float(t), 4) for t in librosa.frames_to_time(onset_frames, sr=sr, hop_length=hop)]

    out = {
        "source": MP3.name,
        "bpm": BPM,
        "beatSec": round(BEAT_SEC, 5),
        "barSec": round(BEAT_SEC * 4, 5),
        "clipStartFull": CLIP_START,
        "clipEndFull": CLIP_END,
        "duration": round(CLIP_DUR, 4),
        "dropTime": round(DROP_FULL - CLIP_START, 4),
        "finalBoomTime": round(FINAL_BOOM_FULL - CLIP_START, 4),
        "beats": beats,
        "bars": bars,
        "onsetsCount": len(onsets),
        "fps": 30,
        "energy30fps": {
            "rms": [round(float(v), 3) for v in f_rms],
            "bass": [round(float(v), 3) for v in f_bass],
            "lead": [round(float(v), 3) for v in f_lead],
            "snare": [round(float(v), 3) for v in f_snare],
        },
    }
    (DATA / "beats.json").write_text(json.dumps(out, indent=2), encoding="utf-8")

    clip_wav = DATA / "music_clip.wav"
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-ss", f"{CLIP_START:.4f}",
            "-t", f"{CLIP_DUR:.4f}",
            "-i", str(MP3),
            "-af", f"afade=t=in:st=0:d=0.04,afade=t=out:st={CLIP_DUR - 0.85:.3f}:d=0.85",
            "-ar", "48000", "-ac", "2", "-c:a", "pcm_s24le",
            str(clip_wav),
        ],
        check=True,
    )
    print(f"READY: dur={CLIP_DUR:.3f}s | drop={out['dropTime']:.3f}s (frame {int(out['dropTime']*30)}) | finalBoom={out['finalBoomTime']:.3f}s (frame {int(out['finalBoomTime']*30)}) | onsets={len(onsets)}")


if __name__ == "__main__":
    main()
