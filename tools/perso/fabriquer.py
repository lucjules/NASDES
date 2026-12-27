#!/usr/bin/env python3
"""Fabrique perso/corps.bin et perso/*.webp : le corps humain commun à tous les personnages (js/06g-perso.js, docs/PERSONNAGES.md).

    npm pack ara3d-data meshoptimizer        (données : MakeHuman, licence CC0 ; meshoptimizer : MIT, sert à la fabrication seulement)
    python3 tools/perso/fabriquer.py <dossier assets d'ara3d-data> <dossier package de meshoptimizer>      (numpy et Pillow)

À relancer seulement pour changer le corps lui-même : le jeu lit les fichiers produits, qui sont dans le dépôt.
Unités de sortie : mètres, y vers le haut, visage vers +z, la gauche du personnage vers +x.
"""
import gzip
import json
import os
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image, ImageFilter

from mhp import Targets, load

SRC, MESHOPT = sys.argv[1], sys.argv[2]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'perso')
NB = 13380          # sommets du corps (au-delà : repères invisibles de MakeHuman)
os.makedirs(OUT, exist_ok=True)

meta, base = load(SRC, 'base')
P0 = base['positions'].reshape(-1, 3).astype(float)
F = base['faceVerts'].reshape(-1, 4).astype(int)
FU = base['faceUVs'].reshape(-1, 4).astype(int)
UV = base['uvs'].reshape(-1, 2).astype(float)
T = Targets(SRC, len(P0))

# ------------------------------------------------------------------ squelette
BONES = ['hips', 'sp1', 'sp2', 'chest', 'neck', 'head', 'eyeL', 'eyeR']
PARENT = {'hips': '', 'sp1': 'hips', 'sp2': 'sp1', 'chest': 'sp2', 'neck': 'chest', 'head': 'neck', 'eyeL': 'head', 'eyeR': 'head'}
JOINT = {'hips': 'root', 'sp1': 'spine05', 'sp2': 'spine03', 'chest': 'spine02', 'neck': 'neck01', 'head': 'head', 'eyeL': 'eye.L', 'eyeR': 'eye.R'}
for s in 'LR':
    for b, p, j in [('clav', 'chest', 'clavicle'), ('arm', 'clav', 'upperarm01'), ('fore', 'arm', 'lowerarm01'), ('twist', 'fore', 'lowerarm02'), ('hand', 'fore', 'wrist'),
                    ('leg', 'hips', 'upperleg01'), ('shin', 'leg', 'lowerleg01'), ('foot', 'shin', 'foot'), ('toe', 'foot', 'toe2-1')]:
        BONES.append(b + s)
        PARENT[b + s] = p + ('' if p in ('chest', 'hips') else s)
        JOINT[b + s] = j + '.' + s
    for f in range(1, 6):
        for k in range(1, 4):
            n = 'f%d%d%s' % (f, k, s)
            BONES.append(n)
            PARENT[n] = 'hand' + s if k == 1 else 'f%d%d%s' % (f, k - 1, s)
            JOINT[n] = 'finger%d-%d.%s' % (f, k, s)
BI = {b: i for i, b in enumerate(BONES)}


def bone_of(n):
    s = n[-1] if n[-2:] in ('.L', '.R') else ''
    r = n[:-2] if s else n
    if r in ('root', 'pelvis'): return 'hips'
    if r in ('spine05', 'spine04'): return 'sp1'
    if r == 'spine03': return 'sp2'
    if r in ('spine02', 'spine01', 'breast'): return 'chest'
    if r.startswith('neck'): return 'neck'
    if r in ('clavicle', 'shoulder01'): return 'clav' + s
    if r.startswith('upperarm'): return 'arm' + s
    if r == 'lowerarm01': return 'fore' + s
    if r == 'lowerarm02': return 'twist' + s
    if r == 'wrist' or r.startswith('metacarpal'): return 'hand' + s
    if r.startswith('finger'): return 'f' + r[6] + r[8] + s
    if r.startswith('upperleg'): return 'leg' + s
    if r.startswith('lowerleg'): return 'shin' + s
    if r == 'foot': return 'foot' + s
    if r.startswith('toe'): return 'toe' + s
    if r == 'eye': return 'eye' + s
    return 'head'


W0 = np.zeros((len(P0), len(BONES)))
for v in range(len(P0)):
    a, b = base['wOff'][v], base['wOff'][v + 1]
    for i in range(a, b):
        W0[v, BI[bone_of(meta['bones'][base['wBone'][i]]['name'])]] += base['wVal'][i]
W0[W0.sum(1) == 0, 0] = 1
W0 /= W0.sum(1)[:, None]
DOM = np.array([BONES[i] for i in W0.argmax(1)])

# ------------------------------------------------------------------ formes (écarts à l'homme adulte moyen)
AV = 'averagemuscle-averageweight'


def mac(sex, age, race='caucasian', mw=AV):
    return T['macrodetails/%s-%s-%s' % (race, sex, age)] + T['macrodetails/universal-%s-%s-%s' % (sex, age, mw)]


def tg(*names):
    return sum(k * T[n] for n, k in [(x if isinstance(x, tuple) else (x, 1)) for x in names])


