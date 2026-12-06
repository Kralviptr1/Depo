"""Tek dosyalık sürüm üretir (paylaşmak / artifact için): python3 tools/build_single.py
Çıktı: dist/warriorsarena.html"""
import os, re
R = os.path.join(os.path.dirname(__file__), '..')
h = open(os.path.join(R, 'index.html'), encoding='utf-8').read()
css = open(os.path.join(R, 'src/style.css'), encoding='utf-8').read()
h = h.replace('<link rel="stylesheet" href="src/style.css">', '<style>\n' + css + '</style>')
for f in ('tuning.js', 'game.js'):
    js = open(os.path.join(R, 'src', f), encoding='utf-8').read()
    h = h.replace(f'<script src="src/{f}"></script>', '<script>\n' + js + '</script>')
h = re.sub(r'<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n', '', h)
h = re.sub(r"<script>\nif\('serviceWorker'.*?</script>\n", '', h, flags=re.S)
os.makedirs(os.path.join(R, 'dist'), exist_ok=True)
open(os.path.join(R, 'dist/warriorsarena.html'), 'w', encoding='utf-8').write(h)
print('dist/warriorsarena.html', len(h), 'bytes')
