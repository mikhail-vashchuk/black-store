"""Кіт BLACK STORE, третя версія: стильний і впевнений.
Доросла статура, рівна постава, як у статуетки: груди вперед, передні лапи рівно, хвіст обвиває лапи.
Голова невелика, скули гладкі, над очима — надбрівна дуга, вуха високі й гострі.
Частини: body, head, ear (одне, дзеркалиться в браузері). Очі, ніс, вуса, хвіст — у браузері.
"""
import numpy as np, os, json
from build_cat import rot, ellipsoid, round_cone, smin, smax, mesh, pack, OUT

PIV = (0.0, 0.47, 0.065)                      # шия — опорна точка голови
EYE_R = 0.03
EYES = [(-0.05, 0.562, 0.146), (0.05, 0.562, 0.146)]

def body_sdf(P):
    d = round_cone(P, (0, 0.118, -0.078), (0, 0.355, 0.03), 0.122, 0.084)                       # тулуб
    d = smin(d, ellipsoid(P, (0, 0.29, 0.058), (0.086, 0.118, 0.074)), 0.05)                     # груди
    for sx in (-1, 1):
        d = smin(d, ellipsoid(P, (sx * 0.086, 0.104, -0.07), (0.074, 0.1, 0.12), rot('x', 18)), 0.05)   # стегна
        d = smin(d, ellipsoid(P, (sx * 0.108, 0.02, 0.032), (0.035, 0.021, 0.068)), 0.025)              # задні лапи
        leg = round_cone(P, (sx * 0.046, 0.3, 0.07), (sx * 0.05, 0.04, 0.104), 0.031, 0.024)          # передні лапи
        leg = smin(leg, ellipsoid(P, (sx * 0.052, 0.021, 0.124), (0.03, 0.021, 0.04)), 0.016)
        for tx in (-0.012, 0.0, 0.012):
            leg = smin(leg, ellipsoid(P, (sx * 0.052 + tx, 0.016, 0.155 - abs(tx) * 0.3), (0.01, 0.012, 0.012)), 0.005)
        legs = leg if sx < 0 else smin(legs, leg, 0.004)
    # лапи окремо одна від одної: тонка щілина між ними нижче грудей
    gap = np.abs(P[..., 0]) - 0.0025 + np.maximum(0, P[..., 1] - 0.2) * 0.4
    d = smin(d, legs, 0.018)
    d = smax(d, -np.maximum(gap, 0.06 - P[..., 2]), 0.004)
    d = smin(d, round_cone(P, (0, 0.355, 0.035), (0, 0.475, 0.07), 0.07, 0.058), 0.04)              # шия
    return smax(d, -(P[..., 1] - 0.0), 0.008)

def head_sdf(P):
    d = ellipsoid(P, (0, 0.56, 0.065), (0.118, 0.1, 0.108))                                      # череп
    d = smin(d, ellipsoid(P, (0, 0.6, 0.03), (0.09, 0.07, 0.09)), 0.04)                           # потилиця
    for sx in (-1, 1):
        d = smin(d, ellipsoid(P, (sx * 0.06, 0.524, 0.098), (0.066, 0.056, 0.066)), 0.035)        # вилиці
        d = smin(d, ellipsoid(P, (sx * 0.02, 0.506, 0.166), (0.025, 0.021, 0.023)), 0.015)        # подушечки вусів
        d = smin(d, ellipsoid(P, (sx * 0.048, 0.585, 0.14), (0.036, 0.014, 0.026), rot('z', -sx * 14)), 0.016)   # надбрівна дуга
    d = smin(d, ellipsoid(P, (0, 0.514, 0.152), (0.045, 0.035, 0.039)), 0.03)                     # морда
    d = smin(d, round_cone(P, (0, 0.566, 0.148), (0, 0.532, 0.176), 0.021, 0.013), 0.02)          # перенісся
    d = smin(d, ellipsoid(P, (0, 0.486, 0.146), (0.025, 0.016, 0.025)), 0.02)                     # підборіддя
    d = smin(d, ellipsoid(P, (0, 0.485, 0.06), (0.07, 0.042, 0.062)), 0.04)                       # низ, що переходить у шию
    for (x, y, z) in EYES:                                                                         # очні западини
        d = smax(d, -(np.linalg.norm(P - np.array([x, y, z]), axis=-1) - EYE_R * 1.04), 0.006)
    return d

def ear_sdf(P):
    q = P.copy(); q[..., 2] = q[..., 2] / 0.45
    d = round_cone(q, (0, 0.0, 0), (0, 0.122, 0.0), 0.05, 0.006) * 0.45
    q2 = P.copy(); q2[..., 2] = (q2[..., 2] - 0.016) / 0.38
    cav = round_cone(q2, (0, 0.012, 0), (0, 0.104, 0.0), 0.034, 0.003) * 0.38
    return smax(d, -cav, 0.005)

if __name__ == '__main__':
    body = mesh(body_sdf, (-0.2, -0.01, -0.22), (0.2, 0.5, 0.19), 0.0032, 9000)
    head = mesh(head_sdf, (-0.15, 0.43, -0.07), (0.15, 0.7, 0.22), 0.0022, 9000)
    ear = mesh(ear_sdf, (-0.06, -0.05, -0.035), (0.06, 0.14, 0.035), 0.0014, 1100)
    data, meta = pack({'body': body, 'head': head, 'ear': ear})
    open(os.path.join(OUT, 'cat.bin'), 'wb').write(data)
    json.dump(meta, open(os.path.join(OUT, 'cat.json'), 'w'))
    for k, (v, f) in {'body': body, 'head': head, 'ear': ear}.items():
        print(k, len(v), 'verts', len(f), 'tris')
    print('bin KB', round(len(data) / 1024))
