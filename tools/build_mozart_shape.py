"""Build assets/js/shape-mozart.js (the Hidden shape "Mozart") from a public-domain portrait.

Source: Leonhard Posch, Wolfgang Amadeus Mozart, wood-carved relief medallion, 1789 (Posch died 1831; public domain).
  https://commons.wikimedia.org/wiki/File:Mozart_Poch.png  (PD-Art | PD-old-auto-expired)
  Download the original (1650 x 1906 px) and run, with Pillow and numpy:
    python3 -I build_mozart_shape.py Mozart_Poch.png assets/js/shape-mozart.js [preview.png]

What it does: the carved figure (orange wood) is cut from the dark cloth behind it by colour; the bust is cut
straight at the bottom. From that silhouette: its outline (traced, smoothed, resampled every 3 px and split into the
face's profile, the rest of the head, the queue's bow and the body), the carving's own lines inside it (the wig's
curls, the eye, collar and buttons: the strongest light-to-shade edges of the photo) and an even fill. Each is kept as
points on a 4096 grid, written as base-64 characters; shape-mozart.js picks from them at random.
"""
import sys
from collections import deque

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC, OUT = sys.argv[1], sys.argv[2]
PREVIEW = sys.argv[3] if len(sys.argv) > 3 else None
CUT = 1380                      # the bust cut straight here (px), above the carving's shaded base
STEP = 3.0                      # outline points every STEP px
rng = np.random.default_rng(1789)

img = Image.open(SRC).convert('RGB')
W, H = img.size
assert (W, H) == (1650, 1906), 'expected the 1650 x 1906 original'
a = np.asarray(img.filter(ImageFilter.GaussianBlur(2))).astype(int)
R, G, B = a[..., 0], a[..., 1], a[..., 2]
wood = ((R - G) > 18) & (R > 45) & ((R - B) > 33)    # the wood is orange; the cloth grey-green, the frame's edge black


def flood(ok, seeds):
    seen = np.zeros_like(ok)
    q = deque()
    for y, x in seeds:
        if ok[y, x] and not seen[y, x]:
            seen[y, x] = True
            q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            u, v = y + dy, x + dx
            if 0 <= u < H and 0 <= v < W and ok[u, v] and not seen[u, v]:
                seen[u, v] = True
                q.append((u, v))
    return seen