MY = mac('male', 'young')
B = P0 + MY
fem, enf, vx = mac('female', 'young') - MY, mac('male', 'child') - MY, mac('male', 'old') - MY
SHAPES = {
    'femme': fem, 'enfant': enf, 'femmeEnfant': mac('female', 'child') - MY - fem - enf, 'vieux': vx, 'femmeVieux': mac('female', 'old') - MY - fem - vx,
    'gros': mac('male', 'young', mw='averagemuscle-maxweight') - MY, 'maigre': mac('male', 'young', mw='averagemuscle-minweight') - MY, 'muscle': mac('male', 'young', mw='maxmuscle-averageweight') - MY,
    'ventre': tg('stomach/stomach-pregnant-incr'), 'epaules': tg('torso/torso-vshape-incr'), 'afr': T['macrodetails/african-male-young'] - T['macrodetails/caucasian-male-young'], 'asi': T['macrodetails/asian-male-young'] - T['macrodetails/caucasian-male-young'],
}
DENSE = len(SHAPES)
SHAPES.update({
    'rond': tg('head/head-round'), 'carre': tg('head/head-square'), 'fin': tg('head/head-triangular'), 'joues': tg('head/head-fat-incr'), 'nezLarge': tg('nose/nose-scale-horiz-incr', 'nose/nose-width2-incr'), 'nezLong': tg('nose/nose-scale-vert-incr'),
    'nezBosse': tg('nose/nose-hump-incr'), 'nezPointe': tg('nose/nose-point-up'), 'menton': tg('chin/chin-prominent-incr'), 'machoire': tg('chin/chin-width-incr', 'chin/chin-bones-incr'), 'bouche': tg('mouth/mouth-scale-horiz-incr'),
    'levres': tg('mouth/mouth-upperlip-volume-incr', 'mouth/mouth-lowerlip-volume-incr'), 'yeux': tg('eyes/l-eye-scale-incr', 'eyes/r-eye-scale-incr'), 'sourcils': tg('eyebrows/eyebrows-trans-up'), 'oreilles': tg('ears/l-ear-scale-incr', 'ears/r-ear-scale-incr', 'ears/l-ear-wing-incr', 'ears/r-ear-wing-incr'),
    'pommettes': tg('cheek/l-cheek-bones-incr', 'cheek/r-cheek-bones-incr'), 'cou': tg('neck/neck-scale-horiz-incr', 'neck/neck-scale-depth-incr'),
})
NFACE = len(SHAPES)
E = 'expression/units/caucasian/'
SHAPES.update({          # expressions : jouées par la carte graphique
    'x_clin': tg(E + 'eye-left-closure', E + 'eye-right-closure'), 'x_sourire': tg(E + 'mouth-corner-puller', (E + 'mouth-upward-retraction', 0.2)), 'x_ouvre': tg(E + 'mouth-open'), 'x_haut': tg(E + 'eyebrows-left-up', E + 'eyebrows-right-up', E + 'eyebrows-left-extern-up', E + 'eyebrows-right-extern-up'),
    'x_fronce': tg(E + 'eyebrows-left-down', E + 'eyebrows-right-down'), 'x_triste': tg(E + 'mouth-depression', E + 'eyebrows-left-inner-up', E + 'eyebrows-right-inner-up'), 'x_effort': tg(E + 'mouth-retraction', E + 'nose-compression'), 'x_o': tg(E + 'mouth-pursing', (E + 'mouth-open', 0.35)),
})
KEYS = list(SHAPES)

# ------------------------------------------------------------------ base de sommets : tout le reste est calculé à partir d'elle
basis, bix = [], {}          # [position, écarts par forme]


def body_vert(i):
    if ('b', i) not in bix:
        bix[('b', i)] = len(basis)
        basis.append((B[i], [SHAPES[k][i] for k in KEYS]))
    return bix[('b', i)]


def add_rows(pos, deltas):
    o = len(basis)
    for i in range(len(pos)):
        basis.append((pos[i], [d[i] if d is not None else np.zeros(3) for d in deltas]))
    return o


PARTS, lodin = {}, {}


def corners(faces, uvs):
    """sommets uniques (point, uv) et triangles"""
    seen, V, tris = {}, [], []
    for f, u in zip(faces, uvs):
        q = []
        for a, b in zip(f, u):
            k = (int(a), round(float(b[0]), 5), round(float(b[1]), 5))
            if k not in seen:
                seen[k] = len(V)
                V.append(k)
            q.append(seen[k])
        tris.append((q[0], q[1], q[2]))
        if len(q) > 3 and q[3] != q[2] and q[3] != q[0]: tris.append((q[0], q[2], q[3]))
    return V, np.array(tris)


def topw(w):
    o = np.argsort(-w, axis=1)[:, :4]
    v = np.take_along_axis(w, o, 1)
    v = v / v.sum(1)[:, None]
    q = np.floor(v * 255 + 0.5).astype(int)
    q[:, 0] += 255 - q.sum(1)
    o[q == 0] = 0
    return o, q


def part(name, refs, rw, off, uv, tris, weights, lod, group=None, scale=None, open_=False, pos=None):
    """refs : (n, 1 ou 3) rangs dans la base ; rw : leurs poids ; off : décalage fixe (repère du corps)"""
    PARTS[name] = dict(refs=np.array(refs), rw=None if rw is None else np.array(rw), off=None if off is None else np.array(off), uv=np.array(uv), w=topw(weights), group=group, tris=tris, scale=scale)
    if pos is None:
        b = np.array([basis[i][0] for i in np.array(refs).ravel()]).reshape(len(refs), -1, 3)
        pos = b[:, 0] if rw is None else (b * np.array(rw)[:, :, None]).sum(1)
        if off is not None: pos = pos + off
    lodin[name] = dict(ix=np.array(tris).ravel().tolist(), pos=pos.ravel().round(5).tolist(), at=np.array(uv).ravel().round(5).tolist(), lod=lod, open=open_)


