#!/usr/bin/env python3
"""Generuje favicony, PWA ikony a OG obrázky z public/images/logo.webp a hero fotek.
Spuštění: python3 scripts/generate-brand-images.py  (vyžaduje Pillow)"""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os

ROOT = os.path.join(os.path.dirname(__file__), '..')
PUB = os.path.join(ROOT, 'public')
IMG = os.path.join(PUB, 'images')
FONT_B = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
FONT_R = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
NAVY = (30, 58, 138)

logo = Image.open(os.path.join(IMG, 'logo.webp')).convert('RGBA')

def save_png(im, path):
    im.save(path, optimize=True)
    print(path, im.size, os.path.getsize(path))

# Favicony + PWA ikony (any)
for size, name in [(16, 'favicon-16x16.png'), (32, 'favicon-32x32.png'),
                   (180, 'apple-touch-icon.png'), (192, 'icon-192x192.png'),
                   (512, 'icon-512x512.png')]:
    save_png(logo.resize((size, size), Image.LANCZOS), os.path.join(PUB, name))

# favicon.ico více rozměrů
logo.save(os.path.join(PUB, 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48)])
print('favicon.ico', os.path.getsize(os.path.join(PUB, 'favicon.ico')))

# Maskable ikona: logo v bezpečné zóně (80 %) na plném pozadí
for size in (192, 512):
    bg = Image.new('RGBA', (size, size), (219, 234, 254, 255))
    inner = int(size * 0.8)
    bg.alpha_composite(logo.resize((inner, inner), Image.LANCZOS),
                       ((size - inner) // 2, (size - inner) // 2))
    save_png(bg, os.path.join(PUB, f'icon-maskable-{size}x{size}.png'))

def og(src, out, title, subtitle):
    """1200x630 OG obrázek: foto na pozadí, tmavý přechod dole, logo + text."""
    im = Image.open(os.path.join(IMG, src)).convert('RGB')
    w, h = 1200, 630
    scale = max(w / im.width, h / im.height)
    im = im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    im = im.crop((x, y, x + w, y + h))
    # tmavý přechod zdola pro čitelnost textu
    grad = Image.new('L', (1, h))
    for yy in range(h):
        grad.putpixel((0, yy), int(215 * max(0, (yy - h * 0.35) / (h * 0.65)) ** 1.4))
    im = Image.composite(Image.new('RGB', (w, h), (10, 25, 60)), im,
                         grad.resize((w, h)))
    d = ImageDraw.Draw(im)
    lg = logo.resize((110, 110), Image.LANCZOS)
    im.paste(lg, (56, h - 196), lg)
    d.text((190, h - 188), title, font=ImageFont.truetype(FONT_B, 64), fill=(255, 255, 255))
    d.text((192, h - 104), subtitle, font=ImageFont.truetype(FONT_R, 34), fill=(191, 219, 254))
    d.text((192, h - 56), 'tatovacesta.cz', font=ImageFont.truetype(FONT_B, 28), fill=(147, 197, 253))
    im.save(os.path.join(IMG, out), quality=86, optimize=True)
    print(out, im.size, os.path.getsize(os.path.join(IMG, out)))

og('hero-otec-syn.webp', 'og-default.jpg', 'Táta má právo',
   'Portál pro otce a rodiny — pro nejlepší zájem dítěte')
og('krizova-pomoc.webp', 'og-krizova-pomoc.jpg', 'Krizová pomoc',
   'Táta má právo — nejste v tom sami')
og('pravni-pomoc.webp', 'og-pravni-pomoc.jpg', 'Právní pomoc',
   'Táta má právo — opatrovnictví, výživné, OSPOD, soudy')

# Čtvercový OG pro sítě, které ho preferují
sq = Image.new('RGB', (1200, 1200), (219, 234, 254))
sq.paste(logo.resize((760, 760), Image.LANCZOS), (220, 90),
         logo.resize((760, 760), Image.LANCZOS))
d = ImageDraw.Draw(sq)
t = 'Táta má právo'
f = ImageFont.truetype(FONT_B, 92)
d.text(((1200 - d.textlength(t, font=f)) / 2, 900), t, font=f, fill=NAVY)
s = 'tatovacesta.cz'
f2 = ImageFont.truetype(FONT_R, 44)
d.text(((1200 - d.textlength(s, font=f2)) / 2, 1020), s, font=f2, fill=(37, 99, 235))
sq.save(os.path.join(IMG, 'og-square.jpg'), quality=88, optimize=True)
print('og-square.jpg', sq.size, os.path.getsize(os.path.join(IMG, 'og-square.jpg')))
