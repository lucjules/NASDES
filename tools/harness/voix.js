#!/usr/bin/env node
'use strict';
/* Banc des voix enregistrées (docs/VOIX.md).
   Usage : node tools/harness/voix.js
   A. fichiers : chaque phrase du jeu (Dire.all) est dans tools/voix/phrases.json et dans voix/<langue>.json ; chaque paquet existe et chaque
      morceau est un MP3 ; aucun paquet oublié ;
   B. en course, en temps réel : l'ingénieur et les commentateurs parlent avec les enregistrements, jamais deux à la fois, jamais avec la voix
      du navigateur ; un nom inconnu donne la phrase générale ; « Essentiels » : commentateurs à la voix seule, sans encadré ; la pause coupe la voix ;
   C. sans les fichiers (premier lancement hors ligne) : la voix du navigateur prend le relais, sans erreur. */
const L = require('./lib.js'), S = require('./serve.js'), fs = require('fs'), path = require('path');
const fails = [], ok = (c, m) => { console.log((c ? 'ok   ' : 'ÉCHEC') + ' ' + m); if (!c) fails.push(m); };
const store = (opt) => ({ 'ovalia.save.v3': JSON.stringify({ v: 3, opt: Object.assign({ quality: 1, lang: 1, cv: 1, cast: 2, radio: 2, msgs: 1 }, opt), meta: { tuto: 1 } }) });
/* la voix du navigateur, simulée : on compte ce qu'elle dit */
const FAKE = () => {
  const n = []; let end = 0; const ss = { get speaking() { return performance.now() < end; }, pending: false, getVoices: () => [{ name: 'Test', lang: 'fr-FR' }, { name: 'Test', lang: 'en-US' }], addEventListener() {}, speak(u) { n.push(u.text); end = performance.now() + 800; }, cancel() { end = 0; } };
  Object.defineProperty(window, 'speechSynthesis', { value: ss, configurable: true }); window.SpeechSynthesisUtterance = function (t) { this.text = t; }; window.__nav = n;
};
const names = () => [...new Set(LIVERIES.map((l) => l[3]).concat(LAST_NAMES, ['Brandt', 'Ferrand', 'Delorme', 'Halden']))];

