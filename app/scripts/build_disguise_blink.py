"""Build the closed-eye frames for the standalone disguise form (standing + seated).

The generated blink passes are only trusted inside a tight eye band; everything else
(no-glasses face, maid outfit, outline, alpha) stays from the approved v4 frames.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
FRAMES = ROOT / "app" / "src" / "assets" / "frames"
RAW = ROOT / "异教徒naic" / "raw"

JOBS = [
    {
        "base": FRAMES / "naic_disguise.png",
        "src": RAW / "maid_disguise_v4_blink_v1_cutout.png",
        "out": FRAMES / "naic_disguise_blink.png",
        "band": (224, 296, 526, 392),  # x0,y0,x1,y1 in normalized 750x1000 frame
    },
    {
        "base": FRAMES / "naic_disguise_seated.png",
        "src": RAW / "disguise_seated_v1_blink_cutout.png",
        "out": FRAMES / "naic_disguise_seated_blink.png",
        "band": (224, 300, 526, 392),
    },
]
for job in JOBS:
    base = Image.open(job["base"]).convert("RGBA")
    variant = Image.open(job["src"]).convert("RGBA").resize((750, 1000), Image.LANCZOS)
    a = np.asarray(base.convert("RGB")).astype(np.int16)
    b = np.asarray(variant.convert("RGB")).astype(np.int16)
    diff = np.abs(a - b).max(axis=2) > 26
    x0, y0, x1, y1 = job["band"]
    band = np.zeros_like(diff)
    band[y0:y1, x0:x1] = True
    mask = Image.fromarray(((diff & band) * 255).astype(np.uint8), "L")
    mask = mask.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.1))
    rgb = Image.composite(variant.convert("RGB"), base.convert("RGB"), mask)
    out = Image.merge("RGBA", (*rgb.split(), base.getchannel("A")))
    out.save(job["out"], optimize=True)
    print("wrote", job["out"].name, "mask bbox", mask.getbbox())
