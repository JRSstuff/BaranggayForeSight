"""Procedural 3D generator for the Barangay Hall modeled from the reference photo.

Outputs:
  - barangay-hall.glb (glTF 2.0 binary with 10 named animatable nodes & PBR materials)
  - barangay-hall.obj + barangay-hall.mtl (universal 3D interchange)
  - preview-3d-mesh.png (isometric shaded verification render)

Color palette: BarangayForesight Material Design 3 Civic Teal
  - Primary Civic Teal:   #0D5C54
  - Secondary Slate Teal: #48645F
  - Mint Glass Highlight: #B9EFE6
  - Warm Ochre Teak Door: #8B5B00
  - Warm Stone Plaster:   #F6F7F4
  - Ground Stone Concrete:#E9ECE6
  - Crisp White Eaves:    #FFFFFF
  - Deep Civic Slate:     #171D1B
"""

from __future__ import annotations

import json
import math
import os
import struct
from typing import Dict, List, Tuple

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from mpl_toolkits.mplot3d.art3d import Poly3DCollection
import numpy as np

OUT_DIR = os.path.dirname(os.path.abspath(__file__))

Vec3 = Tuple[float, float, float]
Tri = Tuple[int, int, int]


def hex_to_linear_rgba(hex_color: str, alpha: float = 1.0) -> Tuple[float, float, float, float]:
    h = hex_color.lstrip("#")
    r, g, b = (int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4))

    def srgb_to_lin(c: float) -> float:
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (srgb_to_lin(r), srgb_to_lin(g), srgb_to_lin(b), alpha)


def hex_to_srgb_rgb(hex_color: str) -> Tuple[float, float, float]:
    h = hex_color.lstrip("#")
    return tuple(int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4))  # type: ignore[return-value]


MATERIALS: Dict[str, Dict[str, object]] = {
    "CivicTeal": {"hex": "#0D5C54", "roughness": 0.45, "metallic": 0.05},
    "WarmStone": {"hex": "#F4F5F0", "roughness": 0.80, "metallic": 0.0},
    "GroundConcrete": {"hex": "#E2E6DE", "roughness": 0.90, "metallic": 0.0},
    "CrispWhite": {"hex": "#FFFFFF", "roughness": 0.40, "metallic": 0.02},
    "SoffitShade": {"hex": "#D8DBD4", "roughness": 0.75, "metallic": 0.0},
    "MintGlass": {"hex": "#B9EFE6", "roughness": 0.15, "metallic": 0.25},
    "TeakWood": {"hex": "#8B5B00", "roughness": 0.50, "metallic": 0.04},
    "SlateFrame": {"hex": "#2C3230", "roughness": 0.45, "metallic": 0.35},
    "OchreAccent": {"hex": "#C48A18", "roughness": 0.35, "metallic": 0.30},
}


