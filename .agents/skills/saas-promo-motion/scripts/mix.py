"""Procedural 112 BPM SaaS music bed + UI micro-SFX mixer -> data/mix.wav (48kHz stereo).

Synthesizes crisp upbeat SaaS soundtrack + click/pop/whoosh/chime/alert/scan/tick/riser
cues locked to data/cues.json, smoothly ducked beneath data/narration.wav.
"""

from __future__ import annotations

import argparse
import json
import subprocess
from pathlib import Path

import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000


def db(v: float) -> float:
    return 10.0 ** (v / 20.0)


def tt(dur: float) -> np.ndarray:
    return np.arange(max(1, int(dur * SR)), dtype=np.float64) / SR


def env(n: int, attack: float = 0.004, decay: float = 8.0) -> np.ndarray:
    t = np.arange(n, dtype=np.float64) / SR
    return np.minimum(1.0, t / max(1e-4, attack)) * np.exp(-decay * t)


def lp(x: np.ndarray, freq: float) -> np.ndarray:
    b, a = signal.butter(2, min(freq, SR * 0.45) / (SR / 2), btype="low")
    return signal.lfilter(b, a, x)


def hp(x: np.ndarray, freq: float) -> np.ndarray:
    b, a = signal.butter(2, max(20.0, freq) / (SR / 2), btype="high")
    return signal.lfilter(b, a, x)


def bp(x: np.ndarray, lo: float, hi: float) -> np.ndarray:
    b, a = signal.butter(2, [max(20.0, lo) / (SR / 2), min(hi, SR * 0.45) / (SR / 2)], btype="band")
    return signal.lfilter(b, a, x)


def noise(dur: float) -> np.ndarray:
    rng = np.random.default_rng(42)
    return rng.standard_normal(max(1, int(dur * SR)))


# ---------- Tactile SaaS UI Micro-SFX ----------

def sfx_click(**_) -> np.ndarray:
    t = tt(0.055)
    body = np.sin(2 * np.pi * 1650 * t) * np.exp(-95 * t) * 0.65
    snap = hp(noise(0.055), 2200) * np.exp(-160 * t) * 0.55
    return body + snap


