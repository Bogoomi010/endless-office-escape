"""야근령 조형: 거리장(SDF)을 메시로 바꿔 npz로 저장한다. y 위, -z 정면, 단위 m.
uv run --no-project --with scikit-image --with numpy python tools/ghost_mesh.py out.npz"""
import sys
import numpy as np
from skimage.measure import marching_cubes

def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def cone(p, a, b, ra, rb):
    a, b = np.array(a, 'f4'), np.array(b, 'f4'); d = b - a
    t = np.clip(((p - a) @ d) / (d @ d), 0, 1)
    return np.linalg.norm(p - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)
def ell(p, c, r): r = np.array(r, 'f4'); return (np.linalg.norm((p - np.array(c, 'f4')) / r, axis=-1) - 1) * r.min()
def folds(p, f, s=0):   # 천 주름
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    w = np.sin(x * f * .7 + s) + np.sin(z * f * .9 + y * f * .3)
    return (np.sin(y * f + w * 1.7 + x * f * .5) + .5 * np.sin(y * f * 2.1 - x * f * 1.6 + w * 2 + s)) / 1.5
def mesh(lo, hi, h, f):
    ax = [np.arange(a, b, h, 'f4') for a, b in zip(lo, hi)]
    v, t, _, _ = marching_cubes(f(np.stack(np.meshgrid(*ax, indexing='ij'), -1)), 0, spacing=(h,) * 3)
    return v + np.array(lo, 'f4'), t[:, ::-1]
def mirror(m): return m[0] * [-1, 1, 1], m[1][:, ::-1]
def join(*ms):
    n, V, T = 0, [], []
    for v, t in ms: V.append(v); T.append(t + n); n += len(v)
    return np.concatenate(V), np.concatenate(T)

MOUTH = np.array((0, 2.36, -.17), 'f4'); MR = np.array((.046, .092, .11), 'f4')      # 빠질 듯 벌어진 입
def head(p):
    x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; q = np.stack([x, y, z], -1)
    d = smin(ell(p, (0, 2.615, -.015), (.112, .15, .145)), ell(p, (0, 2.51, -.085), (.076, .12, .085)), .05)
    d = smin(d, ell(p, (0, 2.355, -.08), (.062, .145, .088)), .045)                      # 늘어진 아래턱
    d = smin(d, cone(q, (.078, 2.47, -.02), (.04, 2.25, -.12), .016, .014), .02)         # 턱뼈
    d = smin(d, cone(q, (.045, 2.478, -.155), (.092, 2.505, -.06), .010, .012), .016)    # 광대뼈
    d = smin(d, cone(q, (.008, 2.578, -.158), (.085, 2.604, -.115), .012, .012), .02)    # 눈썹뼈
    d = smax(d, -ell(q, (.074, 2.425, -.10), (.022, .05, .04)), .025)                    # 파인 볼
    d = smax(d, -ell(q, (.092, 2.60, -.055), (.02, .045, .05)), .03)                     # 파인 관자놀이
    d = smax(d, -ell(q, (.042, 2.54, -.165), (.031, .034, .075)), .010)                  # 텅 빈 눈구멍
    d = smax(d, -ell(q, (.009, 2.478, -.175), (.006, .017, .03)), .005)                  # 코가 떨어져 나간 자리
    neck = cone(p, (0, 2.04, .05), (0, 2.42, .015), .042, .036)
    neck = smin(neck, cone(q, (.05, 2.07, -.02), (.055, 2.40, .0), .010, .011), .012); neck = smin(neck, cone(q, (.012, 2.06, -.03), (.03, 2.32, -.045), .008, .008), .01)
    for k in range(6): neck = smin(neck, ell(p, (0, 2.08 + k * .055, .088 - k * .006), (.012, .016, .018)), .014)   # 튀어나온 목뼈
    d = smin(d, neck, .025)
    m = ell(p, MOUTH, MR); a = np.arctan2(p[..., 1] - MOUTH[1], p[..., 0] - MOUTH[0]); near = np.exp(-(np.maximum(m, 0) / .03) ** 2)
    d = smax(d, -m, .007) - .0030 * near * np.sin(a * 19 + np.sin(a * 5) * 3)            # 입가로 당겨진 주름
    e = np.sqrt((x - .042) ** 2 + (y - 2.54) ** 2); b = np.arctan2(y - 2.54, x - .042); d -= .0022 * np.exp(-((e - .045) / .016) ** 2) * np.sin(b * 13) * (z < -.05)
    for sx, z0 in ((-.040, -.135), (.034, -.142), (.043, -.125), (-.026, -.158)): d = np.minimum(d, cone(p, (sx, 2.43, z0), (sx * .9, 2.29, z0 + .012), .0032, .0032))   # 찢어진 살점
    return d - .0016 * folds(p, 80) - .0008 * folds(p, 190, 3)
