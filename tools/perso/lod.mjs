/* Niveaux de détail des personnages : pour chaque pièce, des listes de triangles de plus en plus courtes sur les mêmes sommets
   (meshoptimizer, licence MIT ; sert à la fabrication seulement). Appelé par fabriquer.py : node lod.mjs <meshoptimizer> <entrée.json> <sortie.json> */
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
const [, , pkg, inp, out] = process.argv, { MeshoptSimplifier: S } = await import(pathToFileURL(path.resolve(pkg, 'meshopt_simplifier.js')));
await S.ready;
const res = {};
for (const [name, m] of Object.entries(JSON.parse(fs.readFileSync(inp, 'utf8')))) {
  const ix = new Uint32Array(m.ix), pos = new Float32Array(m.pos), at = new Float32Array(m.at), k = m.at.length / (m.pos.length / 3);
  res[name] = m.lod.map((r) => { const n = Math.floor(ix.length * r / 3) * 3, [q] = S.simplifyWithAttributes(ix, pos, 3, at, k, new Array(k).fill(m.w || 0.3), null, n, 0.06, m.open ? ['Prune'] : []); return Array.from(q); });
  console.log(name.padEnd(12), m.pos.length / 3, 'sommets', ix.length / 3, '->', res[name].map((x) => x.length / 3).join(', '), 'triangles');
}
fs.writeFileSync(out, JSON.stringify(res));