class MeshBuilder:
    """Collects flat-shaded box/prism geometry per material for a named 3D node."""

    def __init__(self, name: str) -> None:
        self.name = name
        self.by_mat: Dict[str, Tuple[List[Vec3], List[Vec3], List[Tri]]] = {}

    def _bucket(self, mat: str) -> Tuple[List[Vec3], List[Vec3], List[Tri]]:
        if mat not in self.by_mat:
            self.by_mat[mat] = ([], [], [])
        return self.by_mat[mat]

    def add_quad(self, p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3, mat: str) -> None:
        verts, norms, tris = self._bucket(mat)
        a = np.array(p0, dtype=np.float32)
        b = np.array(p1, dtype=np.float32)
        c = np.array(p2, dtype=np.float32)
        n = np.cross(b - a, c - a)
        length = float(np.linalg.norm(n))
        if length > 1e-8:
            n = n / length
        else:
            n = np.array([0.0, 1.0, 0.0], dtype=np.float32)
        nt = (float(n[0]), float(n[1]), float(n[2]))
        base = len(verts)
        verts.extend([p0, p1, p2, p3])
        norms.extend([nt, nt, nt, nt])
        tris.append((base, base + 1, base + 2))
        tris.append((base, base + 2, base + 3))

    def add_box(
        self,
        cx: float,
        cy: float,
        cz: float,
        sx: float,
        sy: float,
        sz: float,
        mat: str,
    ) -> None:
        x0, x1 = cx - sx * 0.5, cx + sx * 0.5
        y0, y1 = cy - sy * 0.5, cy + sy * 0.5
        z0, z1 = cz - sz * 0.5, cz + sz * 0.5
        # +Z front
        self.add_quad((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), mat)
        # -Z back
        self.add_quad((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), mat)
        # -X left
        self.add_quad((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), mat)
        # +X right
        self.add_quad((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), mat)
        # +Y top
        self.add_quad((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), mat)
        # -Y bottom
        self.add_quad((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), mat)

    def add_cylinder_y(
        self,
        cx: float,
        y0: float,
        y1: float,
        cz: float,
        radius: float,
        segments: int,
        mat: str,
    ) -> None:
        for i in range(segments):
            a0 = 2.0 * math.pi * i / segments
            a1 = 2.0 * math.pi * ((i + 1) % segments) / segments
            x0, z0 = cx + radius * math.cos(a0), cz + radius * math.sin(a0)
            x1, z1 = cx + radius * math.cos(a1), cz + radius * math.sin(a1)
            self.add_quad((x0, y0, z0), (x1, y0, z1), (x1, y1, z1), (x0, y1, z0), mat)

    def add_disc_z(
        self,
        cx: float,
        cy: float,
        z0: float,
        z1: float,
        radius: float,
        segments: int,
        mat: str,
    ) -> None:
        verts, norms, tris = self._bucket(mat)
        # Side rim + front cap
        for i in range(segments):
            a0 = 2.0 * math.pi * i / segments
            a1 = 2.0 * math.pi * ((i + 1) % segments) / segments
            x0, y0 = cx + radius * math.cos(a0), cy + radius * math.sin(a0)
            x1, y1 = cx + radius * math.cos(a1), cy + radius * math.sin(a1)
            self.add_quad((x0, y0, z0), (x1, y1, z0), (x1, y1, z1), (x0, y0, z1), mat)
            base = len(verts)
            verts.extend([(cx, cy, z1), (x0, y0, z1), (x1, y1, z1)])
            norms.extend([(0.0, 0.0, 1.0)] * 3)
            tris.append((base, base + 1, base + 2))


