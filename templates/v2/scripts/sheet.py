"""Contact sheet: python scripts/sheet.py out.jpg cols img1 img2 ... (labels = file names)."""
import sys
from PIL import Image, ImageDraw
out, cols, files = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
ims = [Image.open(f).convert("RGB") for f in files]
w, h = 324, 576
rows = (len(ims) + cols - 1) // cols
S = Image.new("RGB", (cols * w, rows * h), "black")
d = ImageDraw.Draw(S)
for i, (f, im) in enumerate(zip(files, ims)):
    x, y = (i % cols) * w, (i // cols) * h
    S.paste(im.resize((w, h)), (x, y))
    d.text((x + 4, y + 4), f.split("/")[-1].split("\\")[-1], fill="yellow")
S.save(out, quality=88)
