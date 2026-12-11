import struct
import sys
from PIL import Image

SIZES = (16, 24, 32, 48, 64, 128, 256)


def dib(im, s):
    im = im.resize((s, s), Image.LANCZOS).convert('RGBA')
    px = im.load()
    xor = bytearray()
    row_and = ((s + 31) // 32) * 4
    andm = bytearray()
    y = s - 1
    while y >= 0:
        bits = bytearray(row_and)
        x = 0
        while x < s:
            r, g, b, a = px[x, y]
            xor += bytes((b, g, r, a))
            if a < 128:
                bits[x // 8] |= 0x80 >> (x % 8)
            x += 1
        andm += bits
        y -= 1
    head = struct.pack('<IiiHHIIiiII', 40, s, s * 2, 1, 32, 0, 0, 0, 0, 0, 0)
    return head + bytes(xor) + bytes(andm)


def ico(src, dst):
    im = Image.open(src).convert('RGBA')
    datas = [dib(im, s) for s in SIZES]
    out = bytearray(struct.pack('<HHH', 0, 1, len(SIZES)))
    off = 6 + 16 * len(SIZES)
    for s, d in zip(SIZES, datas):
        out += struct.pack('<BBBBHHII', s % 256, s % 256, 0, 0, 1, 32, len(d), off)
        off += len(d)
    for d in datas:
        out += d
    open(dst, 'wb').write(out)


if __name__ == '__main__':
    ico(sys.argv[1], sys.argv[2])
