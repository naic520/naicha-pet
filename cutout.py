from pathlib import Path
import sys
import numpy as np
from PIL import Image, ImageFilter

BASE = Path(r"D:\专用\out\naic奶茶桌宠_20261220")
NAME = sys.argv[1] if len(sys.argv) > 1 else "v1_b"
SRC = BASE / "raw" / (NAME + ".jpg")
OUT = BASE / "preview" / (NAME + "_cutout_raw.png")
BAND_RADIUS = 4
KEY_LEVEL = 255.0

im = Image.open(SRC).convert("RGB")
rgb = np.asarray(im).astype(np.float32)
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
m = np.maximum(r, b)
excess = g - m

# Solid green background and the antialiased band right at its edge.
bg_core = excess > 128.0
core_img = Image.fromarray((bg_core.astype(np.uint8) * 255), mode="L")
band_img = core_img.filter(ImageFilter.MaxFilter(2 * BAND_RADIUS + 1))
band = np.asarray(band_img) > 0

# Pixels not touched by the chroma edge stay fully opaque.
alpha = np.ones(excess.shape, dtype=np.float32)
edge = band & ~bg_core
# Soft alpha for green-contaminated edge pixels.
edge_alpha = np.clip(1.0 - np.maximum(excess, 0.0) / KEY_LEVEL, 0.0, 1.0)
alpha[edge] = edge_alpha[edge]
alpha[bg_core] = 0.0
alpha[alpha < 0.025] = 0.0
# Remove fully transparent background pixels from the unpremultiply pass.
alpha = np.clip(alpha, 0.0, 1.0)

# Decontaminate the green screen from partially covered edge pixels.
safe = np.maximum(alpha, 0.02)[..., None]
unmixed = (rgb - (1.0 - alpha)[..., None] * np.array([0.0, 255.0, 0.0], dtype=np.float32)) / safe
unmixed = np.clip(unmixed, 0.0, 255.0)
out_rgb = np.where((alpha > 0.0)[..., None] & (alpha < 0.9999)[..., None], unmixed, rgb)

# The character palette has no greens. Neutralize even the faint green spill that
# JPEG chroma subsampling can push farther into solid edge pixels than the soft matte band.
spilled = (alpha > 0.0) & (out_rgb[..., 1] > np.maximum(out_rgb[..., 0], out_rgb[..., 2]))
out_rgb[..., 1] = np.where(spilled, np.maximum(out_rgb[..., 0], out_rgb[..., 2]), out_rgb[..., 1])

rgba = np.dstack([out_rgb + 0.5, alpha * 255.0 + 0.5]).clip(0, 255).astype(np.uint8)
rgba[alpha <= 0.0] = 0
result = Image.fromarray(rgba, mode="RGBA")
OUT.parent.mkdir(parents=True, exist_ok=True)
result.save(OUT, optimize=False)
print("saved", OUT, result.size)
print("opaque", int((alpha >= 0.9999).sum()), "partial", int(((alpha > 0) & (alpha < 0.9999)).sum()), "transparent", int((alpha <= 0).sum()))
ys, xs = np.where(alpha > 0)
print("bbox", int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max()))
