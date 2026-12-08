#!/usr/bin/env python3
# ROAD TO HER: real street furniture for the Fresno map (Level 1002) from Mapillary map features (CC-BY-SA 4.0).
# Owner 2026-12-08 4:34 AM PT: place every pole, light, sign and driveway where it really is; playable by cheat code ICE CREAM.
# Input: a Mapillary Graph API pull (map_features over data/fresno-map.json bounds, coords already in game metres: x east, z north,
# origin N Van Ness Blvd at Shields Ave). The pull and the API token stay OUTSIDE the repo. Usage:
#   python3 tools/gen-fresno-street.py /path/to/fresno-mly.json
# Output: assets/data/fresno-street.json  { cls: { name: [x*10, z*10, (yaw*100)] ... } } flat int arrays.
import json, math, sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); DEV = os.path.dirname(HERE)
raw = json.load(open(sys.argv[1])); mp = json.load(open(os.path.join(DEV, 'assets/data/fresno-map.json')))
def cls(v):
    if v == 'object--support--utility-pole': return 'pole'
    if v == 'object--street-light': return 'light'
    if v.startswith('object--traffic-light--general'): return 'tlight'
    if v == 'regulatory--stop--g1': return 'stop'
    if v == 'object--fire-hydrant': return 'hydrant'
    if v == 'object--mailbox': return 'mailbox'
    if v == 'object--bench': return 'bench'
    if v == 'object--trash-can': return 'bin'
    if v == 'object--manhole': return 'manhole'
    if v == 'construction--flat--driveway': return 'drive'
    if v in ('object--traffic-sign--front', 'object--traffic-sign--direction-front') or v.startswith(('regulatory--', 'warning--', 'information--', 'complementary--')): return 'sign'
    return None
DEDUP = {'pole': 2.0, 'light': 2.0, 'tlight': 4.0, 'stop': 3.0, 'hydrant': 2.0, 'mailbox': 1.5, 'bench': 2.0, 'bin': 1.2, 'manhole': 2.0, 'drive': 5.0, 'sign': 2.0}
# road segments grid (drivable roads only) for pushing things off the asphalt and orienting driveways
SKIP = {'footway', 'path', 'steps', 'cycleway', 'track', 'pedestrian', 'service'}
RG = 30; grid = {}
for rd in mp['roads']:
    if rd.get('c') in SKIP: continue
    p = rd['p']; hw = rd['w'] / 2
    for i in range(0, len(p) - 2, 2):
        s = (p[i], p[i+1], p[i+2], p[i+3], hw); L = math.hypot(s[2]-s[0], s[3]-s[1]); n = max(1, int(L / (RG/2)) + 1)
        for k in range(n + 1):
            x = s[0] + (s[2]-s[0])*k/n; z = s[1] + (s[3]-s[1])*k/n; grid.setdefault((int(x//RG), int(z//RG)), set()).add(s)
def nearest(x, z):
    best = None; bd = 1e9; kx, kz = int(x//RG), int(z//RG)
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            for s in grid.get((kx+i, kz+j), ()):
                ax, az, bx, bz, hw = s; dx, dz = bx-ax, bz-az; L2 = dx*dx+dz*dz or 1; t = max(0, min(1, ((x-ax)*dx+(z-az)*dz)/L2))
                px, pz = ax+dx*t, az+dz*t; d = math.hypot(x-px, z-pz)
                if d < bd: bd = d; best = (px, pz, hw, dx, dz)
    return bd, best
out = {k: [] for k in DEDUP}; cells = {k: {} for k in DEDUP}
x0, z0, x1, z1 = mp['bounds']
for f in raw['features'].values():
    c = cls(f['v'])
    if not c: continue
    x, z = f['xz']
    if not (x0 < x < x1 and z0 < z < z1): continue
    d, nb = nearest(x, z); yaw = 0.0
    if nb:
        px, pz, hw, dx, dz = nb; nx, nz = (x-px), (z-pz); nl = math.hypot(nx, nz)
        if nl < 1e-3: L = math.hypot(dx, dz) or 1; nx, nz, nl = -dz/L, dx/L, 1
        nx /= nl; nz /= nl
        if c == 'manhole':
            pass  # manholes live in the street
        elif c == 'drive':
            if d > hw + 25: continue
            off = hw + 3.0; x, z = px + nx*off, pz + nz*off; yaw = math.atan2(nx, nz)  # pad runs from the curb into the lot
        else:
            m = hw + (0.6 if c in ('pole', 'light', 'tlight', 'sign', 'stop', 'hydrant') else 0.9)
            if d < m: x, z = px + nx*m, pz + nz*m
            yaw = math.atan2(-nx, -nz)  # face the street
    r = DEDUP[c]; key = (int(x//r), int(z//r)); cc = cells[c]; dup = False
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            for (qx, qz) in cc.get((key[0]+i, key[1]+j), ()):
                if math.hypot(qx-x, qz-z) < r: dup = True; break
    if dup: continue
    cc.setdefault(key, []).append((x, z)); out[c] += [round(x*10), round(z*10), round(yaw*100)]
res = {'v': 1, 'attribution': 'Street-level detections © Mapillary contributors (CC-BY-SA 4.0)', 'stride': 3, 'cls': out}
dst = os.path.join(DEV, 'assets/data/fresno-street.json'); json.dump(res, open(dst, 'w'), separators=(',', ':'))
print({k: len(v)//3 for k, v in out.items()}, os.path.getsize(dst))
