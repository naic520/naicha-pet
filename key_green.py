from pathlib import Path
import sys
import numpy as np
from PIL import Image, ImageFilter

# usage: python key_green.py <source.jpg> <output.png> [band_radius]
src_path = Path(sys.argv[1])
out_path = Path(sys.argv[2])
BAND_RADIUS = int(sys.argv[3]) if len(sys.argv) > 3 else 4
KEY_LEVEL = 255.0

im = Image.open(src_path).convert("RGB")
rgb = np.asarray(im).astype(np.float32)
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
m = np.maximum(r, b)
excess = g - m

# Solid green background plus antialiased band at its edge.
bg_core = excess > 128.0
core_img = Image.fromarray((bg_core.astype(np.uint8) * 255), mode="L")
band_img = core_img.filter(ImageFilter.MaxFilter(2 * BAND_RADIUS + 1))
band = np.asarray(band_img) > 0

alpha = np.ones(excess.shape, dtype=np.float32)
edge = band & ~bg_core
edge_alpha = np.clip(1.0 - np.maximum(excess, 0.0) / KEY_LEVEL, 0.0, 1.0)
alpha[edge] = edge_alpha[edge]
alpha[bg_core] = 0.0
alpha[alpha < 0.025] = 0.0
alpha = np.clip(alpha, 0.0, 1.0)

# Unmix green screen from partially covered edge pixels.
safe = np.maximum(alpha, 0.02)[..., None]
unmixed = (rgb - (1.0 - alpha)[..., None] * np.array([0.0, 255.0, 0.0], dtype=np.float32)) / safe
unmixed = np.clip(unmixed, 0.0, 255.0)
out_rgb = np.where((alpha > 0.0)[..., None] & (alpha < 0.9999)[..., None], unmixed, rgb)

# Character palettes here contain no green. Neutralize remaining green chroma spill.
spilled = (alpha > 0.0) & (out_rgb[..., 1] > np.maximum(out_rgb[..., 0], out_rgb[..., 2]))
out_rgb[..., 1] = np.where(spilled, np.maximum(out_rgb[..., 0], out_rgb[..., 2]), out_rgb[..., 1])

rgba = np.dstack([out_rgb + 0.5, alpha * 255.0 + 0.5]).clip(0, 255).astype(np.uint8)
rgba[alpha <= 0.0] = 0
result = Image.fromarray(rgba, mode="RGBA")
out_path.parent.mkdir(parents=True, exist_ok=True)
result.save(out_path, optimize=True)
ys, xs = np.where(alpha > 0)
gi = rgba[..., 1].astype(np.int16) - np.maximum(rgba[..., 0], rgba[..., 2]).astype(np.int16)
print(f"keyed {src_path.name} -> {out_path.name} | size={result.size} bbox=({xs.min()},{ys.min()})-({xs.max()},{ys.max()}) partial={int(((alpha>0)&(alpha<1)).sum())} max_green_excess={int(gi[alpha>0].max()) if (alpha>0).any() else 0}")
