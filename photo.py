# A picture with much detail, so that it needs more than 30,000 bytes: photo.py <file>
import random, struct, sys, zlib
w, h, r = 1600, 1200, random.Random(7)
g = [[r.randrange(256) for _ in range(w // 64 + 2)] for _ in range(h // 64 + 2)]
raw = b''.join(b'\0' + bytes(v for x in range(w) for v in (g[y // 64][x // 64], g[y // 64 + 1][x // 64], (x + y) * 255 // (w + h))) for y in range(h))
c = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
open(sys.argv[1], 'wb').write(b'\x89PNG\r\n\x1a\n' + c(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + c(b'IDAT', zlib.compress(raw)) + c(b'IEND', b''))
