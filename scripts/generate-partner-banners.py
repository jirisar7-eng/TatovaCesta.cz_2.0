#!/usr/bin/env python3
"""Generuje bannery pro partnery do public/banners/ v 6 stylech x 8 rozmerech.

Styly: svetly, tmavy (klasicke, puvodni nazvy souboru kvuli vlozenym kodum),
srdce, foto, pomoc, spravedlnost.
Pouziti: python3 scripts/generate-partner-banners.py
"""
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "banners"
LOGO = ROOT / "public" / "images" / "logo.webp"
PHOTO = ROOT / "public" / "images" / "hero-otec-syn.webp"

SIZES = [(728, 90), (468, 60), (970, 250), (320, 100),
         (300, 250), (336, 280), (160, 600), (300, 600)]

CTA = "tatovacesta.cz"

# bg = (od, do) diagonalni gradient; deco = barva dekoracnich kruhu (RGBA)
THEMES = {
    "svetly": dict(bg=((255, 255, 255), (219, 234, 254)), title=(15, 23, 42),
                   sub=(51, 65, 85), cta_bg=(29, 78, 216), cta=(255, 255, 255),
                   deco=(59, 130, 246, 46), accent=(37, 99, 235),
                   headline="TÁTA MÁ PRÁVO", subline="Pro nejlepší zájem dítěte"),
    "tmavy": dict(bg=((15, 23, 42), (30, 58, 138)), title=(255, 255, 255),
                  sub=(191, 219, 254), cta_bg=(245, 158, 11), cta=(15, 23, 42),
                  deco=(96, 165, 250, 60), accent=(245, 158, 11),
                  headline="TÁTA MÁ PRÁVO", subline="Pro nejlepší zájem dítěte"),
    "srdce": dict(bg=((136, 19, 55), (225, 29, 72)), title=(255, 255, 255),
                  sub=(255, 228, 230), cta_bg=(255, 255, 255), cta=(159, 18, 57),
                  deco=(255, 255, 255, 42), accent=(253, 224, 71),
                  headline="Dítě potřebuje oba rodiče",
                  subline="Podpořte projekt Táta má právo", heart=True),
    "foto": dict(bg=((15, 23, 42), (15, 23, 42)), title=(255, 255, 255),
                 sub=(226, 232, 240), cta_bg=(37, 99, 235), cta=(255, 255, 255),
                 deco=(255, 255, 255, 30), accent=(96, 165, 250),
                 headline="TÁTA MÁ PRÁVO", subline="Pro nejlepší zájem dítěte",
                 photo=True),
    "pomoc": dict(bg=((4, 47, 46), (13, 148, 136)), title=(255, 255, 255),
                  sub=(204, 251, 241), cta_bg=(255, 255, 255), cta=(15, 118, 110),
                  deco=(45, 212, 191, 55), accent=(253, 224, 71),
                  headline="Nejsi v tom sám",
                  subline="Praktická pomoc otcům v těžké situaci"),
    "spravedlnost": dict(bg=((245, 158, 11), (253, 224, 71)), title=(15, 23, 42),
                         sub=(69, 26, 3), cta_bg=(15, 23, 42), cta=(255, 255, 255),
                         deco=(255, 255, 255, 70), accent=(29, 78, 216),
                         headline="Spravedlnost pro děti i rodiče",
                         subline="Projekt Táta má právo"),
}


def font(size, bold=True):
    names = ["DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf",
             "NotoSans-Bold.ttf" if bold else "NotoSans-Regular.ttf"]
    for base in ("/usr/share/fonts/truetype/dejavu/", "/usr/share/fonts/truetype/noto/"):
        for name in names:
            p = Path(base) / name
            if p.exists():
                return ImageFont.truetype(str(p), size)
    return ImageFont.load_default()


def wrap(draw, text, f, max_w):
    lines, cur = [], ""
    for word in text.split():
        trial = (cur + " " + word).strip()
        if draw.textlength(trial, font=f) > max_w and cur:
            lines.append(cur)
            cur = word
        else:
            cur = trial
    if cur:
        lines.append(cur)
    return lines


