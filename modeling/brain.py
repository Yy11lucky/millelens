"""Bilateral cerebral relief built from a warped sum of standing waves."""

import numpy as np
from scipy.ndimage import gaussian_filter, label
from sculpt import Sculpt, ell, rotate, smin

m = Sculpt(0.016)
x, y, z = m.x, m.y, m.z
# Hemisphere shape, flatter inferior surface and wider occipital region.
u = np.abs(x)
v, w = rotate(y - 0.16, z, 0.072)
broad = ell((u - 0.409) * 0.98, v, w, 0.494, 0.772, 1.04)
top = ell(u, v, w, 0.91, 0.793, 1.105)
half = -smin(-top, -(0.021 - u), 0.18)
brain = smin(half, broad, 0.08)
temporal = ell(u - 0.45, y + 0.104, z - 0.194, 0.423, 0.416, 0.69)
brain = smin(brain, temporal, 0.154)
# Work only in a narrow band for the fine folds. The warp bridges the
# anterior and posterior surfaces without texture seams.
i, j, k = np.nonzero(np.abs(brain) < 0.225)
px, py, pz = x[i, 0, 0], y[0, j, 0], z[0, 0, k]
a = (
    px
    + 0.047 * np.sin(9 * py + 4 * pz)
    + 0.043 * np.cos(7 * pz - 4 * px)
    + 0.027 * np.sin(13 * px + 12 * pz)
)
b = (
    py
    + 0.050 * np.cos(7 * px - 5 * py)
    + 0.062 * np.sin(8 * pz + py)
    + 0.025 * np.sin(14 * py + 4 * px)
)
c = (
    pz
    + 0.049 * np.sin(10 * px - 2 * pz)
    + 0.057 * np.cos(7 * py - 6 * px)
    + 0.023 * np.sin(13 * pz - 6 * py)
)
f = (
    np.sin(16.0 * a + 4 * b + 6 * c)
    + 0.94 * np.cos(8 * a - 3 * b + 16 * c)
    + 0.86 * np.cos(6 * a + 17 * b - 3 * c)
    + 0.49 * np.sin(9 * a - 9 * b - 13 * c)
    + 0.42 * np.cos(13 * a + 13 * b + 10 * c)
)
folds = 0.079 * np.exp(-0.86 * f * f) - 0.032 * np.sin(f * 0.83) ** 2
ridge = (
    np.exp(-(((b - 0.08 + 0.29 * c) / 0.074) ** 2)) * np.clip((np.abs(px) - 0.4) * 4, 0, 1) * 0.094
)
central = (
    np.exp(-(((pz - 0.16 + 0.44 * py + 0.05 * np.sin(px * 14)) / 0.067) ** 2))
    * np.clip(py * 4, 0, 1)
    * 0.06
)
brain[i, j, k] += (folds + ridge + central) * np.clip((np.abs(px) - 0.009) * 12, 0, 1)
brain = gaussian_filter(brain, 1.64)
brain = -smin(-brain, u - 0.025, 0.022)
# Isolated extrema of the fold function can create tiny disconnected beads.
# Keep one connected component per hemisphere.
components, _ = label(brain < 0)
sizes = np.bincount(components.ravel())
parts = np.argsort(sizes[1:])[-2:] + 1
brain[(brain < 0) & (~np.isin(components, parts))] = 0.011
m.add(brain, 5)
stem = m.tube(
    [
        (0, 0.05, 0.045, 0.264),
        (0, -0.301, 0.056, 0.225),
        (0, -0.51, 0.071, 0.2),
        (0, -0.743, -0.041, 0.138),
        (0, -0.995, -0.172, 0.109),
    ]
)
stem = smin(stem, ell(x, y + 0.537, z - 0.031, 0.25, 0.164, 0.209), 0.04)
m.add(stem, 7)
# Cerebellar folia sweep in a different direction from the cortex.
a, b = rotate(y + 0.482, z + 0.49, 0.11)
cerebellum = ell(u - 0.267, a, b, 0.352, 0.284, 0.452) + 0.014 * np.sin(103 * a + 7 * u * u + 5 * b)
m.add(cerebellum, 7)
m.export("brain")
