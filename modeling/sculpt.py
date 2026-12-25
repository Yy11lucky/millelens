"""Signed-distance clay for MilleLens. X right, Y up, Z toward the reader.

The resolution is in modelling units, never physical units. No imagery,
anatomical datasets or scans are inputs to this process.
"""

import struct
from itertools import pairwise
from pathlib import Path

import numpy as np
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter, map_coordinates
from skimage.measure import marching_cubes


def smin(a, b, radius):
    if radius <= 0:
        return np.minimum(a, b)
    h = np.maximum(radius - np.abs(a - b), 0)
    return np.minimum(a, b) - h * h / (4 * radius)


def ell(x, y, z, rx, ry, rz):
    return (np.sqrt((x / rx) ** 2 + (y / ry) ** 2 + (z / rz) ** 2) - 1) * np.minimum(
        np.minimum(rx, ry), rz
    )


def rotate(x, y, angle):
    c, s = np.cos(angle), np.sin(angle)
    return x * c - y * s, y * c + x * s


def spline(controls, step=0.04):
    knots = np.asarray(controls, dtype=np.float32)
    distance = np.linalg.norm(np.diff(knots[:, :3], axis=0), axis=1).cumsum()
    t = np.r_[0.0, distance]
    curve = CubicSpline(t, knots, bc_type="natural")
    return curve(np.linspace(0, t[-1], max(8, 1 + int(t[-1] / step)))).astype("f")