def fit(draw, text, max_w, start, max_lines=1, bold=True):
    """Nejvetsi pismo, se kterym se text vejde do max_lines radku."""
    size = start
    while size > 9:
        f = font(size, bold)
        lines = wrap(draw, text, f, max_w)
        if len(lines) <= max_lines and all(draw.textlength(l, font=f) <= max_w for l in lines):
            return f
        size -= 1
    return font(9, bold)


def gradient(w, h, c1, c2):
    img = Image.new("RGB", (w, h), c1)
    px = img.load()
    for y in range(h):
        for x in range(0, w, 4):
            t = (x / max(w - 1, 1) + y / max(h - 1, 1)) / 2
            col = tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3))
            for dx in range(4):
                if x + dx < w:
                    px[x + dx, y] = col
    return img


def photo_bg(w, h):
    src = Image.open(PHOTO).convert("RGB")
    scale = max(w / src.width, h / src.height)
    src = src.resize((math.ceil(src.width * scale), math.ceil(src.height * scale)), Image.LANCZOS)
    # orez: drzet pravou cast s postavami, text bude vlevo na tmavem prechodu
    x = max(0, src.width - w)
    y = max(0, (src.height - h) // 3)
    img = src.crop((x, y, x + w, y + h))
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    vertical = h >= w * 0.8
    for i in range(w if not vertical else h):
        t = i / max((w if not vertical else h) - 1, 1)
        alpha = int(215 * (1 - t) ** 1.4) if not vertical else int(120 + 110 * t ** 1.2)
        if vertical:
            od.line([(0, i), (w, i)], fill=(8, 15, 35, alpha))
        else:
            od.line([(i, 0), (i, h)], fill=(8, 15, 35, alpha))
    img.paste(Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB"), (0, 0))
    return img


def deco(img, t):
    w, h = img.size
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    r = max(w, h)
    for cx, cy, rr in [(w * 1.02, -h * 0.25, r * 0.42), (w * 0.92, h * 1.15, r * 0.30),
                       (-w * 0.08, h * 1.05, r * 0.26)]:
        d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=t["deco"])
    # akcentni prouzek dole
    d.rectangle([0, h - max(3, h // 40), w, h], fill=t["accent"] + (255,))
    return Image.alpha_composite(img.convert("RGBA"), layer).convert("RGB")


def heart(draw, cx, cy, size, fill):
    r = size / 2
    draw.ellipse([cx - r, cy - r * 0.9, cx, cy + r * 0.1], fill=fill)
    draw.ellipse([cx, cy - r * 0.9, cx + r, cy + r * 0.1], fill=fill)
    draw.polygon([(cx - r * 0.96, cy - r * 0.15), (cx + r * 0.96, cy - r * 0.15),
                  (cx, cy + r * 1.05)], fill=fill)


def rounded_logo(size):
    logo = Image.open(LOGO).convert("RGB").resize((size, size), Image.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1],
                                           radius=max(4, size // 5), fill=255)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(logo, (0, 0), mask)
    return out


def cta_pill(img, d, t, cx, cy, max_w, size):
    cf = fit(d, CTA, max_w - 28, size)
    tw = d.textlength(CTA, font=cf)
    pw, ph = tw + 28, cf.size + 16
    d.rounded_rectangle([cx - pw / 2, cy - ph / 2, cx + pw / 2, cy + ph / 2],
                        radius=ph // 2, fill=t["cta_bg"])
    d.text((cx, cy), CTA, font=cf, fill=t["cta"], anchor="mm")
    return ph


def banner(w, h, name):
    t = THEMES[name]
    img = photo_bg(w, h) if t.get("photo") else deco(gradient(w, h, *t["bg"]), t)
    d = ImageDraw.Draw(img)
    vertical = h >= w * 0.8
    pad = max(8, min(w, h) // 11)
    headline = t["headline"] if h >= 80 else "TÁTA MÁ PRÁVO"
    show_sub = h >= 80

    if vertical:
        pad = max(10, min(w, h) // 16)
        logo_size = min(w - 2 * pad, 130 if h >= 500 else 56, max(48, h // 5))
        logo = rounded_logo(logo_size)
        img.paste(logo, ((w - logo_size) // 2, pad), logo)
        y = pad + logo_size + pad
        avail = h - pad - 54 - y
        start = 34 if w >= 300 else 26
        while start > 12:
            tf = fit(d, headline, w - 2 * pad, start, max_lines=3)
            gf0 = fit(d, t["subline"], w - 2 * pad, 16, max_lines=3, bold=False)
            need = len(wrap(d, headline, tf, w - 2 * pad)) * (tf.size + 5) + \
                len(wrap(d, t["subline"], gf0, w - 2 * pad)) * (gf0.size + 4) + 6
            if need <= avail or h >= 500:
                break
            start -= 2
        for line in wrap(d, headline, tf, w - 2 * pad):
            d.text((w / 2, y), line, font=tf, fill=t["title"], anchor="ma")
            y += tf.size + 5
        if show_sub:
            gf = fit(d, t["subline"], w - 2 * pad, 16, max_lines=3, bold=False)
            y += 2
            for line in wrap(d, t["subline"], gf, w - 2 * pad):
                d.text((w / 2, y), line, font=gf, fill=t["sub"], anchor="ma")
                y += gf.size + 4
        # vyplnit stred: srdce / tecky, at vysoke bannery nejsou prazdne
        mid = (y + h - pad - 52) / 2
        if mid > y + 24:
            if t.get("heart"):
                heart(d, w / 2, mid, min(64, w // 3), (255, 255, 255, 235))
            else:
                rr = min(52, w // 3)
                d.ellipse([w / 2 - rr, mid - rr, w / 2 + rr, mid + rr],
                          outline=t["accent"], width=3)
                for i, dx in enumerate((-26, 0, 26)):
                    r = 6 if i == 1 else 4
                    d.ellipse([w / 2 + dx - r, mid - r, w / 2 + dx + r, mid + r],
                              fill=t["accent"])
        cta_pill(img, d, t, w / 2, h - pad - 22, w - 2 * pad, 17)
        return img

    logo_size = h - 2 * pad
    logo = rounded_logo(logo_size)
    img.paste(logo, (pad, pad), logo)
    x = pad + logo_size + pad
    cta_w = 0
    if w >= 420:
        cf = font(max(13, min(19, h // 5)))
        cta_w = int(d.textlength(CTA, font=cf)) + 30
        cta_pill(img, d, t, w - pad - cta_w / 2, h / 2, cta_w, cf.size)
    text_w = w - x - pad - (cta_w + pad if cta_w else 0)
    start = max(16, min(46, h // 3))
    while True:
        tf = fit(d, headline, text_w, start, max_lines=2 if h >= 100 else 1)
        lines = wrap(d, headline, tf, text_w)
        gf = fit(d, t["subline"], text_w, max(11, min(20, h // 5)), max_lines=2, bold=False) if show_sub else None
        sub_lines = wrap(d, t["subline"], gf, text_w) if gf else []
        block0 = len(lines) * (tf.size + 4) + (len(sub_lines) * (gf.size + 3) + 4 if gf else 0)
        if block0 <= h - 2 * pad or start <= 12:
            break
        start -= 2
    block = len(lines) * (tf.size + 4) + (len(sub_lines) * (gf.size + 3) + 4 if gf else 0)
    y = (h - block) / 2
    for line in lines:
        d.text((x, y), line, font=tf, fill=t["title"], anchor="la")
        y += tf.size + 4
    if gf:
        y += 2
        for line in sub_lines:
            d.text((x, y), line, font=gf, fill=t["sub"], anchor="la")
            y += gf.size + 3
    return img


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for w, h in SIZES:
        for name in THEMES:
            path = OUT / f"banner-{w}x{h}-{name}.png"
            banner(w, h, name).save(path, optimize=True)
            print(path.name, path.stat().st_size)


if __name__ == "__main__":
    main()