def build_barangay_hall_nodes() -> List[MeshBuilder]:
    """Construct the exact 2-story Barangay Hall from the photo in meters (Y-up)."""
    nodes: List[MeshBuilder] = []

    # 1. GroundPad: concrete plinth, entry walkway, entry step
    ground = MeshBuilder("GroundPad")
    ground.add_box(0.4, 0.09, 0.2, 11.4, 0.18, 8.6, "GroundConcrete")
    ground.add_box(0.0, 0.21, 2.7, 2.6, 0.08, 1.8, "CrispWhite")  # entry porch slab
    ground.add_box(0.0, 0.26, 2.65, 1.35, 0.03, 0.55, "SlateFrame")  # welcome mat
    nodes.append(ground)

    # 2. WingWalls: symmetrical two-story left and right masonry wings
    wings = MeshBuilder("WingWalls")
    # Main building core behind portal (width 8.0m, height 5.6m, depth 5.2m)
    wings.add_box(0.0, 0.18 + 2.8, -0.35, 7.9, 5.6, 5.0, "WarmStone")
    # Subtle ground baseboard plinth
    wings.add_box(0.0, 0.30, -0.35, 8.04, 0.24, 5.14, "SoffitShade")
    nodes.append(wings)

    # 3. CornerPilasters: outer vertical Civic Teal edge pilasters + top tie-beam
    pilasters = MeshBuilder("CornerPilasters")
    for sx in (-3.85, 3.85):
        # Front outer vertical pilasters
        pilasters.add_box(sx, 0.18 + 2.8, 2.15, 0.42, 5.6, 0.36, "CivicTeal")
        # Back outer vertical pilasters
        pilasters.add_box(sx, 0.18 + 2.8, -2.85, 0.42, 5.6, 0.36, "CivicTeal")
    # Top horizontal teal fascia beam across front and sides under lower eaves
    pilasters.add_box(0.0, 5.56, 2.16, 8.12, 0.38, 0.32, "CivicTeal")
    pilasters.add_box(-3.98, 5.56, -0.35, 0.24, 0.38, 5.34, "CivicTeal")
    pilasters.add_box(3.98, 5.56, -0.35, 0.24, 0.38, 5.34, "CivicTeal")
    nodes.append(pilasters)

    # 4. CenterColumns: iconic projecting full-height twin vertical columns & portal frame
    center = MeshBuilder("CenterColumns")
    for sx in (-1.28, 1.28):
        center.add_box(sx, 0.18 + 3.05, 2.48, 0.46, 6.1, 0.72, "CivicTeal")
    # Upper bridge lintel connecting the two central columns
    center.add_box(0.0, 6.08, 2.48, 3.02, 0.42, 0.72, "CivicTeal")
    # Recessed inner alcove ceiling above entrance
    center.add_box(0.0, 3.25, 2.25, 2.2, 0.16, 0.55, "SoffitShade")
    nodes.append(center)

    # 5. LowerEaves: left & right wide overhanging stepped flat wing roofs
    lower_eaves = MeshBuilder("LowerEaves")
    # Left overhanging stepped eaves
    lower_eaves.add_box(-2.95, 5.88, -0.15, 4.45, 0.22, 6.45, "SoffitShade")
    lower_eaves.add_box(-3.00, 6.04, -0.15, 4.75, 0.16, 6.75, "CrispWhite")
    lower_eaves.add_box(-3.03, 6.18, -0.15, 4.95, 0.14, 6.95, "CrispWhite")
    lower_eaves.add_box(-3.03, 6.27, -0.15, 4.98, 0.05, 6.98, "CivicTeal")
    # Right overhanging stepped eaves
    lower_eaves.add_box(2.95, 5.88, -0.15, 4.45, 0.22, 6.45, "SoffitShade")
    lower_eaves.add_box(3.00, 6.04, -0.15, 4.75, 0.16, 6.75, "CrispWhite")
    lower_eaves.add_box(3.03, 6.18, -0.15, 4.95, 0.14, 6.95, "CrispWhite")
    lower_eaves.add_box(3.03, 6.27, -0.15, 4.98, 0.05, 6.98, "CivicTeal")
    nodes.append(lower_eaves)

    # 6. UpperRoof: elevated central stepped flat canopy roof (signature silhouette)
    upper_roof = MeshBuilder("UpperRoof")
    upper_roof.add_box(0.0, 6.42, 0.25, 3.65, 0.24, 6.95, "SoffitShade")
    upper_roof.add_box(0.0, 6.60, 0.28, 4.05, 0.18, 7.30, "CrispWhite")
    upper_roof.add_box(0.0, 6.76, 0.30, 4.35, 0.16, 7.55, "CrispWhite")
    upper_roof.add_box(0.0, 6.86, 0.30, 4.38, 0.06, 7.58, "CivicTeal")
    nodes.append(upper_roof)

    # 7. SignPanel: mid-level central fascia signboard + circular civic emblem
    sign = MeshBuilder("SignPanel")
    sign.add_box(0.0, 3.92, 2.74, 2.16, 1.18, 0.16, "WarmStone")
    sign.add_box(0.0, 3.92, 2.83, 2.02, 1.04, 0.03, "CrispWhite")
    # Civic seal medallion at top center of sign
    sign.add_disc_z(0.0, 4.24, 2.84, 2.90, 0.22, 24, "CivicTeal")
    sign.add_disc_z(0.0, 4.24, 2.90, 2.93, 0.14, 24, "MintGlass")
    # Abstract geometric bar representing "BARANGAY HALL" lettering
    sign.add_box(0.0, 3.80, 2.86, 1.56, 0.14, 0.04, "CivicTeal")
    sign.add_box(0.0, 3.58, 2.86, 1.08, 0.07, 0.04, "OchreAccent")
    nodes.append(sign)

    # 8. FrontDoor: recessed teak wood paneled entrance door
    door = MeshBuilder("FrontDoor")
    # Outer door jamb frame
    door.add_box(0.0, 1.46, 2.16, 1.32, 2.48, 0.14, "SlateFrame")
    # Main teak wood door leaf
    door.add_box(0.0, 1.44, 2.21, 1.16, 2.36, 0.08, "TeakWood")
    # Raised architectural wood panels (4-panel symmetrical)
    for px in (-0.26, 0.26):
        door.add_box(px, 1.92, 2.26, 0.38, 0.72, 0.03, "OchreAccent")
        door.add_box(px, 0.96, 2.26, 0.38, 0.72, 0.03, "OchreAccent")
    # Door handle
    door.add_box(0.46, 1.36, 2.29, 0.05, 0.16, 0.06, "CrispWhite")
    nodes.append(door)

    # 9. WindowsAndGrilles: 2nd-floor sliding windows + ground-floor grilled windows
    windows = MeshBuilder("WindowsAndGrilles")

    def add_sliding_window(cx: float, cy: float, cz: float, w: float, h: float) -> None:
        # Outer frame
        windows.add_box(cx, cy, cz, w + 0.12, h + 0.12, 0.14, "CivicTeal")
        # Inner aluminum trim
        windows.add_box(cx, cy, cz + 0.03, w, h, 0.10, "CrispWhite")
        # Glass pane
        windows.add_box(cx, cy, cz + 0.06, w - 0.10, h - 0.10, 0.04, "MintGlass")
        # Center vertical sliding mullion
        windows.add_box(cx, cy, cz + 0.09, 0.06, h - 0.06, 0.05, "CrispWhite")

    # 2nd floor left & right wide sliding windows
    add_sliding_window(-2.55, 4.38, 2.15, 1.48, 1.18)
    add_sliding_window(2.55, 4.38, 2.15, 1.48, 1.18)
    # 2nd floor center recessed window above sign panel
    add_sliding_window(0.0, 4.92, 2.15, 0.98, 0.78)

    def add_grilled_window(cx: float, cy: float, cz: float, w: float, h: float) -> None:
        windows.add_box(cx, cy, cz, w + 0.12, h + 0.12, 0.14, "CivicTeal")
        windows.add_box(cx, cy, cz + 0.05, w - 0.06, h - 0.06, 0.05, "MintGlass")
        # Horizontal security grille bars
        for i in range(1, 4):
            gy = (cy - h * 0.5) + (h * i / 4.0)
            windows.add_box(cx, gy, cz + 0.10, w - 0.04, 0.035, 0.035, "SlateFrame")
        # Vertical security grille bars
        for j in range(1, 5):
            gx = (cx - w * 0.5) + (w * j / 5.0)
            windows.add_box(gx, cy, cz + 0.10, 0.035, h - 0.04, 0.035, "SlateFrame")

    # Ground floor left tall grilled window
    add_grilled_window(-2.55, 1.92, 2.15, 1.52, 1.58)
    # Ground floor right higher horizontal grilled window (matches photo!)
    add_grilled_window(2.55, 2.26, 2.15, 1.52, 1.02)
    nodes.append(windows)

    # 10. DisclosureStand: freestanding curved-canopy Full Disclosure board on the right
    stand = MeshBuilder("DisclosureStand")
    sx, sz = 4.65, 2.75
    # Two vertical support posts
    stand.add_box(sx - 0.58, 1.15, sz, 0.07, 1.95, 0.07, "CivicTeal")
    stand.add_box(sx + 0.58, 1.15, sz, 0.07, 1.95, 0.07, "CivicTeal")
    # Main board backing
    stand.add_box(sx, 1.25, sz, 1.16, 1.48, 0.06, "CrispWhite")
    # Civic header band
    stand.add_box(sx, 1.82, sz + 0.04, 1.06, 0.24, 0.02, "CivicTeal")
    # Abstract disclosure lines (no PII / no real text)
    for idx in range(5):
        stand.add_box(sx, 1.52 - idx * 0.21, sz + 0.04, 0.92, 0.06, 0.02, "SoffitShade")
    # Stepped curved-style canopy hood on top
    stand.add_box(sx, 2.16, sz + 0.05, 1.44, 0.10, 0.54, "CrispWhite")
    stand.add_box(sx, 2.24, sz + 0.05, 1.24, 0.09, 0.46, "CivicTeal")
    nodes.append(stand)

    return nodes


