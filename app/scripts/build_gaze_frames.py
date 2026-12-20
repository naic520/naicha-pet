"""Build the eye-glance overlay frames for 奶茶 and naic.

The image model only supplies new irises; the rest of each frame still comes from the
approved original.  The mask is derived from the open-vs-blink difference, so exactly
the two eye regions (not face, hair, clothes or background) can ever change.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
FRAMES = ROOT / "app" / "src" / "assets" / "frames"
WORK = ROOT / "gaze_work"
PREVIEW = ROOT / "preview"
PREVIEW.mkdir(exist_ok=True)

KEYS = ["milk_normal", "milk_seated", "naic_normal", "naic_seated", "naic_disguise", "naic_disguise_seated"]
BLINK = {
    "milk_normal": "milk_blink.png",
    "milk_seated": "milk_seated_blink.png",
    "naic_normal": "naic_blink.png",
    "naic_seated": "naic_seated_blink.png",
    "naic_disguise": "naic_disguise_blink.png",
    "naic_disguise_seated": "naic_disguise_seated_blink.png",
}
OUT = {
    "milk_normal": "milk_gaze_{dir}.png",
    "milk_seated": "milk_seated_gaze_{dir}.png",
    "naic_normal": "naic_gaze_{dir}.png",
    "naic_seated": "naic_seated_gaze_{dir}.png",
    "naic_disguise": "naic_disguise_gaze_{dir}.png",
    "naic_disguise_seated": "naic_disguise_seated_gaze_{dir}.png",
}


def eye_mask(base_rgba, blink_rgba):
    a = np.asarray(base_rgba.convert("RGB"), dtype=np.int16)
    b = np.asarray(blink_rgba.convert("RGB"), dtype=np.int16)
    changed = np.abs(a - b).max(axis=2) > 20
    mask = Image.fromarray((changed * 255).astype(np.uint8), "L")
    # Cover anti-aliased lash edges, then feather so the eye-only patch melts into the base.
    mask = mask.filter(ImageFilter.MaxFilter(5))
    mask = mask.filter(ImageFilter.GaussianBlur(1.1))
    return mask


preview_rows = []
for key in KEYS:
    base = Image.open(FRAMES / (key + ".png")).convert("RGBA")
    blink = Image.open(FRAMES / BLINK[key]).convert("RGBA")
    mask = eye_mask(base, blink)
    row = []
    for direction in ("left", "right"):
        variant = Image.open(WORK / f"{key}_{direction}_cutout.png").convert("RGBA").resize((750, 1000), Image.LANCZOS)
        rgb = Image.composite(variant.convert("RGB"), base.convert("RGB"), mask)
        out = Image.merge("RGBA", (*rgb.split(), base.getchannel("A")))
        out.save(FRAMES / OUT[key].format(dir=direction), optimize=True)
        row.append((direction, out))
        print("wrote", OUT[key].format(dir=direction), "mask bbox", mask.getbbox())
    preview_rows.append((key, base, row))

# Contact sheet: for each base, centre / look-left / look-right face close-ups.
W = 1200
row_h = 250
sheet = Image.new("RGB", (W, row_h * len(preview_rows)), (250, 241, 235))
for i, (key, base, row) in enumerate(preview_rows):
    for j, (label, im) in enumerate([("center", base), *row]):
        # slightly different close-up boxes by character/frame so the eyes stay big
        box = (180, 215 + (20 if "seated" in key else 0), 570, 475 + (20 if "seated" in key else 0))
        tile = Image.new("RGBA", (750, 1000), (250, 241, 235, 255))
        tile.alpha_composite(im)
        tile = tile.crop(box).resize((300, 200), Image.LANCZOS).convert("RGB")
        sheet.paste(tile, (j * 300, i * row_h + 30))
    # no extra fonts needed for internal QA sheet
sheet.save(PREVIEW / "gaze_qa_sheet.png")
print("wrote", PREVIEW / "gaze_qa_sheet.png")
