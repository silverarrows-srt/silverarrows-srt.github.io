# Touch-up of the team's real SA-X renders (council v13, 19 Dec 2026).
# Local pixel edits only, no image model:
#  - the white competition sticker box on the sidepod (white "A" panel plus the official
#    STEM Racing logo panel) is filled from the black sidepod around it (harmonic fill,
#    so the gloss gradient carries on, plus the body's own fine grain);
#  - the white helmet is toned down to dark silver (same pixels, lower brightness);
#  - the top render's white studio background becomes transparent (flood fill from the edges).
# Every pixel outside the edit masks is checked to be byte-identical, so partner logos never change.
# Run from the repo root: python3 .claude/tools/touchup/touchup.py
import os, sys
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')
OUT = 'images'
rng = np.random.default_rng(7)


def poly_mask(size, pts):
    m = Image.new('L', size, 0)
    ImageDraw.Draw(m).polygon(pts, fill=255)
    return np.array(m) > 0


def harmonic_fill(rgb, mask, iters=1500):
    """Fill masked pixels so they blend smoothly from the boundary (Laplace equation)."""
    out = rgb.astype(float).copy()
    ys, xs = np.where(mask)
    # start from the mean of the ring around the mask
    ring = np.zeros_like(mask)
    ring[1:, :] |= mask[:-1, :]; ring[:-1, :] |= mask[1:, :]
    ring[:, 1:] |= mask[:, :-1]; ring[:, :-1] |= mask[:, 1:]
    ring &= ~mask
    out[mask] = out[ring].mean(0)
    for _ in range(iters):
        nb = (np.roll(out, 1, 0) + np.roll(out, -1, 0) + np.roll(out, 1, 1) + np.roll(out, -1, 1)) / 4.0
        out[mask] = nb[mask]
    return out, ring


def grain(rgb, ring, mask, out):
    """Add the fine grain of the surrounding body so the fill does not look flat."""
    base = rgb.astype(float)
    blur = (np.roll(base, 1, 0) + np.roll(base, -1, 0) + np.roll(base, 1, 1) + np.roll(base, -1, 1)) / 4.0
    sd = float(np.std((base - blur)[ring]))
    n = rng.normal(0, sd, mask.sum())[:, None]
    out[mask] = out[mask] + n
    return out


def feather(mask, r=1):
    m = mask.astype(float)
    for _ in range(r):
        m = (m + np.roll(m, 1, 0) + np.roll(m, -1, 0) + np.roll(m, 1, 1) + np.roll(m, -1, 1)) / 5.0
    return np.maximum(m, mask.astype(float))


def tone_helmet(rgb, alpha, cx, cy, rx, ry, top=118.0):
    """Pull the helmet's brightness down to dark silver, keeping its shading."""
    h, w = alpha.shape
    yy, xx = np.mgrid[0:h, 0:w]
    d = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2
    lum = rgb[..., :3].astype(float).mean(-1)
    sel = (d <= 1.0) & (lum > 60) & (alpha > 0)
    out = rgb.astype(float).copy()
    lo = 60.0
    hi = max(lum[sel].max(), top + 1)
    k = np.ones_like(lum)
    # map lum lo..hi onto lo..top, smoothly fading out to the ellipse edge
    newl = lo + (lum - lo) * (top - lo) / (hi - lo)
    edge = np.clip((1.0 - d) / 0.25, 0, 1)
    k[sel] = (newl[sel] / np.maximum(lum[sel], 1)) * edge[sel] + (1 - edge[sel])
    out[..., :3] *= k[..., None]
    return out, sel


def check_outside(before, after, mask, name):
    diff = np.any(before != after, axis=-1) if before.ndim == 3 else (before != after)
    bad = diff & ~mask
    if bad.any():
        sys.exit('%s: %d pixels changed outside the edit mask' % (name, bad.sum()))
    print('%s: %d pixels edited, everything else identical' % (name, (diff & mask).sum()))


def save(arr, name, mode):
    im = Image.fromarray(np.clip(np.rint(arr), 0, 255).astype(np.uint8), mode)
    im.save(os.path.join(OUT, name + ('.png' if mode in ('RGBA', 'LA') else '.jpg')), optimize=True)
    im.convert('RGBA' if mode in ('RGBA', 'LA') else 'RGB').save(
        os.path.join(OUT, name + '.webp'), quality=90, method=6, lossless=False)
    return im