class Sculpt:
    def __init__(self, pitch=0.016, extent=1.34):
        self.pitch = pitch
        axis = np.arange(-extent, extent + pitch, pitch, dtype="f")
        self.x, self.y, self.z = axis[:, None, None], axis[None, :, None], axis[None, None, :]
        self.shape = (len(axis),) * 3
        self.extent = extent
        self.solids = []
        self.branches = []
        self.routes = {}

    def add(self, d, material):
        self.solids.append((d.astype("f", copy=False), material))
        return d

    def tube(self, controls, open_end=False, open_start=False, step=0.038):
        """Generalized capsule chain with taper and cut, hollow terminal stubs."""
        path = spline(controls, step)
        d = np.full(self.shape, 0.25, dtype="f")
        for a, b in pairwise(path):
            direction = b[:3] - a[:3]
            pad = max(a[3], b[3]) + 0.09
            lo = np.maximum(
                0, np.floor((self.extent + np.minimum(a[:3], b[:3]) - pad) / self.pitch)
            ).astype(int)
            hi = (
                np.ceil((self.extent + np.maximum(a[:3], b[:3]) + pad) / self.pitch).astype(int) + 1
            )
            i, j, k = (slice(l, h) for l, h in zip(lo, hi))
            x, y, z = self.x[i] - a[0], self.y[:, j] - a[1], self.z[:, :, k] - a[2]
            t = np.clip(
                (x * direction[0] + y * direction[1] + z * direction[2]) / (direction @ direction),
                0,
                1,
            )
            dist = np.sqrt(
                (x - t * direction[0]) ** 2
                + (y - t * direction[1]) ** 2
                + (z - t * direction[2]) ** 2
            )
            np.minimum(d[i, j, k], dist - (a[3] + t * (b[3] - a[3])), out=d[i, j, k])
        for invert, active in [(False, open_end), (True, open_start)]:
            if not active:
                continue
            section = path[::-1] if invert else path
            c = section[-1]
            v = c[:3] - section[-2, :3]
            v /= np.linalg.norm(v)
            x, y, z = self.x - c[0], self.y - c[1], self.z - c[2]
            h = x * v[0] + y * v[1] + z * v[2]
            radial = np.sqrt(np.maximum(0, x * x + y * y + z * z - h * h))
            bore = np.maximum(radial - 0.70 * c[3], -h - c[3] * 0.92)
            lip = -smin(-d, -np.where(radial < 1.55 * c[3], h, -0.1), 0.012)
            d = -smin(-lip, bore, 0.012)
        return d

    def thread(self, points, material):
        """Sweep variable-radius rings along a three-dimensional centerline.

        Transport the previous tangent frame to prevent sudden axial flips.
        The end rings taper under the surface. Positions returned here are
        in voxel coordinates for the shared occlusion pass in export().
        """
        center = points[:, :3]
        tangent = np.gradient(center, axis=0)
        tangent /= np.maximum(np.linalg.norm(tangent, axis=1, keepdims=True), 1e-8)
        rings = np.zeros_like(center)
        up = np.eye(3)[np.argmin(np.abs(tangent[0]))]
        for i, axis in enumerate(tangent):
            up = up - np.dot(up, axis) * axis
            up /= max(1e-8, np.linalg.norm(up))
            rings[i] = up
        around = np.cross(tangent, rings)
        segments = 10 if points[:, 3].max() > 0.018 else 7
        angle = np.arange(segments) * (2 * np.pi / segments)
        radial = (
            rings[:, None, :] * np.cos(angle)[None, :, None]
            + around[:, None, :] * np.sin(angle)[None, :, None]
        )
        positions = center[:, None, :] + radial * points[:, None, 3, None]
        pos = (positions.reshape(-1, 3) + self.extent) / self.pitch
        normals = radial.reshape(-1, 3)
        grid = np.arange(len(pos)).reshape(-1, segments)
        a = grid[:-1].ravel()
        b = np.roll(grid[:-1], -1, axis=1).ravel()
        faces = np.stack((a, b, a + segments, b, b + segments, a + segments), axis=1).reshape(-1, 3)
        # Close the profile at both ends, even if one is hidden in a parent.
        start = np.array([[0, j + 1, j] for j in range(1, segments - 1)])
        end = start[:, ::-1] + len(pos) - segments
        faces = np.concatenate((faces, start, end))
        self.branches.append(
            (
                pos.astype("f"),
                normals.astype("f"),
                faces.astype("uint32"),
                np.full(len(pos), material),
            )
        )

    def surface_paths(self, skin, lines, material, back=False):
        """Lay tapering branches on the anterior surface, following local depth."""
        if back:
            skin = skin[:, :, ::-1]
        hits = (self.shape[2] - 1) - (skin[:, :, ::-1] < 0).argmax(axis=2)
        hits[hits == self.shape[2] - 1] = 0
        i, j = np.indices(hits.shape)
        low, high = skin[i, j, hits], skin[i, j, hits + 1]
        offset = np.clip(-low / np.maximum(high - low, 1e-6), 0, 1)
        surface = gaussian_filter(hits.astype("f") + offset, 1.0) * self.pitch - self.extent
        routes = self.routes.setdefault((material, back), [])
        for line in lines:
            pts = spline([(x, y, 0, r) for x, y, r in line], 0.012)
            t = np.linspace(0, 1, len(pts))
            pts[:, 0] += min(0.007, 0.0001 * len(pts)) * np.sin(17 * t) * np.sin(np.pi * t) ** 2
            # Pin each daughter branch to an actual ring, not an approximate
            # point on a drawing. Carry the offset smoothly into the first bend.
            pinned = False
            if routes:
                parent = np.concatenate(routes)
                thick = parent[parent[:, 3] >= pts[0, 3] * 0.65]
                if len(thick):
                    diffs = thick[:, :2] - pts[0, :2]
                    distance = np.linalg.norm(diffs, axis=1)
                    j = np.argmin(distance)
                    if distance[j] < 0.068:
                        pts[:, :2] += diffs[j] * (np.maximum(0, 1 - t / 0.53) ** 2)[:, None]
                        pinned = True
            routes.append(pts.copy())
            pts[:, 2] = map_coordinates(surface, (pts[:, :2].T + self.extent) / self.pitch, order=3)
            pts = pts[pts[:, 2] > -0.02]
            if len(pts) < 4:
                continue
            t = np.linspace(0, 1, len(pts))
            # Keep major trunks, fade fine offshoots gently into the surface.
            pts[:, 3] = np.maximum(0.002, pts[:, 3] * 0.88)
            pts[:, 2] += 0.0008 + pts[:, 3] * 0.06
            pts[:, 2] -= (pts[:, 3] + 0.005) * (
                np.clip((t - 0.93) / 0.07, 0, 1) ** 2
                + (0 if pinned else np.clip((0.06 - t) / 0.06, 0, 1) ** 2)
            )
            pts[:, 3] *= 1 - 0.73 * np.clip((t - 0.83) / 0.17, 0, 1) ** 1.35
            if back:
                pts[:, 2] *= -1
            self.thread(pts, material)

    def export(self, name):
        # Bake a multi-scale approximation of ambient occlusion before meshing.
        solid = np.minimum.reduce([d for d, _ in self.solids])
        for edge in (
            solid[0],
            solid[-1],
            solid[:, 0],
            solid[:, -1],
            solid[:, :, 0],
            solid[:, :, -1],
        ):
            assert edge.min() > 0, "Sculpt exceeds volume"
        meshes = []
        for field, material in self.solids:
            d = gaussian_filter(field, 0.52, mode="nearest")
            vertices, faces, _, _ = marching_cubes(
                d, 0, gradient_direction="ascent", allow_degenerate=False
            )
            normals = np.array(
                [
                    map_coordinates(d, vertices.T + offset[:, None], order=1)
                    - map_coordinates(d, vertices.T - offset[:, None], order=1)
                    for offset in np.eye(3, dtype="f") * 0.88
                ]
            ).T
            normals /= np.maximum(1.0e-8, np.linalg.norm(normals, axis=1, keepdims=True))
            faces = faces.astype("uint32")
            aa, bb, cc = vertices[faces[:2000]].transpose(1, 0, 2)
            if (np.cross(bb - aa, cc - aa) * normals[faces[:2000, 0]]).sum() < 0:
                faces = faces[:, ::-1].copy()
            if callable(material):
                pigments = material(*(vertices * self.pitch - self.extent).T)
            else:
                pigments = np.full(len(vertices), material)
            meshes.append((vertices, normals, faces, pigments))
        del self.solids[:]
        meshes.extend(self.branches)
        vertices = np.concatenate([m[0] for m in meshes])
        normals = np.concatenate([m[1] for m in meshes])
        indices = np.concatenate(
            [m[2] + sum(len(k[0]) for k in meshes[:i]) for i, m in enumerate(meshes)]
        )
        pigments = np.concatenate([m[3] for m in meshes]).astype("uint8")
        # The two near probes catch folds and smaller vessels. The last probe
        # creates broad contact shadows underneath arches and between lobes.
        occ = np.clip(0.5 - solid / self.pitch, 0, 1)
        shade = np.zeros(len(vertices), dtype="f")
        for radius, weight in [(1.35, 0.30), (3.9, 0.39), (9.2, 0.31)]:
            sample = gaussian_filter(occ, radius)
            a = map_coordinates(sample, (vertices + normals * (radius * 0.92)).T, order=1)
            shade += weight * np.maximum(0, a - 0.125)
        ao = np.clip(1 - shade * 1.9, 0.16, 1)
        vertices = vertices * self.pitch - self.extent
        vertices -= 0.5 * (vertices.max(axis=0) + vertices.min(axis=0))
        out = Path("artifacts")
        out.mkdir(exist_ok=True)
        with (out / (name + ".mesh")).open("wb") as f:
            f.write(struct.pack("<II", len(vertices), indices.size))
            f.write(vertices.astype("<f4").tobytes())
            f.write(normals.astype("<f4").tobytes())
            f.write(ao.astype("<f4").tobytes())
            f.write(pigments.tobytes())
            f.write(indices.astype("<u4").tobytes())
        print(name, len(vertices), "vertices,", len(indices), "triangles")
