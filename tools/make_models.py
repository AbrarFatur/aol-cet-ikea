"""Build simple true-scale 3D models (GLB) of each product from its published measurements.
Run: python3 tools/make_models.py   (needs: pip install trimesh numpy)
Units: metres. Origin: centre of the footprint on the floor. +Y up, front faces +Z."""
import json, re, pathlib
import numpy as np, trimesh
from trimesh.visual.material import PBRMaterial

ROOT = pathlib.Path(__file__).resolve().parents[1]
src = (ROOT / "js/data.js").read_text(encoding="utf-8")
items = re.findall(r'id: "([^"]+)".*?type: "(\w+)".*?w: (\d+), d: (\d+), h: (\d+), color: "(#\w+)"', src, re.S)

def mat(hex_, rough=0.8):
    c = [(int(hex_[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)]  # glTF colours are linear
    return PBRMaterial(baseColorFactor=c + [1.0], metallicFactor=0.0, roughnessFactor=rough)

def box(scene, size, center, color, name, rough=0.8):
    m = trimesh.creation.box(extents=size)
    m.apply_translation(center)
    m.visual = trimesh.visual.TextureVisuals(material=mat(color, rough))
    scene.add_geometry(m, node_name=f"{name}_{len(scene.geometry)}")

def shade(hex_, f):
    c = [min(255, max(0, int(int(hex_[i:i + 2], 16) * f))) for i in (1, 3, 5)]
    return "#%02x%02x%02x" % tuple(c)

for pid, typ, w, d, h, col in items:
    W, D, H = int(w) / 100, int(d) / 100, int(h) / 100
    s = trimesh.Scene()
    if typ == "sofa":
        leg, arm, seat_h = 0.11, 0.18, 0.43
        for x in (-W / 2 + .05, W / 2 - .05):
            for z in (-D / 2 + .05, D / 2 - .05):
                box(s, [.03, leg, .03], [x, leg / 2, z], "#b8b8b8", "leg", 0.3)
        box(s, [W, seat_h - leg, D], [0, leg + (seat_h - leg) / 2, 0], col, "base")
        box(s, [W - 2 * arm, 0.12, D - 0.22], [0, seat_h + .06 - 0.06, 0.07], shade(col, 1.1), "cushion")
        box(s, [W, H - seat_h, 0.2], [0, seat_h + (H - seat_h) / 2, -D / 2 + .1], col, "back")
        for x in (-W / 2 + arm / 2, W / 2 - arm / 2):
            box(s, [arm, H - leg, D], [x, leg + (H - leg) / 2, 0], col, "arm")
    elif typ == "bed":
        foot, frame_h, mat_h = 0.38 if H > .9 else 0.40, 0.30, 0.18
        box(s, [W, frame_h, D - .05], [0, frame_h / 2 + .05, .025], col, "frame")
        box(s, [W - .08, mat_h, D - .15], [0, frame_h + .05 + mat_h / 2, .06], "#fbfaf7", "mattress", 0.95)
        box(s, [W, H, .06], [0, H / 2, -D / 2 + .03], col, "headboard")
        box(s, [W, foot, .04], [0, foot / 2, D / 2 - .02], col, "footboard")
    elif typ == "wardrobe":
        box(s, [W, H, D - .05], [0, H / 2, -.025], col, "body")
        doors = 3 if W > 1.0 else 2 if W > .6 else 1
        dw = W / doors
        for i in range(doors):
            x = -W / 2 + dw * i + dw / 2
            box(s, [dw - .01, H - .04, .02], [x, H / 2, D / 2 - .04], shade(col, .97), "door")
            hx = x + (dw / 2 - .05) * (1 if i % 2 == 0 else -1)
            box(s, [.015, .12, .02], [hx, H * .55, D / 2 - .01], "#888888", "handle", 0.3)
    elif typ == "shelf":
        t = .04
        cols, rows = round(W / .38), round(H / .38)
        box(s, [W, t, D], [0, t / 2, 0], col, "bottom"); box(s, [W, t, D], [0, H - t / 2, 0], col, "top")
        for k in range(cols + 1):
            box(s, [t if k in (0, cols) else .015, H, D], [-W / 2 + k * (W - t) / cols + t / 2, H / 2, 0], col, "side")
        for r in range(1, rows):
            box(s, [W, .015, D], [0, r * H / rows, 0], col, "shelf")
        box(s, [W, H, .005], [0, H / 2, -D / 2], shade(col, .9), "back")
    else:  # table
        top = .04
        if pid.startswith("vittsjo"):
            g = trimesh.creation.cylinder(radius=W / 2, height=.01, sections=48,
                transform=trimesh.transformations.rotation_matrix(np.pi / 2, [1, 0, 0]))
            g.apply_translation([0, H - .005, 0]); g.visual = trimesh.visual.TextureVisuals(material=mat("#d9e6e4", 0.1)); s.add_geometry(g, node_name="glass")
            lower = trimesh.creation.cylinder(radius=W / 2 - .02, height=.015, sections=48,
                transform=trimesh.transformations.rotation_matrix(np.pi / 2, [1, 0, 0]))
            lower.apply_translation([0, .15, 0]); lower.visual = trimesh.visual.TextureVisuals(material=mat(col)); s.add_geometry(lower, node_name="shelf")
            for a in np.linspace(0, 2 * np.pi, 4, endpoint=False):
                box(s, [.015, H, .015], [np.cos(a) * (W / 2 - .03), H / 2, np.sin(a) * (W / 2 - .03)], "#cfc6b0", "leg", 0.4)
        else:
            box(s, [W, top, D], [0, H - top / 2, 0], col, "top")
            box(s, [W - .1, .02, D - .1], [0, .12, 0], col, "shelf")
            for x in (-W / 2 + .025, W / 2 - .025):
                for z in (-D / 2 + .025, D / 2 - .025):
                    box(s, [.05, H - top, .05], [x, (H - top) / 2, z], col, "leg")
    out = ROOT / "models" / f"{pid}.glb"
    s.export(out)
    b = s.bounds
    print(pid, out.stat().st_size, "bytes, size m:", np.round(b[1] - b[0], 3))
