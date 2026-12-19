#!/usr/bin/env python3
"""Generuje bannery pro partnery do public/banners/ (svetla + tmava varianta).

Pouziti: python3 scripts/generate-partner-banners.py
Vystup: PNG v presnych rozmerech, logo z public/images/logo.webp.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "banners"
LOGO = ROOT / "public" / "images" / "logo.webp"

SIZES = [(728, 90), (468, 60), (970, 250), (320, 100),
         (300, 250), (336, 280), (160, 600), (300, 600)]

TITLE = "TÁTA MÁ PRÁVO"
TAGLINE = "Pro nejlepší zájem dítěte"
CTA = "tatovacesta.cz"

THEMES = {
    "svetly": {"bg": (255, 255, 255), "title": (15, 23, 42), "tag": (71, 85, 105),
               "cta_bg": (29, 78, 216), "cta": (255, 255, 255), "border": (203, 213, 225)},
    "tmavy": {"bg": (15, 23, 42), "title": (255, 255, 255), "tag": (203, 213, 225),
              "cta_bg": (37, 99, 235), "cta": (255, 255, 255), "border": (51, 65, 85)},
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


def fit_font(draw, text, max_w, start, bold=True):
    size = start
    while size > 8:
        f = font(size, bold)
        if draw.textlength(text, font=f) <= max_w:
            return f
        size -= 1
    return font(8, bold)


def rounded_logo(size):
    logo = Image.open(LOGO).convert("RGB").resize((size, size), Image.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=max(4, size // 6), fill=255)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(logo, (0, 0), mask)
    return out


def banner(w, h, theme):
    t = THEMES[theme]
    img = Image.new("RGB", (w, h), t["bg"])
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, w - 1, h - 1], outline=t["border"], width=1)
    vertical = h >= w * 0.8  # skyscraper i ctverec: logo nahore, text pod nim
    pad = max(8, min(w, h) // 12)

    if vertical:
        logo_size = min(w - 2 * pad, 140, max(48, h - 160))
        img.paste(rounded_logo(logo_size), ((w - logo_size) // 2, pad), rounded_logo(logo_size))
        y = pad + logo_size + pad
        tf = fit_font(d, TITLE, w - 2 * pad, 30)
        d.text((w / 2, y), TITLE, font=tf, fill=t["title"], anchor="ma")
        y += tf.size + 8
        gf = fit_font(d, TAGLINE, w - 2 * pad, 16, bold=False)
        # zalomit tagline na dva radky u uzkeho banneru
        words, lines, cur = TAGLINE.split(), [], ""
        for word in words:
            if d.textlength((cur + " " + word).strip(), font=gf) > w - 2 * pad and cur:
                lines.append(cur); cur = word
            else:
                cur = (cur + " " + word).strip()
        lines.append(cur)
        for line in lines:
            d.text((w / 2, y), line, font=gf, fill=t["tag"], anchor="ma")
            y += gf.size + 4
        cta_h = 36
        d.rounded_rectangle([pad, h - pad - cta_h, w - pad, h - pad], radius=10, fill=t["cta_bg"])
        cf = fit_font(d, CTA, w - 2 * pad - 12, 17)
        d.text((w / 2, h - pad - cta_h / 2), CTA, font=cf, fill=t["cta"], anchor="mm")
        return img

    logo_size = h - 2 * pad
    img.paste(rounded_logo(logo_size), (pad, pad), rounded_logo(logo_size))
    x = pad + logo_size + pad
    # CTA vpravo, pokud je dost siroky banner; jinak pod textem
    cta_w = 0
    if w >= 400:
        cf = font(max(13, min(18, h // 5)))
        cta_w = int(d.textlength(CTA, font=cf)) + 28
        cta_h = min(40, h - 2 * pad)
        cx1 = w - pad - cta_w
        d.rounded_rectangle([cx1, (h - cta_h) // 2, w - pad, (h + cta_h) // 2], radius=10, fill=t["cta_bg"])
        d.text((cx1 + cta_w / 2, h / 2), CTA, font=cf, fill=t["cta"], anchor="mm")
    text_w = w - x - pad - (cta_w + pad if cta_w else 0)
    tf = fit_font(d, TITLE, text_w, max(16, min(44, h // 3)))
    show_tag = h >= 80
    gf = fit_font(d, TAGLINE, text_w, max(11, min(20, h // 5)), bold=False) if show_tag else None
    block = tf.size + (gf.size + 6 if gf else 0)
    y = (h - block) / 2
    d.text((x, y), TITLE, font=tf, fill=t["title"], anchor="la")
    if gf:
        d.text((x, y + tf.size + 6), TAGLINE, font=gf, fill=t["tag"], anchor="la")
    return img


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for w, h in SIZES:
        for theme in THEMES:
            path = OUT / f"banner-{w}x{h}-{theme}.png"
            banner(w, h, theme).save(path, optimize=True)
            print(path.name, path.stat().st_size)


if __name__ == "__main__":
    main()