# ------------------------------------------------------------------ atlas de la peau (1024 × 1024) : visage à gauche, le reste à droite
SK = 1024
CROP = {'tete': ((0.615, 0.165, 1.0, 0.86), (0, 0, 640, 1024)), 'main': ((0.34, 0.80, 0.80, 1.0), (640, 0, 1024, 176)), 'bras': ((0.0, 0.0, 0.76, 0.29), (640, 176, 1024, 336)),
        'dedans': ((0.76, 0.86, 1.0, 1.0), (768, 528, 896, 656)), 'orbite': ((0.0, 0.34, 0.16, 0.48), (896, 528, 1024, 656))}
CELL = {'yeux': (640, 336, 1024, 432), 'sourcils': (640, 432, 832, 528), 'cils': (832, 432, 1024, 528), 'dents': (640, 528, 768, 656)}


def skin_uv(u, v):          # u, v : image d'origine, v vers le bas
    for k, ((a, b, c, d), (x0, y0, x1, y1)) in CROP.items():
        if a <= u <= c and b <= v <= d: return x0 + (u - a) / (c - a) * (x1 - x0), y0 + (v - b) / (d - b) * (y1 - y0)
    return None


def cell_uv(k, uv):
    x0, y0, x1, y1 = CELL[k]
    return np.stack([(x0 + uv[:, 0] * (x1 - x0)) / SK, 1 - (y0 + (1 - uv[:, 1]) * (y1 - y0)) / SK], 1)


def fd(f):
    return [DOM[i] for i in f]


neckJ = np.mean([B[i] for i in meta['joints']['neck01____head']], 0)
HEADG = {'head', 'neck', 'eyeL', 'eyeR'}
inside = {k: [] for k in ('tete', 'mainL', 'mainR', 'brasL', 'brasR')}
lost, bad = 0, []
for fi, f in enumerate(F):
    d, c = fd(f), B[f].mean(0)
    s = 'L' if c[0] > 0 else 'R'
    u = [skin_uv(UV[j][0], 1 - UV[j][1]) for j in FU[fi]]
    k = []
    if any(x in HEADG for x in d) or np.linalg.norm(c - neckJ) < 1.35: k.append('tete')
    if any(x.startswith(('hand', 'f')) and not x.startswith(('fore', 'foot')) for x in d) or (all(x.startswith(('twist', 'hand')) for x in d)): k.append('main' + s)
    if any(x.startswith(('arm', 'fore', 'twist')) for x in d):          # le bras nu commence sous la manche courte : il ne perce pas l'épaule
        a, b = (np.mean([B[i] for i in meta['joints'][j % s]], 0) for j in ('upperarm01.%s____head', 'lowerarm01.%s____head'))
        if min((B[i] - a) @ (b - a) for i in f) > 0.36 * ((b - a) @ (b - a)): k.append('bras' + s)
    if not k: continue
    if any(x is None for x in u):
        lost += 1
        bad.append((k[0], [(round(float(UV[j][0]), 2), round(float(1 - UV[j][1]), 2)) for j in FU[fi]][0]))
        continue
    for q in k: inside[q].append((f, [(a / SK, 1 - b / SK) for a, b in u]))
print('faces sans image :', lost, bad[::40])
for k, L in inside.items():
    V, tr = corners([x[0] for x in L], [x[1] for x in L])
    part(k, [[body_vert(v[0])] for v in V], None, None, [v[1:] for v in V], tr, W0[[v[0] for v in V]], [0.4, 0.13] if k == 'tete' else [0.35, 0.1])

# ------------------------------------------------------------------ pièces d'origine posées sur le visage : yeux, sourcils, cils, dents, cheveux ; chaussures


def proxy(name, sub=None):
    m, a = load(SRC, 'proxies/' + name)
    r, w, o = (a[k].reshape(-1, 3).astype(t) for k, t in (('refs', int), ('weights', float), ('offsets', float)))
    f, fu, uv = a['faceVerts'].reshape(-1, 4).astype(int), a['faceUVs'].reshape(-1, 4).astype(int), a['uvs'].reshape(-1, 2).astype(float)
    return m, r, w, o, f, fu, uv


def pscale(m, X):
    return np.array([abs(X[p][i] - X[q][i]) / d for i, (p, q, d) in enumerate(m['scale'])])


def add_proxy(part_name, src, lod, uvf, keep=None):
    m, r, w, o, f, fu, uv = proxy(src)
    if keep is not None:
        c = np.array([f[i] for i in range(len(f)) if keep(i, f, r)])
        ku = np.array([fu[i] for i in range(len(f)) if keep(i, f, r)])
        f, fu = c, ku
    V, tr = corners(f, uvf(uv)[fu])
    vi = np.array([v[0] for v in V])
    ww = (W0[r[vi]] * np.abs(w[vi])[:, :, None]).sum(1)
    refs = [[body_vert(j) for j in r[i]] for i in vi]
    S = [[body_vert(p), body_vert(q), d] for p, q, d in m['scale']]
    pos = (B[r[vi]] * w[vi][:, :, None]).sum(1) + o[vi] * pscale(m, B)
    part(part_name, refs, w[vi], o[vi], [v[1:] for v in V], tr, ww / ww.sum(1)[:, None], lod, scale=S, open_=True, pos=pos)


