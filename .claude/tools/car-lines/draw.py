# Clean line drawing of the SA-X for the car reveal, cut into parts (exploded view). Needs opencv-python-headless, scipy, shapely, svgpathtools.
# Outline: the render's alpha edge, smoothed. Inside: main and detail lines read off
# an edge map of the render (wheels, sidepod box, wings, halo, bodywork), two weights.
# Run from the repo root: python3 .claude/tools/car-lines/draw.py [preview.png]
import sys, math
import numpy as np, cv2
from scipy.ndimage import gaussian_filter1d

SRC = 'images/sa-x-side.png'
W, H = 739, 274

def f(v):
    s = '%.1f' % v
    s = s[:-2] if s.endswith('.0') else s
    return '0' if s == '-0' else s

def cr(P, close=False):
    """Catmull-Rom through points, as cubic Beziers."""
    P = [tuple(p) for p in P]
    if close: P = P + P[:3]
    s = 'M%s %s' % (f(P[0][0]), f(P[0][1]))
    if len(P) == 2: return s + 'L%s %s' % (f(P[1][0]), f(P[1][1]))
    n = len(P)
    for i in range(n - 1):
        p0 = P[i - 1] if i > 0 else P[i]; p1 = P[i]; p2 = P[i + 1]; p3 = P[i + 2] if i + 2 < n else P[i + 1]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        s += 'C' + ' '.join(f(v) for v in (c1[0], c1[1], c2[0], c2[1], p2[0], p2[1]))
    return s

def poly(P):
    return 'M' + 'L'.join('%s %s' % (f(x), f(y)) for x, y in P)

def arc(cx, cy, rx, ry, a0, a1, rot=0):
    """Elliptical arc from angle a0 to a1 (degrees, 0 = right, 90 = down)."""
    def pt(a):
        a = math.radians(a); r = math.radians(rot)
        x, y = rx * math.cos(a), ry * math.sin(a)
        return cx + x * math.cos(r) - y * math.sin(r), cy + x * math.sin(r) + y * math.cos(r)
    x0, y0 = pt(a0); x1, y1 = pt(a1)
    if abs(a1 - a0) >= 360:
        xm, ym = pt(a0 + 180)
        return 'M%s %sA%s %s %s 0 1 %s %sA%s %s %s 0 1 %s %s' % (
            f(x0), f(y0), f(rx), f(ry), f(rot), f(xm), f(ym), f(rx), f(ry), f(rot), f(x0), f(y0))
    large = 1 if abs(a1 - a0) > 180 else 0
    sweep = 1 if a1 > a0 else 0
    return 'M%s %sA%s %s %s %d %d %s %s' % (f(x0), f(y0), f(rx), f(ry), f(rot), large, sweep, f(x1), f(y1))

# ---- outline from the alpha channel ----
im = cv2.imread(SRC, cv2.IMREAD_UNCHANGED)
S = 4
a = cv2.resize(im[:, :, 3], (W * S, H * S), interpolation=cv2.INTER_CUBIC)
_, m = cv2.threshold(a, 90, 255, cv2.THRESH_BINARY)
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
c = max(cs, key=cv2.contourArea).reshape(-1, 2).astype(float) / S
c[:, 0] = gaussian_filter1d(c[:, 0], 3, mode='wrap')
c[:, 1] = gaussian_filter1d(c[:, 1], 3, mode='wrap')
iL = int(np.argmin(c[:, 0] + 0.01 * c[:, 1])); iR = int(np.argmax(c[:, 0]))
c = np.roll(c, -iL, axis=0); iR = (iR - iL) % len(c)
A, B = c[:iR + 1], np.vstack([c[iR:], c[:1]])[::-1]
# OpenCV contours run one way round: the half with the smaller mean y is the top
up, lo = (A, B) if A[:, 1].mean() < B[:, 1].mean() else (B, A)
def simp(P, e=0.45):
    return cv2.approxPolyDP(P.astype(np.float32).reshape(-1, 1, 2), e, False).reshape(-1, 2)
up, lo = simp(up), simp(lo)
closed = simp(np.vstack([up, lo[::-1][1:-1]]), 0.6)

