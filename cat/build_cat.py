"""Чорний кіт BLACK STORE: скульптура з гладких форм (SDF) → сітка для three.js.
Тіло, голова, вуха — окремі частини, щоб голова й вуха рухались. Хвіст, очі, ніс,
вуса, нашийник будуються вже в браузері.
"""
import numpy as np, struct, os, json
from skimage.measure import marching_cubes
import pyfqmr

OUT = os.path.dirname(os.path.abspath(__file__))

# ---------- примітиви ----------
def rot(axis, deg):
    a = np.radians(deg); c, s = np.cos(a), np.sin(a)
    if axis == 'x': return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
    if axis == 'y': return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])

def local(P, c, R=None):
    q = P - np.asarray(c)
    if R is not None: q = q @ R  # обернене обертання (R ортогональна)
    return q

def ellipsoid(P, c, r, R=None):
    q = local(P, c, R); r = np.asarray(r, float)
    k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1)
    return k0 * (k0 - 1.0) / np.maximum(k1, 1e-9)

def round_cone(P, a, b, r1, r2):
    a = np.asarray(a, float); b = np.asarray(b, float)
    ba = b - a; l2 = ba @ ba; rr = r1 - r2; a2 = l2 - rr * rr; il2 = 1.0 / l2
    pa = P - a; y = pa @ ba; z = y - l2
    x = pa * l2 - y[..., None] * ba
    x2 = np.sum(x * x, axis=-1); y2 = y * y * l2; z2 = z * z * l2
    k = np.sign(rr) * rr * rr * x2
    d = np.where(np.sign(z) * a2 * z2 > k, np.sqrt(x2 + z2) * il2 - r2,
        np.where(np.sign(y) * a2 * y2 < k, np.sqrt(x2 + y2) * il2 - r1,
                 (np.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1))
    return d

def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0.0) / k
    return np.minimum(a, b) - h * h * k * 0.25

def smax(a, b, k): return -smin(-a, -b, k)

def grid(lo, hi, step):
    xs = [np.arange(lo[i], hi[i] + step, step) for i in range(3)]
    X, Y, Z = np.meshgrid(*xs, indexing='ij')
    return np.stack([X, Y, Z], -1), xs

# ---------- тіло (сидить) ----------
def body_sdf(P):
    d = ellipsoid(P, (0, 0.36, 0.05), (0.138, 0.185, 0.128), rot('x', -10))          # груди
    d = smin(d, ellipsoid(P, (0, 0.43, -0.03), (0.128, 0.12, 0.135)), 0.08)           # плечі/спина
    d = smin(d, ellipsoid(P, (0, 0.21, -0.08), (0.17, 0.165, 0.2)), 0.09)             # живіт/поперек
    for sx in (-1, 1):
        d = smin(d, ellipsoid(P, (sx * 0.128, 0.145, -0.095), (0.112, 0.145, 0.19), rot('x', 14)), 0.07)  # стегна
        d = smin(d, ellipsoid(P, (sx * 0.148, 0.03, 0.06), (0.05, 0.031, 0.105)), 0.03)   # задні лапи
        leg = round_cone(P, (sx * 0.064, 0.33, 0.1), (sx * 0.063, 0.055, 0.135), 0.05, 0.034)
        leg = smin(leg, ellipsoid(P, (sx * 0.063, 0.028, 0.158), (0.046, 0.029, 0.057)), 0.025)  # ступня
        for tx in (-0.021, 0.0, 0.021):                                                       # пальчики передніх лап
            leg = smin(leg, ellipsoid(P, (sx * 0.063 + tx, 0.021, 0.196 - abs(tx) * 0.25), (0.0165, 0.017, 0.019)), 0.008)
        d = smin(d, leg, 0.028)
        for tx in (-0.018, 0.0, 0.018):                                                       # пальчики задніх лап
            d = smin(d, ellipsoid(P, (sx * 0.148 + tx, 0.02, 0.155 - abs(tx) * 0.2), (0.015, 0.016, 0.017)), 0.008)
    d = smin(d, round_cone(P, (0, 0.44, 0.03), (0, 0.56, 0.06), 0.1, 0.088), 0.06)    # коротка шия
    d = smax(d, -(P[..., 1] - 0.0), 0.012)
    return d