add_proxy('yeux', 'eyes_low-poly', [1, 0.6], lambda uv: cell_uv('yeux', np.stack([uv[:, 0] / 4, uv[:, 1]], 1)))
add_proxy('sourcils', 'eyebrows_eyebrow001', [1, 0.5], lambda uv: cell_uv('sourcils', uv))
add_proxy('cils', 'eyelashes_eyelashes01', [0.6, 0.3], lambda uv: cell_uv('cils', uv))
add_proxy('dents', 'teeth_teeth_base', [0.15, 0.08, 0.05], lambda uv: cell_uv('dents', uv))
HAIR = {'court': 'short01', 'epais': 'short02', 'ras': 'short04', 'afro': 'afro01', 'peigne': 'culturalibre_hair_02', 'queue': 'ponytail01', 'chignon': 'rehmanpolanski_hair_bun_brown', 'long': 'long01'}
for k, n in HAIR.items():
    add_proxy('ch_' + k, 'hair_' + n, [0.45, 0.15], lambda uv: uv)

# ------------------------------------------------------------------ vêtement : la peau du corps, lissée et gonflée ; combinaison, chemise, jean… sont la même coupe, peinte autrement
AT = 1024
ISL = {'buste': (0, 0, 1024, 448), 'manche': (0, 448, 384, 1024), 'jambe': (384, 448, 832, 1024), 'gant': (832, 448, 1024, 640), 'col': (832, 640, 1024, 704), 'pied': (832, 704, 1024, 896)}
TORSO = {'hips', 'sp1', 'sp2', 'chest', 'clavL', 'clavR'}
J = {k: np.mean([B[i] for i in v], 0) for k, v in meta['joints'].items()}


def zone(i):
    d = DOM[i]
    if d in TORSO: return 'buste'
    if d.startswith(('arm', 'fore', 'twist')): return 'manche' + d[-1]
    if d.startswith(('leg', 'shin')): return 'jambe' + d[-1]
    if d == 'neck': return 'cou'
    return ''


Z = [zone(i) for i in range(NB)]
nk0, nk1 = J['neck01____head'], J['head____head']
nax = (nk1 - nk0) / np.linalg.norm(nk1 - nk0)
nlen = np.linalg.norm(nk1 - nk0)
gf = []
for f in F:
    if f.max() >= NB: continue
    z = [Z[i] for i in f]
    if any(q == '' for q in z): continue
    if any(q == 'cou' for q in z) and max((B[i] - nk0) @ nax for i in f) > 0.5 * nlen: continue
    gf.append(f)
gf = np.array(gf)
gv = np.unique(gf)
g2 = {v: i for i, v in enumerate(gv)}
gf = np.array([[g2[v] for v in f] for f in gf])
n = len(gv)
nb = [set() for _ in range(n)]
ec = {}
for f in gf:
    for i in range(4):
        a, b = f[i], f[(i + 1) % 4]
        nb[a].add(b)
        nb[b].add(a)
        ec[(min(a, b), max(a, b))] = ec.get((min(a, b), max(a, b)), 0) + 1
edge = [set() for _ in range(n)]
for (a, b), c in ec.items():
    if c == 1:
        edge[a].add(b)
        edge[b].add(a)
S = np.zeros((n, n))
for i in range(n):
    q = list(edge[i] or nb[i])
    S[i, q] = 1 / len(q)
S = 0.45 * np.eye(n) + 0.55 * S
M = np.linalg.matrix_power(S, 14)          # quatorze passes de lissage : la tenue ne montre ni muscles ni nombril
# la poitrine et le haut des épaules sont tendus davantage : le tissu passe d'un relief à l'autre sans le mouler
_p = B[gv]
_ch = np.exp(-(((_p[:, 1] - 4.55) / 1.3) ** 4)) * np.clip(_p[:, 2] / 0.5, 0, 1) * np.clip((1.9 - abs(_p[:, 0])) / 0.5, 0, 1)
_sh = sum(np.exp(-(((_p - J['upperarm01.%s____head' % q]) ** 2).sum(1) / 0.9 ** 2)) for q in 'LR')
_hb = np.exp(-(((_p - [0, J['upperleg01.L____head'][1] - 0.3, 1.0]) / [0.9, 1.0, 1.0]) ** 2).sum(1)) * (_p[:, 2] > 0)          # le bas du ventre
_k = np.clip(np.maximum(np.maximum(_ch * 1.2, _sh * 0.8), _hb * 1.3), 0, 1)[:, None]
M = (1 - _k) * M + _k * np.linalg.matrix_power(S, 70)


def quadnorm(X, f):
    N = np.zeros_like(X)
    c = np.cross(X[f[:, 2]] - X[f[:, 0]], X[f[:, 3]] - X[f[:, 1]])
    for i in range(4): np.add.at(N, f[:, i], c)
    return N / (np.linalg.norm(N, axis=1)[:, None] + 1e-12)


X0 = B[gv]
Xs = M @ X0
N = quadnorm(Xs, gf)
zs = np.array([Z[i] for i in gv])
WG = M @ W0[gv]
WG /= WG.sum(1)[:, None]


def along(p, a, b):
    d = b - a
    return float(np.clip((p - a) @ d / (d @ d), 0, 1.2))