# ---- inside lines (image px, read off a Canny edge map of the render on a 10 px grid) ----
# Two weights, like a technical drawing: L = main parts, D = fine detail (hairline).
L, D = [], []
# front wheel, near: outer face (main); rim, tyre back edge, tread top, centre mark (detail)
L += [arc(201, 208, 48, 51, -90, 270)]
D += [arc(199, 207, 33, 34, -90, 270), arc(183, 207, 42, 50, 100, 250), poly([(165, 158), (201, 157)]),
      poly([(195, 208), (207, 208)]), poly([(201, 202), (201, 214)])]
# front wheel, far: only its top shows above the near wheel
L += [arc(150, 178, 50, 53, 196, 272)]
D += [arc(152, 182, 38, 45, 208, 322)]
# front wing: main plane edge (main), lower element (detail)
L += [cr([(46, 219), (90, 199), (150, 170)])]
D += [cr([(52, 222), (85, 232), (142, 240)])]
# halo: inner edge
D += [cr([(228, 118), (270, 121), (310, 123), (352, 125)])]
# sidepod box: front-top edge, front and rear edges, floor line (main); far top edge (detail)
L += [poly([(262, 173), (392, 162), (520, 151)]), poly([(262, 173), (262, 240)]),
      poly([(520, 151), (520, 233)]), poly([(262, 240), (392, 237), (520, 233)])]
D += [poly([(246, 150), (520, 149)])]
# rear wheel, near: outer face (main); rim, tyre back edge, centre mark (detail)
L += [arc(580, 187, 48, 50, -90, 270)]
D += [arc(582, 190, 37, 39, -90, 270), arc(560, 184, 44, 50, 205, 245),
      poly([(574, 190), (588, 190)]), poly([(581, 183), (581, 197)])]
# rear bodywork: fairing over the rear wheel, diffuser edge (main); deck under the wing (detail)
L += [cr([(523, 127), (563, 127), (613, 132), (637, 141), (640, 166)]),
      poly([(640, 166), (680, 168), (707, 183), (710, 194)])]
D += [poly([(628, 100), (689, 100)])]
# rear wing: upper plane lower edges, lower plane edges, endplate edge
L += [poly([(588, 22), (617, 33), (659, 34)]), poly([(645, 50), (667, 72), (713, 69)])]
D += [poly([(667, 72), (667, 97)])]

# mechanics (real parts only: the car runs on a CO2 cartridge, so no gearbox): wheel hubs and the front axle,
# seen through the body like an x-ray (detail weight)
D += [arc(201, 208, 7, 7, -90, 270), arc(580, 187, 7, 7, -90, 270), arc(150, 178, 6, 6, -90, 270),
      poly([(148.5, 180.6), (199.5, 210.6)]), poly([(151.5, 175.4), (202.5, 205.4)])]
# CO2 cartridge, in its own part: the end that shows at the back of the car (main), the rest inside the body (detail)
CO2 = [('m', poly([(690, 89), (724, 89)])), ('m', poly([(690, 114), (724, 114)])), ('m', arc(724, 101.5, 4, 12.5, -90, 90)),
       ('d', poly([(600, 89), (690, 89)])), ('d', poly([(600, 114), (690, 114)])), ('d', arc(600, 101.5, 10, 12.5, 90, 270)),
       ('d', arc(724, 101.5, 4, 12.5, 90, 270))]

def bx(d):
    nums = [float(v) for v in __import__('re').findall(r'-?\d+\.?\d*', d)]
    return min(nums[0::2]) if nums else 0
L.sort(key=bx); D.sort(key=bx)

# ---- exploded view: cut every line into parts, so the car can come together as you scroll ----
# Each part: name, region (image px), exploded offset (dx, dy), axis anchor. Earlier parts win where regions overlap.
from shapely.geometry import LineString, Polygon, Point
from shapely.ops import unary_union
from svgpathtools import parse_path
PARTS = [
    ('co2', Polygon([(688, 84), (745, 84), (745, 120), (688, 120)]), (120, 0), (662, 101.5), 0.3),
    ('fwheel', unary_union([Point(201, 208).buffer(54), Point(150, 178).buffer(55)]), (-58, 84), (201, 208), 0.12),
    ('rwheel', Point(580, 187).buffer(54), (58, 84), (580, 187), 0.12),
    ('fwing', Polygon([(0, 150), (150, 150), (150, 274), (0, 274)]), (-118, 26), (80, 210), 0.24),
    ('rwing', Polygon([(580, -5), (745, -5), (745, 97), (662, 97), (642, 58), (580, 42)]), (64, -62), (650, 45), 0.24),
    ('pod', Polygon([(250, 140), (526, 140), (526, 250), (250, 250)]), (0, 96), (390, 200), 0),
]
def sample(d):
    P = parse_path(d); n = max(8, int(P.length() / 1.5))
    return [(P.point(t).real, P.point(t).imag) for t in np.linspace(0, 1, n)]