# ---------- голова (опорна точка — шия) ----------
EYE = 0.034
EYES = [(-0.052, 0.776, 0.142), (0.052, 0.776, 0.142)]

def head_sdf(P):
    d = ellipsoid(P, (0, 0.775, 0.06), (0.124, 0.108, 0.114))                        # череп
    for sx in (-1, 1):
        d = smin(d, ellipsoid(P, (sx * 0.068, 0.733, 0.09), (0.066, 0.058, 0.07)), 0.045)   # щоки
        d = smin(d, ellipsoid(P, (sx * 0.031, 0.727, 0.152), (0.039, 0.033, 0.035)), 0.025)  # подушечки вусів
        d = smin(d, ellipsoid(P, (sx * 0.05, 0.803, 0.128), (0.046, 0.024, 0.032)), 0.03)   # надбрівні
    d = smin(d, ellipsoid(P, (0, 0.70, 0.138), (0.034, 0.021, 0.034)), 0.025)            # підборіддя
    d = smin(d, ellipsoid(P, (0, 0.766, 0.158), (0.027, 0.03, 0.03)), 0.03)              # перенісся
    d = smin(d, ellipsoid(P, (0, 0.68, 0.04), (0.082, 0.06, 0.072)), 0.05)               # низ шиї (перекриття)
    for (x, y, z) in EYES:                                                                # очні западини
        d = smax(d, -(np.linalg.norm(P - np.array([x, y, z]), axis=-1) - EYE * 1.04), 0.012)
    return d

# ---------- вухо (опорна точка — основа) ----------
def ear_sdf(P):
    # трикутне вухо: конус, сплющений спереду-назад, з заглибленням спереду
    q = P.copy(); q[..., 2] = q[..., 2] / 0.52
    d = round_cone(q, (0, 0.0, 0), (0, 0.115, 0.0), 0.056, 0.006) * 0.52
    q2 = P.copy(); q2[..., 2] = (q2[..., 2] - 0.018) / 0.4
    cav = round_cone(q2, (0, 0.012, 0), (0, 0.098, 0.0), 0.04, 0.003) * 0.4
    return smax(d, -cav, 0.008)

def mesh(sdf, lo, hi, step, target):
    P, xs = grid(lo, hi, step)
    vol = sdf(P)
    v, f, n, _ = marching_cubes(vol, 0.0, spacing=(step, step, step))
    v = v + np.array(lo)
    s = pyfqmr.Simplify(); s.setMesh(v, f)
    s.simplify_mesh(target_count=target, aggressiveness=5, preserve_border=True, verbose=0)
    v, f, _ = s.getMesh()
    return v.astype(np.float32), f.astype(np.uint32)

def pack(parts):
    """Компактний бінарний формат: для кожної частини — int16 координати + uint16 індекси."""
    out = bytearray(); meta = {}
    for name, (v, f) in parts.items():
        lo = v.min(0); hi = v.max(0); sc = (hi - lo) / 65534.0
        q = np.round((v - lo) / sc - 32767).astype(np.int16)
        meta[name] = {'off': len(out), 'nv': int(len(v)), 'ni': int(f.size), 'lo': lo.tolist(), 'sc': sc.tolist()}
        out += q.tobytes()
        if len(out) % 2: out += b'\0'
        idx = f.astype(np.uint16 if len(v) < 65536 else np.uint32).ravel()
        out += idx.tobytes()
        while len(out) % 4: out += b'\0'
    return bytes(out), meta

if __name__ == '__main__':
    body = mesh(body_sdf, (-0.3, -0.01, -0.33), (0.3, 0.64, 0.26), 0.0042, 9000)
    head = mesh(head_sdf, (-0.2, 0.6, -0.08), (0.2, 0.9, 0.22), 0.003, 7000)
    ear = mesh(ear_sdf, (-0.07, -0.06, -0.05), (0.07, 0.13, 0.05), 0.0018, 900)
    data, meta = pack({'body': body, 'head': head, 'ear': ear})
    open(os.path.join(OUT, 'cat.bin'), 'wb').write(data)
    json.dump(meta, open(os.path.join(OUT, 'cat.json'), 'w'))
    for k, (v, f) in {'body': body, 'head': head, 'ear': ear}.items():
        print(k, len(v), 'verts', len(f), 'tris')
    print('bin KB', round(len(data) / 1024))
