import os
import sys
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ico import dib

AQUI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOGO = Image.open(os.path.join(AQUI, 'art', 'logo-1024.png')).convert('RGBA')
SIZES = (16, 24, 32, 48, 64, 128, 256)


def pagina(s, big):
    k = 4
    S = s * k
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if big:
        x0, y0, x1, y1, f = 0.17, 0.04, 0.85, 0.96, 0.17
    else:
        x0, y0, x1, y1, f = 0.10, 0.02, 0.90, 0.98, 0.24
    X0, Y0, X1, Y1, F = x0 * S, y0 * S, x1 * S, y1 * S, f * S
    lw = max(k, int(S * 0.016))
    pts = [(X0, Y0), (X1 - F, Y0), (X1, Y0 + F), (X1, Y1), (X0, Y1)]
    d.polygon(pts, fill=(246, 244, 252, 255))
    d.line(pts + [pts[0]], fill=(120, 106, 160, 255), width=lw, joint='curve')
    d.polygon([(X1 - F, Y0), (X1 - F, Y0 + F), (X1, Y0 + F)], fill=(214, 206, 236, 255))
    d.line([(X1 - F, Y0), (X1 - F, Y0 + F), (X1, Y0 + F)], fill=(120, 106, 160, 255), width=lw, joint='curve')
    lg = (x1 - x0) * (0.86 if big else 0.98) * S
    logo = LOGO.resize((int(lg), int(lg)), Image.LANCZOS)
    cx = (X0 + X1) / 2
    cy = Y0 + (Y1 - Y0) * (0.6 if big else 0.6)
    im.alpha_composite(logo, (int(cx - lg / 2), int(cy - lg / 2)))
    return im.resize((s, s), Image.LANCZOS)


def main(dst, png):
    imgs = [pagina(s, s >= 48) for s in SIZES]
    datas = []
    for s, im in zip(SIZES, imgs):
        datas.append(dib(im, s))
    import struct
    out = bytearray(struct.pack('<HHH', 0, 1, len(SIZES)))
    off = 6 + 16 * len(SIZES)
    for s, dd in zip(SIZES, datas):
        out += struct.pack('<BBBBHHII', s % 256, s % 256, 0, 0, 1, 32, len(dd), off)
        off += len(dd)
    for dd in datas:
        out += dd
    open(dst, 'wb').write(out)
    imgs[-1].save(png)
    prev = Image.new('RGBA', (sum(SIZES) + 10 * len(SIZES), 256), (40, 36, 52, 255))
    x = 0
    for s, im in zip(SIZES, imgs):
        prev.alpha_composite(im, (x, 256 - s))
        x += s + 10
    prev.save(png.replace('.png', '-tamanhos.png'))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