clear, ample = np.zeros(n), np.zeros(n)
for i in range(n):
    z, p = zs[i], X0[i]
    if z == 'buste': clear[i], ample[i] = 0.10, 0.7
    elif z == 'cou': clear[i], ample[i] = 0.07, 0.15
    elif z.startswith('manche'):
        s = z[-1]
        t = along(p, J['upperarm01.%s____head' % s], J['lowerarm01.%s____head' % s])
        u = along(p, J['lowerarm01.%s____head' % s], J['wrist.%s____head' % s])
        clear[i], ample[i] = (0.11 + 0.03 * t if u <= 0 else 0.13 - 0.09 * u ** 3), 0.8 if u < 0.85 else 0.2
    else:
        s = z[-1]
        u = along(p, J['lowerleg01.%s____head' % s], J['foot.%s____head' % s])
        clear[i], ample[i] = 0.13 + 0.07 * min(u, 1), 1.0 if u < 0.9 else 0.75
need = np.maximum(clear, ((X0 - Xs) * N).sum(1) + 0.05)
soft = np.linalg.matrix_power(S, 3)
need = np.maximum(soft @ need, clear * 0.8)
need = (1 - _k[:, 0]) * need + _k[:, 0] * np.linalg.matrix_power(S, 30) @ need
off = N * need[:, None]
gdel = {k: M @ SHAPES[k][gv] for k in KEYS[:DENSE]}
gdel['epaules'] = gdel['epaules']
KEYS.insert(DENSE, 'ample')
for q in range(len(basis)): basis[q][1].insert(DENSE, np.zeros(3))
SHAPES_AMPLE = N * (soft @ ample)[:, None] * 0.16
g0 = add_rows(Xs + off, [gdel[k] if k in gdel else SHAPES_AMPLE if k == 'ample' else None for k in KEYS])

# coordonnées de la toile peinte : on enroule chaque pièce autour de son axe
TOP, BOT = nk0 + nax * 0.12 * nlen, min(X0[zs == 'buste'][:, 1])
rc = np.random.RandomState(4)


def wrap(p, kind, s):
    """→ (u 0..1 autour, v 0..1 du haut vers le bas)"""
    if kind == 'buste':
        cz = np.interp(p[1], [BOT, J['spine05____head'][1], J['spine02____head'][1], TOP[1]], [0.05, 0.12, -0.15, -0.28])
        a = np.arctan2(p[0], p[2] - cz)          # 0 devant, + vers sa gauche ; couture sous le bras gauche… le devant à u = 0,25, le dos à 0,75
        return ((a / (2 * np.pi) + 0.25) % 1), (TOP[1] - p[1]) / (TOP[1] - BOT)
    if kind == 'manche':
        A, K, H = (J[j % s] for j in ('upperarm01.%s____head', 'lowerarm01.%s____head', 'wrist.%s____head'))
        l1, l2 = np.linalg.norm(K - A), np.linalg.norm(H - K)
        t1 = (p - A) @ (K - A) / l1
        t = t1 if t1 < l1 else l1 + max(0, (p - K) @ (H - K) / l2)
        ax, o = ((K - A) / l1, A) if t1 < l1 else ((H - K) / l2, K)
        v = (t + 0.9) / (l1 + l2 + 0.9)
        ref = np.array([0, 1.0, 0])          # dessus du bras : au milieu de la toile
    else:
        A, K, H = (J[j % s] for j in ('upperleg01.%s____head', 'lowerleg01.%s____head', 'foot.%s____head'))
        l1, l2 = np.linalg.norm(K - A), np.linalg.norm(H - K)
        t1 = (p - A) @ (K - A) / l1
        ax, o = ((K - A) / l1, A) if t1 < l1 else ((H - K) / l2, K)
        t = t1 if t1 < l1 else l1 + max(0, (p - K) @ (H - K) / l2)
        v = (t + 1.0) / (l1 + l2 + 1.6)
        ref = np.array([1.0 if s == 'L' else -1.0, 0, 0])          # dehors de la jambe : au milieu
    r = p - o - ax * ((p - o) @ ax)
    e = ref - ax * (ref @ ax)
    e /= np.linalg.norm(e)
    a = np.arctan2(np.cross(ax, e) @ r, e @ r)
    return (0.5 - a / (2 * np.pi)) % 1, v


Xg = Xs + off
GF, GU, GG = [], [], []
FSEL = []
for f in gf:
    z = [zs[i] for i in f]
    c = Xg[f].mean(0)
    s = 'L' if c[0] > 0 else 'R'
    k = 'col' if 'cou' in z and (c - nk0) @ nax > 0.1 * nlen else 'buste' if sum(q in ('buste', 'cou') for q in z) >= 2 else 'manche' if any(q.startswith('manche') for q in z) else 'jambe'
    x0, y0, x1, y1 = ISL[k]
    if k == 'col':
        q = [((np.arctan2(Xg[i][0] - nk0[0], Xg[i][2] - nk0[2]) / (2 * np.pi) + 0.5) % 1, np.clip(((Xg[i] - nk0) @ nax / nlen - 0.0) / 0.5, 0, 1)) for i in f]
        q = [(u, 1 - v) for u, v in q]
    else: q = [wrap(Xg[i], k, s) for i in f]
    m0 = max(u for u, _ in q)
    q = [(u + 1 if m0 - u > 0.5 else u, v) for u, v in q]
    if m0 - min(u for u, _ in q) < 0 or max(u for u, _ in q) > 1.02: q = [(min(u, 1.0), v) for u, v in q]
    GF.append(f)
    GU.append([(((x0 + 3 + np.clip(u, 0, 1) * (x1 - x0 - 6)) / AT), 1 - (y0 + 3 + np.clip(v, 0, 1) * (y1 - y0 - 6)) / AT) for u, v in q])
    if k == 'manche': g = 1 if np.mean([v for _, v in q]) < 0.40 else 2
    else: g = {'buste': 0, 'jambe': 3, 'col': 4}[k]
    GG.append(g)
