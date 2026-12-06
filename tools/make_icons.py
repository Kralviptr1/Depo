"""WarriorsArena ikonlarını üretir: python3 tools/make_icons.py"""
from PIL import Image, ImageDraw
import os
OUT = os.path.join(os.path.dirname(__file__), '..', 'icons')

def icon(size, maskable=False):
    s = size
    im = Image.new('RGBA', (s, s), (11, 10, 16, 255))
    d = ImageDraw.Draw(im)
    # sıcak arena ışığı
    for i in range(40, 0, -1):
        r = s * 0.5 * i / 40
        a = int(90 * (1 - i / 40)) + 10
        d.ellipse([s/2 - r, s*0.62 - r*0.6, s/2 + r, s*0.62 + r*0.6], fill=(120, 50, 30, a))
    pad = s * (0.2 if maskable else 0.12)
    # çapraz iki kılıç
    def sword(flip):
        x0, x1 = (pad, s - pad) if not flip else (s - pad, pad)
        y0, y1 = s - pad, pad
        w = max(2, int(s * 0.055))
        d.line([x0, y0, x1, y1], fill=(14, 10, 16), width=w + max(2, int(s*0.03)))
        d.line([x0, y0, x1, y1], fill=(238, 249, 255), width=w)
        # kabza
        gx = x0 + (x1 - x0) * 0.2; gy = y0 + (y1 - y0) * 0.2
        g = s * 0.09
        d.line([gx - g, gy - g * (1 if not flip else -1) * -1, gx + g, gy + g * (1 if not flip else -1) * -1], fill=(230, 180, 80), width=max(2, int(s*0.04)))
    sword(False); sword(True)
    # kıvılcım
    c = s / 2; r = s * 0.07
    d.ellipse([c - r, c - r, c + r, c + r], fill=(255, 215, 106))
    return im

os.makedirs(OUT, exist_ok=True)
for size in (192, 512):
    icon(size).save(os.path.join(OUT, f'icon-{size}.png'))
icon(512, True).save(os.path.join(OUT, 'maskable-512.png'))
print('icons ok')
