'use strict';
/* Refonte F1 25, lot 15 · le local de l'écurie (docs/LOCAL.md).
   A. logique : le niveau suit l'usine de l'écurie et le sport ; agrandir ouvre un chantier qui dure des jours, et la place ne sert qu'à la fin ; un chantier à la
      fois ; l'hiver, la vente et le changement de sport le finissent ; la sauvegarde le garde ; une carrière d'avant garde son usine ;
   B. la page Écurie et argent : à chaque niveau, chaque endroit a son nom, sa fiche, sa caméra (hors des murs) et ses gens ; rien ne manque en anglais ;
   C. pilote sous contrat : il est chez son écurie, sans bouton pour construire ; la nouvelle pièce se dévoile une fois, pas deux.
   Usage : node tools/harness/local.js [--out=dossier] (OVALIA_RAPIDE=1 suffit) */
const L = require('./lib.js'), fs = require('fs'); const out = (process.argv.find((a) => a.startsWith('--out=')) || '--out=/tmp/local-out').slice(6);
let fails = 0; const ok = (c, m) => { console.log((c ? 'OK     ' : 'ÉCHEC  ') + m); if (!c) fails++; };
(async () => {
  fs.mkdirSync(out, { recursive: true }); const br = await L.browser(); await L.server();
  const save = (lang) => ({ 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1, cmd: 2, seen: { how: 1, intro: 1 } }, opt: { quality: 1, qv: 4, lang } }) });
  const { page, errs } = await L.open(br, 'fixedres=1&seed=3', { storage: save(1), viewport: { width: 1280, height: 720 } });
  const a = await page.evaluate(() => {
    const mk = (cat, own) => { const c = Career.start(1, 5, Object.assign({ cat }, own ? { boss: { name: 'Écurie Banc', col: 0x0b1c3a, c2: 0xffd23f, cpt: -1 } } : {})); c.storyKey = null; return c; }, o = {};
    o.tops = ['kart', 'sprint', 'stock', 'gt', 'gp'].map((k) => Local.top(mk(k, 1))).join(); { const c = mk('gp', 1); o.lv = [0, 1, 2, 3, 4, 5].map((f) => { c.rd.fac = f; return Local.lv(c); }).join(); }
    const c = mk('stock', 1); c.money = 1e8; c.boss.auto.t = 0; const nx = Local.next(c), p0 = Dev.ptsMul(c), m0 = c.money; o.buy = [Local.lv(c), nx.lv, Dev.buyFac(c), m0 - c.money === nx.price, c.rd.fac, Local.lv(c), Dev.facLv(c), Dev.ptsMul(c) === p0, Dev.buyFac(c), Local.next(c) === null].join();
    const s = Save.sanitize({ career: JSON.parse(JSON.stringify(c)) }).career; o.save = JSON.stringify(s.rd.fw) === JSON.stringify(c.rd.fw) && Local.lv(s) === 1;
    let n = 0, ev = 0; while (Local.works(c) && n < 60) { if (Temps.step(c).some((e) => e.k === 'local')) ev++; n++; if (Temps.left(c) <= 0) break; } o.days = [n === nx.days, ev, Local.lv(c), Dev.ptsMul(c) > p0, Local.fresh(c)].join(); { const t = Save.sanitize({ career: JSON.parse(JSON.stringify(c)) }).career; o.fresh = Local.fresh(t) && Local.seen(t) && !Local.fresh(t); }
    Dev.buyFac(c); const w = !!Local.works(c); Dev.season(c); o.winter = [w, !!Local.works(c), Local.lv(c)].join(); Dev.buyFac(c); c.money = 1e8; Patron.enter(c, { price: 0, cat: 'kart' }); o.move = [!!c.rd.fw, Local.lv(c), Local.top(c)].join();
    { const d = mk('stock', 1); d.money = 1e8; d.boss.auto.t = 1; d.staff.eng = d.staff.tech = STAFF.max; for (let i = 0; i < 4; i++) Patron.manage(d); o.auto = [d.rd.fac, !!d.rd.fw].join(); }
    { const d = mk('stock', 1), r = JSON.parse(JSON.stringify(d)); r.rd.fac = 3; const t = Save.sanitize({ career: r }).career; o.old = [t.rd.fac, t.rd.fw === undefined, Local.lv(t), Dev.facLv(t)].join(); }
    o.pil = [['kart', 0.2], ['kart', 0.95], ['stock', 0.2], ['stock', 0.95], ['gp', 0.2], ['gp', 0.95]].map(([k, tr]) => { const c = mk(k); c.tr[c.team] = tr; return Local.lv(c); }).join(); return o;
  });
  ok(a.tops === '3,4,5,5,5', 'A. le plus grand local de chaque sport : kart, sprint, stock-car, GT, Grand Prix (' + a.tops + ')'); ok(a.lv === '1,2,3,4,5,5', 'A. un niveau par agrandissement (' + a.lv + ')');
  ok(a.buy === '1,2,true,true,1,1,0,true,false,true', 'A. agrandir : payé une fois, chantier ouvert, rien ne sert avant la fin, pas de deuxième chantier (' + a.buy + ')'); ok(a.save, 'A. le chantier survit à la sauvegarde');
  ok(a.days === 'true,1,2,true,true', 'A. les jours passent, les travaux finissent le jour dit, et la place sert (' + a.days + ')'); ok(a.fresh, 'A. la nouvelle pièce ne se dévoile qu\'une fois'); ok(a.winter === 'true,false,3', 'A. l\'hiver finit le chantier (' + a.winter + ')');
  ok(a.move === 'false,3,3', 'A. un autre sport : le local tient dans ce que ce sport permet (' + a.move + ')'); ok(a.auto === '1,true', 'A. l\'équipe qui gère seule ouvre un seul chantier (' + a.auto + ')'); ok(a.old === '3,true,4,3', 'A. une carrière d\'avant garde son usine (' + a.old + ')'); ok(a.pil === '1,2,3,5,4,5', 'A. pilote sous contrat : le local de son écurie (' + a.pil + ')');

  const visit = async (page, tag, lang) => {
    const bad = [];
    for (const [cat, F] of [['kart', [0, 1]], ['stock', [2, 3, 4]]]) for (const f of F) {
      const r = await page.evaluate(async ([cat, f, wk]) => {
        const G = NASDES.Game, c = Career.start(1, 5, { cat, boss: { name: 'Écurie Banc', col: 0xc8102e, c2: 0xffd23f, cpt: -1 } }); c.storyKey = null; c.rd.fac = f; if (wk) { c.rd.fac++; c.rd.fw = { l: 3, n: 8 }; } G.root.career = c; G.linkCareer(); G.setMode('career'); Ecuries.sync(G.root); G.showStory = () => {}; G.hideTitle(); G.hubTab = 'home'; G.enterHub(); document.getElementById('story').classList.remove('on'); G.storyOpen = false;
        const bad = []; let gens = 0, n = 0; const avant = new Set(I18N.missing); G.hubGo('money', 'contract'); const ids = [...document.querySelectorAll('#hubBody .lieus [data-hs]')].map((e) => e.dataset.hs.split(':')[1]);
        for (const id of ids) {
          G.hubGo('money', id); G.render(); await new Promise((o) => setTimeout(o, 30)); G.render(); n++; const lv = Showroom.niveau, p = document.getElementById('hubPanel'), nom = Visite.nom(c, lv, id), Q = Visite.lieux(lv, Showroom.car.userData.size), s = Q[id] || Q[Visite.MEME[id]];
          if (lv !== f + 1) bad.push(id + ' : décor de niveau ' + lv + ' au lieu de ' + (f + 1)); if (!s || !nom) { bad.push(id + ' : pas d\'endroit'); continue; } if (!p || p.innerText.trim().length < 20) bad.push(id + ' : fiche vide');
          /* la caméra voit l'endroit : aucun mur entre les deux */
          if (id !== 'contract') { const o = new THREE.Vector3(...s.c), d = new THREE.Vector3(...s.a).sub(o), len = d.length(), ray = new THREE.Raycaster(o, d.normalize(), 0.02, Math.min(len * 0.6, 3.2)), deco = Showroom.scene.children.filter((m) => m.isMesh && m.geometry.userData.rack), h = deco.length ? ray.intersectObjects(deco, false) : null; if (!deco.length) bad.push('décor introuvable'); else if (h.length) bad.push(id + ' : vue bouchée à ' + h[0].distance.toFixed(1) + ' m'); }
          if (s.m && Math.hypot(s.m[0] - s.c[0], s.m[1] - s.c[2]) < 0.9) bad.push(id + ' : ton pilote est contre la caméra');
        }
        for (let i = 0; i < 200 && Showroom.people.size < Visite.gens(G, c, Showroom.teamOf(G, c), Showroom.car, f + 1).length; i++) { G.render(); await new Promise((o) => setTimeout(o, 40)); } gens = Showroom.people.size; const T = Showroom.scene.children.find((m) => m.isMesh && m.geometry.userData.rack).geometry.attributes.position.count / 3;
        return { bad, n, gens, tri: Math.round(T), miss: [...I18N.missing].filter((k) => !avant.has(k)) };
      }, [cat, f, tag === 'travaux']);
      console.log('       ' + tag + ' · ' + cat + ' niveau ' + (f + 1) + ' : ' + r.n + ' endroits, ' + r.gens + ' personnes, décor ' + r.tri + ' triangles'); bad.push(...r.bad.map((x) => cat + ' ' + (f + 1) + ' ' + x)); if (r.gens < 3) bad.push('niveau ' + (f + 1) + ' : ' + r.gens + ' personnes'); if (r.tri > 260000) bad.push('niveau ' + (f + 1) + ' : décor trop lourd'); if (lang) for (const k of r.miss) bad.push('sans anglais : ' + k);
    }
    return bad;
  };
  const b1 = await visit(page, 'local'); ok(!b1.length, 'B. chaque endroit des cinq niveaux : nom, fiche, vue dégagée, gens' + (b1.length ? ' : ' + b1.slice(0, 8).join(' | ') : ''));
  const b2 = await visit(page, 'travaux'); ok(!b2.length, 'B. pareil pendant les travaux' + (b2.length ? ' : ' + b2.slice(0, 8).join(' | ') : ''));
  const c = await page.evaluate(async () => {
    const G = NASDES.Game, o = {}, w = (n) => new Promise((k) => setTimeout(k, n)); let c = Career.start(1, 5, { cat: 'gp' }); c.storyKey = null; G.root.career = c; G.linkCareer(); G.setMode('career'); G.enterHub(); document.getElementById('story').classList.remove('on'); G.storyOpen = false; G.hubGo('money', 'contract'); G.render(); o.pil = [!!document.querySelector('.lcard'), !!document.querySelector('[data-bs="fac"]'), Showroom.niveau === Local.lv(c)].join();
    c = Career.start(1, 5, { cat: 'stock', boss: { name: 'Écurie Banc', col: 0xc8102e, c2: 0xffd23f, cpt: -1 } }); c.storyKey = null; c.rd.fac = 1; c.rd.fn = 1; G.root.career = c; G.linkCareer(); Ecuries.sync(G.root); G.enterHub(); document.getElementById('story').classList.remove('on'); G.storyOpen = false; G.hubGo('money', 'contract'); G.render(); const t0 = Visite.toile; for (let i = 0; i < 80 && Visite.toile; i++) { G.render(); await w(60); } o.rev = [t0, Visite.toile, !!c.rd.fn].join(); G.render(); o.again = Visite.toile;
    G.hubGo('home'); G.render(); o.home = document.getElementById('hub').classList.contains('lieu'); return o;
  });
  ok(c.pil === 'true,false,true', 'C. pilote sous contrat : le local de l\'écurie, sans bouton pour construire (' + c.pil + ')'); ok(c.rev === 'true,false,false' && !c.again && !c.home, 'C. la nouvelle pièce : la toile tombe une fois (' + c.rev + ')'); ok(!errs.length, 'aucune erreur' + (errs.length ? ' : ' + errs.slice(0, 2).join(' | ') : ''));
  const E = await L.open(br, 'fixedres=1&seed=3', { storage: save(2), viewport: { width: 1280, height: 720 } }), b3 = await visit(E.page, 'anglais', true); ok(!b3.length && !E.errs.length, 'B. en anglais, rien ne manque' + (b3.length ? ' : ' + b3.slice(0, 8).join(' | ') : '') + E.errs.slice(0, 1).join()); await L.image(E.page); await E.page.screenshot({ path: out + '/local-en.jpg', type: 'jpeg' });
  await br.close(); L.close(); console.log(fails ? fails + ' défaut(s)' : 'Tout est bon'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