def export_glb(nodes: List[MeshBuilder], path: str) -> Dict[str, int]:
    """Serialize all named MeshBuilder nodes into a valid binary glTF 2.0 (.glb)."""
    mat_names = list(MATERIALS.keys())
    mat_index = {m: idx for idx, m in enumerate(mat_names)}

    gltf_materials = []
    for name in mat_names:
        cfg = MATERIALS[name]
        rgba = hex_to_linear_rgba(str(cfg["hex"]))
        gltf_materials.append(
            {
                "name": name,
                "pbrMetallicRoughness": {
                    "baseColorFactor": [round(x, 5) for x in rgba],
                    "metallicFactor": float(cfg["metallic"]),
                    "roughnessFactor": float(cfg["roughness"]),
                },
            }
        )

    bin_chunks = bytearray()
    buffer_views = []
    accessors = []
    gltf_meshes = []
    gltf_nodes = []

    def append_bytes(data: bytes, target: int) -> int:
        # 4-byte align
        while len(bin_chunks) % 4 != 0:
            bin_chunks.append(0)
        offset = len(bin_chunks)
        bin_chunks.extend(data)
        bv_idx = len(buffer_views)
        buffer_views.append(
            {
                "buffer": 0,
                "byteOffset": offset,
                "byteLength": len(data),
                "target": target,
            }
        )
        return bv_idx

    total_verts = 0
    total_tris = 0

    for node in nodes:
        primitives = []
        for mat_name, (verts, norms, tris) in node.by_mat.items():
            if not verts or not tris:
                continue
            v_arr = np.array(verts, dtype="<f4")
            n_arr = np.array(norms, dtype="<f4")
            i_arr = np.array(tris, dtype="<u4").reshape(-1)

            total_verts += len(verts)
            total_tris += len(tris)

            v_bv = append_bytes(v_arr.tobytes(), 34962)  # ARRAY_BUFFER
            n_bv = append_bytes(n_arr.tobytes(), 34962)
            i_bv = append_bytes(i_arr.tobytes(), 34963)  # ELEMENT_ARRAY_BUFFER

            v_min = [float(x) for x in v_arr.min(axis=0)]
            v_max = [float(x) for x in v_arr.max(axis=0)]

            pos_acc = len(accessors)
            accessors.append(
                {
                    "bufferView": v_bv,
                    "componentType": 5126,  # FLOAT
                    "count": len(verts),
                    "type": "VEC3",
                    "min": v_min,
                    "max": v_max,
                }
            )

            norm_acc = len(accessors)
            accessors.append(
                {
                    "bufferView": n_bv,
                    "componentType": 5126,
                    "count": len(norms),
                    "type": "VEC3",
                }
            )

            idx_acc = len(accessors)
            accessors.append(
                {
                    "bufferView": i_bv,
                    "componentType": 5125,  # UNSIGNED_INT
                    "count": int(i_arr.size),
                    "type": "SCALAR",
                }
            )

            primitives.append(
                {
                    "attributes": {"POSITION": pos_acc, "NORMAL": norm_acc},
                    "indices": idx_acc,
                    "material": mat_index[mat_name],
                }
            )

        mesh_idx = len(gltf_meshes)
        gltf_meshes.append({"name": node.name, "primitives": primitives})
        gltf_nodes.append({"name": node.name, "mesh": mesh_idx})

    # Root container node holding all animatable architectural parts
    child_indices = list(range(len(gltf_nodes)))
    root_idx = len(gltf_nodes)
    gltf_nodes.append({"name": "BarangayHallRoot", "children": child_indices})

    while len(bin_chunks) % 4 != 0:
        bin_chunks.append(0)

    gltf_doc = {
        "asset": {
            "version": "2.0",
            "generator": "BarangayForesight Procedural 3D Builder",
        },
        "scene": 0,
        "scenes": [{"name": "BarangayHallScene", "nodes": [root_idx]}],
        "nodes": gltf_nodes,
        "meshes": gltf_meshes,
        "materials": gltf_materials,
        "bufferViews": buffer_views,
        "accessors": accessors,
        "buffers": [{"byteLength": len(bin_chunks)}],
    }

    json_bytes = json.dumps(gltf_doc, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_length = 12 + 8 + len(json_bytes) + 8 + len(bin_chunks)
    with open(path, "wb") as f:
        # GLB header: magic, version=2, totalLength
        f.write(struct.pack("<4sII", b"glTF", 2, total_length))
        # JSON chunk
        f.write(struct.pack("<I4s", len(json_bytes), b"JSON"))
        f.write(json_bytes)
        # BIN chunk
        f.write(struct.pack("<I4s", len(bin_chunks), b"BIN\x00"))
        f.write(bin_chunks)

    return {
        "nodes": len(nodes),
        "vertices": total_verts,
        "triangles": total_tris,
        "bytes": total_length,
    }


def export_obj_mtl(nodes: List[MeshBuilder], obj_path: str, mtl_path: str) -> None:
    mtl_filename = os.path.basename(mtl_path)
    with open(mtl_path, "w", encoding="utf-8") as mf:
        mf.write("# BarangayForesight Civic Teal Material Library\n")
        for name, cfg in MATERIALS.items():
            r, g, b = hex_to_srgb_rgb(str(cfg["hex"]))
            mf.write(f"\nnewmtl {name}\n")
            mf.write(f"Kd {r:.4f} {g:.4f} {b:.4f}\n")
            mf.write("Ka 0.12 0.12 0.12\n")
            mf.write("Ks 0.18 0.18 0.18\n")
            mf.write("Ns 32.0\n")
            mf.write("d 1.0\n")

    with open(obj_path, "w", encoding="utf-8") as of:
        of.write("# BarangayForesight 3D Barangay Hall\n")
        of.write(f"mtllib {mtl_filename}\n")
        v_offset = 1
        n_offset = 1
        for node in nodes:
            of.write(f"\no {node.name}\n")
            for mat_name, (verts, norms, tris) in node.by_mat.items():
                if not verts or not tris:
                    continue
                of.write(f"usemtl {mat_name}\n")
                for vx, vy, vz in verts:
                    of.write(f"v {vx:.4f} {vy:.4f} {vz:.4f}\n")
                for nx, ny, nz in norms:
                    of.write(f"vn {nx:.4f} {ny:.4f} {nz:.4f}\n")
                for i0, i1, i2 in tris:
                    a, b, c = v_offset + i0, v_offset + i1, v_offset + i2
                    na, nb, nc = n_offset + i0, n_offset + i1, n_offset + i2
                    of.write(f"f {a}//{na} {b}//{nb} {c}//{nc}\n")
                v_offset += len(verts)
                n_offset += len(norms)


def render_mesh_preview(nodes: List[MeshBuilder], out_png: str) -> None:
    """Render a clean 3/4 isometric shaded preview of the generated 3D geometry."""
    fig = plt.figure(figsize=(10, 7.5), dpi=160)
    fig.patch.set_facecolor("#F6F7F4")
    ax = fig.add_subplot(111, projection="3d")
    ax.set_facecolor("#F6F7F4")

    light_dir = np.array([0.45, 0.78, 0.55], dtype=np.float32)
    light_dir /= np.linalg.norm(light_dir)

    polys = []
    face_colors = []

    for node in nodes:
        for mat_name, (verts, norms, tris) in node.by_mat.items():
            base_rgb = np.array(hex_to_srgb_rgb(str(MATERIALS[mat_name]["hex"])), dtype=np.float32)
            for i0, i1, i2 in tris:
                # Map glTF (X right, Y up, Z front) -> mpl (X, -Z depth, Y up)
                v0, v1, v2 = verts[i0], verts[i1], verts[i2]
                tri_mpl = [
                    (v0[0], -v0[2], v0[1]),
                    (v1[0], -v1[2], v1[1]),
                    (v2[0], -v2[2], v2[1]),
                ]
                n = np.array(norms[i0], dtype=np.float32)
                shade = 0.58 + 0.42 * max(0.0, float(np.dot(n, light_dir)))
                shaded = np.clip(base_rgb * shade, 0.0, 1.0)
                polys.append(tri_mpl)
                face_colors.append((float(shaded[0]), float(shaded[1]), float(shaded[2]), 1.0))

    collection = Poly3DCollection(
        polys,
        facecolors=face_colors,
        edgecolors=(0.09, 0.11, 0.11, 0.12),
        linewidths=0.35,
    )
    ax.add_collection3d(collection)

    ax.set_xlim(-6.2, 6.8)
    ax.set_ylim(-5.2, 5.2)
    ax.set_zlim(0.0, 8.2)
    ax.set_box_aspect((13.0, 10.4, 8.2))
    ax.view_init(elev=22, azim=-58)
    ax.set_axis_off()
    ax.set_title(
        "BarangayForesight 3D Model (barangay-hall.glb, 10 animatable nodes)",
        fontsize=11,
        fontweight="bold",
        color="#0D5C54",
        pad=10,
    )
    plt.tight_layout()
    plt.savefig(out_png, dpi=160, facecolor="#F6F7F4")
    plt.close(fig)


def main() -> None:
    nodes = build_barangay_hall_nodes()
    glb_path = os.path.join(OUT_DIR, "barangay-hall.glb")
    obj_path = os.path.join(OUT_DIR, "barangay-hall.obj")
    mtl_path = os.path.join(OUT_DIR, "barangay-hall.mtl")
    preview_path = os.path.join(OUT_DIR, "preview-3d-mesh.png")

    stats = export_glb(nodes, glb_path)
    export_obj_mtl(nodes, obj_path, mtl_path)
    render_mesh_preview(nodes, preview_path)

    print(
        f"GENERATED_3D nodes={stats['nodes']} vertices={stats['vertices']} "
        f"triangles={stats['triangles']} glb_bytes={stats['bytes']}"
    )
    print("NODE_NAMES=" + ",".join(n.name for n in nodes))


if __name__ == "__main__":
    main()