# ---- side view (hero, drive-by, lane, park, blueprint) ----
side = np.array(Image.open(os.path.join(SRC, 'sa-x-side.png')).convert('RGBA'))
m_side = poly_mask((side.shape[1], side.shape[0]), [(395.5, 172.5), (497.5, 166.5), (497.5, 221.5), (395.5, 228)])
fill, ring = harmonic_fill(side[..., :3], m_side)
fill = grain(side[..., :3], ring, m_side, fill)
f = feather(m_side, 1)[..., None]
new = side.astype(float).copy()
new[..., :3] = side[..., :3] * (1 - f) + fill * f
edit_side = f[..., 0] > 0
check_outside(side, np.clip(np.rint(new), 0, 255).astype(np.uint8), edit_side, 'sa-x-side')
save(new, 'sa-x-side', 'RGBA')
# grey stage of the blueprint = luminance of the side view, same alpha
L = new[..., 0] * 0.299 + new[..., 1] * 0.587 + new[..., 2] * 0.114
save(np.dstack([L, new[..., 3]]), 'sa-x-side-grey', 'LA')

# ---- rear three-quarter view ----
rear = np.array(Image.open(os.path.join(SRC, 'sa-x-rear.png')).convert('RGBA'))
m_rear = poly_mask((rear.shape[1], rear.shape[0]), [(332.5, 180), (406.5, 150.5), (406.5, 202), (332.5, 232)])
fill, ring = harmonic_fill(rear[..., :3], m_rear)
fill = grain(rear[..., :3], ring, m_rear, fill)
f = feather(m_rear, 1)[..., None]
new = rear.astype(float).copy()
new[..., :3] = rear[..., :3] * (1 - f) + fill * f
new, hsel = tone_helmet(new, rear[..., 3], 358.5, 74, 25, 19)
edit_rear = (f[..., 0] > 0) | hsel
check_outside(rear, np.clip(np.rint(new), 0, 255).astype(np.uint8), edit_rear, 'sa-x-rear')
save(new, 'sa-x-rear', 'RGBA')

# ---- top views: cut out of the white studio background, helmet toned, cropped to the car ----
from scipy import ndimage


def cutout(name):
    top = np.array(Image.open(os.path.join(SRC, name)).convert('RGB')).astype(float)
    lum = top.mean(-1)
    lab, n = ndimage.label(lum > 200)
    border = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
    bg = np.isin(lab, list(border))          # only white connected to the edges; logos stay
    dist = ndimage.distance_transform_edt(~bg)
    alpha = np.ones_like(lum)
    alpha[bg] = 0
    band = (~bg) & (dist <= 2.5)
    alpha[band] = np.clip((255 - lum[band]) / 225.0, 0, 1)
    bge = bg & (lum < 250)
    alpha[bge] = np.clip((255 - lum[bge]) / 225.0, 0, 1)
    A = alpha[..., None]
    col = np.clip(np.where(A > 0.02, (top - (1 - A) * 255) / np.maximum(A, 1e-3), 0), 0, 255)
    return np.dstack([col, alpha * 255]), (alpha * 255).astype(np.uint8)


# nose and front wing (camera stage views 03 and 04). The team's 2576px render, same framing as the old
# 1600px one, so every coordinate is the old one times k.
k = 2576 / 1600.0
cut, a8 = cutout('sa-x-top-hi.jpg')
cut, _ = tone_helmet(cut, a8, 774.5 * k, 70 * k, 58 * k, 64 * k)
x0, x1, y0, y1 = int(round(500 * k)), int(round(1052 * k)), 0, int(round(860 * k))
save(cut[y0:y1, x0:x1], 'sa-x-top-cut', 'RGBA')

# whole car from above (hero: the camera rises over the car). Turned so the nose points left, like the side view.
cut, a8 = cutout('sa-x-plan.jpg')
cut, _ = tone_helmet(cut, a8, 1317, 785, 32, 40)
cut = cut[205:1201, 1127:1510]
save(np.rot90(cut, -1), 'sa-x-plan', 'RGBA')

# front wing close-up (partners: each partner's logo on the car). Dark studio, nothing cut out; EXIF dropped.
w = Image.open(os.path.join(SRC, 'sa-x-wing-hi.jpg')).convert('RGB')  # full 2576x1449, so a zoomed logo stays sharp
w.save(os.path.join(OUT, 'sa-x-wing.jpg'), quality=84, optimize=True, progressive=True)
w.save(os.path.join(OUT, 'sa-x-wing.webp'), quality=82, method=6)

# ---- share image (og.jpg, 1200x630): same sticker fill on the car in it ----
og = np.array(Image.open(os.path.join(SRC, 'og.jpg')).convert('RGB'))
m_og = poly_mask((og.shape[1], og.shape[0]), [(890, 482), (971, 477), (971, 522), (890, 526.5)])
fill, ring = harmonic_fill(og, m_og)  # no added grain here: JPEG would turn it into blocks
f = feather(m_og, 3)[..., None]
newog = og * (1 - f) + fill * f
Image.fromarray(np.clip(np.rint(newog), 0, 255).astype(np.uint8), 'RGB').save(os.path.join(OUT, 'og.jpg'), quality=90, subsampling=0, optimize=True)

print('done')