def pieces(g):
    if g.is_empty: return []
    if g.geom_type == 'LineString': return [list(g.coords)]
    return [list(x.coords) for x in getattr(g, 'geoms', []) if x.geom_type == 'LineString']
def out(P):
    P = simp(np.array(P), 0.3)
    return poly(P) if len(P) > 1 else None
taken, regs = None, []
for name, reg, off, anc, st in PARTS:
    regs.append((name, reg if taken is None else reg.difference(taken), off, anc, st))
    taken = reg if taken is None else taken.union(reg)
groups = {r[0]: [] for r in regs}; groups['body'] = []
for cls, ds in (('s', [cr(up), cr(lo)]), ('m', L), ('d', D)):
    for d in ds:
        ln = LineString(sample(d))
        for name, r, _, _, _ in regs:
            groups[name] += [(cls, P) for P in pieces(ln.intersection(r)) if LineString(P).length > 2]
        groups['body'] += [(cls, P) for P in pieces(ln.difference(taken)) if LineString(P).length > 2]
groups['co2'] += [(c, sample(d)) for c, d in CO2]
# Labels (real part names only) and the point each leader line ends on
# Tag direction: lr -1 left / 1 right, ud -1 up / 1 down, chosen so no tag crosses another or leaves the stage
LABEL = {'body': ('01', 'Chassis', (262, 116), -1, -2), 'pod': ('02', 'Sidepod', (470, 240), 1, 1),
         'fwheel': ('03', 'Front wheels', (201, 258), -1, 1), 'rwheel': ('04', 'Rear wheels', (580, 237), 1, 1),
         'fwing': ('05', 'Front wing', (70, 214), -1, -1), 'rwing': ('06', 'Rear wing', (624, 30), 1, -1),
         'co2': ('07', 'CO2 cartridge', (700, 89), -1, -1)}
# Drafting centre lines (dash-dot): through each wheel centre and along the cartridge axis
CL = {'fwheel': [poly([(141, 208), (261, 208)]), poly([(201, 148), (201, 268)])],
      'rwheel': [poly([(520, 187), (640, 187)]), poly([(580, 127), (580, 247)])],
      'co2': [poly([(584, 101.5), (742, 101.5)])]}
body = []
for name, r, off, anc, st in [('body', None, (0, 0), None, 0)] + regs:
    items = sorted(groups[name], key=lambda it: ('smd'.index(it[0]), min(x for x, _ in it[1])))
    ps = ''.join('<path class="%s" d="%s"/>' % (c, out(P)) for c, P in items if out(P))
    ps += ''.join('<path class="c" d="%s"/>' % d for d in CL.get(name, []))
    n, nm, lp, lr, ud = LABEL[name]
    # data-ax: where the part's assembly axis (a dash-dot centre line, drawn by main.js) runs through
    ax = ' data-ax="%s %s"' % (f(anc[0]), f(anc[1])) if anc else ''
    # data-st: when the part starts to move home (0 to 1 of the assembly); the cartridge goes in last
    body.append('<g class="cad-p" data-dx="%s" data-dy="%s" data-st="%s"%s data-n="%s" data-name="%s" data-lp="%s %s %d %d">%s</g>' % (
        f(off[0]), f(off[1]), st, ax, n, nm, f(lp[0]), f(lp[1]), lr, ud, ps))
svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 739 274">\n'
       '<!-- SA-X line drawing from images/sa-x-side.png (outline from its alpha edge, inside lines placed by hand, '
       'livery left out), cut into parts for the exploded view. Made by .claude/tools/car-lines/draw.py, put together by js/main.js. -->\n'
       '<path class="cad-fill" d="%s"/>\n<g class="cad-ax"></g>\n%s\n</svg>\n') % (cr(closed, True), '\n'.join(body))
open('images/sa-x-lines.svg', 'w').write(svg)
print({k: len(v) for k, v in groups.items()}, len(svg), 'bytes')