def teeth():
    r = np.random.default_rng(5); out = []
    for up in (1, -1):
        for i in range(17 if up > 0 else 14):
            x = np.interp(i, [0, 16 if up > 0 else 13], [-.039, .039]) + r.normal() * .0012; k = np.sqrt(max(0, 1 - (x / MR[0]) ** 2))
            c = np.array([x, MOUTH[1] + up * MR[1] * k * .97, -.150 + 14 * x * x + r.normal() * .003]); L = r.uniform(.016, .05) * (.55 + .45 * k)
            t = c + [r.normal() * .005, -up * L, r.normal() * .006 - .003]; lo, hi = np.minimum(c, t) - .009, np.maximum(c, t) + .009
            out.append(mesh(lo, hi, .0018, lambda p: cone(p, c, t, .0042, .0006)))
    return join(*out)
def hair():   # 젖어 들러붙은 머리카락 다발
    r = np.random.default_rng(11); V, T = [], []
    for i in range(190):
        a = r.uniform(-np.pi, np.pi); front = abs(a) < .75                               # a=0이 얼굴 쪽
        if front and r.random() < .45: continue
        phi = r.uniform(.45, 1.35); L = r.uniform(.12, .5) * (.75 if front else 1); n = 11; P = []; wob = r.uniform(0, 6)
        for k in range(n):
            t = k / (n - 1); s = phi - t * (phi + L * 4); out = np.cos(max(s, 0)); y = 2.615 + .158 * np.sin(max(s, 0)) + min(s, 0) * .16
            rad = 1.05 - (.10 if s < 0 else 0) * min(1, -s); P.append([np.sin(a) * .114 * out * rad + .006 * np.sin(wob + t * 7), y, -.015 - np.cos(a) * .148 * out * rad + .005 * np.cos(wob + t * 6)])
        P = np.array(P); w = r.uniform(.003, .007)
        for k in range(n):
            for j in range(3): b = a + j * 2.094; V.append(P[k] + w * (1 - .85 * k / (n - 1)) * np.array([np.cos(b) * 1.5, .0, np.sin(b)]))
        o = len(V) - 3 * n
        for k in range(n - 1):
            for j in range(3): A, B = o + k * 3 + j, o + k * 3 + (j + 1) % 3; T += [[A, B, A + 3], [B, B + 3, A + 3]]
    return np.array(V), np.array(T)
def arm(p):   # 무릎 아래까지 내려오는 팔
    d = smin(cone(p, (.20, 2.09, .045), (.36, 1.38, .06), .040, .026), ell(p, (.235, 2.075, .045), (.046, .052, .046)), .03)
    d = smin(d, ell(p, (.29, 1.78, .045), (.036, .15, .038)), .03); d = smin(d, cone(p, (.36, 1.38, .06), (.43, .72, -.03), .026, .018), .02)
    d = smin(d, ell(p, (.365, 1.385, .085), (.022, .035, .03)), .015); d = smin(d, ell(p, (.375, 1.24, .045), (.028, .12, .034)), .03)
    d = smin(d, ell(p, (.44, .645, -.04), (.016, .08, .045)), .025)
    for i in range(4):
        z = -.04 + (i - 1.5) * .025; L = [.9, 1.05, 1, .85][i]; j = [(.442, .60, z), (.462, .60 - .15 * L, z * 1.3), (.45, .60 - .27 * L, z * 1.5), (.415, .60 - .385 * L, z * 1.5)]
        for k in range(3): d = smin(d, cone(p, j[k], j[k + 1], [.0098, .0082, .0068][k], [.0082, .0068, .0012][k]), .006)
        for k in (0, 1, 2): d = smin(d, ell(p, j[k], (.0125, .0125, .0125)), .005)
        d = smin(d, cone(p, (.432, .70, -.035), j[0], .006, .007), .008)
    for a, b, r, s in [((.43, .68, -.07), (.425, .58, -.125), .011, .009), ((.425, .58, -.125), (.395, .46, -.145), .009, .0012)]: d = smin(d, cone(p, a, b, r, s), .01)
    return d - .0016 * folds(p, 60) - .0008 * folds(p, 170, 2)