GNAME = ['buste', 'manche1', 'manche2', 'pantalon', 'col']
for g, nm in enumerate(GNAME):
    sel = [i for i in range(len(GF)) if GG[i] == g]
    V, tr = corners([GF[i] for i in sel], [GU[i] for i in sel])
    vi = np.array([v[0] for v in V])
    part('v_' + nm, [[g0 + i] for i in vi], None, None, [v[1:] for v in V], tr, WG[vi], [0.45, 0.14])

# gants : la main, un peu gonflée, vue de dessus et de dessous dans la même case
for s in 'LR':
    L = [f for f in F if f.max() < NB and all(DOM[i][-1] == s and DOM[i].startswith(('hand', 'twist', 'f1', 'f2', 'f3', 'f4', 'f5')) for i in f)]
    H, M3 = J['wrist.%s____head' % s], J['finger3-1.%s____head' % s]
    L = [f for f in L if (B[f].mean(0) - H) @ (M3 - H) / np.linalg.norm(M3 - H) > -0.62]
    vs = np.unique(L)
    q = {v: i for i, v in enumerate(vs)}
    fl = np.array([[q[v] for v in f] for f in L])
    y = (M3 - H) / np.linalg.norm(M3 - H)
    x = J['finger2-1.%s____head' % s] - J['finger5-1.%s____head' % s]
    x -= y * (x @ y)
    x /= np.linalg.norm(x)
    Nn = quadnorm(B[vs], fl)
    back = np.cross(x, y) * (1 if s == 'R' else -1)          # vers le dos de la main
    x0, y0, x1, y1 = ISL['gant']
    uv = []
    for f in fl:
        up = (Nn[f].mean(0) @ back) > 0
        uv.append([((x0 + 3 + (0.25 + (0 if up else 0.5) + np.clip((B[vs[i]] - H) @ x / 2.3, -0.24, 0.24)) * (x1 - x0 - 6)) / AT, 1 - (y0 + 3 + np.clip(((B[vs[i]] - H) @ y + 0.65) / 2.9, 0, 1) * (y1 - y0 - 6)) / AT) for i in f])
    cuff = np.clip(1 - ((B[vs] - H) @ y + 0.1) / 0.35, 0, 1)
    go = Nn * (0.028 + 0.10 * cuff)[:, None]
    gg = add_rows(B[vs] + go, [SHAPES[k][vs] if k in SHAPES else None for k in KEYS[:DENSE]] + [None] * (len(KEYS) - DENSE))
    V, tr = corners(fl, np.array(uv))
    vi = np.array([v[0] for v in V])
    part('gant' + s, [[gg + i] for i in vi], None, None, [v[1:] for v in V], tr, W0[vs[vi]], [0.35, 0.1])

# chaussures : bottine fine (pilote) et chaussure montante de travail
for nm, src, row in (('bottine', 'shoes_shoes02', 0), ('godillot', 'shoes_shoes03', 1)):
    m, r, w, o, f, fu, uv = proxy(src)
    X = lambda A: (A[r] * w[:, :, None]).sum(1) + o * pscale(m, A)
    x0, y0, x1, y1 = ISL['pied']
    uvc = np.stack([(x0 + 2 + (uv[:, 0] * 0.5 + 0.5 * row) * (x1 - x0 - 4)) / AT, 1 - (y0 + 2 + (1 - uv[:, 1]) * (y1 - y0 - 4)) / AT], 1)
    XB = X(B)
    g = add_rows(XB, [X(B + SHAPES[k]) - XB if k in SHAPES else None for k in KEYS[:DENSE]] + [None] * (len(KEYS) - DENSE))
    V, tr = corners(f, uvc[fu])
    vi = np.array([v[0] for v in V])
    ww = (W0[r[vi]] * np.abs(w[vi])[:, :, None]).sum(1)
    part(nm, [[g + i] for i in vi], None, None, [v[1:] for v in V], tr, ww / ww.sum(1)[:, None], [0.4, 0.12])

# articulations
JN = [JOINT[b] + '____head' for b in BONES] + ['finger%d-3.%s____tail' % (f, s) for s in 'LR' for f in range(1, 6)]
j0 = add_rows([np.mean([B[i] for i in meta['joints'][k]], 0) for k in JN], [[np.mean([SHAPES[k][i] for i in meta['joints'][q]], 0) for q in JN] if k in SHAPES else None for k in KEYS])