def sfx_pop(**_) -> np.ndarray:
    t = tt(0.09)
    f = 320 + 680 * np.exp(-26 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * env(len(t), 0.002, 34)


def sfx_tick(**_) -> np.ndarray:
    t = tt(0.03)
    return np.sin(2 * np.pi * 2400 * t) * np.exp(-140 * t)


def sfx_whoosh(d: float = 0.38, **_) -> np.ndarray:
    n = noise(d)
    k = np.linspace(0, 1, len(n))
    shape = np.sin(np.pi * k) ** 1.7
    low = bp(n, 240, 1400) * (1 - k * 0.45)
    high = bp(n, 900, 4200) * (0.3 + 0.7 * k)
    x = (low * 0.7 + high * 0.45) * shape
    return x / (np.abs(x).max() + 1e-9)


def sfx_chime(**_) -> np.ndarray:
    notes = [523.25, 659.25, 783.99, 1046.5]
    out = np.zeros(int(0.85 * SR), dtype=np.float64)
    for idx, f in enumerate(notes):
        st = int(idx * 0.055 * SR)
        t = tt(0.65)
        n = min(len(t), len(out) - st)
        w = (np.sin(2 * np.pi * f * t[:n]) + 0.28 * np.sin(2 * np.pi * f * 2 * t[:n])) * env(n, 0.003, 7.5)
        out[st : st + n] += w * 0.38
    return out


def sfx_sparkle(**_) -> np.ndarray:
    notes = [1046.5, 1318.5, 1567.98, 2093.0]
    out = np.zeros(int(0.55 * SR), dtype=np.float64)
    for idx, f in enumerate(notes):
        st = int(idx * 0.04 * SR)
        t = tt(0.32)
        n = min(len(t), len(out) - st)
        out[st : st + n] += np.sin(2 * np.pi * f * t[:n]) * env(n, 0.002, 14) * 0.32
    return out


def sfx_alert(**_) -> np.ndarray:
    t = tt(0.28)
    w1 = np.sin(2 * np.pi * 440 * t) * env(len(t), 0.004, 16)
    w2 = np.sin(2 * np.pi * 349.23 * t) * env(len(t), 0.004, 12)
    out = np.zeros(int(0.38 * SR), dtype=np.float64)
    out[: len(w1)] += w1 * 0.55
    st = int(0.095 * SR)
    n = min(len(w2), len(out) - st)
    out[st : st + n] += w2[:n] * 0.72
    return lp(out, 2400)


def sfx_scan(d: float = 0.65, **_) -> np.ndarray:
    t = tt(d)
    k = t / max(1e-4, d)
    f = 420 + 780 * np.sin(np.pi * k)
    ph = 2 * np.pi * np.cumsum(f) / SR
    tone = (np.sin(ph) * 0.55 + np.sin(ph * 2.0) * 0.15) * (np.sin(np.pi * k) ** 1.2)
    shimmer = bp(noise(d), 1600, 4800) * 0.18 * np.sin(np.pi * k)
    return lp(tone + shimmer, 4200)


def sfx_snap(**_) -> np.ndarray:
    t = tt(0.14)
    thump = np.sin(2 * np.pi * (140 * np.exp(-18 * t) + 55) * t) * np.exp(-26 * t) * 0.9
    click = hp(noise(0.14), 1800) * np.exp(-120 * t) * 0.35
    return thump + click


def sfx_riser(d: float = 0.55, **_) -> np.ndarray:
    t = tt(d)
    k = t / max(1e-4, d)
    f = 180 * (4.0 ** k)
    ph = 2 * np.pi * np.cumsum(f) / SR
    air = bp(noise(d), 600, 3800) * (k ** 2) * 0.45
    return (np.sin(ph) * 0.35 * (k ** 1.6)) + air


FX = {
    "click": sfx_click,
    "pop": sfx_pop,
    "tick": sfx_tick,
    "whoosh": sfx_whoosh,
    "chime": sfx_chime,
    "sparkle": sfx_sparkle,
    "alert": sfx_alert,
    "scan": sfx_scan,
    "snap": sfx_snap,
    "riser": sfx_riser,
}

LEVEL = {
    "click": -14,
    "pop": -15,
    "tick": -19,
    "whoosh": -16,
    "chime": -15,
    "sparkle": -17,
    "alert": -14,
    "scan": -19,
    "snap": -13,
    "riser": -18,
}


# ---------- Upbeat 112 BPM Modern SaaS Groove ----------

def music_saas_groove(dur: float) -> np.ndarray:
    total = int(np.ceil(dur * SR))
    bpm = 112.0
    beat = 60.0 / bpm
    bar = beat * 4
    # Bright civic-optimistic progression: Cmaj7 -> G6 -> Am7 -> Fmaj7
    chords = [
        [261.63, 329.63, 392.00, 493.88],
        [196.00, 293.66, 329.63, 392.00],
        [220.00, 261.63, 329.63, 392.00],
        [174.61, 261.63, 329.63, 440.00],
    ]
    roots = [130.81, 98.00, 110.00, 87.31]
    x = np.zeros(total, dtype=np.float64)
    nb = int(np.ceil(dur / bar)) + 1

    rng = np.random.default_rng(7)
    for b in range(nb):
        ch = chords[b % 4]
        root = roots[b % 4]
        st = int(b * bar * SR)
        bn = int(bar * SR)
        if st >= total:
            break
        n_cur = min(bn, total - st)
        t = tt(bar)[:n_cur]
        # Warm electric piano pad
        pad_e = np.minimum(1.0, t / 0.16) * np.minimum(1.0, (bar - t) / 0.25)
        pad = sum(np.sin(2 * np.pi * f * t) + 0.18 * np.sin(2 * np.pi * (f * 2) * t) for f in ch)
        x[st : st + n_cur] += pad * pad_e * 0.055

        # Gentle clean sub-bass pulses on beats 1 and 3
        for beat_idx in (0, 2):
            bs = st + int(beat_idx * beat * SR)
            bd = min(int(0.45 * SR), total - bs)
            if bd > 0 and bs < total:
                bt = tt(0.45)[:bd]
                x[bs : bs + bd] += np.sin(2 * np.pi * root * bt) * env(bd, 0.008, 6.2) * 0.22

        # Soft muted kick on beats 1, 2, 3, 4 (subtle four-on-the-floor SaaS pulse)
        for beat_idx in range(4):
            ks = st + int(beat_idx * beat * SR)
            kd = min(int(0.11 * SR), total - ks)
            if kd > 0 and ks < total:
                kt = tt(0.11)[:kd]
                kf = 115 * np.exp(-32 * kt) + 46
                kph = 2 * np.pi * np.cumsum(kf) / SR
                x[ks : ks + kd] += np.sin(kph) * np.exp(-26 * kt) * (0.28 if beat_idx % 2 == 0 else 0.18)

        # Crisp shaker / hi-hat on off-beats
        for step in range(8):
            hs = st + int(step * (beat / 2) * SR)
            hd = min(int(0.045 * SR), total - hs)
            if hd > 0 and hs < total:
                gain = 0.06 if step % 2 == 1 else 0.025
                hh = hp(rng.standard_normal(hd), 6500) * np.exp(-95 * tt(0.045)[:hd])
                x[hs : hs + hd] += hh * gain

        # Glassy marimba pluck arpeggio (eighth notes)
        arp_pattern = [0, 2, 1, 3, 2, 1, 3, 2]
        for k, idx in enumerate(arp_pattern):
            ps = st + int(k * (beat / 2) * SR)
            pd = min(int(0.32 * SR), total - ps)
            if pd > 0 and ps < total:
                f = ch[idx] * (2.0 if k in (3, 7) else 1.0)
                pt = tt(0.32)[:pd]
                pl = (np.sin(2 * np.pi * f * pt) + 0.22 * np.sin(2 * np.pi * f * 2 * pt)) * env(pd, 0.002, 11.5)
                x[ps : ps + pd] += pl * 0.068

    x = lp(x, 6200)
    fade_in = int(0.35 * SR)
    fade_out = int(1.6 * SR)
    if total > fade_in:
        x[:fade_in] *= np.linspace(0.0, 1.0, fade_in)
    if total > fade_out:
        x[-fade_out:] *= np.linspace(1.0, 0.0, fade_out)
    return x / (np.abs(x).max() + 1e-9)


def load_audio(f: Path) -> np.ndarray:
    out = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(f), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"],
        capture_output=True,
        check=True,
    ).stdout
    return np.frombuffer(out, dtype=np.float32).reshape(-1, 2).astype(np.float64)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("project")
    args = ap.parse_args()

    proj = Path(args.project)
    data_dir = proj / "data"
    cues_meta = json.loads((data_dir / "cues.json").read_text(encoding="utf-8"))
    dur = float(cues_meta["duration"])
    n_samples = int(np.ceil(dur * SR))

    mix = np.zeros((n_samples, 2), dtype=np.float64)

    # Voice track
    vf = data_dir / "narration.wav"
    voice = None
    if vf.exists():
        raw_v = load_audio(vf)[:n_samples]
        voice = np.zeros((n_samples, 2), dtype=np.float64)
        voice[: len(raw_v)] = raw_v
        rms = float(np.sqrt(np.mean(voice ** 2) + 1e-12))
        voice *= db(-18.5) / rms
        mix += voice

    # Upbeat SaaS music bed with smooth sidechain ducking
    bed = music_saas_groove(dur)[:n_samples]
    mus = np.stack([bed, bed], axis=1) * db(-21.5 if voice is not None else -18.0)
    if voice is not None:
        lev = np.abs(voice.mean(axis=1))
        lev = signal.lfilter([1 - 0.9994], [1, -0.9994], lev)
        lev /= np.abs(lev).max() + 1e-9
        duck = 1.0 - 0.50 * np.clip(lev * 2.8, 0.0, 1.0)
        mus *= duck[:, None]
    mix += mus

    # Sound effects
    cues = cues_meta.get("cues", [])
    for c in cues:
        fn = FX.get(c["type"])
        if not fn:
            continue
        kwargs = {"d": float(c["dur"])} if c.get("dur") else {}
        fx = fn(**kwargs)
        fx = fx / (np.abs(fx).max() + 1e-9) * db(LEVEL.get(c["type"], -16)) * float(c.get("gain", 1.0))
        i = int(float(c["t"]) * SR)
        m = min(len(fx), n_samples - i)
        if m > 0 and i >= 0:
            pan = float(c.get("pan", 0.0))
            mix[i : i + m, 0] += fx[:m] * (1.0 - max(0.0, pan))
            mix[i : i + m, 1] += fx[:m] * (1.0 + min(0.0, pan))

    # Gentle soft-clip mastering limiter to -1 dBFS
    mix = np.tanh(mix * 1.15) / 1.15
    mix *= db(-1.0) / (np.abs(mix).max() + 1e-9)
    wavfile.write(data_dir / "mix.wav", SR, (mix * 32767).astype(np.int16))
    print(f"data/mix.wav: {dur:.2f} s | voice={'yes' if voice is not None else 'no'} | cues={len(cues)}")


if __name__ == "__main__":
    main()