RX = ([1.18, 1.32, 1.52, 1.75, 1.95, 2.08, 2.16], [.150, .150, .112, .155, .180, .14, .07])
RZ = ([1.18, 1.32, 1.52, 1.75, 1.95, 2.08, 2.16], [.105, .105, .078, .118, .122, .09, .06])
def back(y): return .035 + .035 * np.sin((y - 1.3) * 3)
def trunk(p, grow=0.):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; rx, rz = np.interp(y, *RX).astype('f4') + grow, np.interp(y, *RZ).astype('f4') + grow
    return smax((np.sqrt((x / rx) ** 2 + ((z - back(y)) / rz) ** 2) - 1) * np.minimum(rx, rz), y - 2.13 - grow, .03)
def torso(p):   # 갈비뼈가 드러난 몸통
    x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; q = np.stack([x, y, z], -1); d = trunk(p, -.012)
    zone = np.clip((y - 1.58) * 12, 0, 1) * np.clip((2.04 - y) * 14, 0, 1); rib = np.sin((y + .55 * x - .25 * (z - .04) * np.sign(.04 - z)) * 128)
    d -= zone * .0085 * np.clip(rib, -.6, 1) * np.clip(x / .02, .25, 1)
    d = smax(d, -ell(p, (0, 1.52, -.10), (.10, .13, .055)), .03)                         # 꺼진 배
    d = smin(d, cone(q, (.015, 2.075, -.045), (.20, 2.115, .02), .011, .012), .012)      # 쇄골
    d = smin(d, cone(q, (.06, 1.36, -.045), (.13, 1.42, .0), .014, .016), .02)           # 골반뼈
    for k in range(14): yy = 1.36 + k * .054; d = smin(d, ell(p, (0, yy, back(yy) + np.interp(yy, *RZ) - .004), (.013, .017, .02)), .014)
    return d - .0014 * folds(p, 70)
def rag(p, s): return folds(p, 38, s) * .5 + folds(p, 90, s + 1) * .3
def shirt(p):   # 찢어져 걸쳐진 셔츠
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; q = np.stack([np.abs(x), y, z], -1); d = trunk(p, .014)
    d = smin(d, smin(cone(q, (.05, 2.08, .045), (.235, 2.1, .045), .062, .06), cone(q, (.235, 2.1, .045), (.36, 1.38, .06), .062, .058), .05), .025)
    k = .4 + .9 * np.exp(-((y - 1.45) / .2) ** 2) + .8 * (np.abs(x) > .24); d = d - .009 * k * folds(p, 26) - .002 * folds(p, 62, 2)
    d = np.maximum(d, -(d + .011)); n = rag(p, 1)
    cut = np.minimum(.03 + .10 * np.clip((1.95 - y) * 1.6, 0, 1) + .03 * n - np.abs(x + .015), .045 - z)           # 앞섶이 벌어졌다
    cut = np.minimum(cut, 2.10 + .02 * n - y)
    hem = 1.24 + .07 * n + .05 * np.sin(x * 30) - y; sleeve = np.where(np.abs(x) > .25, np.where(x > 0, 1.72, 1.42) + .06 * n - y, -9)
    hole = .05 - np.sqrt((np.abs(x + .1) - .02) ** 2 + (y - 1.72) ** 2 * .3 + (np.maximum(.06 - z, 0)) ** 2) + .02 * n
    neckhole = np.minimum(.085 - np.sqrt(x ** 2 + (z - .025) ** 2), y - 2.05)
    return np.maximum.reduce([d, cut * .7, hem * .7, sleeve * .7, hole * .7, neckhole])
