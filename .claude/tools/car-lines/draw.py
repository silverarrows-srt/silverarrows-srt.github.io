# Clean line drawing of the SA-X for the car reveal (replaces the edge trace).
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

def bx(d):
    nums = [float(v) for v in __import__('re').findall(r'-?\d+\.?\d*', d)]
    return min(nums[0::2]) if nums else 0
L.sort(key=bx); D.sort(key=bx)

svg = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 739 274">
<!-- SA-X line drawing from images/sa-x-side.png (outline from its alpha edge, inside lines placed by hand, livery left out). Made by .claude/tools/car-lines/draw.py, drawn in by js/main.js. -->
<path class="cad-fill" d="%s"/>
<g class="cad-in">
%s
</g>
<g class="cad-d">
%s
</g>
<g class="cad-sil">
<path d="%s"/>
<path d="%s"/>
</g>
</svg>
''' % (cr(closed, True), '\n'.join('<path d="%s"/>' % d for d in L), '\n'.join('<path d="%s"/>' % d for d in D), cr(up), cr(lo))
open('images/sa-x-lines.svg', 'w').write(svg)
print(len(L), 'main +', len(D), 'detail lines,', len(up) + len(lo), 'outline points,', len(svg), 'bytes')
