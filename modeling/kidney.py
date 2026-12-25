"""Kidney silhouette, concave hilum, hilar vessels and curved ureter."""

import numpy as np
from sculpt import Sculpt, ell, rotate, smin

m = Sculpt(0.015)
x, y, z = m.x, m.y, m.z
u, v = rotate(x + 0.26, y - 0.07, 0.15)
# Concavity deepens around the renal sinus.
base = ell(u + 0.075 * v * v, v, z, 0.762 + 0.12 * v, 1.092, 0.565)
notch = ell(u - 0.72, v + 0.03, z, 0.425, 0.363, 0.511)
cortex = -smin(-base, notch, 0.195)
cortex += np.sin(6.5 * v + 3 * z) * 0.012 + np.sin(u * 6 + v * 5.3) * np.cos(z * 4) * 0.013
cortex += 0.004 * np.cos(u * 8 - v * 12) * np.cos(11 * z)
m.add(cortex, 6)
artery = m.tube(
    [
        (0.017, 0.23, -0.022, 0.151),
        (0.28, 0.272, 0.018, 0.121),
        (0.565, 0.301, 0.026, 0.114),
        (0.84, 0.406, 0.055, 0.118),
        (0.998, 0.445, 0.111, 0.113),
    ],
    True,
)
artery = smin(
    artery,
    m.tube(
        [(0.31, 0.287, 0.013, 0.115), (0.148, 0.43, 0.012, 0.083), (-0.057, 0.59, 0.091, 0.065)],
        step=0.03,
    ),
    0.035,
)
m.add(artery, 1)
vein = m.tube(
    [
        (-0.17, 0.116, 0.146, 0.137),
        (0.18, 0.14, 0.171, 0.13),
        (0.541, 0.078, 0.209, 0.151),
        (0.765, 0.099, 0.166, 0.16),
        (1.059, 0.011, 0.223, 0.144),
    ],
    True,
)
vein = smin(
    vein,
    m.tube(
        [
            (-0.013, -0.231, 0.046, 0.092),
            (0.153, -0.011, 0.092, 0.094),
            (0.377, 0.132, 0.127, 0.115),
        ]
    ),
    0.039,
)
m.add(vein, 2)
duct = m.tube(
    [
        (-0.16, 0.06, -0.18, 0.19),
        (0.107, -0.107, -0.076, 0.152),
        (0.347, -0.267, -0.052, 0.119),
        (0.512, -0.552, -0.054, 0.101),
        (0.578, -0.927, -0.025, 0.081),
        (0.553, -1.16, 0.112, 0.075),
    ],
    True,
)
m.add(duct, 8)
m.export("kidney")
