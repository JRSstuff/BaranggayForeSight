# BarangayForesight 3D Model, Logo, and SaaS Video Kit

This folder holds the 3D Barangay Hall model, layered vector logos, multi-size PNG exports, Nano Banana transparent video layers, and interactive animation preview. Every asset follows the Material Design 3 Civic Teal palette used in `src/app/globals.css`.

## Color palette

| Role | Hex | Use |
| --- | --- | --- |
| Civic Teal | `#0D5C54` | Structural columns, badge fill, primary brand mark |
| Mint Glow | `#B9EFE6` | Window glass, radar arcs, bevel highlights |
| Slate Teal | `#48645F` | Secondary text and subtle framing |
| Warm Ochre | `#8B5B00` | Teak wood front door, alert badge accent, rule bar |
| Warm Stone | `#F6F7F4` | Building plaster walls and studio backdrop |
| Stone Surface | `#E9ECE6` | Ground plinth and floor gradient |
| Deep Slate | `#171D1B` | Wordmark text and dark-mode badge |

## 1. Real 3D model (`brand/3d/`)

Built from the two-story Barangay Hall reference photo with ten separate named scene nodes so each part can be animated individually in Blender, After Effects, Spline, Three.js, Remotion, or HyperFrames.

- `barangay-hall.glb`: Binary glTF 2.0 model (PBR materials, 10 named nodes, 1,104 triangles).
- `barangay-hall.obj` and `barangay-hall.mtl`: Wavefront OBJ mesh and material library.
- `generate_barangay_hall_3d.py`: Reproducible Python generator script.
- `preview-3d-mesh.png`: Isometric mesh preview.

Animatable 3D node names inside `barangay-hall.glb`:

1. `GroundPad`
2. `WingWalls`
3. `CornerPilasters`
4. `CenterColumns`
5. `LowerEaves`
6. `UpperRoof`
7. `SignPanel`
8. `FrontDoor`
9. `WindowsAndGrilles`
10. `DisclosureStand`

## 2. Layered Nano Banana SaaS video pack (`brand/nano-banana/`)

Isolated studio renders and alpha-transparent PNG cutouts ready for multi-layer compositing in CapCut, After Effects, Premiere, DaVinci Resolve, or HyperFrames.

| Layer | File | Purpose |
| --- | --- | --- |
| Layer 1 | `layer-01-backdrop.jpg` | 16:9 warm stone studio cyclorama with soft mint horizon glow and subtle grid |
| Layer 2 | `layer-02-barangay-hall-cutout.png` | Transparent 3D isometric Barangay Hall modeled after the photo (`layer-02-barangay-hall-3d.png` original included) |
| Layer 3A | `layer-03a-shield-radar-cutout.png` | Transparent 3D Civic Teal security shield with checkmark and mint radar rings |
| Layer 3B | `layer-03b-civic-card-cutout.png` | Transparent 3D frosted glass document card with ochre badge and progress bars |
| Layer 4 | `layer-04-logo-3d-cutout.png` | Transparent 3D extruded Civic Teal logo emblem for intro and outro stingers |

Run `python brand/nano-banana/extract_layers.py` to re-extract transparent cutouts if you regenerate any plate.

## 3. Layered SVG logo system (`brand/logo/svg/`)

All SVGs expose named `<g id="...">` groups so motion tools can animate each architectural part independently (`#layer-backdrop`, `#layer-base`, `#layer-left-wing`, `#layer-right-wing`, `#layer-lower-eaves`, `#layer-center-columns`, `#layer-upper-roof`, `#layer-door`, `#layer-radar-arcs`, `#layer-wordmark`).

- `barangayforesight-mark.svg`: Square Civic Teal badge icon (512x512).
- `barangayforesight-mark-transparent.svg`: Standalone transparent icon for light surfaces (512x512).
- `barangayforesight-mark-dark.svg`: Light-on-dark badge icon for dark video intros (512x512).
- `barangayforesight-horizontal.svg`: Icon and wordmark lockup (1200x320).
- `barangayforesight-stacked.svg`: Centered vertical lockup for splash screens and end-cards (800x800).

## 4. Multi-size PNG exports (`brand/logo/png/`)

- **App and favicon icons**: `logo-mark-16.png`, `32`, `48`, `64`, `128`, `180`, `192`, `256`, `512`, `1024`.
- **Transparent icons**: `logo-transparent-256.png`, `512`, `1024`.
- **Dark-mode icons**: `logo-dark-512.png`, `1024`.
- **Horizontal lockups**: `logo-horizontal-600x160.png`, `1200x320`, `2400x640` (4K ready).
- **Stacked lockups**: `logo-stacked-800.png`, `1600`.
- **HD video intro plate**: `video-intro-plate-1920x1080.png`.

Run `python brand/logo/export_pngs.py` to re-export all sizes after editing any SVG.

## 5. Interactive animation preview (`brand/animation-kit/preview.html`)

Open `brand/animation-kit/preview.html` in any desktop browser to test:

- The staggered SVG logo build-up animation in light or dark mode.
- The 5-layer SaaS video scene with individual layer checkboxes and scene replay.
- The logo size contact sheet and color token swatches.