fig = flood(wood, [(int(0.35 * H), int(0.58 * W))])          # the figure: what joins the cheek
border = [(0, x) for x in range(W)] + [(H - 1, x) for x in range(W)] + [(y, 0) for y in range(H)] + [(y, W - 1) for y in range(H)]
fig = ~flood(~fig, border)                                       # its holes filled
fig[CUT:, :] = False
# smoothed a little (no pixel stairs), then the largest piece kept
m = Image.fromarray((fig * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.5))
fig = np.asarray(m) > 128
ys, xs = np.nonzero(fig)
fig = flood(fig, [(ys[len(ys) // 2], xs[len(xs) // 2])])
ys, xs = np.nonzero(fig)
x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
CX, CY, S = (x0 + x1) / 2, (y0 + y1) / 2, 2.0 / (y1 - y0)       # its height 2 units, middle at 0


def unit(px, py):
    return (px - CX) * S, -(py - CY) * S


# ---- the outline: Moore-neighbour tracing, clockwise from the topmost pixel
def trace(mk):
    yy, xx = np.nonzero(mk)
    i = np.lexsort((xx, yy))[0]
    start = (yy[i], xx[i])
    nb = [(-1, 0), (-1, 1), (0, 1), (1, 1), (1, 0), (1, -1), (0, -1), (-1, -1)]
    path, cur, d = [start], start, 6        # (came from the west)
    for _ in range(200000):
        for k in range(8):
            j = (d + 1 + k) % 8
            u, v = cur[0] + nb[j][0], cur[1] + nb[j][1]
            if 0 <= u < H and 0 <= v < W and mk[u, v]:
                d = (j + 4) % 8
                cur = (u, v)
                break
        if cur == start:
            break
        path.append(cur)
    return np.array([(p[1], p[0]) for p in path], float)


P = trace(fig)
k = 5                                                           # smoothed along the outline
P = np.array([P[np.arange(i - k, i + k + 1) % len(P)].mean(0) for i in range(len(P))])
seg = np.hypot(*(np.roll(P, -1, 0) - P).T)
cum = np.concatenate([[0], np.cumsum(seg)])
tt = np.arange(0, cum[-1], STEP)
Pn = np.stack([np.interp(tt, cum, np.concatenate([P[:, 0], P[:1, 0]])), np.interp(tt, cum, np.concatenate([P[:, 1], P[:1, 1]]))], 1)


def region_out(x, y):
    if x < 570 and 830 < y < 1090:
        return 'bow'
    if x > 930 and 430 < y < 905:
        return 'profile'
    if y < 860:
        return 'head'
    return 'body'


lab = [region_out(x, y) for x, y in Pn]
s0 = next(i for i in range(len(lab)) if lab[i] != lab[i - 1])     # (the loop started where one part begins)
Pn, lab = np.roll(Pn, -s0, 0), lab[s0:] + lab[:s0]
runs = []                                                       # (each part's runs of the outline, in order)
for i, l in enumerate(lab):
    if i == 0 or l != lab[i - 1]:
        runs.append((l, []))
    runs[-1][1].append(Pn[i])

# ---- the carving's lines: the photo's strongest edges inside the figure (Sobel on the blurred brightness)
L = np.asarray(img.convert('L').filter(ImageFilter.GaussianBlur(2))).astype(float)
gx = np.zeros_like(L)
gy = np.zeros_like(L)
gx[1:-1, 1:-1] = (L[:-2, 2:] + 2 * L[1:-1, 2:] + L[2:, 2:]) - (L[:-2, :-2] + 2 * L[1:-1, :-2] + L[2:, :-2])
gy[1:-1, 1:-1] = (L[2:, :-2] + 2 * L[2:, 1:-1] + L[2:, 2:]) - (L[:-2, :-2] + 2 * L[:-2, 1:-1] + L[:-2, 2:])
mag = np.hypot(gx, gy)
inner = np.asarray(Image.fromarray((fig * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(17))) > 128
FACE = [(905, 445), (1010, 445), (1110, 690), (1060, 850), (960, 885), (905, 830)]


def in_poly(x, y, poly):
    c, n = False, len(poly)
    for i in range(n):
        xa, ya = poly[i]
        xb, yb = poly[(i + 1) % n]
        if (ya > y) != (yb > y) and x < xa + (y - ya) * (xb - xa) / (yb - ya):
            c = not c
    return c


def region_in(x, y):
    if in_poly(x, y, FACE):
        return 1
    if x < 570 and 830 < y < 1090:
        return 0
    if y < 870 and not (x > 860 and y > 790):
        return 0
    return 2


yy, xx = np.nonzero(fig)
reg = np.array([region_in(x, y) for x, y in zip(xx, yy)])
q99 = np.percentile(mag[inner], 99)
edges, fills = {}, {}
for part, n_e, pct, n_f in ((0, 2200, 88, 450), (1, 520, 90, 180), (2, 950, 95, 700)):
    sel = reg == part
    ex, ey = xx[sel], yy[sel]
    ok = inner[ey, ex] & (mag[ey, ex] > np.percentile(mag[ey, ex][inner[ey, ex]], pct))
    w = np.minimum(1, mag[ey, ex][ok] / q99) ** 1.5
    pick = rng.choice(ok.sum(), size=min(n_e, ok.sum()), replace=False, p=w / w.sum())
    edges[part] = [(ex[ok][i], ey[ok][i], min(1, mag[ey[ok][i], ex[ok][i]] / q99)) for i in pick]
    fi = rng.choice(sel.sum(), size=n_f, replace=False)
    fills[part] = [(ex[i], ey[i]) for i in fi]

# ---- written out
AL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
LIM = 1.05


def q12(v):
    n = int(round((v + LIM) / (2 * LIM) * 4095))
    assert 0 <= n <= 4095
    return AL[n >> 6] + AL[n & 63]


def pt(px, py):
    u, v = unit(px, py)
    return q12(u) + q12(v)


out_runs = [(l, ''.join(pt(x, y) for x, y in r)) for l, r in runs]
E = {p: ''.join(pt(x, y) + AL[min(63, int(s * 63))] for x, y, s in edges[p]) for p in edges}
F = {p: ''.join(pt(x, y) for x, y in fills[p]) for p in fills}
hw = max(abs(unit(x0, 0)[0]), abs(unit(x1, 0)[0]))
js = f"""// The Hidden shape "Mozart": Wolfgang Amadeus Mozart in profile, traced from Leonhard Posch's carved relief medallion
// of 1789 (public domain; Wikimedia Commons, File:Mozart_Poch.png; see assets/CREDITS-shapes.txt). Made by
// tools/build_mozart_shape.py: do not edit the data by hand.
// The data: points on a 4096 grid over [-{LIM}, {LIM}] units (x right, y up; the figure 2 units tall, facing right),
// two base-64 characters a coordinate. O: the outline, in runs of each part's ('bow' the queue's ribbon, 'head' the
// wig's outer edge, 'profile' forehead, nose, lips, chin and neck, 'body' the coat, the jabot and the bust's cut);
// E: the carving's own lines inside (per part: 0 the wig's curls and the bow, 1 the eye, nostril and mouth, 2 the
// collar, the coat's seams and buttons), each with its strength (one more character); F: an even fill (per part).
const AL = '{AL}';
const O = {{repr_runs}};
const E = [{{E0}}, {{E1}}, {{E2}}];
const F = [{{F0}}, {{F1}}, {{F2}}];
const c = (s, i) => (AL.indexOf(s[i]) * 64 + AL.indexOf(s[i + 1])) / 4095 * {2 * LIM} - {LIM};
const dec = (s, k) => {{ const o = []; for (let i = 0; i + k <= s.length; i += k) o.push([c(s, i), c(s, i + 2), k > 4 ? AL.indexOf(s[i + 4]) / 63 : 1]); return o; }};
let D = null;
const data = () => {{
  if (D) return D;
  const runs = {{ bow: [], head: [], profile: [], body: [] }};
  for (const [l, s] of O) {{ const p = dec(s, 4), seg = []; for (let i = 0; i + 1 < p.length; i++) seg.push([p[i], p[i + 1], Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1])]); runs[l].push(...seg); }}
  for (const l in runs) {{ const a = runs[l]; let t = 0; a.cum = a.map((g) => (t += g[2])); a.tot = t; }}
  D = {{ runs, E: E.map((s) => dec(s, 5)), F: F.map((s) => dec(s, 4)) }};
  return D;
}};
const gauss = (r) => (r() + r() + r() - 1.5) / 0.5;
// a point on one part's outline (chosen by length), spread across it by about th
function onRun(r, a, th) {{
  const k = r() * a.tot; let lo = 0, hi = a.length - 1;
  while (lo < hi) {{ const m = (lo + hi) >> 1; if (a.cum[m] < k) lo = m + 1; else hi = m; }}
  const [p, q, len] = a[lo], s = r(), g = gauss(r) * th, tx = (q[0] - p[0]) / (len || 1), ty = (q[1] - p[1]) / (len || 1);
  return [p[0] + (q[0] - p[0]) * s - ty * g, p[1] + (q[1] - p[1]) * s + tx * g];
}}
const pickOf = (r, list) => list[Math.floor(r() * list.length)];
// (the bust fades out toward its straight cut at the bottom)
const fade = (y) => Math.max(0.15, Math.min(1, (y - ({unit(0, CUT)[1]:.3f})) / 0.25));
// Mozart, as points: [x, y, part + brightness]. part 0: the wig's curls, the queue and its bow; 1: the face's profile
// (crisp and brightest), the head's outline and the eye; 2: the coat, collar, jabot and buttons, and the soft fill
export function mozartPoint(r, part = -1) {{
  const d = data(), sh = MOZART.share, u0 = r(), pt = part >= 0 ? part : u0 < sh[0] ? 0 : u0 < sh[0] + sh[1] ? 1 : 2, u = r();
  let x, y, br;
  if (pt === 0) {{
    if (u < 0.16) {{ [x, y] = onRun(r, d.runs.bow, 0.005); br = 0.8; }}
    else if (u < 0.86) {{ const e = pickOf(r, d.E[0]); x = e[0] + 0.003 * gauss(r); y = e[1] + 0.003 * gauss(r); br = 0.3 + 0.55 * e[2]; }}
    else {{ const f = pickOf(r, d.F[0]); x = f[0] + 0.02 * gauss(r); y = f[1] + 0.02 * gauss(r); br = 0.08 + 0.1 * r(); }}
  }} else if (pt === 1) {{
    if (u < 0.36) {{ [x, y] = onRun(r, d.runs.profile, 0.0035); br = 0.7; }}
    else if (u < 0.58) {{ [x, y] = onRun(r, d.runs.head, 0.005); br = 0.45; }}
    else if (u < 0.76) {{ const e = pickOf(r, d.E[1]); x = e[0] + 0.003 * gauss(r); y = e[1] + 0.003 * gauss(r); br = 0.25 + 0.4 * e[2]; }}
    else {{ const f = pickOf(r, d.F[1]); x = f[0] + 0.02 * gauss(r); y = f[1] + 0.02 * gauss(r); br = 0.08 + 0.08 * r(); }}
  }} else {{
    if (u < 0.3) {{ [x, y] = onRun(r, d.runs.body, 0.005); br = 0.75; }}
    else if (u < 0.62) {{ const e = pickOf(r, d.E[2]); x = e[0] + 0.003 * gauss(r); y = e[1] + 0.003 * gauss(r); br = 0.3 + 0.5 * e[2]; }}
    else {{ const f = pickOf(r, d.F[2]); x = f[0] + 0.025 * gauss(r); y = f[1] + 0.025 * gauss(r); br = 0.06 + 0.12 * r(); }}
    br *= fade(y);
  }}
  return [x, y, pt + Math.min(0.99, br)];
}}
// order: the wig's curls and bow first (a swirl, nothing to name), then the coat, the face last; share: each part's
// share of the light; white: how far each part's dust turns warm white; boost: each part's light; ext: half width and
// half height (units)
export const MOZART = {{ order: [0, 2, 1], share: [0.34, 0.3, 0.36], white: [0.15, 0.35, 0.1], boost: [0.95, 0.62, 0.85], ext: [{hw + 0.03:.2f}, 1.03], size: 1.1 }};
"""
repr_runs = '[\n' + ''.join(f"  ['{l}', '{s}'],\n" for l, s in out_runs) + ']'
js = js.replace('{repr_runs}', repr_runs)
for p in range(3):
    js = js.replace('{E%d}' % p, "'" + E[p] + "'").replace('{F%d}' % p, "'" + F[p] + "'")
open(OUT, 'w').write(js)
print('px', x0, x1, y0, y1, 'half width', round(hw, 3), 'outline pts', len(Pn), 'runs', [(l, len(r)) for l, r in runs],
      'edges', {p: len(edges[p]) for p in edges}, 'bytes', len(js))

if PREVIEW:   # the points as they are stored: outline white, profile red, edges by strength, fill dim
    im = Image.new('RGB', (W, H))
    dr = ImageDraw.Draw(im)
    for p in range(3):
        for x, y in fills[p]:
            dr.point((x, y), fill=(60, 60, 60))
        for x, y, s in edges[p]:
            dr.point((x, y), fill=(0, int(80 + 175 * s), int(80 + 175 * s)) if p == 0 else (int(80 + 175 * s), int(80 + 175 * s), 0) if p == 1 else (int(80 + 175 * s), 0, int(80 + 175 * s)))
    col = {'bow': (0, 255, 0), 'head': (255, 255, 255), 'profile': (255, 60, 60), 'body': (120, 120, 255)}
    for l, r in runs:
        for x, y in r:
            dr.point((x, y), fill=col[l])
    im.crop((x0 - 20, y0 - 20, x1 + 20, y1 + 20)).save(PREVIEW)
