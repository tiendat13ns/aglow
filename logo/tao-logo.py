# Cắt logo gốc ra các cỡ dùng cho web (chạy: python tao-logo.py, cần Pillow)
from pathlib import Path
from PIL import Image, ImageDraw
D = Path(__file__).parent
src = Image.open(D / "logo-goc.png").convert("RGB")
W = src.width
full = src.crop((10, 10, W - 10, W - 10))      # bỏ vài pixel viền hơi tối ở mép
tight = src.crop((112, 96, 1174, 1158))        # cắt sát hơn để cỡ nhỏ vẫn rõ
def rounded(im, s, r=.225):
    k = 4; m = Image.new("L", (s*k, s*k), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, s*k-1, s*k-1), s*k*r, fill=255)
    out = im.resize((s, s), Image.LANCZOS).convert("RGBA"); out.putalpha(m.resize((s, s), Image.LANCZOS)); return out
full.resize((1024, 1024), Image.LANCZOS).save(D / "logo-1024.png")
full.resize((180, 180), Image.LANCZOS).save(D / "apple-touch-icon.png")
rounded(full, 512).save(D / "logo-512.png")
rounded(tight, 192).save(D / "logo-nho-192.png")
rounded(tight, 32).save(D / "favicon-32.png")
rounded(tight, 256).save(D / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