# ------------------------------------------------------------------ niveaux de détail
with tempfile.TemporaryDirectory() as td:
    json.dump(lodin, open(td + '/i.json', 'w'))
    subprocess.check_call(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lod.mjs'), MESHOPT, td + '/i.json', td + '/o.json'])
    LOD = json.load(open(td + '/o.json'))

# ------------------------------------------------------------------ écriture : un en-tête JSON, puis des nombres ; le tout compressé (gzip)
blobs, pos_ = [], 0


def put(a, dt, plane=0):
    """plane : écarts d'une ligne à la suivante puis octets forts et faibles séparés (se compresse deux fois mieux)"""
    global pos_
    a = np.asarray(a)
    if plane:
        q = a.reshape(-1, plane).astype(np.int64)
        d = np.diff(q, axis=0, prepend=np.zeros((1, plane), int)).T.ravel()
        z = ((d << 1) ^ (d >> 63)).astype(np.uint32)
        assert z.max() < 65536
        b = (z & 255).astype('u1').tobytes() + (z >> 8).astype('u1').tobytes()
        r = [pos_, len(z), plane]
    else:
        b = a.astype(dt).tobytes()
        r = [pos_, a.size]
    b += b'\0' * (-len(b) % 4)
    blobs.append(b)
    pos_ += len(b)
    return r


Q = 0.1 / 8192          # pas des positions : 0,012 mm ; des écarts : 0,2 mm
QD = 0.0002
BP = np.array([b[0] for b in basis]) * 0.1
head = dict(v=1, n=len(basis), q=Q, qd=QD, bones=BONES, parent=[BI.get(PARENT[b], -1) for b in BONES], joints=j0, keys=KEYS, dense=DENSE + 1, face=NFACE + 1)
head['pos'] = put(np.rint(BP / 0.0001), None, 3)
head['qp'] = 0.0001
head['del'] = []
for k in range(len(KEYS)):
    D = np.rint(np.array([b[1][k] for b in basis]) * 0.1 / QD).astype(int)
    ix = np.nonzero(np.abs(D).max(1) > 0)[0]
    if len(ix) > 0.7 * len(D): head['del'].append(dict(d=put(D, None, 3)))
    else: head['del'].append(dict(i=put(ix, None, 1), d=put(D[ix], None, 3)))
head['parts'] = {}
for k, p in PARTS.items():
    h = dict(n=len(p['refs']), refs=put(p['refs'], None, p['refs'].shape[1]), k=int(p['refs'].shape[1]), uv=put(np.rint(p['uv'] * 16384), None, 2), si=put(p['w'][0], 'u1'), sw=put(p['w'][1], 'u1'))
    if p['rw'] is not None: h['rw'] = put(np.clip(np.rint(p['rw'] * 8192), -32768, 32767), '<i2')
    if p['off'] is not None: h['off'] = put(np.rint(p['off'] * 0.1 / 0.00005), None, 3)
    if p['scale']: h['scale'] = [[a, b, round(d * 0.1, 6)] for a, b, d in p['scale']]
    h['lod'] = [put(np.array(t).ravel(), None, 3) for t in ([] if k == 'dents' else [p['tris']]) + LOD[k]]
    head['parts'][k] = h
head['isl'] = ISL
hj = json.dumps(head, separators=(',', ':')).encode()
hj += b' ' * (-(len(hj) + 8) % 4)
raw = b'OVP1' + len(hj).to_bytes(4, 'little') + hj + b''.join(blobs)
gz = gzip.compress(raw, 9, mtime=0)
open(os.path.join(OUT, 'corps.bin'), 'wb').write(gz)
print('base', len(basis), 'sommets ; corps.bin', len(raw) // 1024, 'Ko, compressé', len(gz) // 1024, 'Ko')

# ------------------------------------------------------------------ images
TX = os.path.join(SRC, 'textures')


def img(n):
    return Image.open(os.path.join(TX, n))


EYES = ['brown', 'blue', 'green', 'darkbrown']
SKINS = {'clair': 'young_caucasian_male', 'claire': 'young_caucasian_female', 'noir': 'young_african_male', 'noire': 'young_african_female', 'asie': 'young_asian_male', 'asief': 'young_asian_female', 'age': 'old_caucasian_male', 'agee': 'old_caucasian_female'}
for k, n_ in SKINS.items():
    im = img('skin_%s%s.jpg' % (n_, '' if k in ('clair', 'noir', 'asie', 'age') else '_bare')).convert('RGB')
    A = Image.new('RGBA', (SK, SK), (128, 128, 128, 255))
    for (a, b, c, d), (x0, y0, x1, y1) in CROP.values():
        A.paste(im.crop((int(a * im.width), int(b * im.height), int(c * im.width), int(d * im.height))).resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))
    x0, y0, x1, y1 = CELL['yeux']
    for i, e in enumerate(EYES): A.paste(img('eyes_%s.png' % e).convert('RGB').resize((96, 96), Image.LANCZOS), (x0 + i * 96, y0))
    for c, f in (('sourcils', 'eyebrows_eyebrow001.png'), ('cils', 'eyelashes_eyelashes01.png'), ('dents', 'teeth_teeth_base.png')):
        x0, y0, x1, y1 = CELL[c]
        q = img(f).convert('RGBA').resize((x1 - x0, y1 - y0), Image.LANCZOS)
        if c != 'dents':
            al = q.getchannel('A').point(lambda v: min(255, int(v * 1.5)))
            q = Image.merge('RGBA', [Image.new('L', q.size, 255)] * 3 + [al])
        A.paste(q, (x0, y0))
    A.save(os.path.join(OUT, 'peau-%s.webp' % k), quality=84, alpha_quality=80, method=6)
for k, n_ in HAIR.items():
    f = 'hair_%s_dye' % n_
    q = Image.open(os.path.join(TX, f + ('.png' if os.path.exists(os.path.join(TX, f + '.png')) else '.jpg'))).convert('RGBA').resize((512, 512), Image.LANCZOS)
    a = np.array(q).astype(float)          # la couleur des mèches déborde sous le vide : pas de liseré clair au bord
    w = np.clip((a[..., 3:] - 150) / 100, 0, 1)
    c = a[..., :3].mean(2, keepdims=True)
    num, den = c * w, w.copy()
    for r in (1, 2, 4, 8, 16, 32):
        for ax in (0, 1): num, den = (sum(np.roll(z, d * r, ax) for d in (-1, 0, 1)) / 3 for z in (num, den))
        fill = num / np.maximum(den, 1e-6)
        ok = den > 0.02
        c = np.where(w >= 1, c, np.where(ok, c * w + fill * 0.8 * (1 - w), c))
        num, den = c * np.maximum(w, ok), np.maximum(w, ok).astype(float)
        w = np.maximum(w, ok)
    q = Image.fromarray(np.dstack([np.repeat(c, 3, 2), a[..., 3]]).clip(0, 255).astype('u1'), 'RGBA')
    q.save(os.path.join(OUT, 'cheveux-%s.webp' % k), quality=80, alpha_quality=85, method=6, exact=True)
A = Image.new('L', (512, 512))
for i, f in enumerate(('outfit_shoes02.jpg', 'outfit_shoes03.jpg')): A.paste(img(f).convert('L').resize((256, 512), Image.LANCZOS), (i * 256, 0))
A.save(os.path.join(OUT, 'chaussures.webp'), quality=80, method=6)

# ------------------------------------------------------------------ plis du tissu : un relief peint dans la toile du vêtement (bleu = à plat)
from PIL import ImageDraw

R = np.random.RandomState(11)
Hm = np.zeros((AT, AT))


def strokes(isl, L, amp, blur, width):
    """L : (u, v, longueur, pente en degrés) ; un trait clair = une bosse, un trait sombre à côté = le creux"""
    global Hm
    x0, y0, x1, y1 = isl
    w, h = x1 - x0, y1 - y0
    im = Image.new('L', (w * 3, h), 128)
    d = ImageDraw.Draw(im)
    for u, v, ln, an in L:
        a = np.radians(an)
        cu = R.uniform(-0.25, 0.25)
        for sx in (0, 1, 2):
            p = [((u + sx) * w + ln * k * np.cos(a), v * h + ln * k * np.sin(a) + cu * ln * (k * k * 4 - 1) * 0.5) for k in np.linspace(-0.5, 0.5, 9)]
            d.line(p, fill=255, width=width)
            d.line([(x, y + width * 1.5) for x, y in p], fill=0, width=width)
    im = im.crop((w, 0, 2 * w, h)).filter(ImageFilter.GaussianBlur(blur))
    Hm[y0:y1, x0:x1] += (np.asarray(im).astype(float) / 128 - 1) * amp


def many(n, us, vs, ln, an):
    return [(R.uniform(*us), np.clip(R.normal(vs[0], vs[1]), 0.02, 0.98), R.uniform(*ln), R.normal(*an)) for _ in range(n)]


for reps in range(2):
    m = ISL['manche']
    strokes(m, many(16, (0, 1), (0.53, 0.05), (60, 150), (0, 14)), 2.4, 4, 6)          # coude
    strokes(m, many(12, (0, 1), (0.9, 0.05), (90, 220), (0, 7)), 2.2, 4, 6)          # poignet
    strokes(m, many(12, (0, 1), (0.24, 0.09), (70, 170), (0, 32)), 2.0, 5, 8)          # épaule, aisselle
    strokes(m, many(14, (0, 1), (0.6, 0.25), (40, 120), (0, 38)), 1.0, 5, 6)
    j = ISL['jambe']
    strokes(j, many(16, (0, 1), (0.5, 0.05), (60, 170), (0, 14)), 2.4, 4, 7)          # genou
    strokes(j, many(16, (0, 1), (0.93, 0.05), (110, 260), (0, 6)), 2.8, 4, 7)          # le pantalon tombe sur la chaussure
    strokes(j, many(14, (0, 1), (0.08, 0.05), (80, 190), (0, 28)), 2.2, 5, 8)          # hanche
    strokes(j, many(18, (0, 1), (0.6, 0.26), (50, 150), (0, 45)), 1.0, 5, 7)
    b = ISL['buste']
    strokes(b, many(26, (0, 1), (0.62, 0.05), (70, 200), (0, 10)), 2.4, 4, 7)          # taille
    strokes(b, many(14, (0, 1), (0.94, 0.05), (80, 170), (0, 30)), 1.8, 5, 8)
    strokes(b, [(R.choice([0.0, 0.5]) + R.normal(0, 0.05), R.uniform(0.2, 0.42), R.uniform(70, 150), R.normal(0, 40)) for _ in range(16)], 2.2, 5, 8)          # sous les bras
    strokes(b, many(22, (0, 1), (0.4, 0.2), (60, 180), (0, 50)), 0.9, 7, 9)
    strokes(ISL['gant'], many(16, (0, 1), (0.35, 0.2), (10, 40), (0, 20)), 0.8, 2, 3)
grain = R.normal(0, 1, (AT, AT))
grain = np.asarray(Image.fromarray(((grain * 20) + 128).clip(0, 255).astype('u1')).filter(ImageFilter.GaussianBlur(0.8))).astype(float) / 128 - 1
Hm += grain * 0.7
gx, gy = np.gradient(Hm, axis=1), np.gradient(Hm, axis=0)
nz = 1 / np.sqrt(gx * gx + gy * gy + 1)
A = np.stack([-gx * nz, gy * nz, nz], 2)
Image.fromarray(((A * 0.5 + 0.5) * 255).round().clip(0, 255).astype('u1')).save(os.path.join(OUT, 'plis.webp'), quality=88, method=6)
