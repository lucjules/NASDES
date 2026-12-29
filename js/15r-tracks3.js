'use strict';
/* =====================================================================
   15r. CIRCUITS OVALIA 3 · 1re série (lot 6), côté jeu
   - tunnels : la lumière baisse quand la caméra entre dans un tunnel (et remonte en douceur à la sortie) ; lot 9 :
     lumière des bouches, adaptation de l'œil (éblouissement à la sortie), pas de pluie sous la voûte
   - Hyper Max : le décor des nouveaux lieux ajoute des petits détails ; changer de niveau reconstruit le décor à la course suivante
   ===================================================================== */
{
  const G = Game;
  const st = G.setTrack;
  G.setTrack = function (id) {
    const mx = this.lookLevel() >= 4; WORLD_MAX = mx;
    if (mx !== !!this.worldMax) { this.worldMax = mx; this.worldLevel = null; }          // force la reconstruction du décor
    return st.apply(this, arguments);
  };
  /* lot 9 : la lumière du jour entre par les deux bouches (elle baisse sur les 20 premiers mètres et remonte sur les 20
     derniers, au lieu de basculer d'un coup) et l'œil s'adapte avec retard, comme une caméra : en entrant, le tunnel
     paraît noir puis s'éclaircit en deux ou trois secondes ; en sortant, le dehors éblouit puis se calme plus vite (on
     s'habitue plus vite à la lumière qu'à l'obscurité). De nuit, ce sont les lampes du tunnel qui éclairent : lumière
     orangée, plus forte que la nuit dehors ; l'œil la baisse un peu, et la nuit paraît plus noire à la sortie.
     Rendu 2027 : l'adaptation passe par l'exposition (15zm lit Game._eye) ; sans lui, par l'intensité des lumières. */
  const TUN_IN = 20, TUN_MIN = 0.22, EYE_MAX = 2.4, EYE_MIN = 0.7, LAMP_N = 1.9, SOD = new THREE.Color(0xffb366), ASPH = new THREE.Color(0x6f6d6a), smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const tunDepth = (s) => { for (const [a, b] of Feat.tun) { const u = Track.wrap(s - a), L = b - a; if (u <= L) return Math.min(u, L - u); } return -1; };
  G.tunReset = function () { this._tunK = 1; this._tunF = 0; this._tunIn = 0; this._eye = 1; this._hemiC = null; this._hemiG = null; };          // refonte R14 : appelé au début de Game.startRace (ancienne surcouche)
  /* salle ouverte (05sb-salles.js, prof) : la même chose que sous un tunnel, en plus doux ; une grande porte laisse entrer plus de jour qu'une bouche de tunnel */
  /* la nuit, ses lampes l'éclairent pour de bon ; une verrière (verre) garde sa lumière du jour et s'allume le soir. Finale d'une soirée : lampes éteintes (Salles.eteint) */
  const HALL_IN = 22, HALL_MIN = 0.72, HALL_N = 3, VERRE_N = 2.3, HALL_COL = new THREE.Color(0xffe9cc);
  const wl = G.weatherLook;
  G.weatherLook = function (dt) {
    wl.apply(this, arguments);
    const verre = Salles.on() && !!Track.def.salle.verre, hall = !this.camera ? null : verre || (Salles.on() && Track.def.salle.porte && Comptoir.on) ? 99 : Salles.prof(this.camera.position.x);          // le comptoir est toujours sous le toit
    if ((!Feat.tun.length && hall == null) || !this.hemi) { this._tunK = 1; this._eye = 1; this._tunIn = Salles.on() ? 1 : 0; return; }          // sous un toit, la pluie ne tombe pas
    if (this._wl === 0) { this._hemiB = this.hemi.intensity; this._sunB = this.sun.intensity; }          // intensités de base, recalculées toutes les 0,1 s
    if (this._hemiB == null) return;
    if (!this._hemiC || !this._tunIn) { this._hemiC = (this._hemiC || new THREE.Color()).copy(this.hemi.color); this._hemiG = (this._hemiG || new THREE.Color()).copy(this.hemi.groundColor); }          // couleurs de base (posées par applyLook), prises hors du tunnel
    const cam = this.camera, q = this._tq || (this._tq = {}), p = this.player, nt = clamp(this.look && this.look.nt != null ? this.look.nt : this.look && this.look.night ? 1 : 0, 0, 1);
    let d = -1;
    if (hall != null) d = hall > 0 ? hall : -1; else if (cam) { Track.project(cam.position.x, cam.position.z, q, p && p.pj ? p.pj.s : undefined); if (Math.abs(q.lat) < Track.HW + 8 && cam.position.y < Track.elevAt(q.s) + 7) d = tunDepth(q.s); }
    const st = Math.min(1, (dt || 0.016) * 6), f0 = this._tunF || 0, fT = d < 0 ? 0 : smoothstep(0, hall != null ? HALL_IN : TUN_IN, d), MIN = verre ? 1 : hall != null ? HALL_MIN : TUN_MIN, LN = hall == null ? LAMP_N : Salles.eteint() ? 1 : verre ? VERRE_N : HALL_N;          // f : 0 dehors ou à la bouche, 1 au cœur du tunnel
    const f = this._tunF = f0 + (fT - f0) * st; let tin = (this._tunIn || 0) + ((d < 0 ? 0 : 1) - (this._tunIn || 0)) * st; if (tin < 0.002) tin = 0; this._tunIn = tin;          // tunIn : sous la voûte (la pluie s'arrête)
    const sk = 1 - (1 - MIN) * f, hk = 1 + (0.35 + 0.65 * MIN + (LN - 0.35 - 0.65 * MIN) * nt - 1) * f;          // le jour : soleil et ciel cachés ; la nuit : les lampes
    this._tunK = sk;
    const B = (this._hemiB * hk + this._sunB * sk) / Math.max(0.01, this._hemiB + this._sunB), eyeT = clamp(Math.pow(B, -0.7), EYE_MIN, EYE_MAX), e = this._eye || 1;
    this._eye = Math.exp(Math.log(e) + (Math.log(eyeT) - Math.log(e)) * Math.min(1, (dt || 0) * (eyeT > e ? 0.9 : 1.8)));
    const r2 = typeof R2 !== 'undefined' && R2.on(this), m = r2 ? 1 : this._eye;
    this.hemi.intensity = this._hemiB * hk * m; this.sun.intensity = this._sunB * sk * m;
    this.hemi.color.copy(this._hemiC).lerp(hall != null ? HALL_COL : SOD, (hall == null ? 0.6 : Salles.eteint() ? 0 : 0.85) * f * nt); this.hemi.groundColor.copy(this._hemiG).lerp(ASPH, verre ? f * nt : f);          // sous la voûte, la lumière renvoyée vient du bitume, pas de l'herbe
  };
  const ru = Rain.update; Rain.update = function (cam, r, dt) { return ru.call(this, cam, G._tunIn ? r * (1 - G._tunIn) : r, dt); };
}
