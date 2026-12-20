// Virages à élargir (audit 8, lot C) : node tools/audit/elargir.js --disc=gp [--rmin=160] [--rmax=300] [--keep=70] [--want=3] [--json=out.json]
//   Un virage seul entre deux lignes droites peut prendre un plus grand rayon sans rien changer d'autre au circuit : son sommet (le
//   croisement des deux lignes droites) reste en place, les deux lignes droites raccourcissent chacune de (R' − R) × tan(angle / 2).
//   Propose, pour chaque circuit, les virages qu'on peut ainsi rendre rapides (rayon rmin à rmax) en gardant keep mètres de ligne droite de
//   chaque côté. Seuls les virages moyens (55 à 130 m) changent : ni le virage 1 ni le dernier (la ligne des stands garde sa longueur), ni ceux qui suivent les plus longues lignes droites (les
//   gros freinages, là où l'on dépasse), ni les épingles. Rayon au plus 200 m pour un virage de 70° ou plus, 240 m de 45 à 70°, 300 m en
//   dessous. Vise want virages rapides par circuit ; vérifie que la piste ne se coupe pas.
const L = require('../harness/lib.js'), FC = require('../fermer-circuit.js'), fs = require('fs');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const disc = arg('disc', 'gp'), RMIN = +arg('rmin', 160), RMAX = +arg('rmax', 300), KEEP = +arg('keep', 70), WANT = +arg('want', 3), jsonOut = arg('json', '');
(async () => {
  const br = await L.browser();
  const { ctx, page } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 } }) }, viewport: { width: 480, height: 270 }, timeout: 90000 });
  const defs = await page.evaluate((d) => (window.NASDES.DISC[d] || {}).tracks.map((id) => ({ id, segs: TRACKS[id].segs, width: TRACKS[id].width, bank: TRACKS[id].bankDeg })), disc);
  await ctx.close(); await br.close(); L.close();
  const res = {};
  for (const d of defs) {
    const S = d.segs, n = S.length, isS = (i) => S[(i + n) % n][0] === 'S';
    const fast0 = S.filter((q) => q[0] === 'A' && q[2] >= 150 && Math.abs(q[1]) >= 6).length;
    let li = -1; for (let i = 0; i < n; i++) if (isS(i) && (li < 0 || S[i][1] > S[li][1])) li = i;
    const cand = [];
    for (let i = 0; i < n; i++) {
      const q = S[i]; if (q[0] !== 'A' || q[3] || !isS(i - 1) || !isS(i + 1)) continue;
      const phi = Math.abs(q[1]), R = q[2]; if (phi < 12 || phi > 95 || R > 130 || R < 55) continue;          // les épingles et virages lents restent lents
      if (i === 1 || i === n - 1 || S[(i - 1 + n) % n][1] >= 0.75 * S[li][1]) continue;          // virage 1 et dernier virage (la ligne des stands ne bouge pas : stands, grille), ou au bout d'une des plus longues lignes droites : on garde le freinage
      const t = Math.tan(phi * Math.PI / 360), a = S[(i - 1 + n) % n][1], b = S[(i + 1) % n][1], cap = Math.min(RMAX, phi >= 70 ? 200 : phi >= 45 ? 240 : 300);
      const Rm = Math.min(cap, R + Math.min(a - KEEP, b - KEEP) / t); if (Rm < RMIN) continue;
      cand.push({ i, phi: Math.round(phi), R, Rm: Math.floor(Rm / 5) * 5, room: Math.min(a, b) });
    }
    cand.sort((x, y) => y.Rm - x.Rm || y.room - x.room);
    const pick = [], segs = S.map((q) => q.slice());
    for (const c of cand) {
      if (fast0 + pick.length >= WANT) break;
      const t = Math.tan(c.phi * Math.PI / 360), room = Math.min(segs[(c.i - 1 + n) % n][1], segs[(c.i + 1) % n][1]) - KEEP;          // place restante (une ligne droite partagée a pu raccourcir)
      c.Rm = Math.floor(Math.min(c.Rm, c.R + room / t) / 5) * 5; if (c.Rm < RMIN) continue;
      const dR = c.Rm - c.R, trial = segs.map((q) => q.slice());
      trial[c.i][2] = c.Rm; trial[(c.i - 1 + n) % n][1] -= dR * t; trial[(c.i + 1) % n][1] -= dR * t;
      const C = FC.check(trial); if (C.err > 0.05 || C.gap < d.width + 24) continue;
      for (let k = 0; k < n; k++) segs[k] = trial[k];
      pick.push(c);
    }
    const C = FC.check(segs);
    res[d.id] = { pick, segs: segs.map((q) => q.map((v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v))) };
    console.log(d.id.padEnd(12) + ' rapides ' + fast0 + ' → ' + (fast0 + pick.length) + ' · ' + (pick.map((c) => 'seg ' + c.i + ' (' + c.phi + '°) R' + c.R + ' → ' + c.Rm).join(', ') || '—') + ' · tour ' + Math.round(C.total) + ' m · écart min ' + C.gap.toFixed(0) + ' m');
  }
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(res, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
