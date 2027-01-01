"""Linear-light PNG frame averager for capture.mjs 180-degree shutter blur.

Reads commands on stdin (one JSON line per batch):
  {"paths": ["a.png", "b.png", ...], "out": "avg.png"}
Writes "OK\n" on stdout after writing `out`.
"""

import json
import sys
import numpy as np
from PIL import Image


def srgb_to_linear(arr: np.ndarray) -> np.ndarray:
    x = arr / 255.0
    return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)


def linear_to_srgb(lin: np.ndarray) -> np.ndarray:
    lin = np.clip(lin, 0.0, 1.0)
    srgb = np.where(lin <= 0.0031308, lin * 12.92, 1.055 * (lin ** (1.0 / 2.4)) - 0.055)
    return np.clip(np.round(srgb * 255.0), 0, 255).astype(np.uint8)


def main() -> None:
    for raw in sys.stdin:
        line = raw.strip()
        if not line:
            continue
        if line == "QUIT":
            break
        req = json.loads(line)
        paths = req["paths"]
        out_path = req["out"]
        acc = None
        for p in paths:
            img = Image.open(p).convert("RGB")
            lin = srgb_to_linear(np.asarray(img, dtype=np.float32))
            if acc is None:
                acc = lin
            else:
                acc += lin
        avg = linear_to_srgb(acc / float(len(paths)))
        Image.fromarray(avg, mode="RGB").save(out_path, format="PNG", compress_level=1)
        sys.stdout.write("OK\n")
        sys.stdout.flush()


if __name__ == "__main__":
    main()