(async () => {
  const br = await L.browser(), dir = path.join(S.root, 'voix'), P = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'voix', 'phrases.json'), 'utf8')), used = new Set(), errs = [];
  const ouvre = async (opt, q) => { const o = await L.open(br, 'menu=0&fixedres=1&seed=3' + (q || ''), { storage: store(opt), init: FAKE }); return o; };
  const course = (page) => page.evaluate(async () => {
    const G = NASDES.Game, W = (ms) => new Promise((r) => setTimeout(r, ms)); Sound.gesture(); G.setMode('quick'); G.raceDiscId = 'gp'; G.trackOverride = 'road'; G.startRace(3); Voix.on = true;
    G.update(1 / 60); for (let i = 0; i < 100 && !Voix.can([Dire.eng('dNo')]); i++) await W(100); await W(500); Chatter.queue.length = 0; return { ready: Voix.ready, live: Sound.live() };
  });

  await Promise.all([['fr', 1], ['en', 2]].map(async ([lg, lang]) => {
    const o = await ouvre({ lang }), A = await o.page.evaluate('Dire.all((' + names + ')()).map((x) => x.r + "|" + x.n + "|" + x.t)'); errs.push(...o.errs); await o.ctx.close();
    const p = new Set(P[lg].map((x) => x.join('|'))), miss = A.filter((x) => !p.has(x));
    ok(!miss.length && p.size === A.length, lg + ' : phrases.json à jour (' + A.length + ' phrases ; sinon node tools/voix/liste.js)' + (miss.length ? ' : ' + miss.slice(0, 3).join(' / ') : ''));
    const J = JSON.parse(fs.readFileSync(path.join(dir, lg + '.json'), 'utf8')), bad = []; let sz = 0;
    for (const g in J.g) { const f = path.join(dir, J.g[g].f); used.add(J.g[g].f); const d = fs.existsSync(f) ? fs.readFileSync(f) : null; if (!d) { bad.push(J.g[g].f); continue; } sz += d.length; for (const k in J.g[g].t) { const [a, n] = J.g[g].t[k]; if (a + n > d.length || n < 1000 || d[a] !== 0xff || (d[a + 1] & 0xe0) !== 0xe0) bad.push(k); } }
    const no = P[lg].filter(([r, n, t]) => { const g = J.g[n || (r === 'R' ? 'R' : 'C')]; return !g || !g.t[r + '|' + t]; });
    ok(!bad.length && !no.length, lg + ' : chaque phrase a son enregistrement (' + Object.keys(J.g).length + ' paquets, ' + Math.round(sz / 1024) + ' Ko)' + (bad.length + no.length ? ' : ' + bad.concat(no.map((x) => x[2])).slice(0, 4).join(' / ') : ''));
  }));
  { const old = fs.readdirSync(dir).filter((f) => f.endsWith('.bin') && !used.has(f)); ok(!old.length, 'aucun paquet oublié' + (old.length ? ' : ' + old.slice(0, 3).join(', ') : '')); }

  { const o = await ouvre({}), c = await course(o.page); ok(c.ready && c.live, 'en course : les voix sont chargées');
    const r = await o.page.evaluate(async () => {
      const W = (ms) => new Promise((r) => setTimeout(r, ms)), G = NASDES.Game, out = {};
      /* seule la radio avance, en temps réel : la course ne dit rien d'elle-même */
      const S = Chatter.state, R = G.race; S.startSaid = S.goSaid = true; let last = performance.now(); R.state = 'menu';
      const run = async (ms) => { const t0 = performance.now(); while (performance.now() - t0 < ms) { const n = performance.now(); Chatter.update(G, (n - last) / 1000); last = n; out.two = out.two || (Voix.busy() && speechSynthesis.speaking); await W(20); } };
      const silence = async () => { const t0 = performance.now(); let n = 0; while (performance.now() - t0 < 12000) { await run(100); n = Voix.busy() || Chatter.queue.length ? 0 : n + 1; if (n > 3) break; } return performance.now() - t0; };
      await silence(); __nav.length = 0; Voix.stat.said = 0;
      Chatter.radio('lead', null, 3); await run(250); out.busy = Voix.busy(); out.box = document.getElementById('radio').classList.contains('on'); out.dur = await silence();
      const n1 = Voix.stat.said; Chatter.radio('gain', { n: 4 }, 3); Chatter.post('C', 'flip', { a: 'Moreau' }, 3); await run(300); out.wait = Voix.stat.said - n1; await silence(); out.both = Voix.stat.said - n1;
      Voix.want(['Moreau']); await W(500);
      const f = (k, a) => { const x = Dire.of('C', k, '', { a, b: a })[0]; return Voix.can([x]) ? (Voix.say([x], 0.5, 1), Voix.cancel(), true) : false; }; out.known = f('win', 'Léo Moreau'); out.other = f('win', 'Zzyzx');
      Radio.update(G, 0.02); const q = []; R.state = 'green'; Radio.update(G, 0.02); for (const x of Radio.QUESTIONS) { const t = Radio.text(G, x.k); q.push(x.k + ':' + (t.say || []).filter(Boolean).filter((y) => !Voix.can([y])).map((y) => y.t).join() + (t.say && t.say.filter(Boolean).length ? '' : 'rien')); } R.state = 'menu'; out.q = q;
      const o = G.profile.opt; o.msgs = 0; const n2 = Voix.stat.said; document.getElementById('cast').classList.remove('on'); Chatter.post('C', 'win', { a: 'Moreau' }, 3); await run(300); out.mute = [Voix.stat.said - n2, document.getElementById('cast').classList.contains('on')]; await run(200);
      Sound.hold(true); out.pause = Voix.busy(); Sound.hold(false); out.nav = __nav.length; return out;
    }); errs.push(...o.errs); console.log(JSON.stringify(r));
    ok(r.busy && r.box && r.dur > 700 && r.dur < 9000, 'l\'ingénieur parle (' + Math.round(r.dur) + ' ms) et son texte s\'affiche');
    ok(r.wait === 1 && r.both === 2 && !r.two, 'une seule voix à la fois : le commentateur attend l\'ingénieur');
    ok(r.known && r.other, 'pilote connu, ou renommé : une phrase existe'); ok(r.q.every((x) => x.endsWith(':')), 'chaque réponse de l\'ingénieur a ses phrases' + (r.q.every((x) => x.endsWith(':')) ? '' : ' : ' + r.q.join(' ')));
    ok(r.mute[0] === 1 && !r.mute[1], '« Essentiels » : le commentateur parle sans encadré'); ok(!r.pause, 'la pause coupe la voix'); ok(!r.nav, 'la voix du navigateur ne sert plus'); await o.ctx.close(); }

  { const ctx0 = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: store({}), init: '(' + FAKE + ')(); { const f = window.fetch; window.fetch = (u, o) => (/^voix\\//.test(u) ? Promise.reject(new Error("hors ligne")) : f(u, o)); }' });
    const r = await ctx0.page.evaluate(async () => { const G = NASDES.Game; Sound.gesture(); G.setMode('quick'); G.startRace(3); G.update(1 / 60); await new Promise((r) => setTimeout(r, 600)); __nav.length = 0; Chatter.queue.length = 0; Voice.cancel(); Chatter.radio('dmg2', null, 3); for (let i = 0; i < 5; i++) G.update(1 / 60); return { ready: Voix.ready, n: __nav.length, can: Voice.can(), vol: Sound.volume, st: G.race.state, log: Chatter.journal.slice(-4), paused: G.paused }; });
    if (r.n < 1) console.log(JSON.stringify(r));
    ok(!r.ready && r.n >= 1, 'sans les fichiers : la voix du navigateur prend le relais'); errs.push(...ctx0.errs); await ctx0.ctx.close(); }
  ok(!errs.length, 'aucune erreur de page' + (errs.length ? ' : ' + errs.slice(0, 3).join(' / ') : ''));
  await br.close(); L.close(); if (fails.length) { console.log('\n' + fails.length + ' ÉCHEC(S)'); process.exit(1); }
})();
