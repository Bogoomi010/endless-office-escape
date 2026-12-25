# 인수인계서의 커피 얼룩. python tools/stain.py (numpy, pillow 필요) → src/memo/coffee.webp
import numpy as np
from PIL import Image, ImageFilter
N = 720; rng = np.random.default_rng(11); Y, X = np.mgrid[0:N, 0:N].astype(float)
def noise(cell, octaves=4):
    out = np.zeros((N, N))
    for o in range(octaves):
        n = max(2, int(N / cell * 2 ** o)) + 1
        out += np.asarray(Image.fromarray(rng.random((n, n)).astype('f')).resize((N, N), Image.BICUBIC)) / 2 ** o
    return (out - out.mean()) / out.std()
wx, wy = X + noise(210) * 17 + noise(40) * 2.6, Y + noise(210) * 17 + noise(40) * 2.6
def pool(cx, cy, rx, ry, turn=0):   # 젖은 자리까지의 거리(px). 안쪽이 음수
    c, s = np.cos(turn), np.sin(turn); a, b = wx - cx, wy - cy
    return (np.hypot((a * c + b * s) / rx, (b * c - a * s) / ry) - 1) * min(rx, ry)
def merge(a, b, k=26):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def dried(d, body, rim, width):     # 마르면서 색소가 가장자리로 몰린다
    inside = 1 / (1 + np.exp(np.clip(d / 1.1, -40, 40)))
    return inside * (body * (1 + .28 * grain) + rim * np.exp(-np.maximum(-d, 0) / width) * (1 + .35 * patch))
grain, patch = noise(26), noise(120, 3)
# 쏟은 자리와 왼쪽 아래로 흐른 줄기
spill = merge(merge(pool(470, 235, 150, 118, .3), pool(330, 330, 84, 56, -.7)), pool(262, 420, 26, 74, .45), 34)
a = dried(spill, .17, .42, 4.5) + dried(spill + 26 + 9 * patch, .07, .13, 9)   # 두 번에 걸쳐 마른 자국
# 컵 바닥 자국: 눌린 쪽만 진하고 군데군데 끊긴다
ring = np.hypot(X - 415 + noise(170) * 3, Y - 262 + noise(170) * 3) - 158; q = np.arctan2(Y - 262, X - 415)
a += np.exp(-(ring / (3.2 + 1.5 * patch.clip(-1, 1))) ** 2) * np.clip(.34 + .34 * np.cos(q - 2.3) + .2 * patch, 0, .75)
# 튄 방울: 쏟은 곳에서 멀수록 작다
for _ in range(46):
    t, r = rng.normal(2.45, .75), 190 + rng.exponential(85); x, y = 440 + np.cos(t) * r, 260 + np.sin(t) * r; s = rng.uniform(1.6, 9) * np.exp(-(r - 190) / 260)
    a += dried((np.hypot(((X - x) * np.cos(t) + (Y - y) * np.sin(t)) / 1.35, (Y - y) * np.cos(t) - (X - x) * np.sin(t)) - s), .2, .34, 2)
a = np.clip(a, 0, .86); fade = np.clip(np.minimum.reduce([X, Y, N - 1 - X, N - 1 - Y]) / 6, 0, 1)
k = np.clip(a / .7, 0, 1)[..., None]; rgb = np.array([176, 104, 30]) * (1 - k) + np.array([82, 38, 8]) * k
im = Image.fromarray(np.dstack([rgb, a * fade * 255]).astype('uint8'), 'RGBA').filter(ImageFilter.GaussianBlur(.5))
im.resize((520, 520), Image.LANCZOS).save('src/memo/coffee.webp', quality=78, method=6)
