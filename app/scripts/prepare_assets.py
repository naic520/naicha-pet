from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

APP = Path(__file__).resolve().parents[1]
ROOT = APP.parent
FRAMES = APP / "src" / "assets" / "frames"
FRAMES.mkdir(parents=True, exist_ok=True)

sources = {
    "milk_normal.png": ROOT / "表情差分" / "奶茶_平常_透明.png",
    "milk_sugar.png": ROOT / "表情差分" / "奶茶_犯糖_透明.png",
    "milk_eureka.png": ROOT / "表情差分" / "奶茶_恍然大悟_透明.png",
    "naic_normal.png": ROOT / "异教徒naic" / "naic_平常_透明.png",
    "naic_forced.png": ROOT / "异教徒naic" / "naic_强颜欢笑_透明.png",
    "naic_threat.png": ROOT / "异教徒naic" / "naic_威胁_透明.png",
}
for out_name, src in sources.items():
    im = Image.open(src).convert("RGBA")
    # All six share one 1752x2336 canvas. Keep that canvas; shrink only its resolution.
    out = im.resize((750, 1000), Image.LANCZOS)
    out.save(FRAMES / out_name, optimize=True)
    print(out_name, out.size)

# Application / tray icon: a soft rose badge with the mascot's face.
base = Image.open(ROOT / "preview" / "v4_a_cutout_raw.png").convert("RGBA")
# Face + hair + ears square, including a bit of collar.
crop = base.crop((190, 35, 1600, 1210))
badge = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
pi = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
pd = ImageDraw.Draw(pi)
pd.rounded_rectangle((8, 8, 503, 503), radius=128, fill=(249, 207, 215, 255))
# soft top highlight
hl = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
hd = ImageDraw.Draw(hl)
hd.ellipse((-80, -180, 610, 330), fill=(255, 246, 240, 120))
hl = hl.filter(ImageFilter.GaussianBlur(40))
pi = Image.alpha_composite(pi, hl)
# Fit face square; tiny upward bias so ears and face are centered.
face = crop.resize((512, 430), Image.LANCZOS)
pi.alpha_composite(face, (0, 38))
# Mask to rounded badge shape.
mask = Image.new("L", (512, 512), 0)
ImageDraw.Draw(mask).rounded_rectangle((8, 8, 503, 503), radius=128, fill=255)
pi.putalpha(mask)
pi.save(APP / "src" / "assets" / "icon.png")
pi.save(APP / "src" / "assets" / "icon.ico", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
print("icon written")
