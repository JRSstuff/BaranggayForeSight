---
name: saas-promo-motion
description: Create polished 16:9 (1920x1080) or 9:16 (1080x1920) SaaS promo and product launch videos fully in code on the user's machine with $0 API cost, using local Kokoro-82M narration, local Faster-Whisper word alignment, procedural 112 BPM upbeat SaaS music and UI micro-SFX, deterministic f(t) DOM/SVG/Canvas animations, and headless Chrome CDP + FFmpeg rendering. Modeled on ai-antigravity-video-skill and distilled from high-retention SaaS launch references.
---

# SaaS promo motion skill

Build broadcast-ready, reference-grade SaaS launch videos completely in code with zero paid APIs, zero raw screen recording jitter, and deterministic `f(t)` rendering.

## Core principles

1. **Deterministic math `f(t)`**: Every position, scale, blur, rotation, opacity, counter value, cursor move, and Canvas halftone dot is a pure function of film time `t` inside `window.RENDER_AT(t)`. Never rely on `requestAnimationFrame`, `Date.now()`, or wall-clock CSS transitions during capture.
2. **Local voice and sound ($0)**: Generate narration locally with Kokoro-82M ONNX (`scripts/voice.py`), align word timestamps with Faster-Whisper (`scripts/words.py`), synthesize the 112 BPM SaaS music bed and tactile UI SFX (`scripts/mix.py`), and render frames via headless Chrome CDP piped straight into `ffmpeg` (`scripts/capture.mjs`).
3. **Never ship uninspected frames**: Always run `capture.mjs check` and `capture.mjs sheet`, visually inspect `review/contact-sheet.jpg`, fix any framing/contrast/overlap issue, then render the final MP4 and verify both frames and audio.

## Dopamine-hook retention architecture

Target **40 to 55 seconds** for peak completion curves on product launch promos.

1. **0 to 3s pain-first pattern interrupt**: Open mid-problem with bold kinetic typography and curved motion trail. Never open with a slow static logo fade.
2. **Sound-off comprehension**: Every beat displays short, high-contrast on-screen text synced to the voiceover so muted scrollers understand the hook immediately.
3. **Visual rhythm every 0.8 to 2.0s**: Shift scale, layout plane, camera focus, or surface color every 1 to 2 seconds to prevent viewer drop-off.
4. **Spatial continuity**: Move the camera *through* cards, browser frames, and perspective tilts instead of hard-cutting between unrelated slides.
5. **Tactile micro-SFX**: Pair every button click, counter tick, pill morph, laser scan, alert flash, and dot-grid wipe with a crisp subtle SFX cue in `data/cues.json`.

## 12 reference-derived motion primitives

Distilled frame-by-frame from `Reveal Motion / Nexyn` and `Levo`:

1. **Macro zoom-out kinetic hook**: Start the hero letter at `7x to 8x` with soft horizontal motion blur, snap it back into the full headline (`0.65s`), and trace a curved 4-point star/beacon arc behind it.
2. **Horizontal blur-reveal typography**: Reveal each word left-to-right with `translateX(24px -> 0)`, `blur(8px -> 0)`, and `opacity(0 -> 1)` on tight `70ms to 95ms` staggers.
3. **Overlapping role badge stack + ticking counter**: Pop circular badges side-by-side with damped spring overshoot (`scale 0.4 -> 1.08 -> 1.0`) and tick a dark pill (`+1` to `+8`).
4. **Macro 2.4x cursor-follow status flip**: Glide an angled vector cursor onto a pill button, micro-press (`scale 0.92`), flip color/status/label (`Edit -> Outdated & over`), and trigger a subtle click SFX.
5. **Halftone dot-grid radial wipe**: Draw a full-stage Canvas 2D matrix of circles expanding radially by distance from center to invert seamlessly between warm stone light mode and deep brand dark mode.
6. **Floating bento cards -> browser window assembly**: Orbit 4 to 5 metric cards inward from offscreen corners into a structured SaaS dashboard inside a crisp browser frame.
7. **3D perspective browser tilt + Z-depth lift**: Rotate the browser (`rotateY(-11deg) rotateX(4deg)`) while lifting the active data card forward in Z-space (`translateZ` / soft expanded shadow).
8. **Figma corner-handle selection morph**: Show a crisp thin selection rectangle with 4 corner square handles that fans `1 -> 3` layout pills out horizontally before morphing into a live feature widget.
9. **Multi-cursor role collaboration**: Glide 3 color-coded named cursors across a live document table, each popping a compact floating speech bubble (`Check v2?`, `Hash verified`, `PII hidden`).
10. **Chat prompt pill -> highlight card materialization**: Type a user question in a floating centered pill, slide it into a right-aligned user bubble, and snap a color-coded highlight card directly underneath.
11. **Rolling tabular numeric counters**: Animate KPI numbers (`PHP 0 -> PHP 5,118,897.00`) and horizontal fund progress bars with cubic ease-out and `tabular-nums`.
12. **Vertical checkmark marquee + beacon orb + corner brackets -> finale lockup**: Scroll feature rows upward while checkmarks pop on beat, collapse into a pulsing beacon orb, reveal a tagline framed by expanding thin corner brackets, and wipe to the brand lockup.

## Project structure

```text
<project>/
  script.json              # voice, speed, width, height, fps, lines[]
  index.html               # 1920x1080 or 1080x1920 pure-code stage
  src/
    motion.js              # easing, springs, bezier cursor, halftone wipe math
    scenes.js              # brand SVG mark + 8 choreographed scene builders
    engine.js              # loads data/lines.json, exposes RENDER_AT(t) & VIDEO_CUES()
  data/
    narration.wav          # generated by voice.py
    lines.json             # exact spoken line start/end timestamps
    words.json             # generated by words.py
    cues.json              # generated by capture.mjs check
    mix.wav                # generated by mix.py
  review/
    contact-sheet.jpg      # generated by capture.mjs sheet
  renders/
    <name>.mp4             # generated by capture.mjs render
```

## Windows PowerShell 5.1 pipeline

Set `$PY = "C:\Users\BeboyPC\.faceless-shorts\venv\Scripts\python.exe"` and `$SKILL = "C:\Users\BeboyPC\.gemini\config\skills\saas-promo-motion"`:

```powershell
# 1. Local Kokoro-82M narration + exact line timings
& $PY "$SKILL\scripts\voice.py" "<project>"

# 2. Local Faster-Whisper word-level alignment (falls back gracefully if offline)
& $PY "$SKILL\scripts\words.py" "<project>"

# 3. Validate timeline (zero console errors) and export data/cues.json
node "$SKILL\scripts\capture.mjs" check "<project>"

# 4. Synthesize 112 BPM SaaS groove + UI micro-SFX ducked under voice
& $PY "$SKILL\scripts\mix.py" "<project>"

# 5. Build visual contact sheet and inspect review/contact-sheet.jpg
node "$SKILL\scripts\capture.mjs" sheet "<project>"

# 6. Render final 1080p MP4 (add --draft for fast 720p check)
node "$SKILL\scripts\capture.mjs" render "<project>" "<project>\renders\promo-16x9.mp4"
```

## Quality checklist

- Every spoken line ends cleanly inside its scene window with zero abrupt cutoffs.
- `capture.mjs check` prints `CHECK OK` with 0 console/page errors.
- `review/contact-sheet.jpg` inspected visually: readable typography, clean margins, no overlapping text, strong contrast.
- `ffprobe` confirms expected `width x height`, `30 fps`, `h264`, `aac`, and matching audio/video duration.
- Zero real citizen or official PII in any scene, caption, or narration line.
