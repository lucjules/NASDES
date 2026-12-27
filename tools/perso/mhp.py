"""Lecture des fichiers .pack du paquet npm « ara3d-data » (données MakeHuman, licence CC0)."""
import gzip
import json
import os

import numpy as np

TYPES = dict(Uint32Array='<u4', Float32Array='<f4', Uint8Array='u1', Uint16Array='<u2')


def load(root, name):
    b = gzip.decompress(open(os.path.join(root, name + '.pack'), 'rb').read())
    n = int.from_bytes(b[4:8], 'little')
    h = json.loads(b[8:8 + n].decode())
    o = 8 + n
    return h['meta'], {a['name']: np.frombuffer(b, TYPES[a['type']], a['length'], o + a['offset']) for a in h['arrays']}


class Targets:
    """Déformations du corps : t['nom'] → (sommets, 3), en décimètres."""
    def __init__(self, root, nv):
        self.m, self.a = load(root, 'targets')
        self.nv = nv

    def __getitem__(self, name):
        s, n, k = self.m['targets'][name]
        idx = np.cumsum(self.a['idx'][s:s + n].astype(np.int64)) & 0xffff          # écarts d'un sommet au suivant
        out = np.zeros((self.nv, 3))
        for c, ax in enumerate('xyz'):
            v = (self.a[ax + 'hi'][s:s + n].astype(np.uint16) << 8) | self.a[ax + 'lo'][s:s + n]
            out[idx, c] = np.cumsum(v.astype(np.int64)).astype(np.uint16).astype(np.int16) * k
        return out