def tie(p):   # 올가미처럼 조인 넥타이
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    zf = back(y) - np.interp(y, *RZ) - .012 - .02 * np.clip((1.75 - y) * 4, 0, 1); c = .035 * np.sin((2.1 - y) * 5) + .01
    w = np.interp(y, [1.42, 1.5, 2.0, 2.06, 2.09, 2.12], [.022, .036, .02, .012, .022, .018]) + .004 * np.sin(y * 170)
    d = np.maximum(np.abs(x - c) - w, np.abs(z - zf - .006 * np.sin(y * 26)) - .0055 - .012 * np.exp(-((y - 2.09) / .025) ** 2)); d = np.maximum(d * .8, np.maximum(y - 2.12, 1.42 + .02 * np.sin(x * 260) - y))
    return np.minimum(d, np.sqrt((np.sqrt((x / 1.0) ** 2 + (z - .035) ** 2) - .064) ** 2 + (y - 2.105 + .25 * (z - .035)) ** 2 * .5) - .008)
def pants(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; q = np.stack([np.abs(x), y, z], -1)
    d = smin(ell(p, (0, 1.29, .035), (.14, .13, .1)), smin(cone(q, (.088, 1.24, .035), (.115, .7, .0), .078, .052), cone(q, (.115, .7, .0), (.13, .09, .03), .052, .056), .03), .04)
    k = .5 + np.exp(-((y - .7) / .12) ** 2) + np.exp(-((y - .3) / .15) ** 2); d = d - .008 * k * folds(p, 24, 1) - .002 * folds(p, 60); d = np.maximum(d, -(d + .011))
    n = rag(p, 4); return np.maximum.reduce([d, (np.where(x > 0, .42, .24) + .09 * n - y) * .7, (.05 + .02 * n - np.sqrt((x - .115) ** 2 + (y - .72) ** 2 + np.maximum(z + .02, 0) ** 2)) * .7, y - 1.36])
def leg(p):
    d = smin(cone(p, (.088, 1.24, .035), (.115, .72, .0), .055, .034), ell(p, (.115, .70, -.012), (.036, .045, .04)), .02)
    d = smin(d, cone(p, (.115, .70, .0), (.13, .10, .03), .032, .021), .02); d = smin(d, ell(p, (.123, .5, .03), (.03, .13, .036)), .03)
    d = smin(d, smin(ell(p, (.13, .07, .05), (.028, .05, .035)), ell(p, (.133, .05, -.04), (.036, .03, .095)), .03), .02)
    for i in range(5): t = (i - 2) * .0155; d = smin(d, cone(p, (.133 + t, .032, -.10), (.133 + t * 1.5, .012, -.185 + abs(i - 1) * .011), .0105, .004), .008)
    return np.maximum(d, .002 - p[..., 1]) - .0014 * folds(p, 65)

if __name__ == '__main__':
    a = mesh((.14, .16, -.2), (.51, 2.16, .15), .0048, arm); l = mesh((.02, -.01, -.23), (.2, 1.3, .12), .005, leg)
    parts = dict(head=mesh((-.14, 2.02, -.23), (.14, 2.79, .16), .0034, head), teeth=teeth(), hair=hair(), arms=join(a, mirror(a)), torso=mesh((-.22, 1.31, -.14), (.22, 2.16, .24), .005, torso),
        shirt=mesh((-.46, 1.1, -.16), (.46, 2.24, .26), .0055, shirt), tie=mesh((-.1, 1.38, -.2), (.1, 2.17, .13), .004, tie),
        pants=mesh((-.24, .1, -.13), (.24, 1.45, .18), .0055, pants), legs=join(l, mirror(l)))
    np.savez_compressed(sys.argv[1], **{f'{k}_{n}': v for k, m in parts.items() for n, v in zip('vt', m)})
    print({k: len(m[1]) for k, m in parts.items()})
