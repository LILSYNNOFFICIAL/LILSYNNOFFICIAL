#!/usr/bin/env python3
# mountthumbs-pack.py (README 169): tools/tests/shots/mountthumbs/<id>.png (512 px, transparent, from mountthumbs.mjs)
# -> assets/store/mounts/<id>.webp (320 px, alpha, q80). The store loads them lazily as <img> (no GPU texture in the game scene).
import sys, os, glob
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); src = os.path.join(here, 'tests/shots/mountthumbs'); dst = os.path.join(here, '../assets/store/mounts')
os.makedirs(dst, exist_ok=True); n = 0; tot = 0
for f in sorted(glob.glob(os.path.join(src, '*.png'))):
    im = Image.open(f).convert('RGBA').resize((320, 320), Image.LANCZOS)
    out = os.path.join(dst, os.path.basename(f)[:-4] + '.webp'); im.save(out, 'WEBP', quality=80, method=6); n += 1; tot += os.path.getsize(out)
print(f'{n} thumbs -> {dst} ({tot // 1024} KB)')
