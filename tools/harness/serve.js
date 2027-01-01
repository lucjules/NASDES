#!/usr/bin/env node
'use strict';
/* Petit serveur statique pour les bancs de test (aucune dépendance).
   Usage : node tools/harness/serve.js [port]   (8765 par défaut) — sert la racine du dépôt,
   ou le dossier OVALIA_ROOT s'il est donné (ex. une copie d'une version antérieure, pour comparer avant / après). */
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(process.env.OVALIA_ROOT || path.join(__dirname, '..', '..')), port = +process.argv[2] || 8765;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ovm': 'application/octet-stream', '.bin': 'application/octet-stream' };
/* OVALIA_RAPIDE=2 (lib.js) : le script de démarrage servi remplace d'abord la construction du décor par ses
   seules barrières, les seules pièces qui comptent dans la course (la page interdit les scripts écrits dans le HTML) */
const MAIN = path.join(root, 'js', '16-main.js'), SANS_DECOR = Buffer.from('buildWorld = function (parent) { Game.worldLevel = Game.sceneryLevel(); Barriers.build(PitLayout.want.disc); Cones.reset(); parent.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial())); Night.attach(parent); }; window.__sansDecor = true;\n');
const corps = (f, b) => (process.env.OVALIA_RAPIDE === '2' && f === MAIN ? Buffer.concat([SANS_DECOR, b]) : b);
/* hook (facultatif) : { request(req, res) → vrai s'il a répondu, upgrade(req, socket, head) } — le faux serveur en ligne (faux-serveur.js) s'y branche */
function start(p, cb, hook) {
  const srv = http.createServer((req, res) => {
    if (hook && hook.request && hook.request(req, res)) return;
    let u = decodeURIComponent(req.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
    const f = path.normalize(path.join(root, u));
    if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
    fs.stat(f, (se, st) => {
      if (se || !st.isFile()) { res.writeHead(404); return res.end(req.method === 'HEAD' ? undefined : '404'); }
      /* ETag + Last-Modified + HEAD propre, comme GitHub Pages : sans eux, le service worker retéléchargeait tout
         à chaque ouverture dans les bancs et son chemin HEAD (sondes) n'était jamais exercé */
      const body = process.env.OVALIA_RAPIDE === '2' && f === MAIN ? null : st.size, etag = '"' + st.size.toString(36) + '-' + Math.round(st.mtimeMs).toString(36) + (body == null ? '-rapide' : '') + '"';
      const head = { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store', ETag: etag, 'Last-Modified': st.mtime.toUTCString() };
      if (req.method === 'HEAD') { if (body != null) head['Content-Length'] = body; res.writeHead(200, head); return res.end(); }
      fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); return res.end('404'); } const c = corps(f, b); head['Content-Length'] = c.length; res.writeHead(200, head); res.end(c); });
    });
  });
  if (hook && hook.upgrade) srv.on('upgrade', hook.upgrade);
  srv.listen(p == null ? port : p, '127.0.0.1', () => cb && cb(srv));
  return srv;
}
module.exports = { start, root };
if (require.main === module) start(port, () => console.log('http://127.0.0.1:' + port + '/'));
